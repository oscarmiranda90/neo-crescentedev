import type { TRexMotion } from './trexRig'

interface Beat { motion: TRexMotion; seconds: number }

// A few steps, a look around, two chomps, then a full crouch-and-roar.
// The longer second pass keeps the companion from repeating one short gesture.
const stroll: Beat[] = [
    { motion: 'walk', seconds: 2.8 }, { motion: 'idle', seconds: 1.1 },
    { motion: 'bite', seconds: 1.1 }, { motion: 'idle', seconds: 0.6 },
    { motion: 'roar', seconds: 2.6 }, { motion: 'idle', seconds: 1.25 },
    { motion: 'walk', seconds: 5.5 }, { motion: 'idle', seconds: 2 },
    { motion: 'bite', seconds: 1.1 }, { motion: 'idle', seconds: 0.65 },
    { motion: 'walk', seconds: 4.8 }, { motion: 'roar', seconds: 2.6 },
    { motion: 'idle', seconds: 1.2 },
]
// The phone's short showcase starts with expressions so they appear before its next chapter.
const showcase: Beat[] = [
    { motion: 'idle', seconds: 0.8 }, { motion: 'bite', seconds: 1.1 },
    { motion: 'roar', seconds: 2.6 }, { motion: 'idle', seconds: 0.7 },
    { motion: 'walk', seconds: 2.8 }, { motion: 'idle', seconds: 1.4 },
]

/** Advances only with visible animation time, so pause/hidden/offscreen never skip an action. */
export function createTRexBehavior(mode: 'stroll' | 'showcase' = 'stroll') {
    const sequence = mode === 'showcase' ? showcase : stroll
    let index = 0
    let elapsed = 0
    return (dt: number): TRexMotion => {
        elapsed += dt
        while (elapsed >= sequence[index].seconds) {
            elapsed -= sequence[index].seconds
            index = (index + 1) % sequence.length
        }
        return sequence[index].motion
    }
}
