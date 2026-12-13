"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { MARKET_COOKIE, isEnabledMarket } from "@/lib/markets";

/** Changing market never touches the cart; prices are re-evaluated for the new market. */
export async function setMarket(formData: FormData) {
  const code = formData.get("market");
  if (!isEnabledMarket(code)) return;
  (await cookies()).set(MARKET_COOKIE, code, {
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  revalidatePath("/", "layout");
}