// STITCHY RADIO — music library + daily playlist engine (pure functions, no React).
//
// Track shape: { uid, source: 'spotify' | 'audio', id?, src?, title, artist, genre, cover?, duration?, license?, link? }
//   source 'spotify' → played through Spotify's official iFrame API (RADIO.tracks)
//   source 'audio'   → played through an HTML5 <audio> element (RADIO.localTracks and provider tracks)
import { RADIO } from '../data.js'

const pad = (n) => String(n).padStart(2, '0')
export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
export function rngFor(seed) {
  let a = hashStr(String(seed))
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function shuffled(arr, rng = Math.random) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** The always-available library: curated Spotify tracks + self-hosted audio files. */
export function baseTracks() {
  const sp = (RADIO.tracks || []).map((t) => ({ uid: `spotify:${t.id}`, source: 'spotify', id: t.id, title: t.title, artist: t.artist, genre: t.genre }))
  const au = (RADIO.localTracks || []).map((t) => ({ uid: `audio:${t.id}`, source: 'audio', src: t.src, title: t.title, artist: t.artist, genre: t.genre, license: t.license }))
  return [...sp, ...au]
}

/**
 * Build one day's playlist. Deterministic for a given `key` (a YYYY-MM-DD string), different on every other day.
 *  base  – always-available tracks; `baseShare` of them are picked when provider pools exist, all of them otherwise
 *  pools – { genreId: Track[] } from providers; genres are interleaved round-robin
 */
export function buildDailyPlaylist({ key, base = [], pools = {}, size = RADIO.dailySize || 16, baseShare = 4 }) {
  const rng = rngFor(`daily:${key}`)
  const ids = Object.keys(pools).filter((g) => pools[g]?.length).sort()
  const seen = new Set()
  const take = (t) => (t && !seen.has(t.uid) && seen.add(t.uid))
  const picked = []
  if (!ids.length) {
    shuffled(base, rng).forEach((t) => take(t) && picked.push(t))
    return spreadArtists(picked, rng)
  }
  shuffled(base, rng).slice(0, baseShare).forEach((t) => take(t) && picked.push(t))
  const lists = shuffled(ids, rng).map((g) => shuffled(pools[g], rngFor(`daily:${key}:${g}`)))
  let guard = 0
  while (picked.length < size && lists.some((l) => l.length) && guard++ < 1000) {
    for (const l of lists) { while (l.length && !take(l[0])) l.shift(); if (l.length && picked.length < size) picked.push(l.shift()) }
  }
  return spreadArtists(shuffled(picked, rng), rng)
}

// Avoid the same artist back to back.
function spreadArtists(list, rng) {
  const out = [...list]
  for (let i = 1; i < out.length; i++) {
    if (out[i].artist !== out[i - 1].artist) continue
    const j = out.findIndex((t, k) => k > i && t.artist !== out[i - 1].artist && (!out[i + 1] || t.artist !== out[i + 1]?.artist))
    if (j > -1) [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/* ---------- providers ---------- */
export const providerClientId = () => (import.meta.env && import.meta.env.VITE_JAMENDO_CLIENT_ID) || ''
export const hasProvider = () => !!providerClientId()

// Jamendo (Creative-Commons catalogue). Each day a different slice (offset) of each genre is requested.
export async function fetchJamendoGenre({ clientId, genre, key, signal }) {
  const offset = Math.floor(rngFor(`offset:${key}:${genre.id}`)() * 150)
  const get = async (off) => {
    const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${encodeURIComponent(clientId)}&format=json&limit=30&offset=${off}&order=popularity_month&audioformat=mp32&include=musicinfo&imagesize=100&fuzzytags=${genre.tags.join('+')}`
    const res = await fetch(url, { signal })
    if (!res.ok) throw new Error(`jamendo ${res.status}`)
    return (await res.json()).results || []
  }
  let rows = await get(offset)
  if (!rows.length && offset) rows = await get(0)
  return rows.filter((r) => r.audio).map((r) => ({
    uid: `jamendo:${r.id}`, source: 'audio', src: r.audio, title: r.name, artist: r.artist_name, genre: genre.label,
    cover: r.image, duration: Number(r.duration) || 0, license: r.license_ccurl, link: r.shareurl,
  }))
}

export async function loadProviderPools(key, signal) {
  const clientId = providerClientId()
  if (!clientId) return {}
  const out = {}
  const res = await Promise.allSettled((RADIO.genres || []).map((g) => fetchJamendoGenre({ clientId, genre: g, key, signal }).then((t) => { out[g.id] = t })))
  return res.some((r) => r.status === 'fulfilled') ? out : {}
}

/* ---------- one-day cache so reloads keep the same mix ---------- */
const CACHE = 'stitchy-radio-daily'
export function readDailyCache(key) {
  try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c && c.key === key && Array.isArray(c.tracks) && c.tracks.length) return c.tracks } catch { /* storage unavailable */ }
  return null
}
export function writeDailyCache(key, tracks) {
  try { localStorage.setItem(CACHE, JSON.stringify({ key, tracks })) } catch { /* storage unavailable */ }
}
