import { setMarket } from "@/app/actions/market";
import { ENABLED_MARKETS, MARKETS, getMarket, getSuggestedMarket, hasChosenMarket } from "@/lib/markets";

/** Shown once, only until the customer has picked a country. Never switches anything by itself. */
export async function MarketBanner() {
  // Nigeria is the default for everyone. Turn the "Shopping from the US/UK? Switch" nudge back on by
  // setting NEXT_PUBLIC_SHOW_MARKET_SUGGESTION=true once UK/US are ready to sell.
  if (process.env.NEXT_PUBLIC_SHOW_MARKET_SUGGESTION !== "true") return null;
  const current = await getMarket();
  const suggested = await getSuggestedMarket();
  const chosen = await hasChosenMarket();
  if (!suggested || chosen || suggested === current || !ENABLED_MARKETS.includes(suggested)) return null;

  return (
    <div className="bg-white text-xs md:text-sm">
      <form action={setMarket} className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2">
        <input type="hidden" name="market" value={suggested} />
        <span>
          Shopping from {MARKETS[suggested].name}? Switch to {MARKETS[suggested].currency} ({MARKETS[suggested].symbol}).
          Prices and shipping may differ. Your cart is kept.
        </span>
        <button className="shrink-0 underline">Switch</button>
      </form>
    </div>
  );
}

export default async function MarketSwitcher({ variant = "dropdown" }: { variant?: "dropdown" | "list" }) {
  // With only one market open there is nothing to choose, so show no menu at all.
  if (ENABLED_MARKETS.length <= 1) return null;
  const current = await getMarket();
  const note = "Prices, availability and shipping are set per country. Changing country keeps your cart, and anything not sold in the new country will be flagged.";

  if (variant === "list") {
    return (
      <div>
        <div className="mb-2 text-xs uppercase tracking-wider text-taupe">Country and currency</div>
        <div className="space-y-2">
          {ENABLED_MARKETS.map((c) => MARKETS[c]).map((m) => (
            <form key={m.code} action={setMarket}>
              <input type="hidden" name="market" value={m.code} />
              <button className={`block w-full border px-3 py-3 text-left text-sm ${m.code === current ? "border-charcoal bg-charcoal text-white" : "border-taupe"}`}>
                {m.name} ({m.symbol} {m.currency})
              </button>
            </form>
          ))}
        </div>
        <p className="mt-3 text-xs text-taupe">{note}</p>
      </div>
    );
  }

  return (
    <details className="relative">
      <summary className="cursor-pointer list-none whitespace-nowrap text-sm">
        {MARKETS[current].name} · {MARKETS[current].currency} ▾
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-64 bg-white p-3 text-sm shadow-sm">
        <p className="mb-2 text-xs text-taupe">{note}</p>
        {ENABLED_MARKETS.map((c) => MARKETS[c]).map((m) => (
          <form key={m.code} action={setMarket}>
            <input type="hidden" name="market" value={m.code} />
            <button className={`block w-full py-1.5 text-left ${m.code === current ? "font-medium" : ""}`}>
              {m.name} ({m.symbol} {m.currency})
            </button>
          </form>
        ))}
      </div>
    </details>
  );
}