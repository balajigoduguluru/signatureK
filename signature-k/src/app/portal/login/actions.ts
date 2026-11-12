"use server";

import { redirect } from "next/navigation";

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
    return { error: "Invalid email or password." };
  }

  const userId = data.user?.id;
  if (!userId) {
    return { error: "Authentication succeeded but no user session found." };
  }

  // Fetch the user's profile to determine their role for redirect
  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", userId)
    .single();

  // Role-based redirect: admin → /admin, client → /portal
  if (profile?.role === "admin") {
    redirect("/admin");
  }

  redirect("/portal");
}
