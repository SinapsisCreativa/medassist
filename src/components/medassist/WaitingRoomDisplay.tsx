'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart, Clock, Monitor, Volume2, Stethoscope, Activity } from 'lucide-react'
import { format } from 'date-fns'

// ─── Types ───────────────────────────────────────────────────────────────────

interface Video {
  id: string
  title: string
  url: string
  order: number
  active: boolean
  createdAt: string
  updatedAt: string
}

interface PatientCall {
  id: string
  patientName: string
  officeNumber: string
  calledAt: string
}

// ─── YouTube Helpers ─────────────────────────────────────────────────────────

/**
 * Extracts the YouTube video ID from multiple URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 * Returns null if the URL is not a YouTube URL.
 */
function getYouTubeVideoId(url: string): string | null {
  if (!url) return null
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|m\.youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/,
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1]) return match[1]
  }
  return null
}

function isYouTubeUrl(url: string): boolean {
  return getYouTubeVideoId(url) !== null
}

function getYouTubeEmbedUrl(url: string): string | null {
  const videoId = getYouTubeVideoId(url)
  if (!videoId) return null
  // autoplay=1, mute=1 (required for autoplay), controls=0 (hide controls),
  // loop=1 + playlist=VIDEO_ID (loop the same video), modestbranding=1
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${videoId}&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&playsinline=1`
}

// ─── Web Audio Chime ─────────────────────────────────────────────────────────

const playChime = () => {
  try {
    const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const notes = [523.25, 659.25, 783.99] // C5, E5, G5
    notes.forEach((freq, i) => {
      const osc = audioContext.createOscillator()
      const gain = audioContext.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, audioContext.currentTime)
      gain.gain.setValueAtTime(0.3, audioContext.currentTime + i * 0.2)
      gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + i * 0.2 + 0.5)
      osc.connect(gain)
      gain.connect(audioContext.destination)
      osc.start(audioContext.currentTime + i * 0.2)
      osc.stop(audioContext.currentTime + i * 0.2 + 0.5)
    })
  } catch {
    // Audio not available — silently ignore
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function WaitingRoomDisplay() {
  // ── State ────────────────────────────────────────────────────────────────
  const [currentTime, setCurrentTime] = useState(new Date())
  const [videos, setVideos] = useState<Video[]>([])
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0)
  const [activeCall, setActiveCall] = useState<PatientCall | null>(null)
  const [callHistory, setCallHistory] = useState<PatientCall[]>([])
  const [videosLoaded, setVideosLoaded] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const callTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // YouTube auto-advance timer (fallback when IFrame API events aren't available)
  const youTubeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Clock ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // ── Fetch Videos ─────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const res = await fetch('/api/videos')
        if (res.ok) {
          const data: Video[] = await res.json()
          setVideos(data)
          setVideosLoaded(true)
        }
      } catch {
        // Silently handle — placeholder will show
        setVideosLoaded(true)
      }
    }
    fetchVideos()
  }, [])

  // Poll persisted calls, including after a transient connection loss.
  useEffect(() => {
    let stopped = false
    let pollTimer: ReturnType<typeof setTimeout> | undefined
    const controller = new AbortController()
    const startedAt = Date.now()
    const seen = new Set<string>()
    let initialized = false
    const poll = async () => {
      try {
        const response = await fetch('/api/waiting-room-calls', { cache: 'no-store', signal: controller.signal })
        if (!response.ok || stopped) return
        const calls: PatientCall[] = await response.json()
        if (stopped) return
        const newCalls = calls.filter(call => !seen.has(call.id) && (initialized || new Date(call.calledAt).getTime() >= startedAt))
        for (const call of calls) seen.add(call.id)
        if (seen.size > 1000) {
          seen.clear()
          for (const call of calls) seen.add(call.id)
        }
        initialized = true
        setCallHistory(calls.slice(0, 3))
        if (newCalls.length) {
          playChime()
          setActiveCall(newCalls[0])
          if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current)
          callTimeoutRef.current = setTimeout(() => setActiveCall(null), 10000)
        }
      } catch {
        // Retry automatically on network errors.
      } finally {
        if (!stopped) pollTimer = setTimeout(poll, 4000)
      }
    }
    void poll()
    return () => {
      stopped = true
      controller.abort()
      if (pollTimer) clearTimeout(pollTimer)
      if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current)
    }
  }, [])

  // ── Video Auto-Advance ───────────────────────────────────────────────────
  const handleVideoEnded = useCallback(() => {
    if (videos.length === 0) return
    setCurrentVideoIndex(prev => (prev + 1) % videos.length)
  }, [videos.length])

  // ── YouTube auto-advance timer ───────────────────────────────────────────
  // Since the YouTube IFrame doesn't fire onEnded reliably across browsers,
  // we use a timer that auto-advances every 5 minutes as a fallback.
  // The loop=1 parameter keeps the video playing in the meantime.
  // This is a reasonable approach for waiting room content.
  useEffect(() => {
    if (youTubeTimerRef.current) {
      clearTimeout(youTubeTimerRef.current)
      youTubeTimerRef.current = null
    }

    if (videos.length === 0) return

    const currentVideo = videos[currentVideoIndex]
    if (!currentVideo) return

    // Only set a timer for YouTube videos — local videos use the onEnded event
    if (isYouTubeUrl(currentVideo.url)) {
      // Auto-advance after 5 minutes (300000 ms) for YouTube videos
      // This ensures the playlist rotates even if the YouTube video is long
      youTubeTimerRef.current = setTimeout(() => {
        handleVideoEnded()
      }, 5 * 60 * 1000)
    }

    return () => {
      if (youTubeTimerRef.current) {
        clearTimeout(youTubeTimerRef.current)
        youTubeTimerRef.current = null
      }
    }
  }, [currentVideoIndex, videos, handleVideoEnded])

  // When video index changes, play the new local video
  useEffect(() => {
    const vid = videoRef.current
    if (vid && videos.length > 0) {
      const currentVideo = videos[currentVideoIndex]
      if (currentVideo && !isYouTubeUrl(currentVideo.url)) {
        vid.load()
        vid.play().catch(() => {
          // Autoplay may be blocked — that's ok for muted videos
        })
      }
    }
  }, [currentVideoIndex, videos])

  // ── Render ───────────────────────────────────────────────────────────────
  const currentVideo = videos[currentVideoIndex]
  const currentIsYouTube = currentVideo ? isYouTubeUrl(currentVideo.url) : false
  const youTubeEmbedUrl = currentVideo ? getYouTubeEmbedUrl(currentVideo.url) : null

  return (
    <div className="fixed inset-0 bg-slate-950 text-white flex flex-col overflow-hidden select-none">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-8 py-4 bg-slate-900/80 border-b border-emerald-900/40 shrink-0">
        {/* Branding */}
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-900/50">
              <Heart className="w-6 h-6 text-white" fill="currentColor" />
            </div>
            {/* Pulse ring */}
            <div className="absolute inset-0 rounded-xl border-2 border-emerald-400/40 animate-ping" style={{ animationDuration: '2s' }} />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                Medassist
              </span>
            </h1>
            <p className="text-xs text-slate-400 tracking-widest uppercase">Sala de Espera</p>
          </div>
        </div>

        {/* Clock */}
        <div className="flex items-center gap-3 text-slate-300">
          <Clock className="w-5 h-5 text-emerald-400" />
          <div className="text-right">
            <div className="text-2xl font-mono font-semibold tracking-wider">
              {format(currentTime, 'HH:mm:ss')}
            </div>
            <div className="text-xs text-slate-500 font-medium">
              {format(currentTime, 'EEEE, dd MMMM yyyy')}
            </div>
          </div>
        </div>
      </header>

      {/* ── Main Content ─────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0">
        {/* ── Video Player Area ─────────────────────────────────────────── */}
        <div className="flex-1 relative flex items-center justify-center bg-black">
          {videos.length > 0 && currentVideo ? (
            currentIsYouTube ? (
              /* ── YouTube iframe player ── */
              <iframe
                key={currentVideo.id}
                src={youTubeEmbedUrl || ''}
                title={currentVideo.title}
                className="w-full h-full"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                frameBorder={0}
                style={{ border: 0 }}
              />
            ) : (
              /* ── Local / direct video file player ── */
              <video
                ref={videoRef}
                key={currentVideo.id}
                className="w-full h-full object-contain"
                autoPlay
                muted
                playsInline
                onEnded={handleVideoEnded}
              >
                <source src={currentVideo.url} type="video/mp4" />
              </video>
            )
          ) : (
            /* Placeholder when no videos */
            <div className="flex flex-col items-center justify-center gap-6 text-slate-500">
              <div className="relative">
                <div className="w-32 h-32 rounded-full bg-slate-800/60 flex items-center justify-center">
                  <Monitor className="w-16 h-16 text-emerald-600/40" />
                </div>
                <div className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-emerald-900/40 flex items-center justify-center">
                  <Activity className="w-5 h-5 text-emerald-500/60" />
                </div>
              </div>
              <div className="text-center space-y-2">
                <p className="text-xl font-medium text-slate-400">Videos informativos</p>
                <p className="text-sm text-slate-600">Próximamente en esta pantalla</p>
              </div>
              {/* Decorative medical elements */}
              <div className="flex items-center gap-4 mt-4 opacity-20">
                <Stethoscope className="w-8 h-8 text-emerald-500" />
                <Heart className="w-8 h-8 text-emerald-500" />
                <Activity className="w-8 h-8 text-emerald-500" />
              </div>
            </div>
          )}

          {/* Video title overlay (bottom) */}
          {videos.length > 0 && currentVideo && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-6 py-4 pointer-events-none">
              <p className="text-sm text-slate-300 font-medium truncate">
                {currentVideo.title}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Video {currentVideoIndex + 1} de {videos.length}
              </p>
            </div>
          )}
        </div>

        {/* ── Call History Sidebar ──────────────────────────────────────── */}
        <aside className="w-72 bg-slate-900/60 border-l border-emerald-900/30 flex flex-col shrink-0">
          {/* Sidebar header */}
          <div className="px-5 py-4 border-b border-slate-800/60">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
                Llamados Recientes
              </h2>
            </div>
          </div>

          {/* Call list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {callHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-600 gap-2">
                <Volume2 className="w-8 h-8 opacity-30" />
                <p className="text-xs text-center">Sin llamados recientes</p>
              </div>
            ) : (
              callHistory.map((call, index) => (
                <motion.div
                  key={`${call.patientName}-${call.calledAt}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className={`rounded-lg p-3 border ${
                    index === 0
                      ? 'bg-emerald-950/40 border-emerald-800/50'
                      : 'bg-slate-800/30 border-slate-700/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className={`font-semibold text-sm ${
                      index === 0 ? 'text-emerald-300' : 'text-slate-300'
                    }`}>
                      {call.patientName}
                    </p>
                    <span className={`text-lg font-bold ${
                      index === 0 ? 'text-emerald-400' : 'text-slate-400'
                    }`}>
                      {call.officeNumber}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {format(new Date(call.calledAt), 'HH:mm')}
                  </p>
                </motion.div>
              ))
            )}
          </div>

          {/* Sidebar footer */}
          <div className="px-5 py-3 border-t border-slate-800/60 text-center">
            <p className="text-[10px] text-slate-600 uppercase tracking-wider">
              Medassist &bull; Sistema de Gestión Médica
            </p>
          </div>
        </aside>
      </div>

      {/* ── Patient Call Overlay ──────────────────────────────────────────── */}
      <AnimatePresence>
        {activeCall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
          >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-emerald-950/70 backdrop-blur-sm" />

            {/* Glow effect behind the card */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{
                scale: [0.5, 1.05, 1],
                opacity: [0, 1, 1],
              }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="absolute w-[600px] h-[400px] rounded-3xl bg-emerald-500/10 blur-3xl"
            />

            {/* Call Card */}
            <motion.div
              initial={{ scale: 0.7, opacity: 0, y: 30 }}
              animate={{
                scale: [0.7, 1.03, 1],
                opacity: [0, 1, 1],
                y: [30, -5, 0],
              }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="relative z-10 w-full max-w-lg mx-4"
            >
              <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/60 shadow-2xl shadow-emerald-500/20 overflow-hidden">
                {/* Top accent bar */}
                <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />

                <div className="px-10 py-8 text-center space-y-6">
                  {/* Icon */}
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="mx-auto w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center"
                  >
                    <Volume2 className="w-8 h-8 text-emerald-400" />
                  </motion.div>

                  {/* Instruction */}
                  <p className="text-emerald-300/80 text-lg font-medium tracking-wide uppercase">
                    Diríjase a Consultorio
                  </p>

                  {/* Office Number - VERY PROMINENT */}
                  <div className="space-y-1">
                    <motion.p
                      animate={{ scale: [1, 1.02, 1] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                      className="text-8xl font-extrabold text-emerald-400 tracking-tight leading-none"
                      style={{ textShadow: '0 0 40px rgba(52, 211, 153, 0.4)' }}
                    >
                      {activeCall.officeNumber}
                    </motion.p>
                  </div>

                  {/* Patient Name - VERY LARGE */}
                  <p
                    className="text-4xl font-bold text-white leading-tight"
                    style={{ fontSize: '48px', textShadow: '0 0 20px rgba(255,255,255,0.15)' }}
                  >
                    {activeCall.patientName}
                  </p>

                  {/* Time */}
                  <p className="text-slate-400 text-sm">
                    {format(new Date(activeCall.calledAt), 'HH:mm:ss')}
                  </p>
                </div>

                {/* Bottom accent bar */}
                <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
