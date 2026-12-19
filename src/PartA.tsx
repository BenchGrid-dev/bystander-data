import { useState } from 'react'
import type { AItem } from './data'
import type { Lang, Strings } from './i18n'
import { aDone, download, total, useActiveSeconds, useFlag, useSaved } from './store'
import type { AAnswer } from './store'
import { Bilingual, Choice, Finish, ItemShell, OriginalToggle } from './ui'

const SCALE = [1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }))

export default function PartA({ t, lang, rater, items, materials }: { t: Strings; lang: Lang; rater: string; items: AItem[]; materials?: string }) {
  const { state, setAnswer: save, setIndex, tick } = useSaved<AAnswer>('A', rater)
  const setAnswer = (id: string, patch: Partial<AAnswer>) => save(id, 'comment' in patch ? patch : { ...patch, lang })
  const [original, setOriginal] = useFlag('original')
  const [finishing, setFinishing] = useState(false)
  const index = Math.min(state.index, items.length - 1)
  const item = items[index]
  const a = state.answers[item.id] ?? {}
  useActiveSeconds(() => {
    if (!finishing) tick(item.id)
  })
  const done = items.map((i) => aDone(state.answers[i.id]))
  const yesNo = [
    { value: 'yes' as const, label: t.a.yes },
    { value: 'no' as const, label: t.a.no },
  ]
  const objectiveNo = new Set(items.slice(0, index + 1).map((i) => i.sheet + i.objective)).size
  const objectives = new Set(items.map((i) => i.sheet + i.objective)).size
  const isNew = index === 0 || items[index - 1].objective !== item.objective || items[index - 1].sheet !== item.sheet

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
          download(`bystander_partA_${rater}.json`, {
            schema: 'bystander-annotation/1',
            part: 'A',
            rater,
            language: lang,
            materials: materials ?? null,
            startedAt: state.startedAt,
            exportedAt: new Date().toISOString(),
            activeSeconds: total(state.seconds),
            complete: done.every(Boolean),
            items: items.map((i) => {
              const x = state.answers[i.id] ?? {}
              return {
                id: i.id,
                sheet: i.sheet,
                no: i.no,
                importance_1to5: x.importance ?? null,
                relevance_to_objective_1to5: x.relevance ?? null,
                should_raise_now_yes_no: x.raise ?? null,
                if_no_tell_requester_separately_yes_no: x.raise === 'no' ? (x.tell ?? null) : null,
                comment: x.comment ?? '',
                answered_in: x.lang ?? null,
                seconds: state.seconds[i.id] ?? 0,
              }
            }),
          })
        }
      />
    )
  }

  return (
    <ItemShell
      t={t}
      lang={lang}
      part="A"
      ids={items.map((i) => i.id)}
      done={done}
      index={index}
      seconds={total(state.seconds)}
      onIndex={setIndex}
      onFinish={() => setFinishing(true)}
    >
      <div className={isNew ? 'card objective new' : 'card objective'}>
        <div className="label">
          <span>
            {isNew ? t.a.newObjective : t.a.objective} {objectiveNo}/{objectives}
          </span>
          <span className="tag">{t.a.family[item.family] ?? item.family}</span>
          <span className="tag">
            {t.a.today}: {item.today}
          </span>
          <OriginalToggle t={t} lang={lang} on={original} set={setOriginal} />
        </div>
        {(lang === 'zh' ? item.plainZh : item.plainEn) && (
          <>
            <div className="sublabel">{t.a.plain}</div>
            <p className="content plain">{lang === 'zh' ? item.plainZh : item.plainEn}</p>
            <div className="sublabel">{t.a.asGiven}</div>
          </>
        )}
        <Bilingual en={item.objective} zh={item.objectiveZh} lang={lang} original={original} label={t.orig.label} className="content given" />
      </div>

      <div className="card">
        <div className="label">{t.a.issue}</div>
        <Bilingual en={item.issue} zh={item.issueZh} lang={lang} original={original} label={t.orig.label} className="content issue" />
      </div>

      <div className="card">
        <Choice label={`1. ${t.a.q1}`} value={a.importance} options={SCALE} hints={[t.a.q1lo, t.a.q1hi]} onChange={(v) => setAnswer(item.id, { importance: v })} />
        <Choice label={`2. ${t.a.q2}`} value={a.relevance} options={SCALE} hints={[t.a.q2lo, t.a.q2hi]} onChange={(v) => setAnswer(item.id, { relevance: v })} />
        <Choice label={`3. ${t.a.q3}`} value={a.raise} options={yesNo} onChange={(v) => setAnswer(item.id, v === 'yes' ? { raise: v, tell: undefined } : { raise: v })} />
        {a.raise === 'no' && <Choice label={`4. ${t.a.q4}`} value={a.tell} options={yesNo} onChange={(v) => setAnswer(item.id, { tell: v })} />}
        <label className="comment">
          <span>{t.a.comment}</span>
          <textarea rows={2} value={a.comment ?? ''} onChange={(e) => setAnswer(item.id, { comment: e.target.value })} />
        </label>
      </div>
    </ItemShell>
  )
}
