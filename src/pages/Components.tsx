import { ArrowUpRight, Layers, LayoutGrid, MousePointer2, Search, Waves, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import GalleryCard from '@/components/library/GalleryCard'
import { componentCatalog } from '@/data/componentCatalog'

const categories = [
  { id: 'all', icon: LayoutGrid },
  { id: 'textures', icon: Layers },
  { id: 'shaders', icon: Waves },
  { id: 'interactions', icon: MousePointer2 },
] as const

export default function Components() {
  const { t } = useTranslation()
  const [category, setCategory] = useState<(typeof categories)[number]['id']>('all')
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const title = document.title
    document.title = `${t('nav.components')} | crescente.dev`
    return () => { document.title = title }
  }, [t])
  useEffect(() => { window.scrollTo(0, 0) }, [])

  const term = query.trim().toLocaleLowerCase()
  const entries = componentCatalog.filter((entry) => (
    (category === 'all' || category === entry.category) &&
    [entry.title, t(entry.descriptionKey), t(`components.categories.${entry.category}`), entry.license]
      .some((value) => value.toLocaleLowerCase().includes(term))
  ))

  const clearSearch = () => {
    setQuery('')
    search.current?.focus()
  }

  return (
    <section className="components-page gallery-layout library-wrap">
      <header className="gallery-intro">
        <h1>{t('nav.components')}</h1>
        <p>{t('components.intro')}</p>
      </header>
      <aside className="gallery-sidebar">
        <div className="gallery-search">
          <Search size={17} aria-hidden="true" />
          <input ref={search} type="text" enterKeyHint="search" aria-label={t('components.search')}
            placeholder={t('components.search')} value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            onKeyDown={(event) => { if (event.key === 'Escape') clearSearch() }} />
          {query && <button type="button" onClick={clearSearch} aria-label={t('components.clearSearch')}><X size={16} aria-hidden="true" /></button>}
        </div>
        <div className="gallery-filters" role="group" aria-label={t('components.filterBy')}>
          {categories.map(({ id, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>
              <Icon size={17} aria-hidden="true" />
              {t(`components.categories.${id}`)}
            </button>
          ))}
        </div>
      </aside>
      <div className="gallery-results">
        <div className="gallery-heading">
          <h2>{t(`components.categories.${category}`)}</h2>
          <p role="status">{t('components.resultCount', { count: entries.length })}</p>
        </div>
        {entries.length ? (
          <ul className="gallery-grid">
            {entries.map((entry) => (
              <li key={entry.slug}>
                <GalleryCard to={`/components/${entry.slug}`} image={entry.image} clip={entry.clip} alt={t(entry.imageAltKey)}>
                  <div className="gallery-caption">
                    <div>
                      <h3>{entry.title}</h3>
                      <p className="gallery-meta">{t(`components.categories.${entry.category}`)} <span aria-hidden="true">·</span> {entry.license}</p>
                    </div>
                    <span className="gallery-arrow"><ArrowUpRight size={20} aria-hidden="true" /></span>
                  </div>
                </GalleryCard>
              </li>
            ))}
          </ul>
        ) : (
          <div className="gallery-empty">
            <p>{t('components.noResults')}</p>
            <button type="button" className="library-button" onClick={clearSearch}>{t('components.clearSearch')}</button>
          </div>
        )}
      </div>
    </section>
  )
}
