import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function Messages() {
  const { data } = await createAdminClient().from("contact_messages").select("*").order("created_at", { ascending: false }).limit(100);
  return (
    <div>
      <h1 className="mb-4 text-4xl">Messages</h1>
      <div className="space-y-3">
        {data?.map((m) => (
          <div key={m.id} className="bg-white p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-medium">{m.name} · <a className="underline" href={`mailto:${m.email}`}>{m.email}</a></span>
              <span className="text-taupe">{new Date(m.created_at).toLocaleString()}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap">{m.message}</p>
          </div>
        ))}
        {!data?.length && <p className="text-taupe">No messages yet.</p>}
      </div>
    </div>
  );
}