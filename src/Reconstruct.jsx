import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import './reconstruct.css'

/*
 * THE GARMENT RECONSTRUCTION EXPERIENCE
 * A scroll-scrubbed fashion film in SVG + Framer Motion. One progress value (0→1) drives every piece:
 *   0–.12 old cloth · .12–.30 deconstruction · .30–.60 creative chaos (wild, then arranged into a ring)
 *   .60–.82 reconstruction · .82–1 reveal.
 * Reduced motion: no pinned scroll; the person steps through the five scenes with buttons.
 */

const T = [0, 0.12, 0.3, 0.45, 0.6, 0.82, 1]
const SCENES = [
  { n: '01', t: 'OLD CLOTH', d: 'A worn, faded denim jacket that nobody wears any more.', word: 'WORN', at: 0 },
  { n: '02', t: 'DECONSTRUCTION', d: 'Seams let go, patches peel off, threads pull loose.', word: 'RIP', at: 0.2 },
  { n: '03', t: 'CREATIVE CHAOS', d: 'Every scrap becomes material. Nothing is waste.', word: 'CHAOS', at: 0.45 },
  { n: '04', t: 'RECONSTRUCTION', d: 'Pieces find new places. Stitches lock them in.', word: 'STITCH', at: 0.72 },
  { n: '05', t: 'NEW FIT', d: 'A one-off patchwork jacket. Same cloth, new story.', word: 'NEW', at: 1 },
]
const sceneOf = (p) => (p < 0.12 ? 0 : p < 0.3 ? 1 : p < 0.6 ? 2 : p < 0.82 ? 3 : 4)

/* A piece: pts are local to its own centre; a/f are [x, y, rotate, scale] assembled-before / assembled-after. */
const J = [
  { id: 'yoke', pts: '-74,-16 74,-16 68,16 -68,16', a: [400, 222, 0, 1], f: [400, 214, 0, 1.08], fill: ['#6d7a8c', '#2b3a55'] },
  { id: 'bodyL', pts: '-34,-76 34,-76 34,76 -34,76', a: [362, 312, 0, 1], f: [358, 292, 0, 0.92], fill: ['#7b8798', '#5b7fb5'], holes: [[-8, 30, 9, 6]] },
  { id: 'bodyR', pts: '-34,-76 34,-76 34,76 -34,76', a: [438, 312, 0, 1], f: [442, 292, 0, 0.92], fill: ['#6f7c8f', '#1f2c44'] },
  { id: 'hem', pts: '-72,-14 72,-14 72,14 -72,14', a: [400, 402, 0, 1], f: [400, 368, 0, 1], fill: ['#66727f', '#F2EFE9'], holes: [[30, 0, 8, 5]] },
  { id: 'sleeveL', pts: '0,-95 38,-78 -6,95 -44,84', a: [292, 318, 0, 1], f: [296, 300, 6, 0.9], fill: ['#738094', '#3b4c6e'] },
  { id: 'sleeveR', pts: '0,-95 -38,-78 6,95 44,84', a: [508, 318, 0, 1], f: [504, 300, -6, 0.9], fill: ['#6c798c', '#5b7fb5'], holes: [[0, 40, 7, 10]] },
  { id: 'cuffL', pts: '-28,-12 22,-12 16,12 -32,12', a: [270, 418, 0, 1], f: [274, 386, 5, 1], fill: ['#5f6b79', '#E07A5F'] },
  { id: 'cuffR', pts: '-22,-12 28,-12 32,12 -16,12', a: [530, 418, 0, 1], f: [526, 386, -5, 1], fill: ['#5f6b79', '#F2EFE9'] },
  { id: 'collar', pts: '-46,-14 46,-14 30,14 -30,14', a: [400, 196, 0, 1], f: [400, 184, 0, 1.45], fill: ['#66727f', '#E07A5F'], holes: [[-20, 0, 6, 4]] },
  { id: 'pocketL', pts: '-18,-17 18,-17 18,17 -18,17', a: [352, 340, 0, 1], f: [352, 318, -6, 1.1], fill: ['#82909f', '#D9F99D'] },
  { id: 'pocketR', pts: '-18,-17 18,-17 18,17 -18,17', a: [448, 340, 0, 1], f: [448, 322, 6, 1.1], fill: ['#82909f', '#F2EFE9'] },
  // patches: faded where they start, vivid where they land
  { id: 'pA', pts: '-22,-18 22,-18 22,18 -22,18', a: [340, 262, -4, 0.9], f: [372, 262, -8, 1.4], fill: ['#8a8f98', '#E07A5F'], stitch: true },
  { id: 'pB', pts: '0,-24 7,-8 24,-6 11,5 15,22 0,13 -15,22 -11,5 -24,-6 -7,-8', a: [468, 352, 8, 0.8], f: [300, 332, 12, 1.2], fill: ['#8a8f98', '#F2EFE9'] },
  { id: 'pC', pts: '-14,-14 14,-14 14,14 -14,14', a: [412, 262, 0, 0.9], f: [456, 270, 15, 1.1], fill: ['#8a8f98', '#D9F99D'], stitch: true },
  { id: 'pD', pts: '-24,-16 24,-16 24,16 -24,16', a: [384, 424, 3, 0.9], f: [520, 330, -10, 1.2], fill: ['#8a8f98', '#2f4a78'], stitch: true },
]
const SCRAP_COLORS = ['#6d7a8c', '#E07A5F', '#F2EFE9', '#3b4c6e', '#5b7fb5', '#9CA3AF']
const SCRAP_SHAPES = ['-9,-7 9,-9 7,8 -8,9', '0,-10 10,8 -10,8', '-10,-4 8,-9 10,5 -6,9', '-6,-10 7,-6 9,9 -8,6']

