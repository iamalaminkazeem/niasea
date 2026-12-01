import { createAdminClient } from "@/lib/supabase/admin";
import { saveSupplier } from "../actions";

export const dynamic = "force-dynamic";

export default async function Suppliers() {
  const { data } = await createAdminClient().from("suppliers").select("*").order("name");
  return (
    <div className="space-y-8">
      <h1 className="text-4xl">Suppliers</h1>
      <form action={saveSupplier} className="grid gap-3 bg-white p-4 md:grid-cols-3">
        <h2 className="font-serif text-2xl md:col-span-3">Add supplier</h2>
        {[["name", "Supplier name"], ["country", "Country"], ["contact_name", "Contact name"], ["email", "Email"], ["phone", "Phone"], ["website", "Website"], ["platform", "Supplier platform"], ["moq", "MOQ"], ["warehouse_location", "Warehouse location"], ["delivery_estimate", "Delivery estimates"]].map(([n, l]) => (
          <div key={n}><label className="label">{l}</label><input name={n} required={n === "name"} className="input" /></div>
        ))}
        <div><label className="label">Verification</label><select name="verification_status" className="input"><option>unverified</option><option>pending</option><option>verified</option><option>rejected</option></select></div>
        <div className="text-sm"><div className="label">Can ship to</div>{["NG", "US", "GB"].map((m) => <label key={m} className="mr-3"><input type="checkbox" name={`ship_${m}`} /> {m}</label>)}
          <label className="mt-2 block"><input type="checkbox" name="dropshipping" /> Dropshipping available</label></div>
        <div className="md:col-span-3"><label className="label">Returns policy</label><input name="returns_policy" className="input" /></div>
        <div className="md:col-span-3"><label className="label">Notes (private)</label><textarea name="notes" rows={2} className="input" /></div>
        <button className="btn md:col-span-3">Save supplier</button>
      </form>
      <div className="overflow-x-auto bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-taupe"><tr><th className="p-3">Name</th><th>Country</th><th>Contact</th><th>Ships to</th><th>Dropship</th><th>Status</th></tr></thead>
          <tbody>{data?.map((s) => <tr key={s.id} className="border-t border-taupe/30"><td className="p-3">{s.name}</td><td>{s.country}</td><td>{s.email}</td><td>{s.shipping_destinations?.join(", ") || "none set"}</td><td>{s.dropshipping_available ? "Yes" : "No"}</td><td>{s.verification_status}</td></tr>)}
            {!data?.length && <tr><td className="p-6 text-taupe" colSpan={6}>No suppliers yet.</td></tr>}</tbody>
        </table>
      </div>
    </div>
  );
}
