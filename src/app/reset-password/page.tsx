import { updatePassword } from "../actions/auth";

export const metadata = { title: "Choose a new password" };

export default async function Reset({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="mb-4 text-3xl">Choose a new password</h1>
      {sp.error && <p className="mb-4 bg-white p-3 text-sm text-red-700">{sp.error}</p>}
      <form action={updatePassword} className="space-y-3">
        <label className="label" htmlFor="password">New password</label>
        <input id="password" name="password" type="password" minLength={8} required className="input" />
        <button className="btn w-full">Update password</button>
      </form>
    </div>
  );
}
