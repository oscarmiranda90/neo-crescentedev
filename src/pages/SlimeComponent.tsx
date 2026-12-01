import { ArrowLeft, Clipboard, Code2, Download, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import wasmUrl from 'canvaskit-wasm/bin/canvaskit.wasm?url'
import slimeCover from '@/assets/slime-canvas.webp'
import slimeSource from '@/components/library/SlimeCanvas.tsx?raw'
import { SlimeCanvas, slimeDefaults, type SlimeCanvasHandle, type SlimeOptions } from '@/components/library/SlimeCanvas'

const palette = [
  { id: 0, name: 'lime', color: '#94df32' }, { id: 1, name: 'grape', color: '#a86cf0' },
  { id: 2, name: 'rose', color: '#ff78ae' }, { id: 3, name: 'blue', color: '#45c8f3' },
] as const
const papers = ['cream', 'mint', 'lilac'] as const
type Panel = 'preview' | 'code' | 'prompt'

export default function SlimeComponent() {
  const { t } = useTranslation()
  const [panel, setPanel] = useState<Panel>('preview')
  const [options, setOptions] = useState<SlimeOptions>(slimeDefaults)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [notice, setNotice] = useState('')
  const canvas = useRef<SlimeCanvasHandle>(null)
  useEffect(() => {
    const title = document.title
    document.title = 'Slime Canvas | crescente.dev'
    window.scrollTo(0, 0)
    return () => { document.title = title }
  }, [])

  const code = slimeSource.replace(
    /export const slimeDefaults: SlimeOptions = \{[^\n]+\}/,
    `export const slimeDefaults: SlimeOptions = ${JSON.stringify(options)}`,
  )
  const usage = `npm install canvaskit-wasm@0.41.0

import wasmUrl from 'canvaskit-wasm/bin/canvaskit.wasm?url'
import { SlimeCanvas } from './SlimeCanvas'

export function Example() {
  return (
    <div style={{ height: 420 }}>
      <SlimeCanvas
        wasmUrl={wasmUrl}
        color={${options.color}}
        size={${options.size}}
        paper="${options.paper}"
        motion={${options.motion}}
      />
    </div>
  )
}`
  const prompt = `${t('components.promptIntro')}

${t('components.promptSetup')}

${usage}

SlimeCanvas.tsx
\`\`\`tsx
${code}
\`\`\``

  const copy = async (kind: 'code' | 'prompt') => {
    setNotice('')
    try {
      await navigator.clipboard.writeText(kind === 'code' ? code : prompt)
      setNotice(t(kind === 'code' ? 'components.copiedCode' : 'components.copiedPrompt'))
    } catch {
      setPanel(kind)
      setNotice(t('components.copyFailed'))
    }
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'SlimeCanvas.tsx'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <section className="components-page library-wrap library-detail">
      <Link className="inline-flex min-h-11 items-center gap-2 text-sm text-[var(--library-muted)] underline-offset-4 hover:text-foreground hover:underline" to="/components">
        <ArrowLeft size={16} aria-hidden="true" /> {t('nav.components')}
      </Link>
      <header className="library-detail-heading mb-7 mt-3 max-w-2xl">
        <h1>Slime Canvas</h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--library-muted)]">{t('components.description')}</p>
      </header>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="library-tabs" role="group" aria-label={t('components.views')}>
          {(['preview', 'code', 'prompt'] as const).map((tab) => (
            <button key={tab} type="button" aria-pressed={panel === tab} onClick={() => setPanel(tab)}
              className="library-button">
              {t(`components.${tab}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="library-button" onClick={() => void copy('prompt')}><Clipboard size={16} />{t('components.copyPrompt')}</button>
          <button type="button" className="library-button library-button-primary" onClick={() => void copy('code')}><Code2 size={16} />{t('components.copyCode')}</button>
        </div>
      </div>
      <p className={notice ? 'mb-3 text-sm font-semibold' : 'sr-only'} role="status">{notice}</p>
      <div hidden={panel !== 'preview'}>
        <div className="grid overflow-hidden rounded-base border border-border bg-secondary-background min-[850px]:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="flex min-w-0 flex-col">
            <div className="relative aspect-[1.2] overflow-hidden bg-[#f9f2df] sm:aspect-[1.85]">
              {status !== 'ready' && <img src={slimeCover} alt={t('components.coverAlt')} className="absolute inset-0 h-full w-full object-cover" width="820" height="460" />}
              <SlimeCanvas ref={canvas} {...options} wasmUrl={wasmUrl} label={t('components.canvasLabel')} onStatus={setStatus}
                className={`relative focus-visible:outline-2 focus-visible:outline-offset-[-5px] ${status !== 'ready' ? 'invisible' : ''}`} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border px-4 py-3">
              <button type="button" className="library-button library-button-primary" onClick={() => canvas.current?.launch()} disabled={status !== 'ready'}>{t('components.add')}</button>
              <button className="min-h-11 text-sm font-bold underline-offset-4 hover:underline disabled:opacity-45" disabled={status !== 'ready'} onClick={() => canvas.current?.stretch()}>
                {t('components.stretch')}
              </button>
              <button aria-label={t('components.reset')} className="ml-auto grid size-11 place-items-center rounded-md hover:bg-background disabled:opacity-45"
                disabled={status !== 'ready'} onClick={() => { canvas.current?.reset(); setOptions(slimeDefaults) }}>
                <RotateCcw size={19} aria-hidden="true" />
              </button>
            </div>
          </div>
          <aside className="space-y-5 border-t border-border p-4 min-[850px]:border-l min-[850px]:border-t-0 min-[850px]:p-5">
            <fieldset>
              <legend className="mb-2 font-bold">{t('components.color')}</legend>
              <div className="flex flex-wrap gap-1.5">
                {palette.map((entry) => (
                  <button key={entry.id} type="button" aria-label={t(`components.colors.${entry.name}`)} aria-pressed={options.color === entry.id}
                    onClick={() => setOptions({ ...options, color: entry.id })}
                    className={`grid size-11 place-items-center rounded-md border ${options.color === entry.id ? 'border-main' : 'border-transparent'}`}>
                    <span aria-hidden="true" style={{ background: entry.color }} className="size-7 rounded-full border border-black/35" />
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="block">
              <span className="flex justify-between gap-2 font-bold">{t('components.size')}<span className="text-sm tabular-nums">{options.size.toFixed(2)}×</span></span>
              <input aria-label={t('components.size')} type="range" min=".65" max="1.65" step=".05" value={options.size}
                className="mt-1 block h-9 w-full accent-main" onChange={(event) => setOptions({ ...options, size: Number(event.currentTarget.value) })} />
            </label>
            <label className="block space-y-1">
              <span className="font-bold">{t('components.paper')}</span>
              <select className="block min-h-11 w-full rounded-md border border-border bg-background px-2 text-sm"
                value={options.paper} onChange={(event) => setOptions({ ...options, paper: event.currentTarget.value as SlimeOptions['paper'] })}>
                {papers.map((paper) => <option key={paper} value={paper}>{t(`components.papers.${paper}`)}</option>)}
              </select>
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
              <input type="checkbox" checked={options.motion} className="size-4 accent-main"
                onChange={(event) => setOptions({ ...options, motion: event.currentTarget.checked })} />
              {t('components.motion')}
            </label>
          </aside>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--library-muted)]" aria-live="polite">{t(`components.status.${status}`)}</p>
      </div>
      {panel === 'code' && (
        <div className="space-y-5 rounded-base border border-border bg-secondary-background p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{t('components.integration')}</h2>
              <p className="mt-1 text-sm">{t('components.wasmNote')}</p>
              <p className="mt-2 text-sm font-semibold">MIT · Oscar Crescente</p>
            </div>
            <button type="button" className="library-button" onClick={download}><Download size={16} />SlimeCanvas.tsx</button>
          </div>
          <pre tabIndex={0} aria-label={t('components.integration')} className="max-w-full overflow-auto rounded-md border border-border bg-background p-4 text-xs leading-relaxed sm:text-sm">{usage}</pre>
          <details>
            <summary className="cursor-pointer py-2 text-sm font-bold">{t('components.fullSource')}</summary>
            <textarea readOnly aria-label={t('components.fullSource')} value={code} className="mt-2 block h-72 w-full resize-y rounded-md border border-border bg-background p-3 font-mono text-xs" />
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
