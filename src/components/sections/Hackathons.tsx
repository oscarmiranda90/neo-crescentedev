import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { ArrowUpRight, Github } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import logo30x from '@/assets/30x-logo.svg'
import { Oli } from '@/components/oli/Oli'
import type { OliHandle, OliState } from '@/components/oli/Oli'
import Star38 from '@/components/stars/s38'
import { Button } from '@/components/ui/button'
import { oliHackathon } from '@/data/hackathons'
import { inhale } from './hackathonsField'
import './Hackathons.css'

const reducedQuery = '(prefers-reduced-motion: reduce)'
// After OLI's eyes first open, it holds the "aha" for a beat before celebrating.
const AWAKENING_MS = 1150

type Motion = 'static' | 'armed' | 'playing'

function usePrefersReducedMotion() {
    const [reduced, setReduced] = useState(() => matchMedia(reducedQuery).matches)
    useEffect(() => {
        const media = matchMedia(reducedQuery)
        const update = () => setReduced(media.matches)
        media.addEventListener('change', update)
        return () => media.removeEventListener('change', update)
    }, [])
    return reduced
}

function VenezuelaFlag() {
    return (
        <svg viewBox="0 0 36 24" width="36" height="24" aria-hidden="true" className="hackathons-flag">
            <path fill="#ffcf00" d="M0 0h36v8H0z" />
            <path fill="#003da5" d="M0 8h36v8H0z" />
            <path fill="#ef3340" d="M0 16h36v8H0z" />
            <g fill="#fff">
                {[[-6.8, 1.5], [-5.4, -0.1], [-3.5, -1.2], [-1.2, -1.8], [1.2, -1.8], [3.5, -1.2], [5.4, -0.1], [6.8, 1.5]].map(([x, y], i) => (
                    <path key={i} transform={`translate(${18 + x} ${12 + y})`} d="m0-1 .3.6.7.1-.5.5.1.7L0 .6l-.6.3.1-.7L-1-.3l.7-.1Z" />
                ))}
            </g>
        </svg>
    )
}

