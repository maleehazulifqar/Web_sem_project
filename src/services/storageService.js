import { env } from '../config/env'
import { ApiError } from '../lib/http'
import { getAccessToken } from './authService'

const BUCKET = 'menu-images'
const MAX_BYTES = 2 * 1024 * 1024
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

/** Uploads a menu photo to Supabase Storage (admin only) and returns its public URL. */
export async function uploadMenuImage(file) {
  if (!TYPES[file.type]) throw new ApiError('Upload a JPG, PNG or WebP image.')
  if (file.size > MAX_BYTES) throw new ApiError('Image must be 2 MB or smaller.')

  const path = `${crypto.randomUUID()}.${TYPES[file.type]}`
  const token = await getAccessToken()
  const res = await fetch(`${env.supabaseUrl}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: {
      apikey: env.supabaseKey,
      Authorization: `Bearer ${token ?? env.supabaseKey}`,
      'Content-Type': file.type,
      'Cache-Control': '3600',
    },
    body: file,
  })
  if (!res.ok) {
    const detail = await res.text()
    throw new ApiError(`Image upload failed. ${detail || `(status ${res.status})`}`, res.status)
  }
  return `${env.supabaseUrl}/storage/v1/object/public/${BUCKET}/${path}`
}
