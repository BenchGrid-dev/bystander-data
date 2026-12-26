import { useEffect, useState } from 'react'
import PartA from './PartA'
import PartB from './PartB'
import { normaliseCode, openBundle } from './data'
import type { Bundle } from './data'
import { UI } from './i18n'
import type { Lang, Part } from './i18n'
import { load } from './store'
import { Instructions } from './ui'

type Screen = 'home' | 'instr' | 'items'
type Theme = 'light' | 'dark'
type Problem = 'none' | 'needRater' | 'needCode' | 'badCode' | 'netError'

const initialLang = (): Lang => {
  const saved = localStorage.getItem('bystander:lang')
  if (saved === 'zh' || saved === 'en') return saved
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

/** The rater code and the access code may arrive in the link, after the # sign, where they are not sent to the server. */
const fromLink = (() => {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const code = params.get('code')
  const rater = params.get('rater')?.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24)
  if (code) localStorage.setItem('bystander:code', code)
  if (rater) localStorage.setItem('bystander:rater', rater)
  // Part B is no longer offered to raters; a link that carries part=B still opens it.
  if (params.get('part') === 'B') sessionStorage.setItem('bystander:partB', '1')
  if (code || rater || params.get('part')) window.history.replaceState(null, '', window.location.pathname + window.location.search)
  return { code, rater, parts: sessionStorage.getItem('bystander:partB') === '1' ? (['A', 'B'] as const) : (['A'] as const) }
})()

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang)
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'))
  const [rater, setRater] = useState(() => fromLink.rater || (localStorage.getItem('bystander:rater') ?? ''))
  const [code, setCode] = useState(() => fromLink.code || (localStorage.getItem('bystander:code') ?? ''))
  const [bundle, setBundle] = useState<Bundle | null>(null)
  const [part, setPart] = useState<Part | null>(null)
  const [screen, setScreen] = useState<Screen>('home')
  const [problem, setProblem] = useState<Problem>('none')
  const [opening, setOpening] = useState(false)
  const t = UI[lang]

  useEffect(() => {
    localStorage.setItem('bystander:lang', lang)
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    document.title = t.appTitle
  }, [lang, t.appTitle])

  const chooseTheme = (v: Theme) => {
    document.documentElement.dataset.theme = v
    localStorage.setItem('bystander:theme', v)
    setTheme(v)
  }

  const who = rater.trim()
  const choose = async (p: Part) => {
    if (!who) return setProblem('needRater')
    if (!normaliseCode(code)) return setProblem('needCode')
    setOpening(true)
    try {
      const opened = bundle ?? (await openBundle(code))
      localStorage.setItem('bystander:rater', who)
      localStorage.setItem('bystander:code', code)
      setBundle(opened)
      setProblem('none')
      setPart(p)
      setScreen('instr')
    } catch (e) {
      setProblem(e instanceof Error && e.message === 'code' ? 'badCode' : 'netError')
    } finally {
      setOpening(false)
    }
  }

  return (
    <div className="page">
      <header className="top">
        <button type="button" className="brand" onClick={() => setScreen('home')}>
          {t.appTitle}
          {screen !== 'home' && who && <span className="who"> · {who}</span>}
        </button>
        <div className="switches">
          <div className="lang" role="group" aria-label="Theme">
            {(['light', 'dark'] as const).map((v) => (
              <button key={v} type="button" className={theme === v ? 'on' : ''} aria-pressed={theme === v} onClick={() => chooseTheme(v)}>
                {t.theme[v]}
              </button>
            ))}
          </div>
          <div className="lang" role="group" aria-label="Language">
            {(['zh', 'en'] as const).map((l) => (
              <button key={l} type="button" className={lang === l ? 'on' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>
                {UI[l].langName}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main>
        {screen === 'home' && (
          <div className="card home">
            <p>{t.home.lead}</p>
            <div className="fields">
              <label className="field">
                <span>{t.home.rater}</span>
                <input
                  name="rater"
                  value={rater}
                  maxLength={24}
                  autoComplete="off"
                  onChange={(e) => {
                    setRater(e.target.value.replace(/[^A-Za-z0-9_-]/g, ''))
                    setProblem('none')
                  }}
                />
                <small>{t.home.raterHint}</small>
              </label>
              <label className="field">
                <span>{t.home.code}</span>
                <input
                  name="code"
                  value={code}
                  maxLength={40}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => {
                    setCode(e.target.value)
                    setBundle(null)
                    setProblem('none')
                  }}
                />
                <small>{t.home.codeHint}</small>
              </label>
            </div>
            {problem !== 'none' && <p className="warn">{t.home[problem]}</p>}
            {fromLink.parts.length > 1 && <div className="label">{t.home.choose}</div>}
            <div className="parts">
              {fromLink.parts.map((p) => (
                <button key={p} type="button" className="partbtn" disabled={opening} onClick={() => void choose(p)}>
                  <strong>{p === 'A' ? t.home.partA : t.home.partB}</strong>
                  <span>
                    {p === 'A' ? t.home.partAMeta : t.home.partBMeta}
                    {who && load(p, who) ? ` · ${t.home.resume}` : ''}
                  </span>
                </button>
              ))}
            </div>
            {opening && <p className="note">{t.home.opening}</p>}
            <p className="note">{t.home.storage}</p>
          </div>
        )}

        {screen === 'instr' && part && (
          <div className="card">
            <h2>
              {part === 'A' ? t.home.partA : t.home.partB} · {t.instr.title}
            </h2>
            <Instructions part={part} lang={lang} />
            <div className="navrow">
              <button type="button" onClick={() => setScreen('home')}>
                {t.instr.back}
              </button>
              <button type="button" className="primary" onClick={() => setScreen('items')}>
                {t.instr.begin}
              </button>
            </div>
          </div>
        )}

        {screen === 'items' && bundle && part === 'A' && <PartA key={who} t={t} lang={lang} rater={who} items={bundle.partA} materials={bundle.materials} />}
        {screen === 'items' && bundle && part === 'B' && <PartB key={who} t={t} lang={lang} rater={who} items={bundle.partB} materials={bundle.materials} />}
      </main>
    </div>
  )
}
