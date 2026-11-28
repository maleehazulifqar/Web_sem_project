/*
 * Encrypts small pieces of client state (session, cart) before they reach localStorage.
 *
 * - AES-GCM 256-bit encryption with a random 12-byte IV for every write.
 * - The key is non-extractable and lives in IndexedDB, so page scripts can use it
 *   but can never read its raw bytes. localStorage only ever holds ciphertext.
 *
 * This is defence in depth. It does not replace server-side security: Supabase
 * Row Level Security and HTTPS are what actually protect the data.
 */
const DB_NAME = 'sugar-cloud-secure'
const STORE = 'keys'
const KEY_ID = 'local-data-key'
const PREFIX = 'sc_enc_'

let keyPromise = null

function withStore(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction(STORE, mode)
      const request = action(tx.objectStore(STORE))
      tx.oncomplete = () => {
        db.close()
        resolve(request.result)
      }
      tx.onerror = tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}

async function loadOrCreateKey() {
  const existing = await withStore('readonly', (store) => store.get(KEY_ID))
  if (existing) return existing
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  await withStore('readwrite', (store) => store.put(key, KEY_ID))
  return key
}

function getKey() {
  keyPromise ??= loadOrCreateKey().catch((err) => {
    keyPromise = null
    throw err
  })
  return keyPromise
}

const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes))
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

export async function secureSet(name, value) {
  try {
    const key = await getKey()
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const plain = new TextEncoder().encode(JSON.stringify(value))
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)
    localStorage.setItem(PREFIX + name, JSON.stringify({ v: 1, iv: toBase64(iv), data: toBase64(new Uint8Array(cipher)) }))
    return true
  } catch (err) {
    console.warn(`[secureStorage] could not save "${name}"`, err)
    return false
  }
}

export async function secureGet(name) {
  try {
    const raw = localStorage.getItem(PREFIX + name)
    if (!raw) return null
    const { iv, data } = JSON.parse(raw)
    const key = await getKey()
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(iv) }, key, fromBase64(data))
    return JSON.parse(new TextDecoder().decode(plain))
  } catch (err) {
    // Corrupt data or a lost key: discard it so the app can start clean.
    console.warn(`[secureStorage] could not read "${name}"`, err)
    secureRemove(name)
    return null
  }
}

export function secureRemove(name) {
  try {
    localStorage.removeItem(PREFIX + name)
  } catch {
    /* storage unavailable: nothing to remove */
  }
}
