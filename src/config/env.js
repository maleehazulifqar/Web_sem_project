const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/** Human-readable problem with the environment setup, or null when everything is present. */
export const configError = (() => {
  if (!url || !key) {
    return 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Add them to your .env file or to Vercel environment variables, then redeploy.'
  }
  if (!url.startsWith('https://')) return 'VITE_SUPABASE_URL must start with https://'
  return null
})()

export const env = { supabaseUrl: url, supabaseKey: key }
