import { requestPasswordReset } from "../actions/auth";

export const metadata = { title: "Reset password" };

export default async function Forgot({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="mb-4 text-3xl">Reset password</h1>
      {sp.message && <p className="mb-4 bg-white p-3 text-sm">{sp.message}</p>}
      <form action={requestPasswordReset} className="space-y-3">
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required className="input" />
        <button className="btn w-full">Send reset link</button>
      </form>
    </div>
  );
}