const state = (x, y, r, s) => [x, y, r, s]
const golden = 2.399963
function build() {
  const n = J.length
  const pieces = J.map((p, i) => {
    const th = i * golden, rad = 0.55 + ((i * 37) % 10) / 14
    const wild = state(400 + Math.cos(th) * 330 * rad, 300 + Math.sin(th) * 215 * rad, ((i * 67) % 300) - 150, 0.85 + ((i * 13) % 5) / 12)
    const ring = state(400 + Math.cos((i / n) * Math.PI * 2) * 200, 300 + Math.sin((i / n) * Math.PI * 2) * 150, (i / n) * 360 + 90, 0.9)
    const dec = state(p.a[0] + (wild[0] - p.a[0]) * 0.28, p.a[1] + (wild[1] - p.a[1]) * 0.28, p.a[2] + (wild[2] - p.a[2]) * 0.2, p.a[3])
    return { ...p, k: [p.a, p.a, dec, wild, ring, p.f, p.f], fills: [p.fill[0], p.fill[0], p.fill[0], p.fill[1], p.fill[1], p.fill[1], p.fill[1]], wear: true }
  })
  const scraps = Array.from({ length: 18 }, (_, i) => {
    const th = i * golden + 1, home = state(330 + ((i * 53) % 150), 230 + ((i * 41) % 190), (i * 40) % 360, 0)
    const dec = state(home[0] + Math.cos(th) * 70, home[1] + Math.sin(th) * 60, home[2] + 60, 0.7)
    const wild = state(400 + Math.cos(th) * (240 + ((i * 29) % 110)), 300 + Math.sin(th) * (170 + ((i * 17) % 90)), (i * 83) % 360, 0.9 + ((i * 7) % 5) / 10)
    const ring = state(400 + Math.cos((i / 18) * Math.PI * 2) * 100, 300 + Math.sin((i / 18) * Math.PI * 2) * 76, (i / 18) * 720, 0.8)
    const end = state(home[0], home[1], home[2], 0)
    const c = SCRAP_COLORS[i % SCRAP_COLORS.length]
    return { id: `s${i}`, pts: SCRAP_SHAPES[i % 4], k: [home, home, dec, wild, ring, end, end], fills: Array(7).fill(c), wear: false }
  })
  return [...pieces, ...scraps]
}

