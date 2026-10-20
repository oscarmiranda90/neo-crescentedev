import { useEffect, useId, useMemo, useRef } from 'react'
import drawing from '@/assets/ribeye-trex.svg?raw'
import { createTRexRig, type TRexMotion } from './trexRig'
import { createTRexBehavior } from './trexBehavior'

interface Props {
    motion?: TRexMotion
    paused?: boolean
    reduced?: boolean
    onDark?: boolean
    playful?: boolean
    /** Update the world position on the same clock as the feet. */
    onFrame?: (time: number, dt: number) => TRexMotion
}

export default function TRexMascot({ motion = 'idle', paused = false, reduced = false, onDark = false, playful = false, onFrame }: Props) {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
    const ref = useRef<HTMLDivElement>(null)
    const clock = useRef(1)
    const behavior = useRef(createTRexBehavior('showcase'))
    const rig = useRef<{ root: HTMLElement; svg: string; draw: ReturnType<typeof createTRexRig> } | null>(null)
    // Only the trusted, bundled SVG is injected. Scope every clip ID for multiple instances.
    const svg = useMemo(() => drawing
        .replace(/id="([^"]+)"/g, (_, name: string) => `id="trex-${id}-${name}" data-joint="${name}"`)
        .replace(/url\(#([^)]+)\)/g, (_, name: string) => `url(#trex-${id}-${name})`)
        .replace('viewBox="0 0 512 512"', 'viewBox="30 -60 470 540"')
        .replace(/#f2f1ec/gi, 'var(--trex-paper)')
        .replace(/#2a2a2a/gi, 'var(--trex-ink)')
        .replace(/#e3e1da/gi, 'var(--trex-shade)')
        .replace(/#57514e/gi, 'var(--trex-mouth)')
        .replace(/#b5b1aa/gi, 'var(--trex-tongue)')
        .replace(/#ffffff/gi, 'var(--trex-tooth)')
        .replace('<!-- EYE -->', '<path data-trex-happy-eye d="M243,118 Q254,98 265,118" fill="none" stroke="var(--trex-ink)" stroke-width="4.5" stroke-linecap="round" opacity="0" /><!-- EYE -->')
        .replace('</defs>', '</defs><g data-trex-pose>')
        .replace('</svg>', '<g data-trex-burst fill="none" stroke="var(--trex-signal, var(--trex-ink))" stroke-width="4" stroke-linecap="round" opacity="0"><path d="M52,60 L31,48 M40,120 H16 M360,10 L372,-11 M470,110 L493,102 M486,190 L509,194 M90,300 L67,308" /></g></g></svg>'), [id])

    useEffect(() => {
        const root = ref.current
        if (!root) return
        if (!rig.current || rig.current.root !== root || rig.current.svg !== svg) {
            rig.current = { root, svg, draw: createTRexRig(root) }
        }
        const draw = rig.current.draw
        let visible = false
        let frame = 0
        let last: number | null = null
        const paint = (dt: number) => {
            const resolvedMotion = onFrame?.(clock.current, dt) ?? (playful ? behavior.current(dt) : motion)
            draw(clock.current, reduced ? 'idle' : resolvedMotion, reduced)
        }
        const stop = () => { cancelAnimationFrame(frame); frame = 0; last = null }
        const tick = (now: number) => {
            frame = 0
            if (!visible || document.hidden || paused || reduced) { last = null; return }
            const dt = last === null ? 0 : Math.min(0.064, (now - last) / 1000)
            last = now
            clock.current += dt
            paint(dt)
            frame = requestAnimationFrame(tick)
        }
        const start = () => {
            if (!frame && visible && !document.hidden && !paused && !reduced) frame = requestAnimationFrame(tick)
        }
        const visibility = () => { if (document.hidden) stop(); else start() }
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            if (visible) start(); else stop()
        })
        observer.observe(root)
        // One static redraw on resize also positions the reduced-motion alternative.
        const resize = new ResizeObserver(() => paint(0))
        resize.observe(root)
        document.addEventListener('visibilitychange', visibility)
        paint(0)
        return () => { stop(); observer.disconnect(); resize.disconnect(); document.removeEventListener('visibilitychange', visibility) }
    }, [motion, paused, reduced, playful, onFrame, svg])

    return <div ref={ref} className={`trex-vector ${onDark ? 'trex-vector--on-dark' : ''}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
}
