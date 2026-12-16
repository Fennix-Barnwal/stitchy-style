import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RADIO } from './data.js'
import Vinyl from './radio/Vinyl.jsx'
import { baseTracks, buildDailyPlaylist, dateKey, hasProvider, loadProviderPools, readDailyCache, shuffled, writeDailyCache } from './radio/library.js'
import './radio/radio.css'

/*
 * STITCHY RADIO — compact vinyl player.
 *
 * Library + daily mix: src/radio/library.js. A new playlist is built from the visitor's local date
 * (same all day, different every other day) out of the curated Spotify tracks, any self-hosted files
 * (RADIO.localTracks) and, when VITE_JAMENDO_CLIENT_ID is set, genre pools fetched from Jamendo.
 *
 * Two playback engines behind one UI:
 *  - 'audio'   : an HTML5 <audio> element (real volume, seek, progress)
 *  - 'spotify' : Spotify's official iFrame API (audio only; volume is the device's)
 * Nothing plays, and no audio/Spotify request is made, until the visitor presses play / next / a track.
 */

const API_SRC = 'https://open.spotify.com/embed/iframe-api/v1'
const SESSION_KEY = 'stitchy-radio-queue'
const VOL_KEY = 'stitchy-radio-vol'

let apiPromise = null
function loadSpotifyApi() {
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve, reject) => {
    if (window.SpotifyIframeApi) return resolve(window.SpotifyIframeApi)
    const timer = setTimeout(() => { apiPromise = null; reject(new Error('timeout')) }, 12000)
    window.onSpotifyIframeApiReady = (api) => { clearTimeout(timer); window.SpotifyIframeApi = api; resolve(api) }
    const s = document.createElement('script')
    s.src = API_SRC
    s.async = true
    s.onerror = () => { clearTimeout(timer); apiPromise = null; reject(new Error('blocked')) }
    document.body.appendChild(s)
  })
  return apiPromise
}

const Icon = {
  prev: <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 5v14M19 5v14l-11-7z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>,
  next: <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M18 5v14M5 5v14l11-7z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>,
  play: <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>,
  pause: <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5v14M17 5v14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>,
  shuffle: <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h3c5 0 6 10 11 10h4M3 17h3c1.8 0 3-1.2 4-2.6M14 9.6C15 8.2 16 7 17 7h4M18 4l3 3-3 3M18 14l3 3-3 3" /></svg>,
}
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const prettyDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase() }

