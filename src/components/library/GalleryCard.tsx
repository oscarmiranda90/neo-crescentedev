import { useRef, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = {
  to: string
  children: ReactNode
  image: string
  clip?: string
  alt: string
}

export default function GalleryCard({ to, children, image, clip, alt }: Props) {
  const video = useRef<HTMLVideoElement>(null)

  const start = (event: PointerEvent<HTMLAnchorElement>) => {
    const player = video.current
    if (!clip || !player || event.pointerType !== 'mouse') return
    if (!window.matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)').matches) return

    if (!player.hasAttribute('src')) player.src = clip
    void player.play().catch(() => {
      // The still stays visible when playback is interrupted or unavailable.
    })
  }

  const stop = () => {
    const player = video.current
    if (!player) return
    player.pause()
    player.removeAttribute('data-playing')
    if (player.readyState > 0) player.currentTime = 0
  }

  return (
    <Link to={to} className="gallery-card" onPointerEnter={start} onPointerLeave={stop}>
      <div className="gallery-preview">
        <img src={image} alt={alt} width="540" height="360" />
        {clip && (
          <video ref={video} aria-hidden="true" muted playsInline preload="none"
            onPlaying={(event) => { event.currentTarget.setAttribute('data-playing', '') }}
            onEnded={stop} onError={stop} />
        )}
      </div>
      {children}
    </Link>
  )
}
