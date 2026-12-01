"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/payments/providers";

function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? "/account");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/account";
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  redirect(safeNext(formData.get("next")));
}

export async function signUp(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
    options: {
      data: { full_name: String(formData.get("fullName") ?? "") },
      emailRedirectTo: `${siteUrl()}/auth/callback`,
    },
  });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  redirect("/login?message=Check+your+email+to+confirm+your+account");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordReset(formData: FormData) {
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(String(formData.get("email")), {
    redirectTo: `${siteUrl()}/auth/callback?next=/reset-password`,
  });
  redirect("/forgot-password?message=If+that+email+exists,+a+reset+link+has+been+sent");
}

export async function updatePassword(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: String(formData.get("password")) });
  if (error) redirect(`/reset-password?error=${encodeURIComponent(error.message)}`);
  redirect("/account");
}