function Piece({ p, prog }) {
  const x = useTransform(prog, T, p.k.map((k) => k[0]))
  const y = useTransform(prog, T, p.k.map((k) => k[1]))
  const rotate = useTransform(prog, T, p.k.map((k) => k[2]))
  const scale = useTransform(prog, T, p.k.map((k) => k[3]))
  const fill = useTransform(prog, T, p.fills)
  const wear = useTransform(prog, [0, 0.3, 0.5], [1, 0.8, 0])
  return (
    <motion.g style={{ x, y, rotate, scale }}>
      <motion.polygon points={p.pts} style={{ fill }} stroke="#0c0d0f" strokeWidth="2.5" strokeLinejoin="round" />
      <polygon points={p.pts} fill="url(#rc-twill)" />
      {p.wear && <polygon points={p.pts} transform="scale(.84)" fill="none" stroke="#F2EFE9" strokeOpacity=".35" strokeWidth="1.4" strokeDasharray="5 4" />}
      {p.wear && (
        <motion.g style={{ opacity: wear }}>
          <polygon points={p.pts} fill="url(#rc-speck)" />
          {(p.holes || []).map(([cx, cy, rx, ry], i) => <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill="#0c0d0f" opacity=".85" />)}
        </motion.g>
      )}
    </motion.g>
  )
}

const THREADS = [
  ['M330 230 C300 180 250 150 190 120', '#F2EFE9'], ['M470 232 C520 190 580 160 640 130', '#E07A5F'], ['M300 330 C240 360 190 420 150 470', '#9CA3AF'],
  ['M500 330 C560 380 610 430 660 480', '#F2EFE9'], ['M400 410 C390 470 420 520 460 560', '#E07A5F'], ['M360 260 C330 300 280 290 230 250', '#9CA3AF'],
  ['M440 260 C480 300 540 290 590 250', '#F2EFE9'], ['M400 200 C410 140 380 100 340 60', '#E07A5F'],
]
const SEAMS = ['M330 232 H470', 'M400 238 V360', 'M332 220 L300 380', 'M468 220 L500 380', 'M334 366 H466', 'M338 314 H368', 'M432 318 H462']

function Thread({ d, c, i, prog }) {
  const pathLength = useTransform(prog, [0, 0.14, 0.34, 0.6, 0.78, 0.88], [0, 0, 1, 1, 0.3, 0])
  const opacity = useTransform(prog, [0, 0.14, 0.2, 0.7, 0.82], [0, 0, 1, 1, 0])
  const tx = useTransform(prog, [0.12, 0.45, 0.8], [0, (i % 2 ? -1 : 1) * 40, 0])
  return <motion.path d={d} stroke={c} strokeWidth="2.6" strokeLinecap="round" fill="none" style={{ pathLength, opacity, x: tx }} />
}
function Seam({ d, prog }) {
  const opacity = useTransform(prog, [0.64, 0.74, 1], [0, 1, 1])
  const dashoffset = useTransform(prog, [0.64, 0.84], [60, 0])
  return <motion.path d={d} stroke="#D9F99D" strokeWidth="2.4" strokeLinecap="round" fill="none" strokeDasharray="8 7" style={{ opacity, strokeDashoffset: dashoffset }} />
}

