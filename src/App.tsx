import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { message, percent as pc, type Answer, type Suspect } from './engine/index.js'
import { EXAMPLES } from './examples.js'
import { judge, stop } from './read'
import { Wall } from './wall'

type State = 'idle' | 'reading' | 'answer' | 'leaving'
const wait = (ms: number) => new Promise(ok => setTimeout(ok, ms))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const nf = new Intl.NumberFormat('en')

export default function App() {
  const [state, setState] = useState<State>('idle'), [answer, setAnswer] = useState<Answer | null>(null), [log, setLog] = useState(''), [name, setName] = useState('')
  const [error, setError] = useState(''), [over, setOver] = useState(false), [busy, setBusy] = useState(false), [open, setOpen] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null), wall = useRef<Wall | null>(null), pick = useRef<HTMLInputElement>(null), field = useRef<HTMLTextAreaElement>(null), title = useRef<HTMLHeadingElement>(null), round = useRef(0)

  useLayoutEffect(() => { if (!box.current) { wall.current = null; return } const q = (s: string) => box.current!.querySelector(s) as HTMLElement; wall.current ??= new Wall(box.current!, q('.track'), q('.fire'), q('.hot span'), q('.beam'), q('canvas') as HTMLCanvasElement) }, [])

  const read = useCallback(async (job: { files: File[] } | { text: string; name: string }) => {
    if (!wall.current) return
    const mine = ++round.current, still = calm(), slow = setTimeout(() => { if (mine === round.current) setBusy(true) }, 250); setOver(false); setError('') // only a log that takes a while says so
    const fail = (m: string) => { wall.current?.clear(); setOpen(null); setAnswer(null); setState('idle'); setError(m) }
    let r; try { r = await judge(job) } catch (e) { if (mine === round.current) fail((e as Error).message); return } finally { clearTimeout(slow); if (mine === round.current) setBusy(false) }
    if (mine !== round.current) return
    const { text, name: from, answer: a } = r; if (!a) return fail('This file is empty.')
    setOpen(null)
    if (wall.current!.phase !== 'empty' && !still) { setState('leaving'); await wait(240); if (mine !== round.current) return }
    setAnswer(a); setLog(text); setName(from); setState('reading'); scrollTo({ top: 0, behavior: 'instant' })
    await wall.current!.show(text, a.proof[0] ? a.proof[0].line - 1 : -1, still, a.crashed)
    if (mine === round.current && a.proof[0] && !still) await wait(420) // let it burn for a moment before the answer
    if (mine !== round.current) return
    setState('answer'); requestAnimationFrame(() => title.current?.focus({ preventScroll: true }))
  }, [])
  const take = useCallback((files: File[]) => { if (files.length) read({ files }) }, [read])
  const say = useCallback((text: string, name: string) => { if (text.trim()) read({ text, name }) }, [read])
  const again = useCallback(() => { round.current++; stop(); setBusy(false); wall.current!.clear(); setState('idle'); setAnswer(null); setLog(''); setError(''); setOpen(null); scrollTo({ top: 0, behavior: 'instant' }); setTimeout(() => field.current?.focus({ preventScroll: true }), 30) }, [])

  useEffect(() => { // paste and drop work everywhere on the page
    let deep = 0
    const paste = (e: ClipboardEvent) => { const files = [...(e.clipboardData?.files || [])]; if (files.length) { e.preventDefault(); take(files); return } const t = e.clipboardData?.getData('text') || ''; if (t.trim()) { e.preventDefault(); say(t, 'pasted text') } }
    const has = (e: DragEvent) => [...(e.dataTransfer?.types || [])].some(t => t === 'Files' || t === 'text/plain')
    const enter = (e: DragEvent) => { if (has(e)) { deep++; e.preventDefault(); setOver(true) } }, leave = () => { if (--deep <= 0) { deep = 0; setOver(false) } }, move = (e: DragEvent) => { if (has(e)) e.preventDefault() }
    const drop = (e: DragEvent) => { e.preventDefault(); deep = 0; setOver(false); const f = [...(e.dataTransfer?.files || [])]; if (f.length) take(f); else { const t = e.dataTransfer?.getData('text') || ''; say(t, 'dropped text') } }
    const key = (e: KeyboardEvent) => { if (wall.current?.phase === 'moving' && ['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); wall.current.finish() } }
    const size = () => wall.current?.resize()
    addEventListener('paste', paste); addEventListener('dragenter', enter); addEventListener('dragleave', leave); addEventListener('dragover', move); addEventListener('drop', drop); addEventListener('keydown', key); addEventListener('resize', size)
    return () => { removeEventListener('paste', paste); removeEventListener('dragenter', enter); removeEventListener('dragleave', leave); removeEventListener('dragover', move); removeEventListener('drop', drop); removeEventListener('keydown', key); removeEventListener('resize', size) }
  }, [say, take])

  return (
    <div className="room" data-state={state} data-over={over || undefined} data-crashed={answer?.crashed}>
      <div className="glow" aria-hidden />
      <div className="wall" ref={box} data-phase="empty" aria-hidden onClick={() => wall.current?.finish()}>
        <div className="track" /><div className="beam" /><div className="fire"><i /><div className="hot"><span /></div><canvas /></div>
      </div>
      <div className="shade" aria-hidden />
      <header>
        <button className="mark" onClick={again} aria-label="whodunit, start again"><Lamp on={state === 'answer' && !!answer?.crashed} /><span>whodunit</span></button>
        {state === 'answer' ? <button className="quiet" onClick={again}>Another log</button> : state === 'idle' && <a className="quiet" href="https://github.com/fvtr/whodunit">GitHub</a>}
      </header>

      {state === 'idle' && <main className="ask">
        <h1>Your game crashed?<br /><em>Drop the log here.</em></h1>
        <p>It shows you who was there, how sure it is, and the lines that speak against them. If the log doesn’t settle it, it says so.</p>
        <div className="in">
          <textarea ref={field} rows={1} defaultValue="" onInput={e => { const v = e.currentTarget.value; if (v.length > 60) say(v, 'typed text') }} onKeyDown={e => { if (e.key === 'Enter' && e.currentTarget.value.trim()) { e.preventDefault(); say(e.currentTarget.value, 'typed text') } }} aria-label="Paste a crash report or a log" placeholder="Paste it here" spellCheck={false} />
          <button className="main" onClick={() => pick.current?.click()}>Choose a file</button>
          <input ref={pick} type="file" multiple accept=".txt,.log,.gz,.zip,text/plain" tabIndex={-1} aria-hidden onChange={e => { take([...(e.target.files || [])]); e.target.value = '' }} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <p className="try">No crash at hand? Try {EXAMPLES.map((x, i) => <span key={x.name}>{i === 0 ? '' : i === EXAMPLES.length - 1 ? ' or ' : ', '}<button onClick={() => say(x.text(), x.file)}>{x.name}</button></span>)}.</p>
        <p className="safe">Your log stays on this device. Nothing is uploaded.</p>
      </main>}

      {state === 'reading' && <p className="sr" role="status">Reading {nf.format(answer?.lines || 0)} lines.</p>}
      {(state === 'answer' || state === 'leaving') && answer && <Result a={answer} name={name} title={title} onOpen={line => setOpen(line)} onAgain={again} />}
      {over && <div className="drop" aria-hidden><b>Let go.</b></div>}
      {busy && <div className="drop" role="status"><b>Reading</b></div>}
      {open !== null && answer && <Whole log={log} a={answer} line={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

const Lamp = ({ on }: { on: boolean }) => <i className="lamp" data-on={on || undefined} aria-hidden />

function Result({ a, name, title, onOpen, onAgain }: { a: Answer; name: string; title: React.RefObject<HTMLHeadingElement | null>; onOpen: (line: number) => void; onAgain: () => void }) {
  const [copied, setCopied] = useState(false), t = useRef(0), e = a.env
  const copy = async () => {
    const m = message(a)
    try { await navigator.clipboard.writeText(m) } catch { const x = document.createElement('textarea'); x.value = m; x.className = 'sr'; document.body.append(x); x.select(); document.execCommand('copy'); x.remove() }
    setCopied(true); clearTimeout(t.current); t.current = window.setTimeout(() => setCopied(false), 2200)
  }
  const game = [e.minecraft && `Minecraft ${e.minecraft}`, e.loader && `${e.loader} ${e.loaderVersion || ''}`.trim(), e.javaMajor && `Java ${e.javaMajor}`].filter(Boolean).join(', ')
  const words = a.title.split(' ')
  return (
    <main className="result">
      <i className="wire" aria-hidden /><Lamp on={a.crashed} />
      <h1 ref={title} tabIndex={-1} aria-label={a.title} data-long={a.title.length > 44 || undefined}>{words.map((w, i) => <span key={i} aria-hidden><b style={{ animationDelay: `${380 + i * 60}ms` }}>{w}</b></span>).flatMap((x, i) => i ? [' ', x] : [x])}</h1>
      <div className="rest">
        {a.culprit && <p className="doubt">Likely, not certain.</p>}
        <p className="what">{a.what}</p>
        {a.suspects.length > 0 && a.crashed && <LineUp a={a} onOpen={onOpen} />}
        {a.steps.length > 0 && <section><h2>{!a.crashed ? 'What you can do' : a.culprit || !a.suspects.length ? 'How to fix it' : 'What to try'}</h2><ol>{a.steps.map(s => <li key={s}>{s}</li>)}</ol></section>}
        <div className="acts"><button className="main" onClick={copy}>{copied ? 'Copied' : 'Copy for a friend'}</button><button className="pill" onClick={() => onOpen(a.proof[0]?.line ?? 0)}>Show the log</button><button className="pill" onClick={onAgain}>Another log</button><span className="sr" role="status">{copied ? 'The answer is copied.' : ''}</span></div>
        <dl>{game && <div><dt>Your game</dt><dd>{game}</dd></div>}<div><dt>{a.crashed && a.proof[0] ? 'Where it broke' : 'The log'}</dt><dd>{a.proof[0] ? `Line ${nf.format(a.proof[0].line)} of ${nf.format(a.lines)}` : `${nf.format(a.lines)} lines read`}{name ? `, ${name}` : ''}</dd></div></dl>
      </div>
    </main>
  )
}

/** Up to three suspects in front of a height chart. How tall one stands is how likely it is. */
function LineUp({ a, onOpen }: { a: Answer; onOpen: (line: number) => void }) {
  const accused = a.verdict === 'accused' ? 1 : a.verdict === 'clash' ? 2 : 0, called = (s: Suspect) => s.name || s.id, gone = a.missing >= .1
  const chart = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false)
  // They stand up when somebody looks: on most screens the chart starts below the edge.
  useEffect(() => { const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { setSeen(true); o.disconnect() } }, { threshold: .6 }); o.observe(chart.current!); return () => o.disconnect() }, [])
  return (
    <section className="lineup"><h2>{a.suspects.length + (gone ? 1 : 0) > 1 ? 'The line-up' : 'The suspect'}</h2>
      <div className="chart" ref={chart} data-wait={!seen || undefined} aria-hidden>
        {[100, 75, 50, 25].map(n => <i key={n} style={{ bottom: `${n}%` }}><u>{n}</u></i>)}
        {a.suspects.map((s, i) => <div key={s.id + i} className="who" data-it={i < accused || undefined} style={{ '--p': s.odds, '--i': i } as React.CSSProperties}><b>{pc(s.odds)}</b><Body /></div>)}
        {gone && <div className="who" data-gone style={{ '--p': a.missing, '--i': 3 } as React.CSSProperties}><b>{pc(a.missing)}</b><Body /></div>}
      </div>
      <div className="names" aria-hidden>{a.suspects.map((s, i) => <span key={s.id + i} data-it={i < accused || undefined}>{called(s)}</span>)}{gone && <span>Not in this log</span>}</div>
      <ul>
        {a.suspects.map((s, i) => <li key={s.id + i} data-it={i < accused || undefined}><p><b>{called(s)}</b>{s.version ? ` ${s.version}` : ''}<span className="sr">, {pc(s.odds)}</span><span>{s.why[0].toUpperCase() + s.why.slice(1)}.</span></p>{s.proof && (a.suspects.slice(0, i).some(o => o.proof?.line === s.proof!.line) ? <p>The same line, {nf.format(s.proof.line)}.</p> : <button onClick={() => onOpen(s.proof!.line)} aria-label={`Line ${s.proof.line}, show it in the log`}><i>{nf.format(s.proof.line)}</i><code>{s.proof.text.slice(0, 400)}</code></button>)}</li>)}
        {gone && <li><p><b>Somebody else</b><span className="sr">, {pc(a.missing)}</span><span>Could also be a mod that this log does not show.</span></p></li>}
      </ul>
    </section>
  )
}
/** A person made of blocks. */
const Body = () => <svg viewBox="0 0 16 32" preserveAspectRatio="xMidYMax meet"><path className="a" d="M4 0h8v8H4z" /><path className="b" d="M4 8h8v12H4z" /><path className="c" d="M0 8h4v12H0zM12 8h4v12h-4zM4 20h4v12H4z" /><path className="d" d="M8 20h4v12H8z" /><path className="o" d="M4 0h8v8h4v12h-4v12H4V20H0V8h4z" /></svg>

/** The whole log to scroll through. Only the lines on the screen exist, so ten thousand of them are no problem. */
function Whole({ log, a, line, onClose }: { log: string; a: Answer; line: number; onClose: () => void }) {
  const dlg = useRef<HTMLDialogElement>(null), box = useRef<HTMLDivElement>(null), [top, setTop] = useState(0), [h, setH] = useState(600), [at, setAt] = useState(0), lines = useRef(log.replace(/\r\n?/g, '\n').split('\n')).current, H = 20, proof = [...new Set([line, ...a.proof.map(p => p.line), ...a.suspects.flatMap(s => s.proof ? [s.proof.line] : [])])].filter(n => n > 0).map(n => n - 1)
  const go = useCallback((line: number) => { const b = box.current; if (b) b.scrollTop = Math.max(0, line * H - b.clientHeight / 2 + H) }, [])
  useEffect(() => { dlg.current!.showModal(); setH(box.current!.clientHeight); go(proof[0] ?? 0); box.current!.focus() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const from = Math.max(0, Math.floor(top / H) - 6), to = Math.min(lines.length, from + Math.ceil(h / H) + 14)
  return (
    <dialog ref={dlg} className="whole" aria-label="The whole log" onClose={onClose} onClick={e => { if (e.target === dlg.current) dlg.current!.close() }}>
      <div className="bar"><b>{nf.format(lines.length)} lines</b>{proof.length > 1 && <button className="pill" onClick={() => { const n = (at + 1) % proof.length; setAt(n); go(proof[n]) }}>Next line that counts</button>}{proof.length > 0 && <button className="pill" onClick={() => { setAt(0); go(proof[0]) }}>Back to it</button>}<button className="pill" onClick={() => dlg.current!.close()}>Close</button></div>
      <div className="scroll" ref={box} tabIndex={0} onScroll={e => { setTop(e.currentTarget.scrollTop); setH(e.currentTarget.clientHeight) }}><div style={{ height: lines.length * H }}>{lines.slice(from, to).map((l, i) => <div key={from + i} className="ln" data-hot={proof.includes(from + i) || undefined} style={{ transform: `translateY(${(from + i) * H}px)` }}><i>{from + i + 1}</i>{l.slice(0, 2000)}</div>)}</div></div>
    </dialog>
  )
}
