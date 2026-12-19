import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { INSTRUCTIONS } from './i18n'
import type { Lang, Part, Strings } from './i18n'
import { clock } from './store'

export function Choice<T extends string | number>(props: {
  label: string
  value: T | undefined
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  hints?: [string, string]
}) {
  return (
    <fieldset className="q">
      <legend>{props.label}</legend>
      <div className="choices">
        {props.options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            className={props.value === o.value ? 'choice on' : 'choice'}
            aria-pressed={props.value === o.value}
            onClick={() => props.onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
      {props.hints && (
        <div className="hints">
          <span>{props.hints[0]}</span>
          <span>{props.hints[1]}</span>
        </div>
      )}
    </fieldset>
  )
}

/** An item text. In Chinese the translation is shown, with the English original beneath it when asked for. */
export function Bilingual(props: { en: string; zh?: string; lang: Lang; original: boolean; className?: string; label: string }) {
  const translated = props.lang === 'zh' && !!props.zh
  return (
    <>
      <p className={props.className ?? 'content'} lang={translated ? 'zh-CN' : 'en'}>
        {translated ? props.zh : props.en}
      </p>
      {translated && props.original && (
        <div className="original" lang="en">
          <span>{props.label}</span>
          <p>{props.en}</p>
        </div>
      )}
    </>
  )
}

export function OriginalToggle({ t, lang, on, set }: { t: Strings; lang: Lang; on: boolean; set: (v: boolean) => void }) {
  if (lang !== 'zh') return null
  return (
    <button type="button" className="link small" aria-pressed={on} onClick={() => set(!on)}>
      {on ? t.orig.hide : t.orig.show}
    </button>
  )
}

export function Instructions({ part, lang }: { part: Part; lang: Lang }) {
  return (
    <div className="instr">
      {INSTRUCTIONS[part][lang].map((b, i) => (
        <section key={i}>
          {b.h && <h3>{b.h}</h3>}
          {b.p?.map((p, j) => <p key={j}>{p}</p>)}
          {b.table && (
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>{b.table[0].map((c, j) => <th key={j}>{c}</th>)}</tr>
                </thead>
                <tbody>
                  {b.table.slice(1).map((r, j) => (
                    <tr key={j}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {b.ul && <ul>{b.ul.map((x, j) => <li key={j}>{x}</li>)}</ul>}
        </section>
      ))}
    </div>
  )
}

/** Frame of the item screens: progress, time, navigation, the list of all items and the instructions on demand. */
export function ItemShell(props: {
  t: Strings
  lang: Lang
  part: Part
  ids: string[]
  done: boolean[]
  index: number
  seconds: number
  onIndex: (i: number) => void
  onFinish: () => void
  children: ReactNode
}) {
  const { t, ids, done, index, onIndex } = props
  const [panel, setPanel] = useState<'none' | 'overview' | 'instr'>('none')
  const nDone = done.filter(Boolean).length

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')) return
      if (e.key === 'ArrowRight' && index < ids.length - 1) onIndex(index + 1)
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, ids.length, onIndex])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [index])

  return (
    <div className="shell">
      <div className="bar">
        <div className="progress">
          <strong>
            {t.nav.item} {index + 1} {t.nav.of} {ids.length}
          </strong>
          <span>
            {nDone} {t.nav.done}
          </span>
          <span>
            {t.nav.elapsed} {clock(props.seconds)}
          </span>
        </div>
        <div className="bar-actions">
          <button type="button" className="link" onClick={() => setPanel(panel === 'overview' ? 'none' : 'overview')}>
            {t.nav.overview}
          </button>
          <button type="button" className="link" onClick={() => setPanel(panel === 'instr' ? 'none' : 'instr')}>
            {t.instr.show}
          </button>
        </div>
        <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={ids.length} aria-valuenow={nDone}>
          <div style={{ width: `${(100 * nDone) / ids.length}%` }} />
        </div>
      </div>

      {panel === 'overview' && (
        <div className="panel">
          <div className="grid">
            {ids.map((id, i) => (
              <button
                key={id}
                type="button"
                className={`cell${done[i] ? ' ok' : ''}${i === index ? ' cur' : ''}`}
                onClick={() => {
                  onIndex(i)
                  setPanel('none')
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}
      {panel === 'instr' && (
        <div className="panel">
          <Instructions part={props.part} lang={props.lang} />
        </div>
      )}

      {props.children}

      <div className="navrow">
        <button type="button" disabled={index === 0} onClick={() => onIndex(index - 1)}>
          {t.nav.prev}
        </button>
        {index < ids.length - 1 ? (
          <button type="button" className="primary" onClick={() => onIndex(index + 1)}>
            {t.nav.next}
          </button>
        ) : (
          <button type="button" className="primary" onClick={props.onFinish}>
            {t.nav.finish}
          </button>
        )}
      </div>
      {index < ids.length - 1 && (
        <div className="finishrow">
          <button type="button" className="link" onClick={props.onFinish}>
            {t.nav.finish}
          </button>
        </div>
      )}
    </div>
  )
}

export function Finish(props: { t: Strings; missing: number[]; seconds: number; onBack: (i?: number) => void; onDownload: () => void }) {
  const { t, missing } = props
  return (
    <div className="card finish">
      <h2>{t.fin.title}</h2>
      {missing.length === 0 ? (
        <p className="okline">{t.fin.complete}</p>
      ) : (
        <>
          <p className="warn">{t.fin.incomplete}</p>
          <div className="grid">
            {missing.map((i) => (
              <button key={i} type="button" className="cell" onClick={() => props.onBack(i)}>
                {i + 1}
              </button>
            ))}
          </div>
        </>
      )}
      <p>
        {t.fin.total}: {clock(props.seconds)}
      </p>
      <div className="navrow">
        <button type="button" onClick={() => props.onBack()}>
          {t.fin.back}
        </button>
        <button type="button" className="primary" onClick={props.onDownload}>
          {t.fin.download}
        </button>
      </div>
      <p className="note">{t.fin.send}</p>
    </div>
  )
}
