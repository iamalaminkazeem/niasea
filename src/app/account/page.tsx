import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import type { MarketCode } from "@/lib/markets";
import { signOut } from "../actions/auth";
import { requestReturn } from "../actions/misc";

export const metadata = { title: "Account", robots: { index: false } };
export const dynamic = "force-dynamic";

async function saveProfile(formData: FormData) {
  "use server";
  const user = await getUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  await supabase.from("profiles").update({ full_name: String(formData.get("fullName") ?? ""), phone: String(formData.get("phone") ?? "") }).eq("id", user.id);
  redirect("/account");
}

async function addAddress(formData: FormData) {
  "use server";
  const user = await getUser();
  if (!user) redirect("/login");
  const supabase = await createClient();
  const country = String(formData.get("country"));
  if (!["NG", "US", "GB"].includes(country)) return;
  await supabase.from("addresses").insert({
    user_id: user.id, full_name: String(formData.get("fullName")), phone: String(formData.get("phone") ?? ""),
    line1: String(formData.get("line1")), city: String(formData.get("city")), region: String(formData.get("region") ?? ""),
    postal_code: String(formData.get("postalCode") ?? ""), country_code: country,
  });
  redirect("/account");
}

export default async function Account() {
  const user = await getUser();
  if (!user) redirect("/login?next=/account");
  const supabase = await createClient();
  const [{ data: profile }, { data: orders }, { data: addresses }, { data: wishlist }] = await Promise.all([
    supabase.from("profiles").select("full_name,phone,role").eq("id", user.id).single(),
    supabase.from("orders").select("id,order_number,status,total_minor,market_code,created_at").order("created_at", { ascending: false }),
    supabase.from("addresses").select("*"),
    supabase.from("wishlists").select("product:products(name,slug)").eq("user_id", user.id),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-12 px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl">Account</h1>
        <div className="flex gap-3">
          {(profile?.role === "admin" || profile?.role === "staff") && <Link href="/admin" className="btn btn-outline">Admin</Link>}
          <form action={signOut}><button className="btn">Sign out</button></form>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-2xl">Profile</h2>
        <form action={saveProfile} className="grid gap-3 md:grid-cols-3">
          <input name="fullName" defaultValue={profile?.full_name ?? ""} placeholder="Full name" className="input" />
          <input name="phone" defaultValue={profile?.phone ?? ""} placeholder="Phone" className="input" />
          <button className="btn">Save</button>
        </form>
        <p className="mt-1 text-xs text-taupe">{user.email}</p>
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-2xl">Orders</h2>
          <Link href="/account/orders" className="text-sm underline">View all orders</Link>
        </div>
        {!orders?.length && <p className="text-sm text-taupe">No orders yet.</p>}
        <ul className="divide-y divide-taupe/30 bg-white text-sm">
          {orders?.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <Link href={`/order/${o.order_number}`} className="underline">{o.order_number}</Link>
              <span>{o.status.replace(/_/g, " ")}</span>
              <span>{formatMoney(o.total_minor, o.market_code as MarketCode)}</span>
              {["delivered", "shipped"].includes(o.status) && (
                <form action={requestReturn} className="flex gap-2">
                  <input type="hidden" name="orderId" value={o.id} />
                  <input name="reason" placeholder="Reason for return" className="input w-56" required minLength={5} />
                  <button className="btn btn-outline">Request return</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-2xl">Saved addresses</h2>
        <ul className="mb-4 space-y-2 text-sm">
          {addresses?.map((a: any) => <li key={a.id} className="bg-white p-3">{a.full_name}, {a.line1}, {a.city}, {a.country_code}</li>)}
        </ul>
        <form action={addAddress} className="grid gap-3 md:grid-cols-3">
          <input name="fullName" placeholder="Full name" required className="input" />
          <input name="phone" placeholder="Phone" className="input" />
          <input name="line1" placeholder="Address" required className="input" />
          <input name="city" placeholder="City" required className="input" />
          <input name="region" placeholder="State / county" className="input" />
          <input name="postalCode" placeholder="Postal code" className="input" />
          <select name="country" className="input"><option value="NG">Nigeria</option><option value="US">United States</option><option value="GB">United Kingdom</option></select>
          <button className="btn">Add address</button>
        </form>
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-2xl">Wishlist</h2>
          <Link href="/wishlist" className="text-sm underline">View wishlist</Link>
        </div>
        {!wishlist?.length && <p className="text-sm text-taupe">Nothing saved yet.</p>}
        <ul className="space-y-1 text-sm">
          {wishlist?.map((w: any) => w.product && <li key={w.product.slug}><Link className="underline" href={`/product/${w.product.slug}`}>{w.product.name}</Link></li>)}
        </ul>
      </section>
    </div>
  );
}