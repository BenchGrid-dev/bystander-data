/** The rater materials. They are shipped as one encrypted file (public/data.enc) and opened with the access code. */
export interface AItem {
  id: string
  sheet: string
  no: number
  family: string
  today: string
  objective: string
  issue: string
  objectiveZh?: string
  plainZh?: string
  plainEn?: string
  issueZh?: string
}
export interface BItem {
  id: string
  part: number
  prompt: string
  promptZh?: string
  textType: string
  words: number
  excerpt: string
  text: string
}
export interface Bundle {
  materials?: string
  partA: AItem[]
  partB: BItem[]
}

const ITERATIONS = 200_000 // must match the script that packs the data
const MAGIC = 'BYS1'

export const normaliseCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

let cached: Promise<ArrayBuffer> | null = null
const fetchFile = () => {
  cached ??= fetch(`${import.meta.env.BASE_URL}data.enc`).then((r) => {
    if (!r.ok) throw new Error('network')
    return r.arrayBuffer()
  })
  cached.catch(() => {
    cached = null
  })
  return cached
}

/** Rejects with Error('code') when the access code is wrong and Error('network') when the file cannot be loaded. */
export async function openBundle(code: string): Promise<Bundle> {
  const file = new Uint8Array(await fetchFile())
  if (new TextDecoder().decode(file.slice(0, 4)) !== MAGIC) throw new Error('network')
  const salt = file.slice(4, 20)
  const iv = file.slice(20, 32)
  const body = file.slice(32)
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(normaliseCode(code)), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
  let plain: ArrayBuffer
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, body)
  } catch {
    throw new Error('code')
  }
  return JSON.parse(new TextDecoder().decode(plain)) as Bundle
}