export default function Hackathons() {
    const { t } = useTranslation()
    const result = `hackathons.results.${oliHackathon.result}`
    const title = t(`${result}.title`)
    const reduced = usePrefersReducedMotion()
    const feature = useRef<HTMLElement>(null)
    const field = useRef<HTMLCanvasElement>(null)
    const stage = useRef<HTMLDivElement>(null)
    const oli = useRef<OliHandle>(null)
    const [motion, setMotion] = useState<Motion>(reduced ? 'static' : 'armed')
    const [awake, setAwake] = useState(false)
    const [oliState, setOliState] = useState<OliState>(reduced ? 'celebrating' : 'idle')
    const [celebrating, setCelebrating] = useState(false)
    const [inView, setInView] = useState(true)

    // Re-arm before paint if the motion preference changes, so content is only hidden
    // when the sequence will reveal it.
    useLayoutEffect(() => {
        setMotion(reduced ? 'static' : 'armed')
        setAwake(false)
        setOliState(reduced ? 'celebrating' : 'idle')
        setCelebrating(false)
    }, [reduced])

    useEffect(() => {
        const node = feature.current
        if (!node || motion !== 'armed') return
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) setMotion('playing')
        }, { rootMargin: '0px 0px -35% 0px' }) // viewport-relative: tall cards on short screens still play
        observer.observe(node)
        return () => observer.disconnect()
    }, [motion])

    // The section inhales into OLI's core once the mascot itself is on screen.
    useEffect(() => {
        const node = stage.current, canvas = field.current, article = feature.current
        if (!node || !canvas || !article || motion !== 'playing') return
        let cancel = () => {}
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return
            observer.disconnect()
            const box = article.getBoundingClientRect(), core = node.getBoundingClientRect()
            const x = core.left + core.width / 2 - box.left, y = core.top + core.width / 2 - box.top
            article.style.setProperty('--core-x', `${x}px`)
            article.style.setProperty('--core-y', `${y}px`)
            cancel = inhale(canvas, { x, y }, () => setAwake(true))
        }, { threshold: 0.55 })
        observer.observe(node)
        return () => { observer.disconnect(); cancel() }
    }, [motion])

    useEffect(() => {
        if (oliState !== 'understanding') return
        const timer = window.setTimeout(() => { setOliState('celebrating'); setCelebrating(true) }, AWAKENING_MS)
        return () => window.clearTimeout(timer)
    }, [oliState])

    // Loops in the sequence (the sun's slow turn) rest while the section is offscreen.
    useEffect(() => {
        const node = feature.current
        if (!node) return
        const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
        observer.observe(node)
        return () => observer.disconnect()
    }, [])

    const follow = (event: PointerEvent<HTMLElement>) => {
        const box = stage.current?.getBoundingClientRect()
        if (!box || event.pointerType !== 'mouse') return
        oli.current?.lookAt((event.clientX - box.left - box.width / 2) / box.width, (event.clientY - box.top - box.height / 2) / box.height)
    }

    return (
        <section id="hackathons" className="hackathons-section" aria-labelledby="hackathons-title">
            <div className="max-w-5xl mx-auto px-4">
                <div className="hackathons-heading">
                    <h2 id="hackathons-title" className="text-4xl sm:text-5xl font-bold">
                        {t('hackathons.heading')}<span className="text-main">.</span>
                    </h2>
                    <p>{t('hackathons.intro')}</p>
                </div>

                <article
                    ref={feature}
                    className="hackathon-feature"
                    aria-labelledby="oli-result"
                    data-motion={motion}
                    data-awake={awake || undefined}
                    data-celebrate={celebrating || undefined}
                    data-inview={inView}
                    onPointerMove={follow}
                    onPointerLeave={() => oli.current?.lookAt(0, 0)}
                >
                    {motion !== 'static' && <canvas ref={field} className="hackathon-field" aria-hidden="true" />}
                    <header className="hackathon-achievement">
                        <div className="hackathon-result-line">
                            <h3 id="oli-result" aria-label={title}>
                                {Array.from(title).map((letter, i) => (
                                    <span key={i} className="hackathon-letter" style={{ '--i': i } as CSSProperties}>{letter}</span>
                                ))}
                            </h3>
                            <span className="hackathon-sun" aria-hidden="true">
                                <Star38 color="#000" spinDuration={0} className="hackathon-sun-mark" />
                            </span>
                        </div>
                        <div className="hackathon-event-line">
                            <p className="hackathon-country"><VenezuelaFlag /> {t('hackathons.country')}</p>
                            <p>{t('hackathons.challenge', oliHackathon)} <span aria-hidden="true">/</span> {oliHackathon.year}</p>
                        </div>
                    </header>

                    <div className="hackathon-project">
                        <div className="hackathon-project-copy">
                            <h4 className="hackathon-reveal" style={{ '--d': '420ms' } as CSSProperties}>{oliHackathon.project}<span>.</span></h4>
                            <p className="hackathon-tagline hackathon-reveal" style={{ '--d': '520ms' } as CSSProperties}>{t('hackathons.tagline')}</p>
                            <p className="hackathon-description hackathon-reveal" style={{ '--d': '620ms' } as CSSProperties}>{t('hackathons.description')}</p>
                            <div className="hackathon-actions hackathon-reveal" style={{ '--d': '720ms' } as CSSProperties}>
                                <Button asChild size="lg">
                                    <a href={oliHackathon.liveUrl} target="_blank" rel="noopener noreferrer">
                                        {t('hackathons.visit')} <ArrowUpRight size={18} aria-hidden="true" />
                                    </a>
                                </Button>
                                <a className="hackathon-code" href={oliHackathon.repoUrl} target="_blank" rel="noopener noreferrer">
                                    <Github size={18} aria-hidden="true" /> {t('hackathons.code')} <ArrowUpRight size={15} aria-hidden="true" />
                                </a>
                            </div>
                        </div>
                        <figure className="hackathon-mascot">
                            <div ref={stage} className="hackathon-stage">
                                <Oli
                                    ref={oli}
                                    state={oliState}
                                    size={320}
                                    particles={1200}
                                    birth={!reduced}
                                    awake={awake}
                                    onBorn={() => setOliState('understanding')}
                                    label={t('hackathons.mascot')}
                                />
                                <span className="hackathon-shock" aria-hidden="true" />
                                <span className="hackathon-shock" aria-hidden="true" />
                            </div>
                            <figcaption className="hackathon-reveal hackathon-caption">{t('hackathons.mascotCaption')}</figcaption>
                        </figure>
                    </div>

                    <footer className="hackathon-credit hackathon-reveal" style={{ '--d': '900ms' } as CSSProperties}>
                        <p>{t(`${result}.story`)}</p>
                        <p>{t('hackathons.team')}
                            <strong>{oliHackathon.team.oscar} + <a className="hackathon-teammate" href={oliHackathon.team.whadyUrl} target="_blank" rel="noopener noreferrer">
                                {oliHackathon.team.whady} <ArrowUpRight size={13} aria-hidden="true" />
                            </a></strong>
                        </p>
                        <a className="hackathon-organizer" href={oliHackathon.eventUrl} target="_blank" rel="noopener noreferrer">
                            <img src={logo30x} width="90" height="36" alt="30X" />
                        </a>
                    </footer>
                </article>
                <p className="hackathon-scope">{t('hackathons.scope')}</p>
            </div>
        </section>
    )
}
