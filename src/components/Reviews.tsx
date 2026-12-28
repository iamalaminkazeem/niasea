import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ikUrl } from "@/lib/ikurl";
import { submitReview } from "@/app/actions/reviews";

const Stars = ({ n }: { n: number }) => <span aria-label={`${n} out of 5 stars`}>{"★".repeat(n)}<span className="text-taupe/50">{"★".repeat(5 - n)}</span></span>;

export default async function Reviews({ productId, slug, user, notice }: { productId: string; slug: string; user: { id: string } | null; notice?: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("reviews").select("id,author_name,rating,title,body,photo_urls,created_at").eq("product_id", productId).eq("status", "approved").order("created_at", { ascending: false }).limit(50);
  const reviews = data ?? [];
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  let canReview = false, mine: { status: string } | null = null;
  if (user) {
    const admin = createAdminClient();
    const [{ data: bought }, { data: existing }] = await Promise.all([
      admin.from("order_items").select("id,orders!inner(user_id,payment_status)").eq("product_id", productId).eq("orders.user_id", user.id).eq("orders.payment_status", "paid").limit(1),
      admin.from("reviews").select("status").eq("product_id", productId).eq("user_id", user.id).maybeSingle(),
    ]);
    canReview = !!bought?.length;
    mine = existing;
  }

  return (
    <section id="reviews" className="mt-16 max-w-3xl">
      <h2 className="text-3xl">Reviews</h2>
      {reviews.length > 0 ? (
        <p className="mt-1 text-sm"><Stars n={Math.round(avg)} /> <span className="text-taupe">{avg.toFixed(1)} from {reviews.length} review{reviews.length === 1 ? "" : "s"}</span></p>
      ) : <p className="mt-1 text-sm text-taupe">No reviews yet.</p>}

      <ul className="mt-4 space-y-4">
        {reviews.map((r) => (
          <li key={r.id} className="bg-white p-4 text-sm">
            <div className="flex items-center justify-between"><Stars n={r.rating} /><span className="text-xs text-taupe">{new Date(r.created_at).toLocaleDateString()}</span></div>
            {r.title && <div className="mt-1 font-medium">{r.title}</div>}
            <p className="mt-1 whitespace-pre-line">{r.body}</p>
            {(r.photo_urls ?? []).length > 0 && (
              <div className="mt-2 flex gap-2">
                {(r.photo_urls as string[]).map((u, i) => (
                  <a key={i} href={u} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ikUrl(u, 240)} alt={`Photo from ${r.author_name}'s review`} loading="lazy" className="h-24 w-24 object-cover" />
                  </a>
                ))}
              </div>
            )}
            <div className="mt-2 text-xs text-taupe">{r.author_name} · Verified purchase</div>
          </li>
        ))}
      </ul>

      {notice === "ok" && <p className="mt-4 bg-white p-3 text-sm text-green-700">Thank you. Your review will appear once it has been approved.</p>}
      {notice === "invalid" && <p className="mt-4 bg-white p-3 text-sm text-red-700">Please choose a rating and write at least 10 characters.</p>}
      {notice === "notbuyer" && <p className="mt-4 bg-white p-3 text-sm text-red-700">Only customers who bought this product can review it.</p>}
      {notice === "error" && <p className="mt-4 bg-white p-3 text-sm text-red-700">Something went wrong. Please try again.</p>}

      {canReview ? (
        <form action={submitReview} className="mt-6 space-y-3 bg-white p-4 text-sm">
          <div className="font-medium">{mine ? "Update your review" : "Write a review"}{mine?.status === "pending" && " (awaiting approval)"}</div>
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="slug" value={slug} />
          <select name="rating" required defaultValue="" className="input" aria-label="Rating">
            <option value="" disabled>Rating</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}
          </select>
          <input name="title" maxLength={100} placeholder="Title (optional)" className="input" />
          <textarea name="body" required minLength={10} maxLength={2000} rows={4} placeholder="Tell others what you thought" className="input" />
          <div>
            <label className="label" htmlFor="photos">Add photos (optional, up to 2)</label>
            <input id="photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple className="block w-full text-sm" />
          </div>
          <button className="btn">Submit review</button>
        </form>
      ) : (
        <p className="mt-4 text-xs text-taupe">Customers who have bought this product can leave a review.</p>
      )}
    </section>
  );
}