import Link from "next/link";
import { signIn, signUp } from "../actions/auth";

export const metadata = { title: "Sign in" };

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string; next?: string; mode?: string }>;
}) {
  const sp = await searchParams;
  const signup = sp.mode === "signup";
  const next = sp.next ? `&next=${encodeURIComponent(sp.next)}` : "";

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      {sp.error && <p className="mb-4 bg-white p-3 text-sm text-red-700">{sp.error}</p>}
      {sp.message && <p className="mb-4 bg-white p-3 text-sm">{sp.message}</p>}

      {signup ? (
        <>
          <h1 className="mb-4 text-3xl">Create account</h1>
          <form action={signUp} className="space-y-3">
            <div><label className="label" htmlFor="n2">Full name</label><input id="n2" name="fullName" required className="input" autoComplete="name" /></div>
            <div><label className="label" htmlFor="e2">Email</label><input id="e2" name="email" type="email" required className="input" autoComplete="email" /></div>
            <div><label className="label" htmlFor="p2">Password (min 8 characters)</label><input id="p2" name="password" type="password" minLength={8} required className="input" autoComplete="new-password" /></div>
            <button className="btn w-full">Create account</button>
          </form>
          <p className="mt-6 text-center text-sm">
            Already have an account? <Link href={`/login?${next.replace(/^&/, "")}`} className="underline">Sign in</Link>
          </p>
        </>
      ) : (
        <>
          <h1 className="mb-4 text-3xl">Sign in</h1>
          <form action={signIn} className="space-y-3">
            <input type="hidden" name="next" value={sp.next ?? "/account"} />
            <div><label className="label" htmlFor="e1">Email</label><input id="e1" name="email" type="email" required className="input" autoComplete="email" /></div>
            <div><label className="label" htmlFor="p1">Password</label><input id="p1" name="password" type="password" required className="input" autoComplete="current-password" /></div>
            <button className="btn w-full">Sign in</button>
            <Link href="/forgot-password" className="block text-sm underline">Forgot password?</Link>
          </form>
          <p className="mt-6 text-center text-sm">
            New to NIASEA? <Link href={`/login?mode=signup${next}`} className="underline">Create an account</Link>
          </p>
        </>
      )}
    </div>
  );
}