export default function Radio() {
  const key = useMemo(() => dateKey(), [])
  const base = useMemo(baseTracks, [])
  const [lib, setLib] = useState(() => {
    const cached = readDailyCache(key) || []
    return Object.fromEntries([...base, ...cached].map((t) => [t.uid, t]))
  })
  const [queue, setQueue] = useState(() => {
    const cached = readDailyCache(key)
    const daily = cached || buildDailyPlaylist({ key, base, pools: {} })
    const uids = daily.map((t) => t.uid)
    try {
      const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null')
      if (s && s.key === key && Array.isArray(s.order) && s.order.length && s.order.every((u) => uids.includes(u)) && s.pos >= 0 && s.pos < s.order.length) return s
    } catch { /* storage unavailable */ }
    return { key, order: uids, pos: 0, shuffled: false, daily: uids }
  })
  const [expanded, setExpanded] = useState(false)
  const [embedWanted, setEmbedWanted] = useState(false)
  const [status, setStatus] = useState('idle') // spotify: idle | loading | ready | error
  const [notice, setNotice] = useState('')
  const [playing, setPlaying] = useState(false)
  const [prog, setProg] = useState({ pos: 0, dur: 0 })
  const [vol, setVol] = useState(() => { try { const v = parseFloat(localStorage.getItem(VOL_KEY)); return v >= 0 && v <= 1 ? v : 0.7 } catch { return 0.7 } })

  const hostRef = useRef(null)
  const ctrlRef = useRef(null)
  const audioRef = useRef(null)
  const loadedRef = useRef(null) // spotify id loaded in the embed
  const wantPlayRef = useRef(false)
  const lastPosRef = useRef(0)
  const endedRef = useRef(false)
  const errRunRef = useRef(0)
  const stepRef = useRef(null)
  const trackRef = useRef(null)

  const track = lib[queue.order[queue.pos]]
  trackRef.current = track
  const many = queue.order.length > 1

  useEffect(() => { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(queue)) } catch { /* storage unavailable */ } }, [queue])
  useEffect(() => { try { localStorage.setItem(VOL_KEY, String(vol)) } catch { /* storage unavailable */ } if (audioRef.current) audioRef.current.volume = vol }, [vol])

  // ----- daily mix from providers (a small JSON request; no audio is fetched) -----
  useEffect(() => {
    if (!hasProvider() || readDailyCache(key)) return
    const ac = new AbortController()
    const run = async () => {
      const pools = await loadProviderPools(key, ac.signal).catch(() => ({}))
      const daily = buildDailyPlaylist({ key, base, pools })
      if (!Object.keys(pools).length || ac.signal.aborted) return
      writeDailyCache(key, daily)
      setLib((l) => ({ ...l, ...Object.fromEntries(daily.map((t) => [t.uid, t])) }))
      const uids = daily.map((t) => t.uid)
      setQueue((q) => {
        if (q.shuffled && q.pos > 0) return q
        const cur = q.order[q.pos]
        return wantPlayRef.current ? { key, order: [cur, ...uids.filter((u) => u !== cur)], pos: 0, shuffled: false, daily: uids } : { key, order: uids, pos: 0, shuffled: false, daily: uids }
      })
    }
    const id = 'requestIdleCallback' in window ? window.requestIdleCallback(run) : setTimeout(run, 800)
    return () => { ac.abort(); 'cancelIdleCallback' in window ? window.cancelIdleCallback(id) : clearTimeout(id) }
  }, [key, base])

  // ----- queue moves -----
  const step = useCallback((dir) => {
    wantPlayRef.current = true
    setEmbedWanted(true)
    setQueue((q) => {
      if (dir > 0) {
        if (q.pos + 1 < q.order.length) return { ...q, pos: q.pos + 1 }
        const cur = q.order[q.pos]
        let order = shuffled(q.order)
        if (order.length > 1 && order[0] === cur) [order[0], order[1]] = [order[1], order[0]]
        return { ...q, order, pos: 0, shuffled: true }
      }
      return { ...q, pos: q.pos > 0 ? q.pos - 1 : q.order.length - 1 }
    })
  }, [])
  stepRef.current = step
  const jump = (pos) => { wantPlayRef.current = true; setEmbedWanted(true); setQueue((q) => ({ ...q, pos })) }
  const reshuffle = () => setQueue((q) => { const cur = q.order[q.pos]; return { ...q, order: [cur, ...shuffled(q.order.filter((u) => u !== cur))], pos: 0, shuffled: true } })
  const dailyOrder = () => setQueue((q) => { const cur = q.order[q.pos]; const order = q.daily.includes(cur) ? q.daily : [cur, ...q.daily]; return { ...q, order, pos: order.indexOf(cur), shuffled: false } })

  // ----- HTML5 audio engine -----
  const ensureAudio = () => {
    if (audioRef.current) return audioRef.current
    const a = new Audio()
    a.preload = 'none'
    a.volume = vol
    a.addEventListener('timeupdate', () => setProg({ pos: a.currentTime, dur: a.duration || trackRef.current?.duration || 0 }))
    a.addEventListener('loadedmetadata', () => setProg((p) => ({ ...p, dur: a.duration || p.dur })))
    a.addEventListener('playing', () => { errRunRef.current = 0; setNotice(''); setPlaying(true) })
    a.addEventListener('pause', () => setPlaying(false))
    a.addEventListener('ended', () => { setPlaying(false); stepRef.current(1) })
    a.addEventListener('error', () => {
      if (!a.dataset.uid) return
      setPlaying(false)
      if (wantPlayRef.current && errRunRef.current < 3) { errRunRef.current++; setNotice('That track is unavailable, skipping…'); setTimeout(() => stepRef.current(1), 900) }
      else setNotice('This track could not be played.')
    })
    audioRef.current = a
    return a
  }
  const playAudio = (t) => {
    const a = ensureAudio()
    if (a.dataset.uid !== t.uid) { a.dataset.uid = t.uid; a.src = t.src }
    a.play().catch(() => setNotice('Playback was blocked. Press play again.'))
  }

  // ----- Spotify engine -----
  useEffect(() => {
    if (!embedWanted || ctrlRef.current || !hostRef.current || track?.source !== 'spotify') return
    let cancelled = false
    setStatus('loading')
    loadSpotifyApi().then((api) => {
      if (cancelled || !hostRef.current || ctrlRef.current) return
      const el = document.createElement('div')
      hostRef.current.appendChild(el)
      loadedRef.current = trackRef.current.id
      api.createController(el, { uri: `spotify:track:${trackRef.current.id}`, width: '100%', height: 80, theme: 0 }, (ctrl) => {
        if (cancelled) return
        ctrlRef.current = ctrl
        ctrl.addListener('ready', () => { setStatus('ready'); if (wantPlayRef.current) ctrl.play() })
        ctrl.addListener('playback_update', (e) => {
          if (trackRef.current?.source !== 'spotify') return
          const { isPaused, isBuffering, position = 0, duration = 0 } = e.data || {}
          setPlaying(!isPaused || !!isBuffering)
          setProg({ pos: position / 1000, dur: duration / 1000 })
          if (!isPaused && position > 0) wantPlayRef.current = true
          if (isPaused && position === 0 && lastPosRef.current > 0 && duration > 0 && lastPosRef.current >= duration - 2500 && !endedRef.current) {
            endedRef.current = true
            if (wantPlayRef.current) stepRef.current(1)
          }
          lastPosRef.current = position
        })
        setStatus('ready')
      })
    }).catch(() => { if (!cancelled) setStatus('error') })
    return () => { cancelled = true }
  }, [embedWanted, track?.source]) // eslint-disable-line react-hooks/exhaustive-deps

  // ----- react to the current track changing -----
  const uid = track?.uid
  useEffect(() => {
    const t = trackRef.current
    if (!t) return
    setProg({ pos: 0, dur: t.duration || 0 })
    setNotice('')
    endedRef.current = false
    lastPosRef.current = 0
    if (t.source === 'audio') {
      try { ctrlRef.current?.pause() } catch { /* embed not ready */ }
      const a = ensureAudio()
      if (a.dataset.uid !== t.uid) { a.pause(); a.dataset.uid = t.uid; a.src = t.src }
      if (wantPlayRef.current) playAudio(t)
    } else {
      audioRef.current?.pause()
      const ctrl = ctrlRef.current
      if (ctrl && loadedRef.current !== t.id) {
        loadedRef.current = t.id
        try { ctrl.loadUri(`spotify:track:${t.id}`); if (wantPlayRef.current) ctrl.play() } catch { setStatus('error') }
      }
    }
  }, [uid]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    if (!track) return
    if (track.source === 'audio') {
      const a = ensureAudio()
      if (a.paused) { wantPlayRef.current = true; playAudio(track) } else { wantPlayRef.current = false; a.pause() }
      return
    }
    const ctrl = ctrlRef.current
    if (!ctrl) { wantPlayRef.current = true; setEmbedWanted(true); return }
    wantPlayRef.current = !playing
    try { ctrl.togglePlay() } catch { setStatus('error') }
  }
  const seek = (v) => {
    setProg((p) => ({ ...p, pos: v }))
    if (track?.source === 'audio') { if (audioRef.current) audioRef.current.currentTime = v }
    else { try { ctrlRef.current?.seek(v) } catch { /* not ready */ } }
  }
  const expand = () => { setExpanded((v) => !v); setEmbedWanted(true) }

  useEffect(() => () => { audioRef.current?.pause() }, [])

  const isSp = track?.source === 'spotify'
  const err = isSp && status === 'error'
  const busy = isSp && status === 'loading'
  const artistLine = err ? 'SPOTIFY UNAVAILABLE' : busy ? 'LOADING…' : track ? track.artist : 'NO TRACKS ADDED'
  const upcoming = queue.order.slice(queue.pos + 1).map((u, i) => ({ u, i: queue.pos + 1 + i, t: lib[u] })).filter((x) => x.t)
  const href = track?.link || (isSp ? `https://open.spotify.com/track/${track.id}` : RADIO.playlistUrl)

  return (
    <aside className={`radio ${expanded ? 'radio-expanded' : 'radio-collapsed'} ${playing ? 'is-playing' : ''}`} aria-label="Stitchy Radio">
      <div className="radio-bar">
        <div className="radio-mini"><Vinyl /></div>
        <div className="radio-meta" aria-live="polite">
          <span className="radio-kicker">STITCHY RADIO<span className={`eq ${playing ? 'on' : ''}`} aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} style={{ '--i': i }} />)}</span></span>
          <b className="radio-title" title={track ? `${track.title} — ${track.artist}` : undefined}>{track ? track.title : 'NO TRACKS YET'}</b>
          <span className="radio-artist">{artistLine}</span>
        </div>
        <div className="radio-ctrls">
          {many && <button type="button" className="rbtn" onClick={() => step(-1)} aria-label="Previous track" title="Previous">{Icon.prev}</button>}
          <button type="button" className="rbtn rbtn-main" onClick={toggle} disabled={!track || err} aria-label={playing ? 'Pause' : 'Play'} aria-pressed={playing} title={playing ? 'Pause' : 'Play'}>{playing ? Icon.pause : Icon.play}</button>
          {many && <button type="button" className="rbtn" onClick={() => step(1)} aria-label="Next track" title="Next">{Icon.next}</button>}
          <button type="button" className="radio-toggle" onClick={expand} aria-expanded={expanded} aria-label={expanded ? 'Minimise music player' : 'Expand music player'} title={expanded ? 'Minimise player' : 'More controls'}>{expanded ? '−' : '+'}</button>
        </div>
      </div>

      <div className="radio-prog">
        <span>{fmt(prog.pos)}</span>
        <input type="range" min="0" max={Math.max(1, Math.floor(prog.dur))} value={Math.min(Math.floor(prog.pos), Math.max(1, Math.floor(prog.dur)))} onChange={(e) => seek(+e.target.value)} disabled={!track || !prog.dur} aria-label="Playback progress" />
        <span>{prog.dur ? fmt(prog.dur) : '--:--'}</span>
      </div>

      {/* The Spotify embed stays mounted so music keeps playing; it is only shown while expanded on a Spotify track. */}
      <div className={`radio-embed ${expanded && isSp ? 'show' : ''}`} aria-hidden={!(expanded && isSp)}>
        <div ref={hostRef} className="radio-player-wrap" />
      </div>
      {notice && <p className="radio-note warn" role="status">{notice}</p>}

      {expanded && (
        <div className="radio-more">
          <div className="radio-deck">
            <div className="radio-big"><Vinyl /></div>
            <svg className="tonearm" viewBox="0 0 70 120" aria-hidden="true"><circle cx="56" cy="12" r="9" fill="#2C313A" stroke="#9CA3AF" strokeWidth="2" /><circle cx="56" cy="12" r="3" fill="#D9F99D" /><path d="M56 12 L52 92" stroke="#C9CED6" strokeWidth="3.4" strokeLinecap="round" /><path d="M52 92 L40 112 L49 116 L58 96 Z" fill="#E07A5F" stroke="#141619" strokeWidth="1.5" strokeLinejoin="round" /></svg>
          </div>
          <div className="radio-vol">
            <span>VOL</span>
            <input type="range" min="0" max="1" step="0.05" value={vol} onChange={(e) => setVol(+e.target.value)} disabled={isSp} aria-label="Volume" title={isSp ? 'Spotify tracks use your device volume' : 'Volume'} />
          </div>
          {err && <p className="radio-note warn" role="status">Spotify could not load (blocked or offline). You can still <a href={href} target="_blank" rel="noopener noreferrer">open it on Spotify</a>.</p>}
          <div className="radio-row">
            <span>DAILY MIX · {prettyDate(queue.key || key)} · {queue.daily?.length || queue.order.length} TRACKS{track?.genre ? ` · ${track.genre.toUpperCase()}` : ''}</span>
          </div>
          <div className="radio-row">
            <span>UP NEXT</span>
            {many && <span className="radio-actions">
              <button type="button" className={`rbtn wide ${queue.shuffled ? 'on' : ''}`} onClick={reshuffle} aria-pressed={queue.shuffled} title="Shuffle the queue">{Icon.shuffle}<span>SHUFFLE</span></button>
              {queue.shuffled && <button type="button" className="rbtn wide" onClick={dailyOrder} title="Back to today's order"><span>DAILY ORDER</span></button>}
            </span>}
          </div>
          {upcoming.length ? (
            <ol className="radio-list" aria-label="Upcoming tracks">
              {upcoming.map(({ u, i, t }) => (
                <li key={u}><button type="button" onClick={() => jump(i)}><span>{String(i - queue.pos).padStart(2, '0')}</span><b>{t.title}</b><em>{t.artist}</em></button></li>
              ))}
            </ol>
          ) : <p className="radio-empty">Last track in the queue. Next will start a fresh shuffle.</p>}
          <div className="radio-foot">
            <span>{isSp ? 'VOLUME: USE YOUR DEVICE' : track?.license ? 'CC LICENSED TRACK' : 'STITCHY RADIO'}</span>
            {track && <a href={href} target="_blank" rel="noopener noreferrer">{isSp ? 'OPEN ON SPOTIFY ↗' : track.link ? 'TRACK PAGE ↗' : ''}</a>}
          </div>
        </div>
      )}
    </aside>
  )
}
