"use server";

import { redirect } from "next/navigation";
import { authenticate } from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Enter your email address and password." };

  const result = await authenticate(email, password);
  if (result.error) return { error: result.error };

  redirect(result.user!.role === "client" ? "/portal" : "/app");
}
