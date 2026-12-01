import { ArrowLeft, Clipboard, Code2, Download } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import PaperPrint from '@/components/library/PaperPrint'
import paperSource from '@/components/library/PaperPrint.tsx?raw'
import boxSource from '@/components/library/ProductBox.tsx?raw'

const ProductBox = lazy(() => import('@/components/library/ProductBox'))
type Panel = 'preview' | 'code' | 'prompt'

function ImagePicker({ label, onChange }: { label: string; onChange: (src: string) => void }) {
  const { t } = useTranslation()
  const [invalid, setInvalid] = useState(false)
  return (
    <label className="grid gap-2 text-sm font-semibold">
      {label}
      <input type="file" accept="image/*" className="min-w-0 text-xs" onChange={async event => {
        const input = event.currentTarget
        const file = input.files?.[0]
        if (!file) return
        const url = URL.createObjectURL(file)
        const image = new Image()
        image.src = url
        try {
          await image.decode()
          if (input.isConnected && input.files?.[0] === file) {
            setInvalid(false)
            onChange(url)
            return
          }
        } catch {
          if (input.files?.[0] === file) setInvalid(true)
        }
        URL.revokeObjectURL(url)
      }} />
      {invalid && <span role="alert">{t('midnight.invalid')}</span>}
    </label>
  )
}

export default function MidnightComponent({ kind }: { kind: 'box' | 'paper' }) {
  const { t } = useTranslation()
  const box = kind === 'box'
  const name = box ? 'ProductBox' : 'PaperPrint'
  const title = box ? 'Product Box 3D' : 'Paper Print'
  const source = box ? boxSource : paperSource
  const initial = box ? '/midnight/box-front.webp' : '/midnight/coast.webp'
  const [image, setImage] = useState(initial)
  const [spine, setSpine] = useState('/midnight/box-spine.webp')
  const [intensity, setIntensity] = useState(83)
  const [panel, setPanel] = useState<Panel>('preview')
  const [notice, setNotice] = useState('')
  useEffect(() => () => { if (image.startsWith('blob:')) URL.revokeObjectURL(image) }, [image])
  useEffect(() => () => { if (spine.startsWith('blob:')) URL.revokeObjectURL(spine) }, [spine])
  useEffect(() => {
    const previous = document.title
    document.title = title + ' | crescente.dev'
    window.scrollTo(0, 0)
    return () => { document.title = previous }
  }, [title])
  const props = box ? 'cover="/cover.webp" spine="/spine.webp"' : `src="/image.webp" intensity={${intensity / 100}}`
  const usage = `import ${name} from './${name}'

export default function Example() {
  return <${name} ${props} alt="${t('midnight.alt')}" />
}`
  const setup = box ? 'npm install three@^0.187.0\nnpm install -D @types/three@^0.187.0' : ''
  const prompt = [t('midnight.integrate'), setup, usage, source].filter(Boolean).join('\n\n')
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
    anchor.download = name + '.tsx'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="components-page library-wrap library-detail">
      <Link className="inline-flex min-h-11 items-center gap-2 text-sm text-[var(--library-muted)] underline-offset-4 hover:text-foreground hover:underline" to="/components">
        <ArrowLeft size={16} aria-hidden="true" /> {t('nav.components')}
      </Link>
      <header className="library-detail-heading mb-7 mt-3 max-w-2xl">
        <h1>{title}</h1>
        <p className="mt-3 max-w-xl leading-relaxed text-[var(--library-muted)]">{t(`midnight.${kind}`)}</p>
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
      {panel === 'preview' && (
        <div className="grid overflow-hidden rounded-base border border-border bg-secondary-background min-[850px]:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="grid min-w-0 place-items-center bg-[#202933]">
            {box ? (
              <Suspense fallback={<img src={image} alt={t('midnight.cover')} />}>
                <ProductBox cover={image} spine={spine} alt={t('midnight.cover')} />
              </Suspense>
            ) : <PaperPrint src={image} alt={t('midnight.image')} intensity={intensity / 100} />}
          </div>
          <div className="grid content-start gap-6 p-5">
            <ImagePicker label={t(box ? 'midnight.cover' : 'midnight.image')} onChange={setImage} />
            {box ? <ImagePicker label={t('midnight.spine')} onChange={setSpine} /> : (
              <label className="grid gap-2 text-sm font-semibold">
                {t('midnight.intensity')} · {intensity}%
                <input type="range" min="0" max="100" value={intensity} onChange={e => setIntensity(Number(e.target.value))} />
              </label>
            )}
          </div>
        </div>
      )}
      {panel === 'code' && (
        <section className="grid gap-4 rounded-base border border-border p-5">
          <h2 className="text-xl">{t('components.integration')}</h2>
          <p>{t('midnight.setup', { file: name + '.tsx' })}</p>
          {setup && <pre className="overflow-auto text-sm">{setup}</pre>}
          <pre className="overflow-auto text-sm">{usage}</pre>
          <button className="library-button justify-self-start" onClick={download}><Download size={16} />{name}.tsx</button>
          <p className="text-sm">MIT · Oscar Crescente</p>
          <textarea readOnly aria-label={t('components.fullSource')} value={source} className="h-64 w-full rounded-base border border-border p-3 font-mono text-xs" />
        </section>
      )}
      {panel === 'prompt' && <textarea readOnly aria-label={t('components.prompt')} value={prompt} className="h-96 w-full rounded-base border border-border p-4 font-mono text-xs" />}
    </section>
  )
}
