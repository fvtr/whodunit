// The crash engine. No dependencies, no network, no server: text in, answer out.
//
//   import { analyze } from './engine/index.js'
//   analyze(text) -> { kind, title, what, culprit, involved, steps, proof, sure, env, ... }
//
// It runs in the browser, on the command line and in the tests, so there is only one set of rules.
import { Log } from './parse.js'
import rules, { KINDS, javaFor } from './rules.js'
import { sameMod } from './mods.js'

export { KINDS, javaFor }
export const VERSION = 2

export function analyze(text) {
  const t0 = now(), log = new Log(text)
  let a; for (const rule of rules) { a = rule(log); if (a) break }
  const proof = [...new Set((a.proof || []).filter(n => Number.isInteger(n) && n >= 0 && n < log.lines.length))]
  const clean = m => m && { id: m.id, name: m.name, version: m.version || '', file: m.file || '' }
  const culprit = clean(a.culprit) || null
  return {
    kind: a.kind, group: KINDS[a.kind][1], label: KINDS[a.kind][0], title: a.title, what: a.what.trim(), steps: a.steps.filter(Boolean),
    culprit, involved: (a.involved || []).filter(m => m && !sameMod(m, culprit)).map(clean), sure: a.sure, certainty: a.sure >= .9 ? 'certain' : a.sure >= .65 ? 'likely' : 'a guess',
    proof: proof.map(line => ({ line: line + 1, text: log.lines[line].trim() })), crashed: !['no-crash', 'not-a-log', 'empty'].includes(a.kind),
    env: log.env, lines: log.lines.length, ms: now() - t0,
  }
}
const now = () => globalThis.performance?.now?.() ?? Date.now()

/** Takes user names, addresses and codes out of a text before it is shown to somebody else. */
export const redact = s => String(s)
  .replace(/([A-Za-z]:[\\/]+(?:Users|Documents and Settings)[\\/]+)[^\\/\s"']+/gi, '$1you').replace(/(\/(?:home|Users)\/)[^/\s"':]+/g, '$1you')
  .replace(/(?<![\w.+-])[\w.+-]+@[\w-]+\.[a-z]{2,}\b/gi, m => /@\d/.test(m) ? m : '(email)').replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?=:\d{2,5}\b)/g, '(address)')
  .replace(/(?<![\w.+-])(\d{2,3})((?:\.\d{1,3}){3})(?![\w.+-])/g, (m, a) => m.split('.').every(n => +n < 256) ? '(address)' : m)
  .replace(/((?:access|session)[_ -]?(?:token|id)["']?[:=, ]+)[\w.:-]{12,}/gi, '$1(hidden)').replace(/(Setting user: ?|--username,? )\S+/g, '$1you')

/** The answer as a message for a friend. */
export function message(a) {
  const e = a.env, head = [e.minecraft && `Minecraft ${e.minecraft}`, e.loader && `${e.loader} ${e.loaderVersion || ''}`.trim(), e.javaMajor && `Java ${e.javaMajor}`].filter(Boolean).join(', ')
  return redact([a.title, '', a.crashed && a.certainty !== 'certain' ? `(${a.certainty === 'likely' ? 'likely, not certain' : 'this is a guess'}) ${a.what}` : a.what, '', ...(a.steps.length ? ['How to fix it:', ...a.steps.map((s, i) => `${i + 1}. ${s}`), ''] : []), a.proof[0] ? `The line that shows it (${a.proof[0].line}): ${a.proof[0].text.slice(0, 220)}` : '', head && `(${head})`].filter((x, i, all) => x || all[i - 1]).join('\n').trim())
}

/** The shape the Python API has always returned. */
export const toApi = a => ({ summary: a.title, cause: a.what, fix: a.steps.join(' '), culprit: a.culprit ? a.culprit.id : null, category: a.group, confidence: a.sure, matched: a.proof.map(p => p.text.slice(0, 300)), source: 'rules', kind: a.kind, steps: a.steps, involved: a.involved, proof: a.proof, env: a.env, crashed: a.crashed })
