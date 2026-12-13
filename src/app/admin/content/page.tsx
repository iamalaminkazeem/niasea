import { createAdminClient } from "@/lib/supabase/admin";
import { toMajor } from "@/lib/money";
import { NG_STATES, stateKey } from "@/lib/ngStates";
import { saveSiteContent } from "../actions";

export const dynamic = "force-dynamic";

export default async function Content() {
  const { data } = await createAdminClient().from("site_content").select("key,value");
  const v = (k: string): any => data?.find((r) => r.key === k)?.value ?? {};
  const hero = v("hero"), ann = v("announcement"), ship = v("shipping");
  return (
    <form action={saveSiteContent} className="space-y-8">
      <h1 className="text-4xl">Website content and shipping</h1>
      <fieldset className="grid gap-3 bg-white p-4">
        <legend className="font-serif text-2xl">Hero banner</legend>
        <input name="hero_headline" defaultValue={hero.headline ?? "Style Within Reach"} placeholder="Headline" className="input" />
        <input name="hero_message" defaultValue={hero.message ?? ""} placeholder="Supporting message" className="input" />
        <div className="grid gap-3 md:grid-cols-2">
          <input name="hero_button_label" defaultValue={hero.button_label ?? "Shop Now"} className="input" />
          <input name="hero_button_href" defaultValue={hero.button_href ?? "/shop"} className="input" />
        </div>
        <input type="hidden" name="hero_image_existing" value={hero.image ?? ""} />
        <input type="file" name="hero_image" accept="image/jpeg,image/png,image/webp" className="input" />
      </fieldset>
      <fieldset className="grid gap-3 bg-white p-4">
        <legend className="font-serif text-2xl">Announcement bar</legend>
        <input name="announcement_text" defaultValue={ann.text ?? ""} className="input" />
        <label className="text-sm"><input type="checkbox" name="announcement_active" defaultChecked={!!ann.active} /> Show announcement</label>
      </fieldset>
      <fieldset className="grid gap-3 bg-white p-4 md:grid-cols-3">
        <legend className="font-serif text-2xl">Delivery fee per market</legend>
        {(["NG", "US", "GB"] as const).map((m) => (
          <div key={m} className="space-y-2">
            <div>
              <label className="label">{m}: standard fee{m === "NG" ? " (used for any state you do not list below)" : ""}</label>
              <input name={`ship_${m}`} defaultValue={toMajor(ship?.[m]?.flat_minor ?? 0)} className="input" />
            </div>
            <div>
              <label className="label">{m}: free delivery when the order is at least (0 = never free)</label>
              <input name={`free_${m}`} defaultValue={toMajor(ship?.[m]?.free_over_minor ?? 0)} className="input" />
            </div>
          </div>
        ))}
      </fieldset>
      <fieldset className="grid gap-3 bg-white p-4">
        <legend className="font-serif text-2xl">Nigeria: delivery fee by state</legend>
        <p className="text-sm text-taupe">One state per line, written as <code>Lagos | 2000</code>. Only the states you list here can order for delivery. Customers in any other state are not offered delivery (they can still choose pickup). Leave this box empty to deliver to every state at the standard fee above. Use these names: {NG_STATES.join(", ")}.</p>
        <textarea
          name="ng_states"
          rows={10}
          className="input"
          placeholder={"Lagos | 2000\nOgun | 2500\nOyo | 3000"}
          defaultValue={NG_STATES.filter((s) => ship?.NG?.states?.[stateKey(s)] !== undefined).map((s) => `${s} | ${toMajor(ship.NG.states[stateKey(s)])}`).join("\n")}
        />
      </fieldset>
      <fieldset className="grid gap-3 bg-white p-4">
        <legend className="font-serif text-2xl">Product page text</legend>
        <textarea name="shipping_info" rows={3} defaultValue={v("shipping_info").text ?? ""} placeholder="Shipping information" className="input" />
        <textarea name="returns_info" rows={3} defaultValue={v("returns_info").text ?? ""} placeholder="Returns information" className="input" />
      </fieldset>
      <button className="btn">Save</button>
    </form>
  );
}