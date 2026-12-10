"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/payments/providers";
import { allow } from "@/lib/rateLimit";

const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";

function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? "/account");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/account";
}

export async function signIn(formData: FormData) {
  if (!(await allow("signin-ip", 10, 600)) || !(await allow("signin-email", 8, 600, String(formData.get("email") ?? "")))) {
    redirect(`/login?error=${encodeURIComponent(TOO_MANY)}`);
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  redirect(safeNext(formData.get("next")));
}

export async function signUp(formData: FormData) {
  if (!(await allow("signup-ip", 5, 3600))) redirect(`/login?mode=signup&error=${encodeURIComponent(TOO_MANY)}`);
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
    options: {
      data: { full_name: String(formData.get("fullName") ?? "") },
      emailRedirectTo: `${siteUrl()}/auth/callback`,
    },
  });
  if (error) redirect(`/login?mode=signup&error=${encodeURIComponent(error.message)}`);
  redirect("/login?message=Check+your+email+to+confirm+your+account");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordReset(formData: FormData) {
  if (!(await allow("reset-ip", 5, 3600)) || !(await allow("reset-email", 3, 3600, String(formData.get("email") ?? "")))) {
    redirect(`/forgot-password?message=${encodeURIComponent(TOO_MANY)}`);
  }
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