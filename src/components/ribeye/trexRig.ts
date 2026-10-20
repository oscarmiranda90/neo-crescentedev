/** Web port of ribeye_app/lib/widgets/trex/{trex_motions,trex_painter}.dart.
 * Joint coordinates, walk, chomp and crouch-and-roar match the original Flutter rig. */
export type TRexMotion = 'idle' | 'walk' | 'bite' | 'roar'
const tau = Math.PI * 2
const wave = (t: number, period: number, phase = 0) => Math.sin(tau * (t / period + phase))
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (n: number) => { const t = clamp(n); return t * t * (3 - 2 * t) }
const pivots: Record<string, [number, number]> = {
    tail: [386, 300], leg_back: [190, 350], arm_back: [172, 298],
    body: [270, 414], leg_front: [332, 330], head: [318, 222], arm_front: [286, 272],
}
const bodyParts = new Set(['tail', 'arm_back', 'body', 'head', 'arm_front'])
const rest = () => ({
    x: 0, y: 0, tilt: 0, scaleX: 1, scaleY: 1, head: 0, jaw: 0, tail: 0,
    arm_front: 0, arm_back: 0, leg_front: 0, leg_back: 0,
    leg_frontLift: 0, leg_backLift: 0, lookX: 0, happy: 0, browY: 0, browTilt: 0, burst: 0,
})
type Pose = ReturnType<typeof rest>
const keys = Object.keys(rest()) as (keyof Pose)[]

function sample(time: number, motion: TRexMotion): Pose {
    const depth = motion === 'walk' || motion === 'bite' ? 0.5 : 1
    const b = wave(time, 3.2)
    const pose = {
        ...rest(), scaleX: 1 - 0.006 * depth * b, scaleY: 1 + 0.012 * depth * b,
        head: 1.2 * depth * wave(time, 3.2, 0.15), jaw: 2 + 2 * wave(time, 3.2, 0.2),
        tail: 4 * wave(time, 2.56, 0.35), arm_front: 3 * wave(time, 3.2, 0.3),
        arm_back: 3 * wave(time, 3.2, 0.45), lookX: 1.5 * wave(time, 7),
    }
    if (motion === 'walk') {
        const step = wave(time, 0.8)
        return { ...pose, y: -4 * Math.abs(step), tilt: 1.5 * step,
            head: 2 * wave(time, 0.4), jaw: 3, tail: -7 * step, arm_front: 7 * step,
            arm_back: -7 * step, leg_front: 9 * step, leg_back: -9 * step,
            leg_frontLift: 12 * Math.max(0, step), leg_backLift: 12 * Math.max(0, -step), lookX: -1.5 }
    }
    if (motion === 'bite') {
        const u = (time % 0.55) / 0.55
        const snap = u >= 0.6 ? Math.sin(Math.PI * (u - 0.6) / 0.4) : 0
        return { ...pose, jaw: u < 0.6 ? 14 - 28 * ease(u / 0.6) : -14 + 28 * ((u - 0.6) / 0.4) ** 2,
            head: 6 * (1 - ease(u / 0.6)) - 6 * snap, x: 2 * wave(time, 0.11) * snap,
            tail: 10 * wave(time, 0.55), arm_front: 10 + 6 * wave(time, 0.55),
            arm_back: 8 + 6 * wave(time, 0.55, 0.2), happy: snap > 0.3 ? 1 : 0, browY: -2 }
    }
    if (motion === 'roar') {
        const u = (time % 2.6) / 2.6
        if (u < 0.3) {
            const k = ease(u / 0.3)
            return { ...rest(), y: 5 * k, scaleY: 1 - 0.06 * k, scaleX: 1 + 0.03 * k,
                head: -6 * k, jaw: 14 * k, tail: 6 * k, browTilt: -12 * k, browY: 3 * k, arm_front: -6 * k }
        }
        const r = u < 0.75 ? 1 : 1 - ease((u - 0.75) / 0.25)
        const k = r * ease((u - 0.3) / 0.12)
        const shake = wave(time, 0.09)
        return { ...rest(), x: 2.5 * shake * k, y: -4 * k, scaleY: 1 + 0.04 * k, scaleX: 1 - 0.02 * k,
            head: 10 * k, jaw: 14 - 30 * k, tail: -12 * k + 3 * shake * k,
            arm_front: 26 * k, arm_back: 22 * k, browTilt: -12 * r, browY: 3 * r, burst: k }
    }
    return pose
}

