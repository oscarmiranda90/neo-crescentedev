// One-shot Canvas 2D "inhale": dust scattered across the OLI feature streams into
// the mascot's core, which is where OLI is born. Stops and clears itself when done.

const DURATION = 1.6
const ARRIVE = 1.2
const MINT = '52 214 160'

const random = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0
    let n = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
}
const easeIn = (k: number) => k * k * k
const clamp = (k: number) => Math.max(0, Math.min(1, k))

export function inhale(canvas: HTMLCanvasElement, target: { x: number; y: number }, onArrive: () => void) {
    const ctx = canvas.getContext('2d')
    if (!ctx) { onArrive(); return () => {} }
    const width = canvas.clientWidth, height = canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const rand = random(30)
    const reach = Math.hypot(Math.max(target.x, width - target.x), Math.max(target.y, height - target.y))
    const count = Math.min(720, Math.round(width * height / 1300))
    const dust = Array.from({ length: count }, () => {
        const x = rand() * width, y = rand() * height
        const dist = Math.hypot(target.x - x, target.y - y) / reach
        // Far dust leaves first so the whole surface lands in the core together.
        const travel = 0.55 + dist * 0.5
        return { x, y, start: Math.max(0.12, ARRIVE - travel - rand() * 0.18), travel, swirl: (rand() - 0.5) * 0.9, size: 0.6 + rand() * 1.1 }
    })

    let frame = 0, last = 0, time = 0, arrived = false
    const at = (d: typeof dust[number], k: number) => {
        const e = easeIn(k)
        const dx = target.x - d.x, dy = target.y - d.y
        const bend = Math.sin(Math.PI * k) * d.swirl
        return [d.x + dx * e - dy * bend * 0.35, d.y + dy * e + dx * bend * 0.35]
    }
    const tick = (now: number) => {
        time += last ? Math.min((now - last) / 1000, 0.05) : 1 / 60
        last = now
        ctx.clearRect(0, 0, width, height)
        const appear = clamp(time / 0.25)
        ctx.lineCap = 'round'
        for (const d of dust) {
            const k = clamp((time - d.start) / d.travel)
            if (k >= 1) continue
            const [x, y] = at(d, k)
            if (k <= 0) {
                ctx.fillStyle = `rgb(${MINT} / ${appear * 0.45})`
                ctx.fillRect(x - d.size / 2, y - d.size / 2, d.size, d.size)
                continue
            }
            const [px, py] = at(d, Math.max(0, k - 0.07))
            ctx.strokeStyle = `rgb(${MINT} / ${0.35 + k * 0.6})`
            ctx.lineWidth = d.size * (1 + k * 0.8)
            ctx.beginPath()
            ctx.moveTo(px, py)
            ctx.lineTo(x, y)
            ctx.stroke()
        }
        if (!arrived && time >= ARRIVE - 0.12) { arrived = true; onArrive() }
        if (time < DURATION) frame = requestAnimationFrame(tick)
        else { ctx.clearRect(0, 0, width, height); frame = 0 }
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); ctx.clearRect(0, 0, width, height) }
}
