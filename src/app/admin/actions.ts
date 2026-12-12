"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { toMinor } from "@/lib/money";
import { NG_STATES, stateKey } from "@/lib/ngStates";
import { uploadToImageKit, deleteFromImageKit } from "@/lib/imagekit";
import { sendOrderStatusEmail } from "@/lib/orderEmails";
import { notifyRestocked } from "@/lib/stockAlerts";

const MARKET_CODES = ["NG", "US", "GB"] as const;
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const str = (f: FormData, k: string) => { const v = String(f.get(k) ?? "").trim(); return v === "" ? null : v; };

/* ------------------------------ Products ------------------------------ */
export async function saveProduct(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  const id = str(formData, "id");
  const name = str(formData, "name");
  const sku = str(formData, "sku");
  if (!name || !sku) redirect(`/admin/products/${id ?? "new"}?error=Name+and+SKU+are+required`);

  const status = String(formData.get("status") ?? "draft");
  if (!["draft", "published", "archived", "scheduled"].includes(status)) redirect("/admin/products?error=Bad+status");

  const row: Record<string, any> = {
    name, sku, slug: slugify(str(formData, "slug") ?? name),
    short_description: str(formData, "short_description"), description: str(formData, "description"),
    category_id: str(formData, "category_id"), gender: str(formData, "gender"), age_group: str(formData, "age_group"),
    brand: str(formData, "brand"),
    tags: (str(formData, "tags") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    weight_grams: formData.get("weight_grams") ? Number(formData.get("weight_grams")) : null,
    shipping_origin: str(formData, "shipping_origin"), shipping_restrictions: str(formData, "shipping_restrictions"),
    processing_days: formData.get("processing_days") ? Number(formData.get("processing_days")) : null,
    preferred_supplier_id: str(formData, "preferred_supplier_id"),
    featured: formData.get("featured") === "on",
    status, scheduled_publish_at: status === "scheduled" ? str(formData, "scheduled_publish_at") : null,
  };
  if (status === "published") row.published_at = new Date().toISOString();

  let productId = id;
  if (id) {
    const { error } = await admin.from("products").update(row).eq("id", id);
    if (error) redirect(`/admin/products/${id}?error=${encodeURIComponent(error.message)}`);
  } else {
    const { data, error } = await admin.from("products").insert(row).select("id").single();
    if (error || !data) redirect(`/admin/products/new?error=${encodeURIComponent(error?.message ?? "Could not save")}`);
    productId = data.id;
  }

  // Market prices (entered manually; no automatic conversion) and per-market availability
  for (const m of MARKET_CODES) {
    const price = toMinor(formData.get(`price_${m}`));
    const compare = toMinor(formData.get(`compare_${m}`));
    const available = formData.get(`avail_${m}`) === "on";
    const existing = await admin.from("market_prices").select("id").eq("product_id", productId!).eq("market_code", m).is("variant_id", null).maybeSingle();
    if (price != null) {
      if (existing.data) await admin.from("market_prices").update({ price_minor: price, compare_at_minor: compare, updated_at: new Date().toISOString() }).eq("id", existing.data.id);
      else await admin.from("market_prices").insert({ product_id: productId, market_code: m, price_minor: price, compare_at_minor: compare });
    }
    await admin.from("market_availability").upsert({ product_id: productId, market_code: m, is_available: available && price != null });
  }

  // Variants: one per line "SKU | size | colour | style | material | stock"
  const lines = (str(formData, "variants") ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const [vsku, size, colour, style, material, stock] = line.split("|").map((s) => s.trim());
    if (!vsku) continue;
    const qty = Math.max(0, parseInt(stock ?? "0", 10) || 0);
    await admin.from("product_variants").upsert(
      { product_id: productId, sku: vsku, size: size || null, colour: colour || null, style: style || null, material: material || null,
        stock_qty: qty, stock_status: qty > 0 ? "in_stock" : "out_of_stock", low_stock_threshold: Number(formData.get("low_stock_threshold") ?? 3) || 3 },
      { onConflict: "sku" },
    );
  }
  if (lines.length) await notifyRestocked(productId!);

  // Images
  const files = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length) {
    const { count } = await admin.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", productId!);
    let order = count ?? 0;
    for (const file of files) {
      try {
        const up = await uploadToImageKit(file);
        await admin.from("product_images").insert({
          product_id: productId, storage_path: `${up.fileId}|${up.filePath}`, display_url: up.url,
          alt_text: str(formData, "alt_text") ?? name, sort_order: order, is_featured: order === 0 && !(count ?? 0),
        });
        order++;
      } catch (e: any) {
        redirect(`/admin/products/${productId}?error=${encodeURIComponent(e.message)}`);
      }
    }
  }
  for (const imgId of formData.getAll("remove_image").map(String)) {
    const { data: img } = await admin.from("product_images").select("storage_path").eq("id", imgId).eq("product_id", productId!).maybeSingle();
    if (img) { await deleteFromImageKit(img.storage_path.split("|")[0]); await admin.from("product_images").delete().eq("id", imgId); }
  }
  const featured = str(formData, "featured_image");
  if (featured) {
    await admin.from("product_images").update({ is_featured: false }).eq("product_id", productId!);
    await admin.from("product_images").update({ is_featured: true }).eq("id", featured).eq("product_id", productId!);
  }

  revalidatePath("/", "layout");
  redirect(`/admin/products/${productId}?saved=1`);
}

