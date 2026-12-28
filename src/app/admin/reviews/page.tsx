import { createAdminClient } from "@/lib/supabase/admin";
import { moderateReview } from "../reviewActions";

export const dynamic = "force-dynamic";

export default async function AdminReviews({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = ["pending", "approved", "rejected"].includes(sp.status ?? "") ? sp.status! : "pending";
  const admin = createAdminClient();
  const { data } = await admin.from("reviews").select("id,author_name,rating,title,body,photo_urls,status,created_at,products(name)").eq("status", status).order("created_at", { ascending: false }).limit(200);

  return (
    <div>
      <h1 className="mb-2 text-4xl">Reviews</h1>
      <p className="mb-4 text-sm text-taupe">Only customers who paid for a product can review it. A review shows on the site only after you approve it.</p>
      <div className="mb-4 flex gap-2 text-sm">
        {["pending", "approved", "rejected"].map((s) => <a key={s} href={`/admin/reviews?status=${s}`} className={`border px-3 py-1.5 capitalize ${status === s ? "border-charcoal bg-charcoal text-white" : "border-taupe"}`}>{s}</a>)}
      </div>
      <div className="space-y-3">
        {(data ?? []).map((r: any) => (
          <form key={r.id} action={moderateReview} className="bg-white p-4 text-sm">
            <input type="hidden" name="id" value={r.id} />
            <div className="flex flex-wrap justify-between gap-2"><span className="font-medium">{r.products?.name}</span><span>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span></div>
            {r.title && <div className="mt-1 font-medium">{r.title}</div>}
            <p className="mt-1 whitespace-pre-line">{r.body}</p>
            {(r.photo_urls ?? []).length > 0 && (
              <div className="mt-2 flex gap-2">
                {r.photo_urls.map((u: string, i: number) => (
                  <a key={i} href={u} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u + "?tr=w-240"} alt="Review photo" className="h-24 w-24 object-cover" />
                  </a>
                ))}
              </div>
            )}
            <div className="mt-1 text-xs text-taupe">{r.author_name} · {new Date(r.created_at).toLocaleString()}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.status !== "approved" && <button name="decision" value="approve" className="btn">Approve</button>}
              {r.status !== "rejected" && <button name="decision" value="reject" className="btn btn-outline">Reject</button>}
              <button name="decision" value="delete" className="btn btn-outline">Delete</button>
            </div>
          </form>
        ))}
        {!data?.length && <p className="text-taupe">No {status} reviews.</p>}
      </div>
    </div>
  );
}