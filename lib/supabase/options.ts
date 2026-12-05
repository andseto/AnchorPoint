// Both values are public by design (the old site already ships them), so they are safe as defaults.
export const supabaseUrl = process.env.SUPABASE_URL?.trim() || "https://lspfdnnlabmbfrpudztp.supabase.co";
export const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim() || "sb_publishable_Jln6xN6CB-nxuF1hEWK6PA_md9YCfau";

// Sessions are only ever read on the server, so the cookies are hidden from page scripts.
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
