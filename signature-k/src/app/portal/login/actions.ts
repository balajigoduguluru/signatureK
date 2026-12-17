"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  ACCESS_COOKIE_NAME,
  ACCESS_TOKEN_TTL_SECONDS,
  getSessionCookieOptions,
  issueSessionPair,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_TTL_SECONDS,
} from "@/lib/auth/session";
import { logger } from "@/lib/observability/logger";
import { createClient } from "@/lib/supabase/server";

export async function loginAction(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string") {
    return { error: "Please enter both your email and password." };
  }

  const supabase = await createClient();

  const { error, data } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    logger.warn({ event: "auth.portal_login_failed" }, "Invalid portal login attempt");
    return { error: "Invalid email or password." };
  }

  const userId = data.user?.id;
  if (!userId) {
    return { error: "Authentication succeeded but no user session found." };
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role, email")
    .eq("id", userId)
    .single();

  const role = profile?.role ?? "client";
  const sessionPair = await issueSessionPair({
    userId,
    role,
    email: profile?.email ?? data.user.email ?? email,
  });

  const cookieStore = await cookies();
  cookieStore.set(
    ACCESS_COOKIE_NAME,
    sessionPair.accessToken,
    getSessionCookieOptions(ACCESS_TOKEN_TTL_SECONDS)
  );
  cookieStore.set(
    REFRESH_COOKIE_NAME,
    sessionPair.refreshToken,
    getSessionCookieOptions(REFRESH_TOKEN_TTL_SECONDS)
  );

  if (role === "admin" || role === "superadmin") {
    redirect("/admin");
  }

  redirect("/portal");
}
