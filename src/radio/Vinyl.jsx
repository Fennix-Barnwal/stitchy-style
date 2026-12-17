import { useId } from 'react'

// Vinyl record: grooves, track gaps, copper label with STITCHY RADIO on an arc. The record body rotates
// (CSS class .vinyl-spin, paused unless .is-playing); the light sheen stays fixed, like a real record.
export default function Vinyl({ className = '' }) {
  const id = 'v' + useId().replace(/:/g, '')
  const grooves = []
  for (let r = 38; r <= 94; r += 2.6) grooves.push(r)
  return (
    <svg className={`vinyl ${className}`} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}b`} cx="50%" cy="50%" r="50%"><stop offset=".35" stopColor="#15171b" /><stop offset=".9" stopColor="#0b0c0e" /><stop offset="1" stopColor="#1d2025" /></radialGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".2" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <path id={`${id}t`} d="M100 100 m-23 0 a23 23 0 1 1 46 0 a23 23 0 1 1 -46 0" />
      </defs>
      <g className="vinyl-spin">
        <circle cx="100" cy="100" r="97" fill={`url(#${id}b)`} />
        {grooves.map((r, i) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity={i % 3 === 0 ? 0.1 : 0.04} strokeWidth=".6" />)}
        {[60, 78].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#000" strokeOpacity=".75" strokeWidth="2" />)}
        <circle cx="100" cy="100" r="97" fill="none" stroke="#2c313a" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="35" fill="#E07A5F" />
        <circle cx="100" cy="100" r="31" fill="none" stroke="#141619" strokeOpacity=".55" strokeWidth="1" strokeDasharray="3 2.4" />
        <text fontSize="9.6" letterSpacing="1.5" fill="#141619" style={{ fontFamily: 'Anton, Impact, sans-serif' }}><textPath href={`#${id}t`} startOffset="0">STITCHY RADIO • SIDE A •</textPath></text>
        <path d="M100 86 L103 97 L114 100 L103 103 L100 114 L97 103 L86 100 L97 97 Z" fill="#141619" />
        <circle cx="100" cy="100" r="3.2" fill="#F2EFE9" stroke="#141619" strokeWidth="1" />
      </g>
      <path d="M100 100 L100 3 A97 97 0 0 1 169 31 Z" fill={`url(#${id}s)`} opacity=".55" />
      <path d="M100 100 L100 197 A97 97 0 0 1 31 169 Z" fill={`url(#${id}s)`} opacity=".4" />
    </svg>
  )
}
