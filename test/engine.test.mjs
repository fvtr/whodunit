import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { analyze, KINDS, message, toApi } from '../src/engine/index.js'
import { EXAMPLES } from '../src/examples.js'
import crashes from './crashes.mjs'

/** Logs with thin evidence: here it must say that it is not sure, and still have the mod in the line-up. */
const THIN = [35, 40, 41, 55, 74, 77, 78, 79, 80, 83]
for (const [i, [kind, guilty, log]] of crashes.entries()) test(`${kind}${guilty ? ', ' + guilty : ''} (${i + 1})`, () => {
  const a = analyze(log); assert.equal(a.kind, kind, `${a.kind}: ${a.title}`); const id = m => m?.id.toLowerCase().replace(/\W/g, '') ?? null
  if (guilty && a.verdict === 'unsure') { assert.ok(THIN.includes(i + 1), `not sure: ${JSON.stringify(a.suspects)}`); assert.equal(a.culprit, null); assert.ok(a.suspects.some(s => id(s) === guilty), 'in the line-up at least') } else assert.equal(id(a.culprit), guilty)
  assert.ok(a.suspects.length <= 3); assert.ok(a.suspects.every(s => s.odds >= 0 && s.odds <= 1 && s.why)); if (guilty) assert.ok(a.suspects.length)
  assert.ok(a.title && a.what, 'an answer in words'); assert.ok(a.title.length < 90, a.title); assert.ok(!/undefined|null|NaN|\[object/.test([a.title, a.what, ...a.steps].join(' ')), a.what)
  if (a.crashed) { assert.ok(a.steps.length, 'steps to follow'); assert.ok(a.proof.length, 'a line that proves it'); const lines = log.split('\n'); for (const p of a.proof) assert.ok(lines[p.line - 1].includes(p.text.slice(0, 40)), `line ${p.line} is not "${p.text}"`) }
})
test('too old a Java is not the fault of the mod that asks for a newer one', () => { for (const c of crashes.filter(c => c[0] === 'java-too-old')) { const a = analyze(c[2]); assert.equal(a.verdict, 'no-mod'); assert.match(a.title, /Java/) } })
test('thin evidence: it says that the mod may not be in the log', () => { const a = analyze('[12:00:01] [main/INFO]: Loading Minecraft 1.21.1 with Fabric Loader 0.16.5\n---- Minecraft Crash Report ----\nDescription: Unexpected error\n\njava.lang.NullPointerException: x\n\tat net.minecraft.class_310.method_1574(class_310.java:1)\n'); assert.ok(!a.culprit); assert.match(a.what, /log does not show/) })
test('both mods of a conflict are named', () => { const a = analyze(crashes.find(c => c[0] === 'mixin-conflict')[2]); assert.deepEqual([a.culprit.id, ...a.involved.map(m => m.id)].sort(), ['lanternworks', 'mossgarden']) })
test('the examples on the page', () => assert.deepEqual(EXAMPLES.map(e => { const a = analyze(e.text()); return [a.kind, a.culprit?.id || null] }), [['optifine-clash', 'optifine'], ['missing-dependency', 'createdeco'], ['out-of-memory', null]]))
test('the sample of the project', () => { const a = analyze(readFileSync(new URL('./sample-crash.txt', import.meta.url), 'utf8')); assert.equal(a.kind, 'missing-dependency'); assert.equal(a.title, 'Sodium Extra needs Sodium, and it is missing'); assert.deepEqual(a.culprit, { id: 'sodium-extra', name: 'Sodium Extra', version: '0.5.4', file: '' }) })
test('Windows line ends change nothing', () => { for (const [kind, , log] of crashes) assert.equal(analyze(log.replace(/\n/g, '\r\n')).kind, kind) })
test('a log cut off anywhere never throws', () => { for (const [, , log] of crashes) for (const part of [.1, .35, .6, .85]) { const a = analyze(log.slice(Math.floor(log.length * part))); assert.ok(KINDS[a.kind]); analyze(log.slice(0, Math.floor(log.length * part))) } })
test('strange input never throws', () => { for (const t of ['\0\0\0', '\n'.repeat(5000), 'a'.repeat(300000), 'Caused by: '.repeat(5000), '((((((\n'.repeat(3000), '\tat '.repeat(9000)]) { const t0 = performance.now(); analyze(t); assert.ok(performance.now() - t0 < 1500, 'too slow') } })
test('the message for a friend hides who you are', () => {
  const m = message(analyze('---- Minecraft Crash Report ----\nDescription: Initializing game\n\njava.lang.OutOfMemoryError: Java heap space in C:\\Users\\mochi\\AppData\\mods from 81.2.69.142\n\tat a.b.C.d(C.java:1)')); assert.ok(!/mochi|81\.2\.69/.test(m), m); assert.match(m, /How to fix it:/)
})
test('the shape of the Python API', () => { const r = toApi(analyze(crashes[3][2])); for (const k of ['summary', 'cause', 'fix', 'culprit', 'category', 'confidence', 'matched', 'source']) assert.ok(k in r, k); assert.equal(typeof r.confidence, 'number'); assert.ok(Array.isArray(r.matched)) })
test('the engine needs nothing but itself', () => { const dir = new URL('../src/engine/', import.meta.url); for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/^import .* from '([^']+)'|\b(fetch|XMLHttpRequest|require)\(/gm)) assert.ok(m[1]?.startsWith('./'), `${f}: ${m[0]}`) })
test('kinds without a made-up log yet', t => { const missing = Object.keys(KINDS).filter(k => !crashes.some(c => c[0] === k)); t.diagnostic(`${Object.keys(KINDS).length} kinds, not covered here: ${missing.join(', ') || 'none'}`) })
test('two mods and no proof: the answer says that it is a guess', () => { const a = analyze(crashes.find(c => /was merged by com\.pixelfox/.test(c[2]))[2]); assert.equal(a.certainty, 'a guess'); assert.deepEqual([a.culprit.id, ...a.involved.map(m => m.id)], ['mossgarden', 'lanternworks']) })
test('hostile lines do not hang it', () => { for (const u of ['a', 'a.', 'a-', '[a] ', "'a' ", '1.', 'jar ', '- |', 'mixins.json:', 'requires ']) { const line = '[12:00:00] [main/ERROR]: ' + u.repeat(8900 / u.length), t = performance.now(); analyze(`${line}\n`.repeat(20) + `---- Minecraft Crash Report ----\nDescription: x\n\njava.lang.NullPointerException: ${u.repeat(1500)}`); assert.ok(performance.now() - t < 5000, `${u} took ${performance.now() - t} ms`) } })
test('orders for the terminal never leave the engine', () => { const a = analyze('---- Minecraft Crash Report ----\nDescription: x\n\njava.lang.IllegalStateException: a\x1b]0;title\x07b\x1b[2Jc\x9b5md\u202ee\x08\n\tat com.pixelfox.lanternworks.Lamp.shine(Lamp.java:12)\n'); assert.match(a.proof[0].text, /: abc5mde$/); assert.doesNotMatch(JSON.stringify(a) + message(a), /[\x1b\x07\x08\x9b\u202e]|\\u00/) })
test('the text for a friend says when it is not certain', () => assert.match(message(analyze(crashes.find(c => c[0] === 'mod-bug')[2])), /likely, not certain/))
test('a log out of a docker box reads like any other', () => { const log = crashes.find(c => c[0] === 'mod-bug')[2], a = analyze(log.split('\n').map(l => '2026-10-17 21:59:05 mc-1  | ' + l).join('\n')); assert.equal(a.kind, 'mod-bug'); assert.ok(a.culprit || a.suspects.length) })
test('a server that was closed cleanly is not a crash', () => assert.equal(analyze('[12:00:01] [Server thread/INFO]: Starting minecraft server version 1.21.4\n[12:00:04] [Server thread/INFO]: Done (3.1s)! For help, type "help"\n[12:09:00] [Server thread/INFO]: Stopping server\n[12:09:01] [Server thread/INFO]: ThreadedAnvilChunkStorage: All dimensions are saved').crashed, false))
