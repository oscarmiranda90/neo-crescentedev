import { ArrowLeft, Clipboard, Code2, Download, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import StickerPeel, { type StickerFinish } from '@/components/library/StickerPeel'
import source from '@/components/library/StickerPeel.tsx?raw'

const artwork = ['moth', 'saturn', 'koi', 'mushroom'] as const
const finishes = ['vinyl', 'holo'] as const
const artUrl = (art: (typeof artwork)[number]) => `/sticker-peel/${art}.webp`
type Panel = 'preview' | 'code' | 'prompt'

export default function StickerPeelComponent() {
  const { t } = useTranslation()
  const [art, setArt] = useState<(typeof artwork)[number]>('moth')
  const [finish, setFinish] = useState<StickerFinish>('vinyl')
  const [panel, setPanel] = useState<Panel>('preview')
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const title = document.title
    document.title = 'Sticker Peel | crescente.dev'
    window.scrollTo(0, 0)
    return () => { document.title = title }
  }, [])

  const usage = `import StickerPeel from './StickerPeel'

export function Example() {
  return (
    <div style={{ height: 360, background: '#f1e6ce' }}>
      <StickerPeel
        imageSrc="https://www.crescente.dev${artUrl(art)}"
        label=${JSON.stringify(t(`stickerPeel.art.${art}`))}
        width={180}
        finish="${finish}"
        peelBackHoverPct={25}
        peelBackActivePct={40}
        lightingIntensity={0.8}
      />
    </div>
  )
}`
  const prompt = `${t('stickerPeel.promptIntro')}

\`\`\`tsx
${usage}
\`\`\`

StickerPeel.tsx
\`\`\`tsx
${source}
\`\`\``

  const copy = async (kind: 'code' | 'prompt') => {
    setNotice('')
    try {
      await navigator.clipboard.writeText(kind === 'code' ? source : prompt)
      setNotice(t(kind === 'code' ? 'components.copiedCode' : 'components.copiedPrompt'))
    } catch {
      setPanel(kind)
      setNotice(t('components.copyFailed'))
    }
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'StickerPeel.tsx'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="components-page library-wrap library-detail">
      <Link className="inline-flex min-h-11 items-center gap-2 text-sm text-[var(--library-muted)] underline-offset-4 hover:text-foreground hover:underline" to="/components">
        <ArrowLeft size={16} aria-hidden="true" /> {t('nav.components')}
      </Link>
      <header className="library-detail-heading mb-7 mt-3 max-w-2xl">
        <h1>Sticker Peel</h1>
        <p className="mt-3 max-w-xl leading-relaxed text-[var(--library-muted)]">{t('stickerPeel.description')}</p>
      </header>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="library-tabs" role="group" aria-label={t('components.views')}>
          {(['preview', 'code', 'prompt'] as const).map((tab) => (
            <button key={tab} type="button" aria-pressed={panel === tab} onClick={() => setPanel(tab)}
              className="library-button">{t(`components.${tab}`)}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="library-button" onClick={() => void copy('prompt')}><Clipboard size={16} aria-hidden="true" />{t('components.copyPrompt')}</button>
          <button type="button" className="library-button library-button-primary" onClick={() => void copy('code')}><Code2 size={16} aria-hidden="true" />{t('components.copyCode')}</button>
        </div>
      </div>
      <p className={notice ? 'mb-3 text-sm font-semibold' : 'sr-only'} role="status">{notice}</p>
      <div hidden={panel !== 'preview'}>
        <div className="grid overflow-hidden rounded-base border border-border bg-secondary-background min-[850px]:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="sticker-demo-paper relative aspect-[1.2] min-h-60 sm:aspect-[1.85]">
            <div className="absolute inset-0">
              <StickerPeel key={revision} imageSrc={artUrl(art)} finish={finish} width={264} onStatus={setStatus}
                label={t('stickerPeel.stickerLabel', { artwork: t(`stickerPeel.art.${art}`) })} />
            </div>
            {status === 'error' && (
              <img src={artUrl(art)} alt={t(`stickerPeel.art.${art}`)}
                className="pointer-events-none absolute inset-0 m-auto w-[54%] max-w-60 object-contain" />
            )}
          </div>
          <aside className="space-y-5 border-t border-border p-4 min-[850px]:border-l min-[850px]:border-t-0 min-[850px]:p-5">
            <fieldset>
              <legend className="mb-2 font-bold">{t('stickerPeel.artwork')}</legend>
              <div className="grid grid-cols-4 gap-2">
                {artwork.map((item) => (
                  <button type="button" key={item} aria-pressed={art === item} aria-label={t(`stickerPeel.art.${item}`)}
                    onClick={() => setArt(item)} className="sticker-swatch" title={t(`stickerPeel.art.${item}`)}>
                    <img src={artUrl(item)} width="44" height="44" alt="" />
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 font-bold">{t('stickerPeel.finish')}</legend>
              <div className="library-tabs">
                {finishes.map((item) => (
                  <button key={item} type="button" className="library-button flex-1" aria-pressed={finish === item}
                    onClick={() => setFinish(item)}>{t(`stickerPeel.finishes.${item}`)}</button>
                ))}
              </div>
            </fieldset>
            <button type="button" className="library-button w-full" onClick={() => setRevision((value) => value + 1)}>
              <RotateCcw size={16} aria-hidden="true" />{t('components.reset')}
            </button>
          </aside>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--library-muted)]" aria-live="polite">{t(`stickerPeel.status.${status}`)}</p>
      </div>
      {panel === 'code' && (
        <div className="space-y-5 rounded-base border border-border bg-secondary-background p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{t('components.integration')}</h2>
              <p className="mt-1 text-sm">{t('stickerPeel.codeNote')}</p>
              <p className="mt-2 text-sm font-semibold">MIT · Oscar Crescente</p>
            </div>
            <button type="button" className="library-button" onClick={download}><Download size={16} aria-hidden="true" />StickerPeel.tsx</button>
          </div>
          <pre tabIndex={0} aria-label={t('components.integration')} className="max-w-full overflow-auto rounded-md border border-border bg-background p-4 text-xs leading-relaxed sm:text-sm">{usage}</pre>
          <details>
            <summary className="cursor-pointer py-2 text-sm font-bold">{t('components.fullSource')}</summary>
            <textarea readOnly aria-label={t('components.fullSource')} value={source} className="mt-2 block h-72 w-full resize-y rounded-md border border-border bg-background p-3 font-mono text-xs" />
          </details>
        </div>
      )}
      {panel === 'prompt' && (
        <div className="rounded-base border border-border bg-secondary-background p-4 sm:p-6">
          <h2 className="mb-2 text-xl font-bold">{t('components.prompt')}</h2>
          <p className="mb-3 text-sm">{t('components.promptDescription')}</p>
          <textarea readOnly aria-label={t('components.prompt')} value={prompt} className="block h-72 w-full resize-y rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed" />
        </div>
      )}
    </section>
  )
}
