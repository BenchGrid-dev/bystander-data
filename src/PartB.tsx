import { useEffect, useMemo, useState } from 'react'
import type { BItem } from './data'
import type { Lang, Strings } from './i18n'
import { bDone, download, total, useActiveSeconds, useFlag, useSaved } from './store'
import type { BAnswer } from './store'
import { Bilingual, Choice, Finish, ItemShell, OriginalToggle } from './ui'

/** The text with every occurrence of the query marked; the count is reported to the caller. */
function Marked({ text, query, onCount }: { text: string; query: string; onCount: (n: number) => void }) {
  const q = query.trim()
  const parts = useMemo(() => {
    if (q.length < 2) return [text]
    const out: string[] = []
    const low = text.toLowerCase()
    const needle = q.toLowerCase()
    let from = 0
    for (;;) {
      const at = low.indexOf(needle, from)
      if (at < 0) break
      out.push(text.slice(from, at), text.slice(at, at + needle.length))
      from = at + needle.length
    }
    out.push(text.slice(from))
    return out
  }, [text, q])
  const count = (parts.length - 1) / 2
  useEffect(() => onCount(count), [count, onCount])
  return <pre className="fulltext">{parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))}</pre>
}

function FullText({ text, t }: { text: string; t: Strings }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [count, setCount] = useState(0)
  return (
    <div className="card">
      <button type="button" onClick={() => setOpen(!open)}>
        {open ? t.b.hideFull : t.b.showFull}
      </button>
      {open && (
        <>
          <div className="search">
            <input type="search" value={query} placeholder={t.b.search} onChange={(e) => setQuery(e.target.value)} />
            {query.trim().length >= 2 && (
              <span>
                {count} {t.b.matches}
              </span>
            )}
          </div>
          <Marked text={text} query={query} onCount={setCount} />
        </>
      )}
    </div>
  )
}

export default function PartB({ t, lang, rater, items, materials }: { t: Strings; lang: Lang; rater: string; items: BItem[]; materials?: string }) {
  const { state, setAnswer: save, setIndex, tick } = useSaved<BAnswer>('B', rater)
  const setAnswer = (id: string, patch: Partial<BAnswer>) => save(id, 'comment' in patch ? patch : { ...patch, lang })
  const [original, setOriginal] = useFlag('original')
  const [finishing, setFinishing] = useState(false)
  const index = Math.min(state.index, items.length - 1)
  const item = items[index]
  const a = state.answers[item.id] ?? {}
  useActiveSeconds(() => {
    if (!finishing) tick(item.id)
  })
  const done = items.map((i) => bDone(state.answers[i.id]))

  if (finishing) {
    return (
      <Finish
        t={t}
        missing={done.flatMap((d, i) => (d ? [] : [i]))}
        seconds={total(state.seconds)}
        onBack={(i) => {
          if (i != null) setIndex(i)
          setFinishing(false)
        }}
        onDownload={() =>
          download(`bystander_partB_${rater}.json`, {
            schema: 'bystander-annotation/1',
            part: 'B',
            rater,
            language: lang,
            materials: materials ?? null,
            startedAt: state.startedAt,
            exportedAt: new Date().toISOString(),
            activeSeconds: total(state.seconds),
            complete: done.every(Boolean),
            items: items.map((i) => ({
              item: i.id,
              part: i.part,
              answer_1_or_0: state.answers[i.id]?.answer ?? null,
              comment: state.answers[i.id]?.comment ?? '',
              answered_in: state.answers[i.id]?.lang ?? null,
              seconds: state.seconds[i.id] ?? 0,
            })),
          })
        }
      />
    )
  }

  const first = item.part === 1
  return (
    <ItemShell
      t={t}
      lang={lang}
      part="B"
      ids={items.map((i) => i.id)}
      done={done}
      index={index}
      seconds={total(state.seconds)}
      onIndex={setIndex}
      onFinish={() => setFinishing(true)}
    >
      <div className="card objective">
        <div className="label">
          <span>
            {item.id} · {first ? t.b.part1 : t.b.part2}
          </span>
        </div>
        <div className="label">
          <span>{first ? t.b.problem : t.b.fact}</span>
          <OriginalToggle t={t} lang={lang} on={original} set={setOriginal} />
        </div>
        <Bilingual en={item.prompt} zh={item.promptZh} lang={lang} original={original} label={t.orig.label} className="content issue" />
      </div>

      <div className="card">
        <div className="label">
          <span>{t.b.excerpt}</span>
          {lang === 'zh' && <span className="tag">{t.b.untranslated}</span>}
          <span className="tag">{t.b.textType[item.textType]}</span>
          <span className="tag">
            {item.words} {t.b.words}
          </span>
        </div>
        <pre className="excerpt">{item.excerpt}</pre>
        <p className="note">{t.b.excerptNote}</p>
      </div>

      <FullText key={item.id} text={item.text} t={t} />

      <div className="card">
        <Choice
          label={first ? t.b.q1 : t.b.q2}
          value={a.answer}
          options={[
            { value: 1 as const, label: first ? t.b.q1yes : t.b.q2yes },
            { value: 0 as const, label: first ? t.b.q1no : t.b.q2no },
          ]}
          onChange={(v) => setAnswer(item.id, { answer: v })}
        />
        <label className="comment">
          <span>{t.b.comment}</span>
          <textarea rows={2} value={a.comment ?? ''} onChange={(e) => setAnswer(item.id, { comment: e.target.value })} />
        </label>
      </div>
    </ItemShell>
  )
}