export function createTRexRig(root: HTMLElement) {
    const poseGroup = root.querySelector<SVGGElement>('[data-trex-pose]')!
    const parts = Object.fromEntries(Object.keys(pivots).map(id => [id, root.querySelector<SVGGElement>(`[data-joint="${id}"]`)!]))
    const jaw = root.querySelector<SVGGElement>('[data-joint="jaw"]')!
    const mouth = root.querySelector<SVGPathElement>('[data-joint="mouth"]')!
    const lip = root.querySelector<SVGPathElement>('[data-joint="far_lip"]')!
    const eyelid = root.querySelector<SVGPathElement>('[data-joint="eyelid"]')!
    const pupil = root.querySelector<SVGEllipseElement>('[data-joint="pupil"]')!
    const highlight = root.querySelector<SVGCircleElement>('[data-joint="highlight"]')!
    const happyEye = root.querySelector<SVGPathElement>('[data-trex-happy-eye]')!
    const brow = root.querySelector<SVGPathElement>('[data-joint="brow"]')!
    const burst = root.querySelector<SVGGElement>('[data-trex-burst]')!
    let current: TRexMotion | null = null
    let start = 0
    let from: Pose | null = null
    let lastPose = rest()

    return (time: number, motion: TRexMotion, immediate = false) => {
        if (current !== motion) {
            from = current === null ? null : { ...lastPose }
            current = motion
            start = time
            root.dataset.motion = motion
        }
        const localTime = time - start
        const to = sample(localTime, motion)
        const pose = { ...to }
        if (from && !immediate && localTime < 0.3) {
            const k = ease(localTime / 0.3)
            for (const key of keys) pose[key] = from[key] + (to[key] - from[key]) * k
        } else from = null
        lastPose = pose
        poseGroup.setAttribute('transform', `translate(${pose.x} ${pose.y}) rotate(${pose.tilt} 260 462)`)
        for (const [id, part] of Object.entries(parts)) {
            const [x, y] = pivots[id]
            const scale = bodyParts.has(id) ? `translate(270 414) scale(${pose.scaleX} ${pose.scaleY}) translate(-270 -414) ` : ''
            const lift = id.startsWith('leg_') ? `translate(0 ${-pose[`${id}Lift` as keyof Pose]}) ` : ''
            part.setAttribute('transform', `${scale}${lift}rotate(${pose[id as keyof Pose] ?? 0} ${x} ${y})`)
        }
        const angle = pose.jaw
        jaw.setAttribute('transform', `rotate(${angle} 270 168)`)
        // Stretch the mouth between the skull and the jaw, as the Flutter painter does.
        const point = (x: number, y: number, k = 1) => {
            const a = angle * k * Math.PI / 180
            return `${270 + (x - 270) * Math.cos(a) - (y - 168) * Math.sin(a)},${168 + (x - 270) * Math.sin(a) + (y - 168) * Math.cos(a)}`
        }
        mouth.setAttribute('d', `M146,170 C180,178 214,180 250,174 C258,170 264,164 268,158 C${point(270, 184)} ${point(252, 210)} ${point(222, 226)} C${point(190, 240)} ${point(150, 240)} ${point(125, 230)} C${point(116, 226)} ${point(108, 220)} ${point(104, 214)} C${point(108, 209)} ${point(116, 205)} ${point(128, 202)} C${point(142, 198, 0.5)} 152,190 152,176 Z`)
        lip.setAttribute('transform', `rotate(${-angle} 270 168)`)
        lip.setAttribute('d', `M152,180 C151,191 ${point(142, 198, 0.5)} ${point(128, 202)} C${point(116, 205)} ${point(108, 209)} ${point(104, 214)}`)
        pupil.setAttribute('transform', `translate(${pose.lookX} 0)`)
        highlight.setAttribute('transform', `translate(${pose.lookX} 0)`)
        pupil.setAttribute('opacity', String(1 - pose.happy))
        highlight.setAttribute('opacity', String(1 - pose.happy))
        happyEye.setAttribute('opacity', String(pose.happy))
        brow.setAttribute('transform', `translate(0 ${pose.browY}) rotate(${pose.browTilt} 268 84)`)
        const blinkTime = time % 4.3
        const u = blinkTime < 0.18 ? blinkTime / 0.18 : 0
        const blink = (u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6) * (1 - pose.happy)
        eyelid.setAttribute('d', `M242,97 H266 V${97 + 35 * blink} H242 Z`)
        burst.setAttribute('opacity', String(pose.burst))
    }
}
