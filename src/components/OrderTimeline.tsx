export const STATUS_LABEL: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Payment confirmed",
  processing: "Preparing your order",
  supplier_processing: "Preparing your order",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  return_requested: "Return requested",
  refunded: "Refunded",
};

const STEPS = [
  "Payment confirmed",
  "Preparing your order",
  "Shipped",
  "Out for delivery",
  "Delivered",
];

const RANK: Record<string, number> = {
  paid: 0,
  processing: 1,
  supplier_processing: 1,
  shipped: 2,
  out_for_delivery: 3,
  delivered: 4,
  return_requested: 4,
};

/** Visual progress of an order, from payment to delivery. */
export default function OrderTimeline({ status }: { status: string }) {
  if (status === "cancelled") return <p className="text-sm">This order was cancelled.</p>;
  if (status === "refunded") return <p className="text-sm">This order was refunded.</p>;
  if (status === "awaiting_payment") {
    return <p className="text-sm">We are waiting for your payment. The order is not processed until payment is confirmed.</p>;
  }

  const current = RANK[status] ?? 0;
  return (
    <div>
      {status === "return_requested" && <p className="mb-4 text-sm">A return has been requested for this order.</p>}
      <ol>
        {STEPS.map((label, i) => {
          const done = i <= current;
          const last = i === STEPS.length - 1;
          return (
            <li key={label} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span className={`mt-1 h-3 w-3 rounded-full ${done ? "bg-charcoal" : "border border-taupe bg-white"}`} />
                {!last && <span className={`min-h-7 w-px flex-1 ${i < current ? "bg-charcoal" : "bg-taupe/40"}`} />}
              </div>
              <div className={`pb-5 text-sm ${done ? "" : "text-taupe"}`}>
                {label}
                {i === current && status !== "return_requested" && <span className="ml-2 text-xs text-taupe">(current)</span>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}