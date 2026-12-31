// The line-up: every clue in the log counts for or against a mod, and the sum says how likely each one is.
import { flat, isLibrary, isPlatform, isWatcher, sameMod } from './mods.js'
import { frame as asFrame } from './parse.js'

/** They draw everything, also what other mods made. */
const DRAWS = /^(sodium|embeddium|rubidium|magnesium|iris|oculus|flywheel)$/
const GAME = /^(minecraft|java|forge|neoforge|fabric|fabricloader|fabricapi|fabricapibase|quilt|quiltloader|quiltedfabricapi|mixin|mixinextras|fml|mcp|minecraftcoderpack|https?|file|net|c|class|index|key|unknown|modid|patchwork|connectorextras)$/
/** Answers that only repeat what the stack trace says. The others read words the loader wrote. */
const TRACE = /^(disconnected|swallowed|mod-bug|mod-startup|ticking-entity|ticking-block|endless-loop|frozen|native-crash)$/

/** What each clue is worth, learned from real logs (see ACCURACY.md). Above zero: more likely. */
export const WEIGHTS = { words: 1.78, plain: 1.65, answer: 1.48, said: 1.34, close: 1.31, involved: 1.2, none: 0.97, mixin: 0.95, other: 0.89, last: 0.88, few: 0.81, thing: 0.8, share: 0.78, report: 0.75, loud: 0.42, class: 0.35, also: 0.33, touched: 0.31, top: 0.25, failed: 0.25, caller: 0.19, nomod: -0.05, library: -0.41, unknown: -0.76, bystander: -0.9, crowd: -1.37 }
/** The headline names one mod from these odds on. */
export const ACCUSE = .7
/** An answer this sure repeats what the loader wrote itself: "A needs B, and it is missing". That was right in about three of four learning logs, and it counts as such. */
const STATED = .9, STATED_ODDS = .77
/** Questions whose answer is that two mods cannot stand each other. */
const CLASH = /^(mixin-conflict|incompatible-mods|optifine-clash|renderer-twice|package-clash|id-conflict|world-generation)$/
/** Answers that leave the reason open. The others without a name (Java, memory, driver, ...) are an answer in themselves. */
export const OPEN = /^(plugin-failed|disconnected|swallowed|cut-off|game-bug|unknown-crash|mixin-failed|native-crash|frozen|ticking-entity|ticking-block|endless-loop|missing-code)$/

export const crashed = a => !['no-crash', 'not-a-log', 'empty'].includes(a.kind)
export const nobody = a => ({ none: 1, plain: crashed(a) ? 0 : 1, nomod: crashed(a) && !a.culprit && !OPEN.test(a.kind) ? 1 : 0, unknown: crashed(a) && !a.culprit ? 1 : 0 })

/** The odds: how likely each mod is, the likeliest first, and how likely it was none of them. */
export function odds(clues, a, w = WEIGHTS) {
  const sum = o => Object.entries(o).reduce((s, [k, v]) => s + (w[k] || 0) * v, 0), score = clues.map(c => sum(c.clues)), nobodys = sum(nobody(a)), top = Math.max(nobodys, ...score), Z = Math.exp(nobodys - top) + score.reduce((s, q) => s + Math.exp(q - top), 0)
  let none = Math.exp(nobodys - top) / Z, list = clues.map((c, i) => ({ ...c, p: Math.exp(score[i] - top) / Z })).sort((x, y) => y.p - x.p)
  const said = a.culprit && a.sure >= STATED && list.find(c => sameMod(c.mod, a.culprit))
  if (said && said.p < STATED_ODDS) { const rest = (1 - STATED_ODDS) / (1 - said.p); none *= rest; for (const c of list) c.p = c === said ? STATED_ODDS : c.p * rest; list.sort((x, y) => y.p - x.p) }
  return { none, list }
}

