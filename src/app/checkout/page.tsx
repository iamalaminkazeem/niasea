import { redirect } from "next/navigation";
import { getMarket, MARKETS } from "@/lib/markets";
import { formatMoney } from "@/lib/money";
import { loadCartLines, subtotalOf } from "@/lib/cart";
import { computeTotals, servedNgStates } from "@/lib/pricing";
import { getUser } from "@/lib/auth";
import { startPayment } from "../actions/checkout";
import { PICKUP, PICKUP_STEPS, pickupAddressText, pickupAvailable } from "@/lib/pickup";
import { NG_STATES } from "@/lib/ngStates";
import StateSelect from "@/components/StateSelect";

export const metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function Checkout({ searchParams }: { searchParams: Promise<{ error?: string; code?: string; method?: string; state?: string }> }) {
  const sp = await searchParams;
  const market = await getMarket();
  const lines = await loadCartLines(market);
  if (!lines.length || lines.some((l) => l.problem)) redirect("/cart");
  const pickup = pickupAvailable(market) && sp.method === "pickup";
  const served = market === "NG" ? await servedNgStates() : null;
  const stateList = served ?? NG_STATES;
  const state = market === "NG" && !pickup && stateList.includes(sp.state ?? "") ? (sp.state as string) : "";
  const totals = await computeTotals(market, subtotalOf(lines), sp.code, pickup ? "pickup" : "delivery", state);
  const needState = market === "NG" && !pickup && !state;
  const choose = (m: string) => `/checkout?method=${m}${sp.code ? `&code=${encodeURIComponent(sp.code)}` : ""}${m === "delivery" && sp.state ? `&state=${encodeURIComponent(sp.state)}` : ""}`;
  const user = await getUser();
  const method = market === "NG" ? "Card, bank transfer or USSD via Paystack" : "Secure online payment via Nomba";

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-[1fr_340px]">
      <form action={startPayment} className="space-y-4">
        <h1 className="text-4xl">Checkout</h1>
        {sp.error && <p role="alert" className="bg-white p-3 text-sm text-red-700">{sp.error}</p>}
        <input type="hidden" name="code" value={totals.couponCode ?? ""} />
        <input type="hidden" name="method" value={pickup ? "pickup" : "delivery"} />
        {pickupAvailable(market) && (
          <div>
            <div className="label">How do you want to receive your order?</div>
            <div className="grid gap-3 md:grid-cols-2">
              <a href={choose("delivery")} className={`block border p-3 text-sm ${!pickup ? "border-charcoal bg-white" : "border-taupe/40"}`}>
                <span className="font-medium">Delivery to my address</span>
                <span className="block text-taupe">Shipping fee shown in your summary</span>
              </a>
              <a href={choose("pickup")} className={`block border p-3 text-sm ${pickup ? "border-charcoal bg-white" : "border-taupe/40"}`}>
                <span className="font-medium">Pickup in Lagos</span>
                <span className="block text-taupe">Pickup fee {formatMoney(PICKUP.feeMinor, market)}</span>
              </a>
            </div>
          </div>
        )}
        {market === "NG" && !pickup && (
          <div>
            <label className="label" htmlFor="state">Delivery state</label>
            <StateSelect states={stateList} value={state} />
            <input type="hidden" name="region" value={state} />
            <p className="mt-1 text-xs text-taupe">Pick your state first. The delivery fee depends on it.{served ? " We currently deliver to the states listed. Not in the list? Choose Pickup in Lagos instead." : ""}</p>
          </div>
        )}
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required defaultValue={user?.email ?? ""} className="input" /></div>
        <div><label className="label" htmlFor="fullName">Full name</label><input id="fullName" name="fullName" required className="input" autoComplete="name" /></div>
        <div><label className="label" htmlFor="phone">Phone</label><input id="phone" name="phone" type="tel" inputMode="tel" required className="input" autoComplete="tel" /></div>
        {pickup ? (
          <div className="bg-white p-4 text-sm">
            <div className="font-medium">Pickup location</div>
            <p className="mt-1">{pickupAddressText}</p>
            <div className="mt-3 font-medium">How to collect your order</div>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-taupe">{PICKUP_STEPS.map((s) => <li key={s}>{s}</li>)}</ul>
            <p className="mt-3 text-taupe">We email you when your order is ready. Please enter a phone number we can reach you on.</p>
          </div>
        ) : (
          <>
            <div><label className="label" htmlFor="line1">Address</label><input id="line1" name="line1" required className="input" autoComplete="address-line1" /></div>
            <div><label className="label" htmlFor="line2">Apartment, suite (optional)</label><input id="line2" name="line2" className="input" /></div>
            <div className="grid gap-4 md:grid-cols-3">
              <div><label className="label" htmlFor="city">City</label><input id="city" name="city" required className="input" autoComplete="address-level2" /></div>
              {market !== "NG" && <div><label className="label" htmlFor="region">State / county</label><input id="region" name="region" className="input" /></div>}
              <div><label className="label" htmlFor="postalCode">Postal code</label><input id="postalCode" name="postalCode" className="input" autoComplete="postal-code" inputMode="text" /></div>
            </div>
            <p className="text-sm text-taupe">Delivering to {MARKETS[market].name}. To ship elsewhere, change country in the header.</p>
          </>
        )}
        <div className="bg-white p-4 text-sm">
          <div className="font-medium">Payment</div>
          <p className="text-taupe">{method}. You pay in full now, and your order is processed after payment is confirmed.</p>
        </div>
        {!user && <p className="text-xs text-taupe">Checking out as a guest. You will get a private link to follow your order. You can create an account any time.</p>}
        <button className="btn w-full" disabled={totals.shippingPending || needState}>{totals.shippingPending || needState ? "Choose your state to see the total" : `Pay ${formatMoney(totals.total, market)}`}</button>
      </form>

      <aside className="h-fit bg-white p-6 text-sm">
        <form id="state-form" action="/checkout" method="get">
          <input type="hidden" name="method" value="delivery" />
          {sp.code && <input type="hidden" name="code" value={sp.code} />}
        </form>
        <h2 className="mb-3 text-xl">Order summary</h2>
        <ul className="space-y-2">
          {lines.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-2">
              <span>{l.quantity} × {l.productName}{l.variantLabel ? ` (${l.variantLabel})` : ""}</span>
              <span>{formatMoney((l.unitPriceMinor ?? 0) * l.quantity, market)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-taupe/30 pt-3">
          {totals.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{formatMoney(totals.discount, market)}</dd></div>}
          <div className="flex justify-between"><dt>{pickup ? "Pickup fee" : "Shipping"}</dt><dd>{totals.shippingPending ? "Choose your state" : formatMoney(totals.shipping, market)}</dd></div>
          {totals.tax > 0 && <div className="flex justify-between"><dt>Tax</dt><dd>{formatMoney(totals.tax, market)}</dd></div>}
          <div className="flex justify-between text-base font-medium"><dt>Total</dt><dd>{formatMoney(totals.total, market)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}