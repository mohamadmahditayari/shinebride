import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { NextRequest } from "next/server";

type SupabaseServerEnvironment = {
  url?: string;
  serviceRoleKey?: string;
  anonKey?: string;
  adminEmails?: string;
};

const SERVER_ENV_KEYS = [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_ANON_KEY",
  "ADMIN_EMAILS",
] as const;

export async function getSupabaseServerEnvironment(): Promise<SupabaseServerEnvironment> {
  let runtimeEnv: Record<string, unknown> = {};
  try {
    const cloudflareContext = await getCloudflareContext({ async: true });
    runtimeEnv = cloudflareContext.env as unknown as Record<string, unknown>;
  } catch {
    // Outside a Cloudflare request, use process.env as a local-development fallback.
  }

  const envValues = Object.fromEntries(
    SERVER_ENV_KEYS.map((key) => {
      const runtimeValue = runtimeEnv[key];
      const processValue = process.env[key];
      const value = typeof runtimeValue === "string" && runtimeValue.length > 0
        ? runtimeValue
        : processValue;
      return [key, value];
    })
  ) as Record<(typeof SERVER_ENV_KEYS)[number], string | undefined>;

  return {
    url: envValues.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
    serviceRoleKey: envValues.SUPABASE_SERVICE_ROLE_KEY,
    anonKey:
      envValues.SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON,
    adminEmails: envValues.ADMIN_EMAILS,
  };
}

export async function createSupabaseServiceClient(): Promise<SupabaseClient> {
  const { url, serviceRoleKey } = await getSupabaseServerEnvironment();

  if (!url || !serviceRoleKey) {
    throw new Error("تنظیمات سمت سرور Supabase کامل نیست. متغیرهای SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY را بررسی کنید.");
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function authorizeAdmin(request: NextRequest): Promise<{ email: string } | null> {
  const authorization = request.headers.get("authorization");
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const { url, anonKey, adminEmails } = await getSupabaseServerEnvironment();
  const allowedAdminEmails = (adminEmails || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!accessToken || !url || !anonKey || allowedAdminEmails.length === 0) return null;

  try {
    const authClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await authClient.auth.getUser(accessToken);
    const email = data.user?.email?.trim().toLowerCase();

    if (error || !email || !allowedAdminEmails.includes(email)) return null;
    return { email };
  } catch (error) {
    console.error("Admin token verification failed:", error);
    return null;
  }
}
