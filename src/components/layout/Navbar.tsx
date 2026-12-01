import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Globe, Menu, X } from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import Star38 from '@/components/stars/s38'

const SECTION_IDS = ['about', 'projects', 'hackathons', 'blog', 'contact']

function useActiveSection(pathname: string) {
    const [active, setActive] = useState<string>('')

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setActive(entry.target.id)
                    }
                })
            },
            { rootMargin: '-20% 0px -70% 0px', threshold: 0 }
        )

        SECTION_IDS.forEach((id) => {
            const el = document.getElementById(id)
            if (el) observer.observe(el)
        })

        return () => observer.disconnect()
    }, [pathname])

    return active
}

export default function Navbar() {
    const { t, i18n } = useTranslation()
    const [menuOpen, setMenuOpen] = useState(false)
    const { pathname, hash } = useLocation()
    const activeSection = useActiveSection(pathname)
    const navigate = useNavigate()
    const componentsActive = pathname === '/components' || pathname.startsWith('/components/')

    useEffect(() => {
        if (pathname !== '/' || !hash) return
        document.getElementById(hash.slice(1))?.scrollIntoView()
    }, [pathname, hash])

    const scrollTo = (id: string) => {
        if (pathname === '/') document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
        else navigate(`/#${id}`)
        setMenuOpen(false)
    }

    const toggleLang = () => {
        const next = i18n.language === 'en' ? 'es' : 'en'
        i18n.changeLanguage(next)
    }

    const links = [
        { label: t('nav.about'), id: 'about' },
        { label: t('nav.projects'), id: 'projects' },
        { label: t('nav.hackathons'), id: 'hackathons' },
        { label: t('nav.blog'), id: 'blog' },
        { label: t('nav.contact'), id: 'contact' },
    ]

    const nextLang = i18n.language === 'en' ? 'ES' : 'EN'

    return (
        <header className="sticky top-0 z-50 bg-background border-b-2 border-border">
            <nav aria-label="Main navigation" className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
                {/* Logo */}
                <button
                    onClick={() => {
                        if (pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' })
                        else { window.scrollTo(0, 0); navigate('/') }
                    }}
                    aria-label="Go to top of page"
                    className="font-mono font-bold text-lg hover:text-main transition-colors flex items-center gap-2"
                >
                    <Star38 size={20} color="currentColor" spinDuration={0} />
                    crescente.dev
                </button>

                {/* Desktop links */}
                <div className="hidden md:flex items-center gap-4 lg:gap-6">
                    {links.map((l) => (
                        <button
                            key={l.id}
                            onClick={() => scrollTo(l.id)}
                            className={[
                                'text-sm font-bold transition-colors underline-offset-4',
                                pathname === '/' && activeSection === l.id
                                    ? 'text-main underline'
                                    : 'hover:underline',
                            ].join(' ')}
                            aria-current={pathname === '/' && activeSection === l.id ? 'location' : undefined}
                        >
                            {l.label}
                        </button>
                    ))}

                    <NavLink to="/components" aria-current={componentsActive ? 'page' : undefined}
                        className={`text-sm font-bold underline-offset-4 ${componentsActive ? 'text-foreground underline decoration-main decoration-2' : 'hover:underline'}`}>
                        {t('nav.components')}
                    </NavLink>

                    {/* Lang toggle — shows current lang with globe icon */}
                    <button
                        onClick={toggleLang}
                        aria-label={i18n.language === 'en' ? 'Switch to Spanish' : 'Switch to English'}
                        className="font-mono text-sm border-2 border-border px-2 py-0.5 rounded-base shadow-shadow hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all flex items-center gap-1"
                    >
                        <Globe size={15} aria-hidden="true" />
                        {nextLang}
                    </button>
                </div>

                {/* Mobile hamburger */}
                <button
                    className="grid size-11 place-items-center md:hidden"
                    onClick={() => setMenuOpen((o) => !o)}
                    aria-label="Toggle menu"
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
                </button>
            </nav>

            {/* Mobile menu */}
            {menuOpen && (
                <div className="md:hidden border-t-2 border-black bg-main">
                    <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col gap-4">
                        {links.map((l) => (
                            <button
                                key={l.id}
                                onClick={() => scrollTo(l.id)}
                                className={[
                                    'text-left font-bold text-lg',
                                    pathname === '/' && activeSection === l.id ? 'text-foreground underline underline-offset-4' : '',
                                ].join(' ')}
                            >
                                {l.label}
                            </button>
                        ))}
                        <NavLink to="/components" onClick={() => setMenuOpen(false)}
                            className={`text-lg font-bold ${componentsActive ? 'underline underline-offset-4' : ''}`}>
                            {t('nav.components')}
                        </NavLink>
                        <Button variant="outline" size="sm" className="w-fit" onClick={toggleLang}>
                            <Globe size={15} aria-hidden="true" /> {i18n.language === 'en' ? 'Switch to ES' : 'Switch to EN'}
                        </Button>
                    </div>
                </div>
            )}
        </header>
    )
}
