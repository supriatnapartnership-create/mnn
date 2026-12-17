export const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const localMode = process.env.LOCAL_DEMO === "true" && process.env.NODE_ENV === "development" && !process.env.VERCEL;
