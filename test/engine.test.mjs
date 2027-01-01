import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { analyze, KINDS, message, redact, toApi } from '../src/engine/index.js'
import { EXAMPLES } from '../src/examples.js'
import crashes from './crashes.mjs'

/** Logs with thin evidence: here it must say that it is not sure, and still have the mod in the line-up. */
const THIN = [34, 35, 38, 40, 41, 55, 57, 59, 73, 74, 77, 78, 79, 80, 83, 84, 89, 90]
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
test('nothing that is shared gives you away', () => {
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U', code = '0123456789abcdef0123456789abcdef'
  for (const [text, want] of [
    ['C:\\Users\\Ada Quist\\AppData\\mods\\a.jar', 'C:\\Users\\you\\AppData\\mods\\a.jar'], // names may have spaces
    ['C:\\\\Users\\\\Ada Quist\\\\AppData', 'C:\\\\Users\\\\you\\\\AppData'], ["C:/Users/Ada O'Quist/AppData", 'C:/Users/you/AppData'],
    ['/home/ada/.minecraft and /Users/ada/Library', '/home/you/.minecraft and /Users/you/Library'],
    ['to /[2001:db8:0:1::5]:25565', 'to /[(address)]:25565'], ['to /2001:db8:0:1:0:0:0:5:25565', 'to /(address):25565'], ['2001:db8:7::5 refused', '(address) refused'], ['to /81.2.69.142:25565', 'to /(address):25565'],
    [`(Session ID is token:${code}:${code})`, '(Session ID is (hidden))'], [`--session, token:${code}, --width`, '--session, (hidden), --width'], [`--accessToken, ${jwt}, --uuid`, '--accessToken, (hidden), --uuid'], [`Invalid token ${jwt}`, 'Invalid token (hidden)'],
    ['https://discord.com/api/webhooks/123456789012345678/AbC-dEf_123 returned 404', 'https://discord.com/api/webhooks/(hidden) returned 404'], ['http://ada:hunter2@host.example:8080/x', 'http://(hidden)@host.example:8080/x'],
  ]) assert.equal(redact(text), want)
  for (const text of [ // and what helps to find the reason stays
    "'C:/Users/you' and 'mods/x.jar'", 'C:\\Users\\you is not valid, see D:/x', '[12:34:56] [Render thread/ERROR] [12:34:56.789]', 'net.minecraft.class_310::method_1514 Face::add dead::beef', 'a.b.C.d(E.java:12) ~[?:?]',
    'forge-47.2.0 1.20.1-47.2.0 4.0.7.1 0.16.5', 'Java 17.0.8.1', 'java version "11.0.20.1"', 'The session was closed: timed out', 'mods/session-tokens-2.1.0.jar', '|Manifest: a1:d4:5e:04:4f:d3:d6:e0:7b:37:97:cf:77:b0:de:ad', 'Manifest: NOSIGNATURE',
  ]) assert.equal(redact(text), text)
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
const NAMED = a => [a.culprit, ...a.involved, ...a.suspects].filter(Boolean).map(m => m.id.toLowerCase())
const LIST = `\tFabric Mods: \n${['fabric-api: Fabric API 0.92', 'lanternworks: Lantern Works 2.1', 'mossgarden: Moss Garden 1.4', ...'abcdefgh'.split('').map(c => `filler${c}: Filler ${c} 1.0`)].map(l => '\t\t' + l).join('\n')}\n`
test('a clash that Fabric only warns about is not the reason', () => {
  const a = analyze(`[12:00:00] [main/WARN]: Warnings were found!\n - Mod 'Moss Garden' (mossgarden) 1.4 conflicts with any version of mod 'Filler a' (fillera), which is present with the following versions: 1.0!\n[12:00:01] [main/INFO]: Loading Minecraft 1.20.1 with Fabric Loader 0.15.3\n---- Minecraft Crash Report ----\nDescription: Unexpected error\n\njava.lang.NullPointerException: oops\n\tat com.pixelfox.lanternworks.Lamp.shine(Lamp.java:12)\n\n${LIST}`)
  assert.notEqual(a.kind, 'incompatible-mods'); assert.equal(a.suspects[0].id, 'lanternworks')
  assert.equal(analyze(`[12:00:00] [main/ERROR]: Incompatible mods found!\n - Mod 'Moss Garden' (mossgarden) 1.4 is incompatible with any version of mod 'Lantern Works' (lanternworks), but version 2.1 is present!\n`).kind, 'incompatible-mods')
})
test('only what the log knows as a mod can be a suspect', () => {
  const crash = frame => analyze(`[12:00:01] [main/INFO]: Loading Minecraft 1.20.1 with Fabric Loader 0.15.3\n---- Minecraft Crash Report ----\nDescription: Unexpected error\n\njava.lang.NullPointerException: oops\n\tat ${frame}\n\tat com.pixelfox.lanternworks.Lamp.shine(Lamp.java:12)\n\n${LIST}`)
  for (const f of ['org.somebody.tinyparser.Reader.read(Reader.java:4)', 'com.example.plugin.Main.run(Main.java:1)', 'top.mc.dev.Main.run(Main.java:1)', 'kotlin.collections.CollectionsKt.first(Collections.kt:1)']) assert.deepEqual([...new Set(NAMED(crash(f)))].filter(id => !/lanternworks/.test(id)), [], f)
})
test('a mixin file is not a mod: refmaps and templates', () => {
  const a = file => NAMED(analyze(`[12:00:01] [main/INFO]: Loading Minecraft 1.20.1 with Fabric Loader 0.15.3\n[12:00:02] [main/ERROR]: Mixin apply failed ${file}:LampMixin -> net.minecraft.class_310: org.spongepowered.asm.mixin.injection.throwables.InjectionError: Critical injection failure\n---- Minecraft Crash Report ----\nDescription: Initializing game\n\norg.spongepowered.asm.mixin.transformer.throwables.MixinTransformerError: ${file}:LampMixin failed\n\tat net.minecraft.class_310.<init>(class_310.java:1)\n\n${LIST}`))
  assert.ok(!a('examplemod.mixins.json').includes('examplemod')); assert.deepEqual([...new Set(a('lanternworks-refmap.json'))].filter(id => /refmap/.test(id)), [])
})
test('it never claims more than the logs of others have shown', () => { for (const [, , log] of crashes) for (const s of analyze(log).suspects) assert.ok(s.odds <= .85, s.odds) })
