import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function authClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const store = await cookies();
  return createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" },
    cookies: {
      getAll: () => store.getAll(),
      setAll: entries => {
        for (const { name, value, options } of entries) store.set(name, value, options);
      },
    },
  });
}

export async function identity(_request: Request) {
  const client = await authClient();
  if (!client) return null;
  const { data, error } = await client.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub || typeof claims.email !== "string") return null;
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase() === claims.email.trim().toLowerCase();
  return { id: claims.sub, email: claims.email, admin };
}
