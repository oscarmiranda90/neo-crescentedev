/*
 * MIT License
 * Copyright (c) 2026 Oscar Crescente
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

export type StickerFinish = 'vinyl' | 'holo'
type StickerStatus = 'loading' | 'ready' | 'error'

export type StickerPeelProps = {
  imageSrc: string
  label?: string
  finish?: StickerFinish
  width?: number
  peelBackHoverPct?: number
  peelBackActivePct?: number
  lightingIntensity?: number
  className?: string
  onStatus?: (status: StickerStatus) => void
}

type Point = { x: number; y: number }
type Motion = { position: Point; target: Point; velocity: Point; curl: number; curlTarget: number; curlSpeed: number; angle: number; light: number }
type Grip = {
  id: number
  start: Point
  origin: Point
  last: Point
  time: number
  axis: Point
  extent: number
  detached: boolean
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const finite = (value: number, fallback: number) => Number.isFinite(value) ? value : fallback
const center = () => ({ x: .5, y: .5 })

function stickerTextures(image: HTMLImageElement) {
  const size = Math.min(720, Math.max(image.naturalWidth, image.naturalHeight))
  const front = document.createElement('canvas')
  const back = document.createElement('canvas')
  const holo = document.createElement('canvas')
  front.width = front.height = back.width = back.height = holo.width = holo.height = size
  const face = front.getContext('2d')
  const backing = back.getContext('2d')
  if (!face || !backing) return null

  const scale = size / Math.max(image.naturalWidth, image.naturalHeight)
  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale
  face.drawImage(image, (size - width) / 2, (size - height) / 2, width, height)
  backing.drawImage(front, 0, 0)
  backing.globalCompositeOperation = 'source-in'
  const liner = backing.createLinearGradient(0, 0, size, size)
  liner.addColorStop(0, '#fff7e5')
  liner.addColorStop(.58, '#f3e8d1')
  liner.addColorStop(1, '#cbbca2')
  backing.fillStyle = liner
  backing.fillRect(0, 0, size, size)
  return { front, back, holo }
}

function holographicFace(
  textures: NonNullable<ReturnType<typeof stickerTextures>>,
  motion: Motion,
  curl: number,
  lighting: number,
) {
  const { front, holo } = textures
  const context = holo.getContext('2d')
  if (!context) return front

  const size = holo.width
  const offset = size * (.54 * motion.light + .3 * (motion.position.x - .5) + .42 * curl * Math.cos(motion.angle))
  const reflection = context.createLinearGradient(offset, 0, offset + size, size)
  reflection.addColorStop(0, 'rgba(86,181,255,.25)')
  reflection.addColorStop(.22, 'rgba(102,255,223,.44)')
  reflection.addColorStop(.43, 'rgba(255,255,255,.13)')
  reflection.addColorStop(.53, 'rgba(255,255,245,.78)')
  reflection.addColorStop(.63, 'rgba(255,157,221,.48)')
  reflection.addColorStop(.81, 'rgba(247,218,123,.42)')
  reflection.addColorStop(1, 'rgba(130,99,240,.4)')
  context.clearRect(0, 0, size, size)
  context.drawImage(front, 0, 0)
  context.save()
  context.globalCompositeOperation = 'source-atop'
  context.globalAlpha = lighting
  context.fillStyle = reflection
  context.fillRect(0, 0, size, size)
  context.restore()
  return holo
}

function drawSticker(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  textures: NonNullable<ReturnType<typeof stickerTextures>>,
  motion: Motion,
  finish: StickerFinish,
  lighting: number,
) {
  const { back } = textures
  const size = canvas.width * .91
  const half = size / 2
  const extent = size * Math.SQRT1_2 + 2
  const curl = clamp(motion.curl, 0, 1)
  const front = finish === 'holo' && lighting > 0 ? holographicFace(textures, motion, curl, lighting) : textures.front
  const crease = extent * (1 - curl * 2)
  const rotation = motion.angle
  const drawFace = (texture: HTMLCanvasElement) => context.drawImage(texture, -half, -half, size, size)

  context.clearRect(0, 0, canvas.width, canvas.height)
  context.save()
  context.translate(canvas.width / 2, canvas.height / 2)

  if (curl < .025) drawFace(front)
  else {
    // The adhered portion stays flat. Narrow strips wrap around the peel axis
    // and expose the liner where the cylindrical surface turns away.
    context.rotate(rotation)
    const length = extent - crease
    const bend = Math.min(2.72, 3.36 * Math.sqrt(curl))
    const radius = length / bend
    const stripCount = 32
    const project = (x: number) => crease + radius * Math.sin((x - crease) / radius)
    const drawStrip = (from: number, to: number, left: number, right: number, texture: HTMLCanvasElement) => {
      const scale = (right - left) / (to - from)
      if (Math.abs(scale) < .005) return
      context.save()
      context.beginPath()
      // Subpixel overlap hides seams between projected strips.
      context.rect(Math.min(left, right) - .45, -extent, Math.abs(right - left) + .9, extent * 2)
      context.clip()
      context.translate(left - from * scale, 0)
      context.scale(scale, 1)
      context.rotate(-rotation)
      drawFace(texture)
      context.restore()
    }

    drawStrip(-extent, crease, -extent, crease, front)
    const fold = Math.min(extent, crease + radius * Math.PI / 2)
    for (const [start, end, texture] of [[crease, fold, front], [fold, extent, back]] as const) {
      const count = Math.ceil(stripCount * (end - start) / length)
      for (let index = 0; index < count; index++) {
        const from = start + (end - start) * index / count
        const to = start + (end - start) * (index + 1) / count
        drawStrip(from, to, project(from), project(to), texture)
      }
    }

    const sheen = context.createLinearGradient(crease - size * .09, 0, project(fold) + 1, 0)
    sheen.addColorStop(0, 'transparent')
    sheen.addColorStop(.24, 'rgba(45,29,15,.15)')
    sheen.addColorStop(.63, 'rgba(255,250,232,.18)')
    sheen.addColorStop(1, 'rgba(255,255,255,.76)')
    context.globalCompositeOperation = 'source-atop'
    context.globalAlpha = lighting
    context.fillStyle = sheen
    context.fillRect(crease - size * .09, -extent, extent - crease + size * .09, extent * 2)
  }

  context.restore()
}

export default function StickerPeel({
  imageSrc, label = 'Peel sticker', finish = 'vinyl', width = 234, peelBackHoverPct = 25,
  peelBackActivePct = 40, lightingIntensity = .8, className, onStatus,
}: StickerPeelProps) {
  const hoverCurl = clamp(finite(peelBackHoverPct, 25) / 100, 0, .65)
  const activeCurl = clamp(finite(peelBackActivePct, 40) / 100, 0, .75)
  const lighting = clamp(finite(lightingIntensity, .8), 0, 1)
  const size = clamp(finite(width, 234), 44, 440)
  const board = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const grip = useRef<Grip | null>(null)
  const motion = useRef<Motion>({
    position: center(), target: center(), velocity: { x: 0, y: 0 },
    curl: 0, curlTarget: 0, curlSpeed: 0, angle: Math.PI / 4, light: 0,
  })
  const textures = useRef<ReturnType<typeof stickerTextures>>(null)
  const layout = useRef({ width: 0, height: 0, size: 0 })
  const frame = useRef(0)
  const [loaded, setLoaded] = useState<{ src: string; status: StickerStatus }>()
  const status = loaded?.src === imageSrc ? loaded.status : 'loading'

  function bounded(point: Point) {
    const { width, height, size: face } = layout.current
    const marginX = Math.min(.5, face / Math.max(1, width) * .49)
    const marginY = Math.min(.5, face / Math.max(1, height) * .49)
    return { x: clamp(point.x, marginX, 1 - marginX), y: clamp(point.y, marginY, 1 - marginY) }
  }

  function paint() {
    const leaf = canvas.current
    const node = button.current
    const data = textures.current
    if (!leaf || !node || !data || !layout.current.size) return
    const context = leaf.getContext('2d')
    if (!context) return
    const state = motion.current
    const { width, height } = layout.current
    const curl = clamp(state.curl, 0, 1)
    node.style.transform = `translate(-50%, -50%) translate3d(${(state.position.x - .5) * width}px, ${(state.position.y - .5) * height}px, 0)`
    leaf.style.filter = `drop-shadow(0 ${2 + curl * 9}px ${2 + curl * 5}px rgba(30,22,11,.32))`
    drawSticker(leaf, context, data, state, finish, lighting)
  }

  // The render callback can change with the finish without rebuilding the physics.
  const repaint = useRef(paint)
  useEffect(() => {
    repaint.current = paint
    paint()
  })

  useEffect(() => {
    let active = true
    textures.current = null
    const image = new Image()
    image.onload = () => {
      if (!active) return
      const data = stickerTextures(image)
      textures.current = data
      setLoaded({ src: imageSrc, status: data && canvas.current?.getContext('2d') ? 'ready' : 'error' })
      repaint.current()
    }
    image.onerror = () => { if (active) setLoaded({ src: imageSrc, status: 'error' }) }
    image.src = imageSrc
    return () => {
      active = false
      image.onload = image.onerror = null
    }
  }, [imageSrc])

  useEffect(() => { onStatus?.(status) }, [status, onStatus])

  useEffect(() => {
    const surface = board.current
    const leaf = canvas.current
    const control = button.current
    if (!surface || !leaf || !control) return
    const resize = () => {
      const { width, height } = surface.getBoundingClientRect()
      const fitted = Math.min(size, width * .78, height * .78)
      if (!fitted) return
      layout.current = { width, height, size: fitted }
      control.style.width = control.style.height = `${fitted}px`
      const pixels = Math.max(1, Math.round(fitted * Math.min(window.devicePixelRatio || 1, 2)))
      if (leaf.width !== pixels) leaf.width = leaf.height = pixels
      motion.current.position = bounded(motion.current.position)
      motion.current.target = bounded(motion.current.target)
      repaint.current()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(surface)
    resize()
    return () => observer.disconnect()
  }, [size])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function stopSpring() {
    cancelAnimationFrame(frame.current)
    frame.current = 0
  }

  function settle() {
    stopSpring()
    const state = motion.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let previous = performance.now()
    const step = (now: number) => {
      const elapsed = clamp((now - previous) / 1000, 0, .033)
      previous = now
      // Substeps keep the spring stable after a stalled frame.
      const steps = Math.max(1, Math.ceil(elapsed * 120))
      const dt = elapsed / steps
      for (let index = 0; index < steps; index++) {
        for (const axis of ['x', 'y'] as const) {
          state.velocity[axis] += (255 * (state.target[axis] - state.position[axis]) - 27 * state.velocity[axis]) * dt
          state.position[axis] += state.velocity[axis] * dt
        }
        state.curlSpeed += (285 * (state.curlTarget - state.curl) - 24 * state.curlSpeed) * dt
        state.curl += state.curlSpeed * dt
      }
      const resting = reduced.matches || (
        Math.hypot(state.velocity.x, state.velocity.y, state.curlSpeed) < .02 &&
        Math.hypot(state.target.x - state.position.x, state.target.y - state.position.y, state.curlTarget - state.curl) < .002
      )
      if (resting) {
        state.position = { ...state.target }
        state.velocity = { x: 0, y: 0 }
        state.curl = state.curlTarget
        state.curlSpeed = 0
      }
      repaint.current()
      frame.current = resting ? 0 : requestAnimationFrame(step)
    }
    if (reduced.matches) step(previous)
    else frame.current = requestAnimationFrame(step)
  }

  function canHover(event: PointerEvent<HTMLButtonElement>) {
    return event.pointerType === 'mouse' && matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)').matches
  }

  function hover(event: PointerEvent<HTMLButtonElement>, entering: boolean) {
    if (grip.current || !canHover(event)) return
    motion.current.curlTarget = entering ? hoverCurl : 0
    settle()
  }

  function lift(event: PointerEvent<HTMLButtonElement>) {
    if (status !== 'ready' || !layout.current.size || grip.current || event.button !== 0) return
    stopSpring()
    const control = event.currentTarget
    const rect = control.getBoundingClientRect()
    const x = event.clientX - rect.left - rect.width / 2
    const y = event.clientY - rect.top - rect.height / 2
    const angle = Math.hypot(x, y) < 4 ? Math.PI / 4 : Math.atan2(y, x)
    const state = motion.current
    const start = { x: event.clientX, y: event.clientY }
    control.setPointerCapture(event.pointerId)
    grip.current = {
      id: event.pointerId, start, origin: { ...state.position },
      last: start, time: event.timeStamp,
      axis: { x: Math.cos(angle), y: Math.sin(angle) },
      extent: Math.max(18, layout.current.size * .255),
      detached: false,
    }
    state.angle = angle
    state.curl = Math.max(state.curl, activeCurl)
    state.curlTarget = 0
    state.curlSpeed = 0
    state.velocity = { x: 0, y: 0 }
    control.style.cursor = 'grabbing'
    repaint.current()
  }

  function drag(event: PointerEvent<HTMLButtonElement>) {
    const active = grip.current
    if (!active) {
      if (finish !== 'holo' || !canHover(event)) return
      const rect = event.currentTarget.getBoundingClientRect()
      motion.current.light = clamp((event.clientX - rect.left) / Math.max(1, rect.width) - .5, -.5, .5)
      repaint.current()
      return
    }
    if (active.id !== event.pointerId) return
    const state = motion.current
    const { width, height } = layout.current
    const point = { x: event.clientX, y: event.clientY }
    const x = point.x - active.start.x
    const y = point.y - active.start.y
    const distance = Math.hypot(x, y)
    // Pulling toward the sticker centre bends it more than tugging sideways.
    const inward = Math.max(0, -x * active.axis.x - y * active.axis.y)
    const tension = clamp((distance * .62 + inward * .38) / active.extent, 0, 1)
    state.curl = activeCurl + (.78 - activeCurl) * tension
    state.light = clamp(x / Math.max(1, layout.current.size), -.5, .5)
    const elapsed = Math.max(8, event.timeStamp - active.time) / 1000
    const velocity = { x: (point.x - active.last.x) / width / elapsed, y: (point.y - active.last.y) / height / elapsed }
    state.velocity = {
      x: clamp(state.velocity.x * .35 + velocity.x * .65, -3, 3),
      y: clamp(state.velocity.y * .35 + velocity.y * .65, -3, 3),
    }
    if (distance >= active.extent) active.detached = true
    if (active.detached) {
      const travel = 1 - Math.min(1, active.extent / Math.max(1, distance))
      const desired = { x: active.origin.x + x * travel / width, y: active.origin.y + y * travel / height }
      const limit = bounded(desired)
      state.position = {
        x: limit.x + clamp((desired.x - limit.x) * .16, -.04, .04),
        y: limit.y + clamp((desired.y - limit.y) * .16, -.04, .04),
      }
    }
    active.last = point
    active.time = event.timeStamp
    repaint.current()
  }

  function release(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const active = grip.current
    if (!active || active.id !== event.pointerId) return
    if (!cancelled && (event.clientX !== active.last.x || event.clientY !== active.last.y)) drag(event)
    grip.current = null
    const control = event.currentTarget
    if (control.hasPointerCapture(event.pointerId)) control.releasePointerCapture(event.pointerId)
    control.style.cursor = 'grab'
    const state = motion.current
    const moving = !cancelled && active.detached
    if (!moving || event.timeStamp - active.time > 70) state.velocity = { x: 0, y: 0 }
    state.target = moving ? bounded({
      x: state.position.x + state.velocity.x * .045,
      y: state.position.y + state.velocity.y * .045,
    }) : bounded(active.origin)
    settle()
  }

  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    if (grip.current) return
    const directions: Record<string, Point> = {
      ArrowLeft: { x: -.07, y: 0 }, ArrowRight: { x: .07, y: 0 },
      ArrowUp: { x: 0, y: -.08 }, ArrowDown: { x: 0, y: .08 },
    }
    const delta = directions[event.key]
    if (!delta) return
    event.preventDefault()
    stopSpring()
    const state = motion.current
    state.position = bounded({ x: state.position.x + delta.x, y: state.position.y + delta.y })
    state.target = { ...state.position }
    state.velocity = { x: 0, y: 0 }
    state.curl = state.curlTarget = state.curlSpeed = 0
    repaint.current()
  }

  return (
    <div ref={board} className={className} style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <button ref={button} type="button" disabled={status !== 'ready'} aria-label={label}
        onPointerEnter={(event) => hover(event, true)} onPointerLeave={(event) => hover(event, false)}
        onPointerDown={lift} onPointerMove={drag} onPointerUp={(event) => release(event)}
        onPointerCancel={(event) => release(event, true)} onLostPointerCapture={(event) => release(event, true)}
        onContextMenu={(event) => { if (grip.current) event.preventDefault() }}
        onKeyDown={keyboard}
        onClick={(event) => {
          if (event.detail !== 0 || grip.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
          const state = motion.current
          state.target = bounded(state.position)
          state.curl = activeCurl
          state.curlTarget = 0
          state.curlSpeed = 0
          state.velocity = { x: 0, y: 0 }
          repaint.current()
          settle()
        }}
        style={{
          position: 'absolute', left: '50%', top: '50%', width: size, height: size, padding: 0, border: 0,
          display: 'grid', placeItems: 'center', borderRadius: 14, background: 'transparent',
          transform: 'translate(-50%, -50%)', touchAction: 'none', userSelect: 'none',
          visibility: status === 'ready' ? 'visible' : 'hidden', cursor: 'grab',
        }}>
        <canvas ref={canvas} aria-hidden="true" style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />
      </button>
    </div>
  )
}