export async function setProductStatus(formData: FormData) {
  await requireAdmin();
  const status = String(formData.get("status"));
  if (!["draft", "published", "archived"].includes(status)) return;
  const patch: any = { status };
  if (status === "published") patch.published_at = new Date().toISOString();
  await createAdminClient().from("products").update(patch).eq("id", String(formData.get("id")));
  revalidatePath("/", "layout");
}

export async function duplicateProduct(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: p } = await admin.from("products").select("*").eq("id", String(formData.get("id"))).single();
  if (!p) return;
  const suffix = Math.random().toString(36).slice(2, 6);
  const { id: _i, created_at: _c, updated_at: _u, search: _s, published_at: _p, ...rest } = p as any;
  const { data: copy } = await admin.from("products").insert({ ...rest, name: `${p.name} (copy)`, sku: `${p.sku}-${suffix}`, slug: `${p.slug}-${suffix}`, status: "draft" }).select("id").single();
  if (copy) redirect(`/admin/products/${copy.id}`);
}

/* ------------------------------ Orders ------------------------------ */
export async function updateOrder(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const { data: before } = await admin.from("orders").select("status").eq("id", id).maybeSingle();
  // DB constraint also blocks fulfilment statuses on unpaid orders.
  const { error } = await admin.from("orders").update({
    status, assigned_supplier_id: str(formData, "supplier_id"),
  }).eq("id", id);
  if (error) redirect(`/admin/orders?error=${encodeURIComponent("Cannot move an unpaid order into fulfilment")}`);

  const tracking = str(formData, "tracking_number");
  if (tracking) {
    await admin.from("shipments").insert({
      order_id: id, supplier_id: str(formData, "supplier_id"), carrier: str(formData, "carrier"),
      tracking_number: tracking, tracking_url: str(formData, "tracking_url"),
    });
  }
  if (before && before.status !== status) await sendOrderStatusEmail(id, status); // shipped / out for delivery / delivered only
  revalidatePath("/admin/orders");
}

/* ------------------------------ Suppliers ------------------------------ */
export async function saveSupplier(formData: FormData) {
  await requireAdmin();
  const name = str(formData, "name");
  if (!name) return;
  await createAdminClient().from("suppliers").insert({
    name, country: str(formData, "country"), contact_name: str(formData, "contact_name"), email: str(formData, "email"),
    phone: str(formData, "phone"), website: str(formData, "website"), platform: str(formData, "platform"),
    moq: formData.get("moq") ? Number(formData.get("moq")) : null,
    dropshipping_available: formData.get("dropshipping") === "on",
    warehouse_location: str(formData, "warehouse_location"),
    shipping_destinations: MARKET_CODES.filter((m) => formData.get(`ship_${m}`) === "on"),
    delivery_estimate: str(formData, "delivery_estimate"), returns_policy: str(formData, "returns_policy"),
    verification_status: str(formData, "verification_status") ?? "unverified", notes: str(formData, "notes"),
  });
  revalidatePath("/admin/suppliers");
}

