'use client'

import { saveProgress } from '@/lib/actions'
import type { MediaType } from '@/lib/media'
import { useEffect, useRef } from 'react'
import YouTube, { type YouTubePlayer } from 'react-youtube'

const TICK_MS = 5_000
const SAVE_EVERY_TICKS = 3

/**
 * Full-screen trailer that remembers where the viewer stopped, so it can
 * resume there and appear in Continue watching.
 */
export function TrailerPlayer({
  type,
  id,
  videoKey,
  title,
  startAt,
}: {
  type: MediaType
  id: number
  videoKey: string
  title: string
  startAt: number
}) {
  const player = useRef<YouTubePlayer | null>(null)
  // Last known position, so saving never depends on a player that may be
  // torn down already (unmount, tab close).
  const last = useRef<{ position: number; duration: number } | null>(null)
  const savedPosition = useRef<number | null>(null)
  const ticker = useRef<ReturnType<typeof setInterval>>(undefined)
  const controls = useRef<{ start: () => void; stop: () => void }>(null)

  useEffect(() => {
    const save = () => {
      const snapshot = last.current
      if (!snapshot || snapshot.position === savedPosition.current) return
      savedPosition.current = snapshot.position
      saveProgress({ type, id, videoKey, ...snapshot }).catch(() => {
        savedPosition.current = null
      })
    }

    const read = async () => {
      const p = player.current
      if (!p) return
      const [position, duration] = await Promise.all([
        p.getCurrentTime(),
        p.getDuration(),
      ])
      if (duration > 0) {
        last.current = {
          position: Math.floor(position),
          duration: Math.round(duration),
        }
      }
    }

    let ticks = 0
    const start = () => {
      clearInterval(ticker.current)
      ticker.current = setInterval(async () => {
        await read()
        if (++ticks % SAVE_EVERY_TICKS === 0) save()
      }, TICK_MS)
    }
    const stop = async () => {
      clearInterval(ticker.current)
      await read()
      save()
    }

    controls.current = { start, stop }
    const onHide = () => {
      if (document.visibilityState === 'hidden') save()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', save)
    return () => {
      clearInterval(ticker.current)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [type, id, videoKey])

  return (
    <YouTube
      videoId={videoKey}
      title={`${title} trailer`}
      opts={{
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          autoplay: 1,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          start: startAt,
        },
      }}
      className="absolute inset-0"
      iframeClassName="size-full"
      onReady={(event) => {
        player.current = event.target
      }}
      onPlay={() => controls.current?.start()}
      onPause={() => controls.current?.stop()}
      onEnd={() => controls.current?.stop()}
    />
  )
}
