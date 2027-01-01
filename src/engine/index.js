// The crash engine. No dependencies, no network, no server: text in, answer out.
//
//   import { analyze } from './engine/index.js'
//   analyze(text) -> { kind, title, what, culprit, involved, steps, proof, sure, env, ... }
//
// It runs in the browser, on the command line and in the tests, so there is only one set of rules.
import { Log } from './parse.js'
import rules, { BACKUP, KINDS, file, javaFor, update } from './rules.js'
import { sameMod } from './mods.js'
import { TOP, evidence, honest, odds, reason, verdict } from './lineup.js'

export { KINDS, javaFor }
export const VERSION = 5

export function analyze(text) {
  const t0 = now(), log = new Log(text), answers = []
  for (const rule of rules) { let a; try { a = rule(log) } catch (e) { if (!answers.length) throw e } if (a) answers.push(a) } // the first one that fits is the answer, the others are clues
  const v = verdict(answers[0], odds(evidence(log, answers), answers[0])), a = headline(log, answers[0], v)
  const line = n => ({ line: n + 1, text: log.lines[n].trim() }), real = n => Number.isInteger(n) && n >= 0 && n < log.lines.length
  const clean = m => m && { id: m.id, name: m.name, version: m.version || '', file: m.file || '' }
  const three = v.list.slice(0, 3).filter(c => c.p >= .01), sum = Math.max(1, three.reduce((n, c) => n + honest(c.p), 0)), two = n => Math.round(n * 100) / 100
  const suspects = three.map(c => { const r = reason(c); return { ...clean(c.mod), odds: two(honest(c.p) / sum), why: r.why, proof: real(r.line) ? line(r.line) : null } })
  const culprit = clean(a.culprit) || null, all = suspects.reduce((n, c) => n + c.odds, 0), named = v.say === 'accused' ? suspects[0].odds : v.say === 'clash' ? Math.min(TOP, suspects[0].odds + suspects[1].odds) : 0
  return {
    kind: a.kind, group: KINDS[a.kind][1], label: KINDS[a.kind][0], title: a.title, what: a.what.trim(), steps: a.steps.filter(Boolean),
    verdict: v.say, culprit, suspects, involved: (a.involved || []).filter(m => m && !sameMod(m, culprit)).map(clean),
    sure: named || v.say === 'unsure' && suspects.length ? two(named || suspects[0].odds) : a.sure, missing: v.say === 'unsure' ? two(Math.max(0, 1 - all)) : 0, certainty: v.say === 'unsure' ? 'a guess' : a.sure >= .9 ? 'stated' : a.sure >= .65 || v.say === 'accused' ? 'likely' : 'a guess',
    proof: [...new Set(a.proof || [])].filter(real).map(line), crashed: v.say !== 'nothing',
    env: log.env, lines: log.lines.length, ms: now() - t0,
  }
}

/** The words of the answer. The questions wrote them for one culprit, so they change when there is none. */
function headline(log, a, { say, list }) {
  const all = list.slice(0, 3).filter(c => c.p >= .01).map(c => c.mod), [m] = all, names = all.map(x => x.name), and = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  if (say === 'no-mod') return a.culprit ? { ...a, culprit: null, involved: [a.culprit, ...a.involved || []] } : a // too old a Java is nobody's crime
  if (say === 'unsure' && !m) return { ...a, culprit: null, involved: [], title: a.culprit ? 'Not sure who did it' : a.title, steps: a.culprit ? [a.steps.includes(BACKUP) && BACKUP, 'Did you add or update a mod right before this? Take that one out first.', 'Still crashing? Take out half of your mods and see if it starts. Then half of the rest, until one is left.'] : a.steps, what: `${a.culprit ? `${KINDS[a.kind][0]}.` : a.what.replace(/No mod is named in this part of the log, so I will not guess one\./, '').trim()} No mod shows up near it. If one did this, the log does not show which.` }
  if (say !== 'unsure') return a
  const root = log.chain.findLast?.(e => e.message || e.frames.length), said = a.culprit || !a.what ? `${KINDS[a.kind][0]}, and the log does not settle which one.` : a.what
  const thin = list.slice(0, 3).reduce((n, c) => n + honest(c.p), 0) < .7 // then the right one was missing in four of ten logs
  return {
    ...a, culprit: null, title: 'Not sure who did it', what: `${said} ${names.length > 1 ? `These ${names.length === 2 ? 'two' : 'three'} were there: ${and}. Being there is no proof.` : `${and} was there. That is no proof.`}${thin ? ' It may well be a mod that this log does not show.' : ''}`,
    involved: all, proof: a.proof?.length ? a.proof : root ? [root.line] : [],
    steps: [a.steps.includes(BACKUP) && BACKUP, 'Did you add or update a mod right before this? Take that one out first.', `If not, start with ${m.name}: ${update(log, m).replace(/^G/, 'g')}`, names.length > 1 ? `Still crashing? Take out ${names.length === 2 ? 'the two' : 'the three'} one at a time and start the game after each.` : `Still crashing? Take ${file(m)} out and start the game again.`],
  }
}
const now = () => globalThis.performance?.now?.() ?? Date.now()

