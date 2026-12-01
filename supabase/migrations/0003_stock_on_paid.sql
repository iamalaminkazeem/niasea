-- Replaces mark_payment_paid so stock is reduced exactly once, when payment is verified.
create or replace function mark_payment_paid(
  p_reference text, p_provider_txn text, p_amount_minor bigint, p_currency text
) returns void language plpgsql security definer set search_path = public as $$
declare pay payments%rowtype; ord orders%rowtype;
begin
  select * into pay from payments where reference = p_reference for update;
  if not found then raise exception 'unknown payment reference'; end if;
  if pay.status = 'paid' then return; end if;                 -- idempotent
  select * into ord from orders where id = pay.order_id for update;
  if pay.amount_minor <> p_amount_minor or pay.currency_code <> p_currency
     or ord.total_minor <> p_amount_minor or ord.currency_code <> p_currency then
    update payments set status = 'failed', failure_reason = 'amount or currency mismatch'
      where id = pay.id;
    raise exception 'payment amount mismatch';
  end if;
  update payments set status = 'paid',
    provider_transaction_id = nullif(p_provider_txn, ''), verified_at = now() where id = pay.id;
  update orders set payment_status = 'paid', status = 'paid' where id = ord.id;

  update product_variants v
     set stock_qty = greatest(v.stock_qty - oi.quantity, 0)
    from order_items oi
   where oi.order_id = ord.id and oi.variant_id = v.id and v.track_inventory;

  if ord.coupon_code is not null then
    update coupons set redemption_count = redemption_count + 1 where lower(code) = lower(ord.coupon_code);
  end if;
end $$;
revoke all on function mark_payment_paid(text,text,bigint,text) from public, anon, authenticated;
