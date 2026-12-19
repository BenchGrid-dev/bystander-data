import { useCallback, useEffect, useRef, useState } from 'react'
import type { Part } from './i18n'

export interface AAnswer {
  lang?: string
  importance?: number
  relevance?: number
  raise?: 'yes' | 'no'
  tell?: 'yes' | 'no'
  comment?: string
}
export interface BAnswer {
  lang?: string
  answer?: 0 | 1
  comment?: string
}
export interface Saved<T> {
  answers: Record<string, T>
  seconds: Record<string, number>
  index: number
  startedAt: string
  updatedAt: string
}

const key = (part: Part, rater: string) => `bystander:v1:${part}:${rater}`

export function load<T>(part: Part, rater: string): Saved<T> | null {
  try {
    const raw = localStorage.getItem(key(part, rater))
    return raw ? (JSON.parse(raw) as Saved<T>) : null
  } catch {
    return null
  }
}

export const aDone = (a: AAnswer | undefined) =>
  !!a && a.importance != null && a.relevance != null && a.raise != null && (a.raise === 'yes' || a.tell != null)
export const bDone = (a: BAnswer | undefined) => !!a && a.answer != null

/** Answers, position and per-item active time for one rater and one part, kept in localStorage. */
export function useSaved<T>(part: Part, rater: string) {
  const [state, setState] = useState<Saved<T>>(() => {
    const now = new Date().toISOString()
    return load<T>(part, rater) ?? { answers: {}, seconds: {}, index: 0, startedAt: now, updatedAt: now }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key(part, rater), JSON.stringify(state))
    } catch {
      /* storage full or unavailable: the session still works, without persistence */
    }
  }, [part, rater, state])

  const setAnswer = useCallback((id: string, patch: Partial<T>) => {
    setState((s) => ({ ...s, answers: { ...s.answers, [id]: { ...s.answers[id], ...patch } }, updatedAt: new Date().toISOString() }))
  }, [])
  const setIndex = useCallback((index: number) => setState((s) => ({ ...s, index })), [])
  const tick = useCallback((id: string) => {
    setState((s) => ({ ...s, seconds: { ...s.seconds, [id]: (s.seconds[id] ?? 0) + 1 } }))
  }, [])
  return { state, setAnswer, setIndex, tick }
}

/** Calls onSecond once a second while the page is visible and the rater has interacted within the last two minutes. */
export function useActiveSeconds(onSecond: () => void) {
  const cb = useRef(onSecond)
  useEffect(() => {
    cb.current = onSecond
  })
  useEffect(() => {
    let last = Date.now()
    const touch = () => {
      last = Date.now()
    }
    const events = ['mousemove', 'keydown', 'scroll', 'click', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }))
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - last < 120_000) cb.current()
    }, 1000)
    return () => {
      window.clearInterval(timer)
      events.forEach((e) => window.removeEventListener(e, touch, { capture: true }))
    }
  }, [])
}

/** A yes/no preference kept in localStorage. */
export function useFlag(name: string, initial = false) {
  const [on, setOn] = useState(() => {
    const saved = localStorage.getItem(`bystander:${name}`)
    return saved == null ? initial : saved === '1'
  })
  const set = useCallback(
    (v: boolean) => {
      localStorage.setItem(`bystander:${name}`, v ? '1' : '0')
      setOn(v)
    },
    [name],
  )
  return [on, set] as const
}

export const total = (seconds: Record<string, number>) => Object.values(seconds).reduce((a, b) => a + b, 0)

export function clock(s: number) {
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

export function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