/** Takes user names, addresses and keys out of a text before it is shown to somebody else. */
export const redact = s => String(s)
  // whoever has a login token or a web hook can use it. old versions of the game write the token into the log
  .replace(/(?<![\w-])eyJ[\w-]{8,}\.[\w-]{8,}(?:\.[\w-]*)?/g, '(hidden)').replace(/(discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/)[\w/-]+/gi, '$1(hidden)').replace(/(\w:\/\/)[^\s/:@]+:[^\s/@]+@/g, '$1(hidden)@')
  .replace(/((?:(?:access|session)[_ -]?(?:token|id)["']?(?: is)?|--session)[:=, ]+)[\w.:-]{12,}/gi, '$1(hidden)')
  // a Windows user can be called Ada O'Quist. the name ends where the next folder begins, and without one at the first space
  .replace(/([a-z]:[\\/]+(?:Users|Documents and Settings)[\\/]+)(?:(?:[^\\/:*?"<>|\r\n']|(?<=\p{L})'(?=\p{L})){0,63}[^\\/:*?"<>|\s'](?=[\\/])|[^\\/\s"']+)/giu, '$1you').replace(/(\/(?:home|Users)\/)[^/\s"':]+/g, '$1you')
  .replace(/(Setting user: ?|--username,? )\S+/g, '$1you').replace(/(?<![\w.+-])[\w.+-]+@[\w-]+\.[a-z]{2,}\b/gi, m => /@\d/.test(m) ? m : '(email)')
  // [12:34:56] is a time, a1:d4:5e and so on the signature of a mod, and 17.0.8.1 can be a Java
  .replace(/\[([0-9a-f:.]{2,45})(?:%[\w.-]+)?\]/gi, (m, a) => a.includes('::') || a.split(':').length > 6 ? '[(address)]' : m)
  .replace(/(?<![\w:.])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){2,6}(?::[0-9a-f]{1,4}){1,5})(?![\w.]|:[0-9a-f]+:)/gi, '(address)').replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?=:\d{2,5}\b)/g, '(address)')
  .replace(/(?<![\w.+-])(?<!\b(?:java|jdk|jre|version)\W{1,3})(\d{2,3})((?:\.\d{1,3}){3})(?![\w.+-])/gi, m => m.split('.').every(n => +n < 256) ? '(address)' : m)

export const percent = n => `${Math.round(n * 100)}%`

/** The answer as a message for a friend. */
export function message(a) {
  const e = a.env, head = [e.minecraft && `Minecraft ${e.minecraft}`, e.loader && `${e.loader} ${e.loaderVersion || ''}`.trim(), e.javaMajor && `Java ${e.javaMajor}`].filter(Boolean).join(', ')
  const lineup = a.crashed && a.suspects.length ? ['The line-up:', ...a.suspects.map(s => `${percent(s.odds)} ${s.name || s.id}: ${s.why}${s.proof ? ` (line ${s.proof.line})` : ''}`), a.missing >= .1 ? `${percent(a.missing)} a mod that this log does not show` : '', ''].filter((x, i, all) => x || i === all.length - 1) : []
  return redact([a.title, '', a.culprit ? `(likely, not certain) ${a.what}` : a.what, '', ...lineup, ...(a.steps.length ? [a.culprit || !a.suspects.length ? 'How to fix it:' : 'What to try:', ...a.steps.map((s, i) => `${i + 1}. ${s}`), ''] : []), a.proof[0] ? `Where it broke (line ${a.proof[0].line}): ${a.proof[0].text.slice(0, 220)}` : '', head && `(${head})`].filter((x, i, all) => x || all[i - 1]).join('\n').trim())
}

/** The shape the Python API has always returned. */
export const toApi = a => ({ summary: a.title, cause: a.what, fix: a.steps.join(' '), culprit: a.culprit ? a.culprit.id : null, category: a.group, confidence: a.sure, matched: a.proof.map(p => p.text.slice(0, 300)), source: 'rules', kind: a.kind, steps: a.steps, involved: a.involved, proof: a.proof, env: a.env, crashed: a.crashed })
