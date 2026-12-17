// Verifies the daily-playlist engine: stable within a day, different across days, library expandable.
//   npm run check:daily
import { buildDailyPlaylist, baseTracks } from '../src/radio/library.js'

const base = baseTracks()
const fake = (g, n) => Array.from({ length: n }, (_, i) => ({ uid: `x:${g}:${i}`, source: 'audio', src: 'x', title: `${g} ${i}`, artist: `${g}-artist-${i % 9}`, genre: g }))
const pools = Object.fromEntries(['rnb', 'hiphop', 'trap', 'underground', 'hyperpop', 'electronic', 'experimental'].map((g) => [g, fake(g, 60)]))
const days = Array.from({ length: 7 }, (_, i) => `2026-12-${String(10 + i).padStart(2, '0')}`)
let fail = 0
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fail++ }

const a = buildDailyPlaylist({ key: days[0], base, pools }).map((t) => t.uid)
const a2 = buildDailyPlaylist({ key: days[0], base, pools }).map((t) => t.uid)
ok(a.join() === a2.join(), 'same date → identical playlist')
ok(a.length === 16, `daily mix has 16 tracks (got ${a.length})`)
const overlaps = days.slice(1).map((d) => { const b = new Set(buildDailyPlaylist({ key: d, base, pools }).map((t) => t.uid)); return a.filter((u) => b.has(u)).length / a.length })
ok(overlaps.every((o) => o < 0.5), `other days share <50% of tracks with day 1 (${overlaps.map((o) => Math.round(o * 100) + '%').join(', ')})`)
const bo = days.map((d) => buildDailyPlaylist({ key: d, base, pools: {} }).map((t) => t.uid).join())
ok(new Set(bo).size > 1 || base.length < 2, `library-only mode: order differs between days (${new Set(bo).size}/7 distinct)`)
const big = { ...pools, trap: fake('trap', 600) }
ok(buildDailyPlaylist({ key: days[0], base, pools: big }).length === 16, 'growing a pool needs no code change')
process.exit(fail ? 1 : 0)
