// Client-side checks for friendlier messages; Supabase enforces the real rules server-side.
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
export const isPassword = (value: string) => value.length >= 8; // matches auth.minimum_password_length
export const isCode = (value: string) => /^\d{6}$/.test(value);
