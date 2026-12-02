import { trackOrder } from "../actions/orders";

export const metadata = { title: "Track my order", robots: { index: false } };

export default async function Track({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-10 md:py-14">
      <h1 className="text-4xl">Track my order</h1>
      <p className="mt-2 text-sm text-taupe">
        Enter your order number and the email you used at checkout. You can find both in your order confirmation email.
      </p>
      <form action={trackOrder} className="mt-6 space-y-4">
        {sp.error && <p className="bg-white p-3 text-sm text-red-700">{sp.error}</p>}
        <div>
          <label className="label" htmlFor="number">Order number</label>
          <input id="number" name="number" required placeholder="NIA-10001" className="input" autoCapitalize="characters" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <button className="btn w-full">Find my order</button>
      </form>
    </div>
  );
}