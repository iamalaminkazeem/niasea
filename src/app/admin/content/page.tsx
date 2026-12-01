import { createAdminClient } from "@/lib/supabase/admin";
import { toMajor } from "@/lib/money";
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
        <legend className="font-serif text-2xl">Flat shipping fee per market</legend>
        {(["NG", "US", "GB"] as const).map((m) => <div key={m}><label className="label">{m}</label><input name={`ship_${m}`} defaultValue={toMajor(ship?.[m]?.flat_minor ?? 0)} className="input" /></div>)}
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