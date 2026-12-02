import { env } from '../config/env'
import { ApiError, http } from '../lib/http'
import { getAccessToken, getCurrentUserId } from './authService'

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAX_BYTES = 5 * 1024 * 1024

/*
 * Private files (payment screenshots, cake pictures). They live in private buckets, so nobody
 * can open them by guessing a URL. The owner and the admin get short-lived signed links.
 */
export const mediaService = {
  /** Uploads into the signed-in user's own folder. Returns the storage path to save on the order. */
  async uploadPrivate(bucket, file) {
    if (!TYPES[file.type]) throw new ApiError('Upload a JPG, PNG or WebP picture.')
    if (file.size > MAX_BYTES) throw new ApiError('Each picture must be 5 MB or smaller.')
    const uid = getCurrentUserId()
    if (!uid) throw new ApiError('Please log in again to upload.')
    const path = `${uid}/${crypto.randomUUID()}.${TYPES[file.type]}`
    const token = await getAccessToken()
    const res = await fetch(`${env.supabaseUrl}/storage/v1/object/${bucket}/${path}`, {
      method: 'POST',
      headers: {
        apikey: env.supabaseKey,
        Authorization: `Bearer ${token ?? env.supabaseKey}`,
        'Content-Type': file.type,
      },
      body: file,
    })
    if (!res.ok) throw new ApiError(`Upload failed (status ${res.status}). Please try again.`, res.status)
    return path
  },

  /** A link that works for 10 minutes. Only the owner or the admin can get one (storage policies). */
  async signedUrl(bucket, path) {
    const token = await getAccessToken()
    const d = await http(`/storage/v1/object/sign/${bucket}/${path}`, {
      method: 'POST',
      token,
      body: { expiresIn: 600 },
    })
    return `${env.supabaseUrl}/storage/v1${d.signedURL}`
  },
}
