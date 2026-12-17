import { useCallback, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import './transform-video.css'

/*
 * CINEMATIC GARMENT TRANSFORMATION: real video playback (not scroll-driven).
 * Assets: /public/video (MP4 + WebM, landscape and portrait, plus posters). Both are silent (no audio track),
 * muted, looping and inline. IntersectionObserver only starts/pauses playback when the section is on screen;
 * it never drives animation progress. Reduced-motion visitors get the poster and an explicit play button.
 */
const SRC = {
  land: { mp4: '/video/stitchy-transformation.mp4', webm: '/video/stitchy-transformation.webm', poster: '/video/stitchy-transformation-poster.jpg' },
  port: { mp4: '/video/stitchy-transformation-portrait.mp4', webm: '/video/stitchy-transformation-portrait.webm', poster: '/video/stitchy-transformation-portrait-poster.jpg' },
}
const portraitQuery = '(max-width: 700px)'

export default function TransformVideo() {
  const rm = useReducedMotion()
  const secRef = useRef(null)
  const vidRef = useRef(null)
  const userPaused = useRef(false)
  const visible = useRef(false)
  const [portrait, setPortrait] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(portraitQuery).matches)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const src = portrait ? SRC.port : SRC.land

  useEffect(() => {
    const mq = window.matchMedia?.(portraitQuery)
    if (!mq) return
    const on = (e) => setPortrait(e.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])

  const tryPlay = useCallback(() => {
    const v = vidRef.current
    if (!v) return
    v.muted = true // React does not reliably set the muted attribute; autoplay needs it
    const pr = v.play()
    if (pr && pr.catch) pr.catch(() => setPlaying(false)) // blocked (e.g. low-power mode): the poster + play button stay
  }, [])

  // Start when the section is visible, pause when it is not. Nothing else.
  useEffect(() => {
    const el = secRef.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting
      const v = vidRef.current
      if (!v) return
      if (e.isIntersecting) { if (!userPaused.current && !rm) tryPlay() } else v.pause()
    }, { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [rm, tryPlay, portrait])

  useEffect(() => {
    const on = () => { const v = vidRef.current; if (!v) return; if (document.hidden) v.pause(); else if (visible.current && !userPaused.current && !rm) tryPlay() }
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [rm, tryPlay])

  const toggle = () => {
    const v = vidRef.current
    if (!v) return
    if (v.paused) { userPaused.current = false; setFailed(false); tryPlay() } else { userPaused.current = true; v.pause() }
  }

  return (
    <section id="reconstruct" ref={secRef} className="tv" aria-label="Garment transformation film">
      <div className="tv-intro pad">
        <p className="label">THE PROCESS</p>
        <h2 className="big sm">OLD CLOTH → <em>NEW FIT</em></h2>
        <p className="lead">A worn denim jacket gets torn apart, thrown into chaos and stitched back into something new.</p>
      </div>
      <div className={`tv-frame ${portrait ? 'is-portrait' : ''}`}>
        <video
          key={portrait ? 'p' : 'l'}
          ref={vidRef}
          className="tv-video"
          muted loop playsInline preload={rm ? 'none' : 'metadata'}
          poster={src.poster}
          aria-label="A short film: an old denim jacket is deconstructed into scraps, patches and threads, rearranged, then stitched into a new patchwork jacket, with a BAAM reveal."
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onError={() => { setFailed(true); setPlaying(false) }}
        >
          <source src={src.webm} type="video/webm" />
          <source src={src.mp4} type="video/mp4" onError={() => setFailed(true)} />
        </video>
        {failed && <p className="tv-fail" role="status">The video could not load. Showing the still frame.</p>}
        {!failed && (
          <button type="button" className={`tv-btn ${playing ? 'is-on' : ''}`} onClick={toggle} aria-label={playing ? 'Pause video' : 'Play video'} aria-pressed={playing}>
            <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span><span>{playing ? 'PAUSE' : rm ? 'PLAY FILM' : 'PLAY'}</span>
          </button>
        )}
        <span className="tv-mono tv-tag" aria-hidden="true">MUTED · LOOP</span>
      </div>
      <div className="tv-cta pad">
        <a className="btn accent" href="#shop">SHOP THE UPCYCLED</a>
        <a className="btn outline" href="#remake">START A RE-MAKE</a>
      </div>
      <p className="sr-only">Video description: five scenes. An old denim jacket in a dark studio, deconstruction into scraps and patches, creative chaos as pieces rotate and rearrange, reconstruction as stitches draw the pieces together, then a BAAM reveal of a patchwork streetwear jacket with the line Old Threads. New Stories.</p>
    </section>
  )
}