export default function Reconstruct() {
  const rm = useReducedMotion()
  const wrap = useRef(null)
  const pieces = useMemo(build, [])
  const manual = useMotionValue(1)
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] })
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 26, mass: 0.4 })
  const prog = rm ? manual : smooth
  const [scene, setScene] = useState(rm ? 4 : 0)
  useMotionValueEvent(prog, 'change', (v) => setScene((s) => { const n = sceneOf(v); return n === s ? s : n }))

  const burstOpacity = useTransform(prog, [0.8, 0.86, 0.95], [0, 1, 0])
  const burstScale = useTransform(prog, [0.8, 0.95], [0.2, 1.5])
  const glow = useTransform(prog, [0.82, 0.9, 1], [0, 0.55, 0.35])
  const finalOpacity = useTransform(prog, [0.88, 0.96], [0, 1])
  const finalY = useTransform(prog, [0.88, 0.96], [24, 0])
  const hint = useTransform(prog, [0, 0.05], [1, 0])
  const bar = useTransform(prog, [0, 1], ['0%', '100%'])
  const cur = SCENES[scene]
  const goTo = (i) => manual.set(i === 4 ? 1 : SCENES[i].at + (i === 0 ? 0 : 0.04))

  const stage = (
    <div className="rc-stage">
      <div className="rc-top">
        <span className="rc-mono">SCENE {cur.n} / 05</span>
        <span className="rc-mono rc-bar"><motion.i style={{ width: bar }} /></span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={cur.word} className="rc-word" aria-hidden="true" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: rm ? 0 : 0.35 }}>{cur.word}</motion.div>
      </AnimatePresence>
      <svg className="rc-svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet" role="img" aria-label="An old denim jacket is torn apart into scraps, thrown into chaos, then stitched into a new patchwork jacket.">
        <defs>
          <pattern id="rc-twill" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#fff" strokeOpacity=".09" strokeWidth="2" /></pattern>
          <pattern id="rc-speck" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="1.3" fill="#fff" opacity=".28" /><circle cx="6.5" cy="7" r=".9" fill="#fff" opacity=".2" /></pattern>
          <radialGradient id="rc-glow"><stop offset="0" stopColor="#D9F99D" stopOpacity=".55" /><stop offset="1" stopColor="#D9F99D" stopOpacity="0" /></radialGradient>
        </defs>
        <motion.circle cx="400" cy="300" r="260" fill="url(#rc-glow)" style={{ opacity: glow }} />
        <motion.g style={{ opacity: burstOpacity, scale: burstScale, transformOrigin: '400px 300px' }}>
          {Array.from({ length: 16 }, (_, i) => <line key={i} x1="400" y1="300" x2={400 + Math.cos((i / 16) * Math.PI * 2) * 340} y2={300 + Math.sin((i / 16) * Math.PI * 2) * 340} stroke={i % 2 ? '#D9F99D' : '#E07A5F'} strokeWidth="3" strokeLinecap="round" />)}
        </motion.g>
        {THREADS.map(([d, c], i) => <Thread key={d} d={d} c={c} i={i} prog={prog} />)}
        {pieces.map((p) => <Piece key={p.id} p={p} prog={prog} />)}
        {SEAMS.map((d) => <Seam key={d} d={d} prog={prog} />)}
      </svg>
      <motion.div className="rc-final" style={{ opacity: finalOpacity, y: finalY }} aria-hidden={scene !== 4}>
        <h3>OLD THREADS. <em>NEW STORIES.</em></h3>
        <div className="rc-cta">
          <a className="btn accent" href="#shop" tabIndex={scene === 4 ? 0 : -1}>SHOP THE REWORKED</a>
          <a className="btn outline" href="#remake" tabIndex={scene === 4 ? 0 : -1}>START A RE-MAKE</a>
        </div>
      </motion.div>
      <div className="rc-cap" aria-live="polite"><b>{cur.t}</b><span>{cur.d}</span></div>
      {rm
        ? <div className="rc-steps" role="group" aria-label="Choose a scene">{SCENES.map((s, i) => <button key={s.n} className={`chip ${scene === i ? 'on' : ''}`} aria-pressed={scene === i} onClick={() => goTo(i)}>{s.n} {s.t}</button>)}</div>
        : <motion.span className="rc-hint rc-mono" style={{ opacity: hint }} aria-hidden="true">SCROLL ↓</motion.span>}
    </div>
  )

  return (
    <section id="reconstruct" className="rc" aria-label="Garment reconstruction">
      <div className="rc-intro pad">
        <p className="label">THE PROCESS</p>
        <h2 className="big sm">OLD CLOTH → <em>NEW FIT</em></h2>
        <p className="lead">Scroll to watch one worn denim jacket get taken apart and rebuilt as something new.</p>
      </div>
      {rm ? <div className="rc-static">{stage}</div> : <div ref={wrap} className="rc-wrap"><div className="rc-sticky">{stage}</div></div>}
    </section>
  )
}