/** What the headline may say: nothing crashed, it was something else than a mod, one name, two names, or that it is not sure. One name takes more than good odds: the questions must point at the same mod. */
export function verdict(a, { list }, from = ACCUSE) {
  if (!crashed(a)) return { say: 'nothing', list }
  if (!a.culprit && !OPEN.test(a.kind)) return { say: 'no-mod', list: [] }
  if (CLASH.test(a.kind)) {
    const one = list.find(c => sameMod(c.mod, a.culprit)), two = list.find(c => c !== one && (a.involved || []).some(m => sameMod(m, c.mod)))
    if (one && two) { const pair = [one, two].sort((x, y) => y.p - x.p); return { say: 'clash', list: [...pair, ...list.filter(c => !pair.includes(c))] } }
  }
  return { say: list[0]?.p >= from && sameMod(a.culprit, list[0].mod) ? 'accused' : 'unsure', list }
}

/** Every mod that has something to do with the crash, with its clues as numbers from 0 to 1. */
export function evidence(log, answers) {
  const seen = [], chain = log.chain.slice().reverse(), all = log.chain.flatMap(e => e.frames)
  const get = (mod, line) => {
    if (!mod || !mod.id || GAME.test(flat(mod.id)) || /^fabric-[\w-]+-v\d+$/.test(mod.id)) return null
    let c = seen.find(s => sameMod(s.mod, mod)); if (!c) seen.push(c = { mod, line: -1, frames: 0, clues: {}, at: {} })
    if (Number.isInteger(line) && line >= 0) c.line = line; return c
  }
  const clue = (c, name, v = 1) => { if (c && !(c.clues[name] >= v)) { c.clues[name] = v; c.at[name] = c.line } }

  // 1. the stack trace, from the deepest cause up
  let total = 0, first = true
  for (const e of chain) {
    const here = []
    e.frames.forEach((f, i) => {
      const m = log.mods.frame(f, all); if (!m) return
      const c = get(m, f.line); if (!c) return
      total++; if (!c.frames++) c.first = f.line; const old = here.find(h => h.c === c), weak = isWatcher(m) || m.how === 'around' || DRAWS.test(flat(m.id))
      if (!old) here.push({ c, i, weak }); else old.weak &&= weak
    })
    if (!here.length) continue
    if (first) { const near = here.find(h => !h.weak) || here[0], last = here.filter(h => !h.weak).at(-1); clue(near.c, 'top'); clue(near.c, 'close', Math.exp(-near.i / 6)); if (here.length > 1 && last) clue(last.c, 'caller') }
    first = false
  }
  for (const c of seen) { c.line = c.first; clue(c, 'share', c.frames / total) }

  // 2. what the exceptions say in words
  chain.forEach((e, depth) => { for (const [mod, how] of spoken(log, `${e.message}`.slice(0, 3000))) { const c = get(mod, e.line); clue(c, how); if (!depth) clue(c, 'said') } })

  // 3. who changed the code that broke: Forge writes it behind every line, other loaders into a list of their own
  const near = (chain.find(e => e.frames.length)?.frames || []).slice(0, 12)
  near.forEach((f, i) => { for (const m of (log.lines[f.line] || '').slice(0, 6000).matchAll(/mixin:APP:([\w.\-/]+?\.json)/g)) { const c = get(log.mods.mixin(m[1].split('/').pop()), f.line); if (c) { clue(c, 'touched', Math.exp(-i / 4)) } } })
  const list = log.find(/^\s*Mixins in Stacktrace:/m); if (list) for (let i = list.line + 1, k = 0; i < log.lines.length && i < list.line + 80 && /^\s/.test(log.lines[i]); i++) { const m = /([\w.\-/]+\.json):/.exec(log.lines[i]); if (m) clue(get(log.mods.mixin(m[1].split('/').pop()), i), 'touched', Math.exp(-k++ / 6)) }

  near.forEach((f, i) => { const l = (log.lines[f.line] || '').slice(0, 6000); if (/[,{]xf:OptiFine/.test(l)) clue(get(log.mods.id('optifine'), f.line), 'touched', Math.exp(-i / 4)); const m = /\bmd[0-9a-f]{6,7}\$([\w-]+?)\$/.exec(l); if (m && log.mods.has(m[1])) clue(get(log.mods.id(m[1]), f.line), 'touched', Math.exp(-i / 4)) })
  // what the game was busy with, as the crash report itself puts it
  for (const m of log.all(/^\s*(?:Screen name|Entity Type|Entity Name|Block Entity Type|Name|Block|Block type|Item Type|Item ID|Registry Name|Current Screen)[^:\n]{0,20}: ?([^\n]{3,300})/gm, 12)) for (const [mod] of [...spoken(log, m[1]), ...[...m[1].matchAll(/(?:^|[{ ])([a-z][a-z0-9_-]{2,40}):[a-z]/g)].filter(x => log.mods.has(x[1])).map(x => [log.mods.id(x[1])])]) clue(get(mod, m.line), 'report')

  // 4. the other exceptions in the log, each kind once
  const kinds = new Set(), others = log.traces.filter(t => { if (t === log.trace || t.chain.some(e => log.chain.includes(e))) return false; const e = t.chain.at(-1), k = e.type + (e.frames[0]?.path || e.message.slice(0, 60)); return !kinds.has(k) && kinds.add(k) }), picked = others.length > 24 ? [...others.slice(0, 8), ...others.slice(-16)] : others
  picked.forEach((t, k) => {
    const who = new Set(); let n = 0
    for (const e of t.chain.slice().reverse()) {
      for (const f of e.frames.slice(0, 60)) { const m = log.mods.frame(f, e.frames); if (!m || isWatcher(m)) continue; const c = get(m, f.line); if (!c || who.has(c)) continue; who.add(c); if (!n++ && !log.chain.length && k === picked.length - 1) clue(c, 'last') }
      for (const [mod] of spoken(log, e.message.slice(0, 1500))) get(mod, e.line)
    }
  })
  // frames that somebody pasted without the exception above them
  if (!log.traces.some(t => t.chain.some(e => e.frames.length))) { let n = 0; for (let i = 0; i < log.lines.length && n < 3; i++) if (/^\s*at [\w.$/@]+\(/.test(log.lines[i])) { const f = asFrame(log.lines[i], i), m = f && log.mods.frame(f); if (m && !seen.some(c => sameMod(c.mod, m))) { get(m, i); n++ } } }
  // mixins that failed or collided earlier on
  for (const m of log.all(/(?:ERROR|FATAL)[^\n]{0,200}?([\w.\-/]+\.json):[\w.$]+[^\n]*/g, 12)) clue(get(log.mods.mixin(m[1].split('/').pop()), m.line), 'failed')
  for (const m of log.all(/WARN[^\n]{0,200}?([\w.\-/]+\.json):[\w.$]+[^\n]*/g, 12)) get(log.mods.mixin(m[1].split('/').pop()), m.line)
  for (const m of log.all(/\(([\w-]{2,40})\) (?:has failed to load|encountered an error)|(?:apply for mod|loading (?:for )?mod|loading errors? (?:for|in)) '?([\w-]{2,40})'? (?:failed|error)/gi, 6)) clue(get(log.mods.id(m[1] || m[2]), m.line), 'failed')
  // the last loud lines and the mods they name
  { let n = 0, from = Math.max(0, log.lines.length - 1500); const had = new Set()
    for (let i = log.lines.length - 1; i >= from && n < 6; i--) { const l = log.lines[i]; if (!/[\/ \[](?:ERROR|FATAL|SEVERE|WARN)\b/.test(l.slice(0, 160))) continue
      for (const m of l.slice(0, 600).matchAll(/\[([\w-]{3,40})\/\]?|\(([\w-]{3,40})\)|\b([a-z][a-z0-9_-]{2,40}):[a-z]|\bmod '?([\w-]{3,40})/g)) { const id = m[1] || m[2] || m[3] || m[4]; if (!log.mods.has(id) || had.has(id)) continue; had.add(id); clue(get(log.mods.id(id), i), 'loud', Math.exp(-n / 3)); n++ } } }

  // 5. the questions: the first one that fitted, and all the others
  answers.forEach((a, k) => {
    const words = !TRACE.test(a.kind), at = (a.proof || [])[0]
    if (a.culprit) clue(get(a.culprit, at), k ? 'also' : words ? 'words' : 'answer', k ? 1 : a.sure)
    for (const m of a.involved || []) if (m) clue(get(m, at), k ? 'also' : words ? 'other' : 'involved', k ? .4 : 1)
  })

  // 6. hardly any mods installed: then it is one of them
  const own = log.mods.list.filter(m => !isLibrary(m) && !GAME.test(flat(m.id)) && !isPlatform(m.id + '.x') && !/^fabric-/.test(m.id))
  if (own.length && own.length < 5) for (const m of own) clue(get(m), 'few', 1 / own.length)

  const crowd = seen.filter(c => !isLibrary(c.mod)).length
  for (const c of seen) { if (isLibrary(c.mod)) clue(c, 'library'); if (isWatcher(c.mod) || DRAWS.test(flat(c.mod.id))) clue(c, 'bystander'); clue(c, 'crowd', Math.min(1, Math.max(0, crowd - 1) / 8)) }
  return seen
}

/** The mods a message names: a class, a mixin file, "from mod x", or a thing like x:lamp. */
function spoken(log, s) {
  const out = []
  for (const m of s.matchAll(/(?<![\w.\-/])([\w.\-/]{3,80}\.json5?)(?=:|\]|\s|$)/g)) if (/mixin|refmap|:/.test(m[1] + s[m.index + m[1].length])) out.push([log.mods.mixin(m[1].split('/').pop()), 'mixin'])
  for (const m of s.matchAll(/(?:from|for|in) mod '?([\w-]{2,60})/g)) out.push([log.mods.id(m[1]), 'mixin'])
  for (const m of s.matchAll(/(?<![\w$./])(?:[a-z_]\w*[./]){1,12}[A-Z][\w$]*/g)) { const p = m[0].replace(/\//g, '.'); if (!isPlatform(p)) out.push([log.mods.package(p, '', []), 'class']) }
  for (const m of s.matchAll(/(?<![\w./])([a-z][a-z0-9_-]{2,40}):[a-z][\w/.-]+/g)) out.push([log.mods.id(m[1]), 'thing'])
  for (const m of s.matchAll(/[('"\[]([a-z][a-z0-9_-]{2,40})[)'"\]]/g)) if (log.mods.has(m[1])) out.push([log.mods.id(m[1]), 'thing'])
  return out.filter(x => x[0])
}

/** Why a mod is in the line-up, in words. The first one that weighs the most is shown, with its line. */
const REASONS = {
  words: 'the log names it', answer: 'its code ran when it broke', close: 'its code ran closest to the crash', top: 'its code ran closest to the crash', share: 'its code was running', caller: 'it started what went wrong', said: 'the error names it', class: 'the error names it', thing: 'the error names something from it', mixin: 'its change to the game is in the error', failed: 'it already failed earlier', touched: 'it changed the code that broke',
  report: 'the game was busy with something from it', last: 'it is in the last error', loud: 'one of the last warnings is about it', other: 'it is on the other side of this', involved: 'its code was running too', also: 'it stands near the crash', few: 'one of the few mods in there',
}
export function reason(c, w = WEIGHTS) {
  const [name] = Object.entries(c.clues).filter(([k, v]) => REASONS[k] && v > .05).sort((x, y) => (w[y[0]] || 0) * y[1] - (w[x[0]] || 0) * x[1])[0] || ['also'], at = c.at[name] >= 0 ? c.at[name] : c.line
  return { why: REASONS[name], line: at }
}