/* ------------------------------ Categories ------------------------------ */
export async function saveCategory(formData: FormData) {
  await requireAdmin();
  const name = str(formData, "name");
  if (!name) return;
  await createAdminClient().from("categories").insert({ name, slug: slugify(str(formData, "slug") ?? name), parent_id: str(formData, "parent_id"), description: str(formData, "description") });
  revalidatePath("/", "layout");
}

/* ------------------------------ Collections ------------------------------ */
export async function saveCollection(formData: FormData) {
  await requireAdmin();
  const title = str(formData, "title");
  if (!title) return;
  let banner: string | null = null;
  const file = formData.get("banner");
  if (file instanceof File && file.size > 0) banner = (await uploadToImageKit(file, "/collections")).url;
  await createAdminClient().from("collections").insert({
    title, slug: slugify(str(formData, "slug") ?? title), description: str(formData, "description"), banner_url: banner,
    is_published: formData.get("is_published") === "on", is_featured: formData.get("is_featured") === "on",
  });
  revalidatePath("/", "layout");
}

export async function addToCollection(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: p } = await admin.from("products").select("id").eq("sku", String(formData.get("sku")).trim()).maybeSingle();
  if (p) await admin.from("collection_products").upsert({ collection_id: String(formData.get("collection_id")), product_id: p.id });
  revalidatePath("/", "layout");
}

/* ------------------------------ Site content ------------------------------ */
export async function saveSiteContent(formData: FormData) {
  await requireAdmin();
  const admin = createAdminClient();
  let image: string | null = str(formData, "hero_image_existing");
  const file = formData.get("hero_image");
  if (file instanceof File && file.size > 0) image = (await uploadToImageKit(file, "/site")).url;

  const rows = [
    { key: "hero", value: { headline: str(formData, "hero_headline"), message: str(formData, "hero_message"), button_label: str(formData, "hero_button_label"), button_href: str(formData, "hero_button_href"), image } },
    { key: "announcement", value: { text: str(formData, "announcement_text"), active: formData.get("announcement_active") === "on" } },
    {
      key: "shipping",
      value: Object.fromEntries(
        MARKET_CODES.map((m) => {
          const cfg: Record<string, unknown> = {
            flat_minor: toMinor(formData.get(`ship_${m}`)) ?? 0,
            free_over_minor: toMinor(formData.get(`free_${m}`)) ?? 0,
          };
          if (m === "NG") {
            // one line per state: "Lagos | 2000"
            const states: Record<string, number> = {};
            for (const line of String(formData.get("ng_states") ?? "").split("\n")) {
              const [name, fee] = line.split("|");
              const minor = toMinor(fee ?? null);
              const key = stateKey(name ?? "");
              if (key && minor !== null && NG_STATES.some((s) => stateKey(s) === key)) states[key] = minor;
            }
            cfg.states = states;
          }
          return [m, cfg];
        }),
      ),
    },
    { key: "shipping_info", value: { text: str(formData, "shipping_info") } },
    { key: "returns_info", value: { text: str(formData, "returns_info") } },
  ];
  await admin.from("site_content").upsert(rows.map((r) => ({ ...r, updated_at: new Date().toISOString() })));
  revalidatePath("/", "layout");
}

/* ------------------------------ Coupons ------------------------------ */
export async function saveCoupon(formData: FormData) {
  await requireAdmin();
  const percent = formData.get("percent_off") ? Number(formData.get("percent_off")) : null;
  const amount = toMinor(formData.get("amount_off"));
  const code = str(formData, "code");
  if (!code || (!percent && !amount)) return;
  const market = str(formData, "market_code");
  const currency = market === "NG" ? "NGN" : market === "US" ? "USD" : market === "GB" ? "GBP" : null;
  await createAdminClient().from("coupons").insert({
    code: code.toUpperCase(), percent_off: percent || null, amount_off_minor: percent ? null : amount,
    currency_code: percent ? null : currency, market_code: market,
  });
  revalidatePath("/admin/promotions");
}