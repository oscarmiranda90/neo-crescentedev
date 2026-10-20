import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'
import TRexMascot from './TRexMascot'
import type { TRexMotion } from './trexRig'
import { createTRexBehavior } from './trexBehavior'

interface Props {
    titleRef: RefObject<HTMLHeadingElement>
    text: string
    paused: boolean
    reduced: boolean
}

/** The first line of real type is the floor, not a breakpoint-specific guessed position. */
export default function HeadlineWalker({ titleRef, text, paused, reduced }: Props) {
    const stageRef = useRef<HTMLDivElement>(null)
    const actorRef = useRef<HTMLDivElement>(null)
    const directionRef = useRef<HTMLDivElement>(null)
    const geometry = useRef({ min: 0, max: 0, y: 0, width: 0 })
    const travel = useRef({ x: 0, direction: 1, rest: 0, measured: false })
    const behavior = useRef(createTRexBehavior())

    const position = useCallback((_time: number, dt: number): TRexMotion => {
        const actor = actorRef.current
        const facing = directionRef.current
        const g = geometry.current
        const state = travel.current
        if (!actor || !facing || !g.width) return 'idle'
        let motion = behavior.current(dt)
        if (state.rest > 0) {
            state.rest = Math.max(0, state.rest - dt)
            motion = 'idle'
        } else if (motion === 'walk' && g.max > g.min) {
            // Flutter's 85 rig units/second: stride and translation use the same scale.
            state.x += state.direction * 85 * (g.width / 470) * dt
            if (state.x > g.max || state.x < g.min) {
                state.x = Math.min(g.max, Math.max(g.min, state.x))
                state.direction *= -1
                state.rest = 0.85
                motion = 'idle'
            }
        } else if (motion === 'walk') motion = 'idle'
        actor.style.transform = `translate3d(${state.x - g.width / 2}px, ${g.y - g.width * 522 / 470}px, 0)`
        // The source rig faces left. Only the facing wrapper flips; the world position doesn't.
        facing.style.transform = `scaleX(${state.direction > 0 ? -1 : 1})`
        return motion
    }, [])

    useLayoutEffect(() => {
        const title = titleRef.current
        const stage = stageRef.current
        const actor = actorRef.current
        if (!title || !stage || !actor) return
        let disposed = false
        const measure = () => {
            if (disposed) return
            const words = [...title.querySelectorAll<HTMLElement>('[data-walk-word]')].map(word => word.getBoundingClientRect())
            const first = words[0]
            if (!first) return
            const line = words.filter(rect => Math.abs(rect.top - first.top) < 3)
            const bounds = stage.getBoundingClientRect()
            const width = actor.offsetWidth
            const left = Math.min(...line.map(rect => rect.left)) - bounds.left
            const right = Math.max(...line.map(rect => rect.right)) - bounds.left
            const min = left + width / 2
            const max = Math.max(min, right - width / 2)
            const capOffset = parseFloat(getComputedStyle(title).fontSize) * 0.14
            geometry.current = { min, max, y: first.top - bounds.top + capOffset - 3, width }
            const state = travel.current
            state.x = state.measured ? Math.min(max, Math.max(min, state.x)) : min + (max - min) * 0.2
            state.measured = true
            position(0, 0)
        }
        const observer = new ResizeObserver(measure)
        observer.observe(title)
        observer.observe(stage)
        observer.observe(actor)
        document.fonts.ready.then(measure)
        measure()
        return () => { disposed = true; observer.disconnect() }
    }, [titleRef, text, position])

    return (
        <div ref={stageRef} id="philosophy-mascot" className="headline-rex-stage" aria-hidden="true">
            <div ref={actorRef} className="headline-rex">
                <div ref={directionRef} className="headline-rex__direction">
                    <TRexMascot onDark motion="walk" paused={paused} reduced={reduced} onFrame={position} />
                </div>
            </div>
        </div>
    )
}
