import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDown, ArrowRight, ArrowUpRight, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useLandingMotion } from '@/hooks/useLandingMotion'
import FactoryScene from '@/components/motion/FactoryScene'
import { oliHackathon } from '@/data/hackathons'

const TITLE_MS = 3600

export default function Hero() {
    const { t } = useTranslation()
    const { paused, reduced } = useLandingMotion()
    const titles = [t('hero.title'), t('hero.title_alt')]
    const [titleIndex, setTitleIndex] = useState(0)

    /** Alternate the two titles; holds on pause, reduced motion or a hidden tab. */
    useEffect(() => {
        if (paused || reduced) return
        const id = window.setInterval(() => {
            if (!document.hidden) setTitleIndex((i) => (i + 1) % 2)
        }, TITLE_MS)
        return () => window.clearInterval(id)
    }, [paused, reduced])

    const scrollTo =(id: string) => document.getElementById(id)?.scrollIntoView({ behavior: reduced || paused ? 'instant' : 'smooth' })

    return (
        <section className={`landing-hero ${reduced ? 'is-reduced' : ''} ${paused ? 'is-paused' : ''}`} aria-labelledby="hero-title">
            <div className="landing-hero__grid max-w-5xl mx-auto px-6 w-full">
                <div className="landing-hero__copy">
                    <div className="landing-hero__copy-body">
                        <h1 id="hero-title" className="hero-title font-bold">
                            <span className="sr-only">{titles.join(' / ')}</span>
                            <span className="hero-rotator" aria-hidden="true">
                                {titles.map((title, i) => (
                                    <span key={title} data-active={i === titleIndex}>
                                        {title}<span className="text-main">.</span>
                                    </span>
                                ))}
                            </span>
                        </h1>
                        <p className="hero-byline text-lg font-semibold">
                            {t('hero.greeting')} <span className="hero-name">{t('hero.name')}.</span>
                        </p>
                        <p className="text-lg leading-relaxed max-w-lg">{t('hero.subtitle')}</p>
                        <div className="hero-actions flex flex-wrap items-center gap-4">
                            <Button size="lg" onClick={() => scrollTo('projects')}>
                                {t('hero.cta_projects')} <ArrowRight size={18} aria-hidden="true" />
                            </Button>
                            <Button size="lg" variant="outline" onClick={() => scrollTo('contact')}>
                                {t('hero.cta_contact')}
                            </Button>
                            <a href="https://linkedin.com/in/oscarcrescente" target="_blank" rel="noopener noreferrer"
                                className="inline-flex gap-1 items-center text-sm font-semibold underline underline-offset-4 py-2">
                                {t('hero.cta_linkedin')} <ArrowUpRight size={16} aria-hidden="true" />
                            </a>
                        </div>
                    </div>
                    <a href="#hackathons" onClick={(event) => { event.preventDefault(); scrollTo('hackathons') }}
                        className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-bold underline underline-offset-4">
                        <Trophy size={18} aria-hidden="true" />
                        {t('hackathons.heroLink', { result: t(`hackathons.results.${oliHackathon.result}.title`) })}
                        <ArrowDown size={16} aria-hidden="true" />
                    </a>
                    <div className="hero-foot">
                        <p>{t('hero.disciplines')}</p>
                        <button type="button" onClick={() => scrollTo('about')} className="inline-flex items-center gap-2 font-semibold">
                            {t('hero.scroll')} <ArrowDown size={16} aria-hidden="true" />
                        </button>
                    </div>
                </div>
                <FactoryScene paused={paused} reduced={reduced} />
            </div>
        </section>
    )
}
