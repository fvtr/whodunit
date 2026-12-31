import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { newest } from '../bin/find.mjs'

const root = mkdtempSync(join(tmpdir(), 'whodunit-')); after(() => rmSync(root, { recursive: true, force: true }))
const cli = fileURLToPath(new URL('../bin/whodunit.mjs', import.meta.url)), sample = fileURLToPath(new URL('./sample-crash.txt', import.meta.url))
const run = (args, input = '') => { const r = spawnSync(process.execPath, [cli, ...args], { input, encoding: 'utf8', cwd: root }); return { code: r.status, out: r.stdout, err: r.stderr } }
/** Writes a file that was changed `ago` minutes ago. */
const put = (path, ago, text = 'x') => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); const t = Date.now() / 1000 - ago * 60; utimesSync(path, t, t); return path }

test('a file: words, exit code 1', () => { const r = run([sample]); assert.equal(r.code, 1); assert.match(r.out, /Sodium Extra needs Sodium, and it is missing/); assert.match(r.out, /how to fix it/); assert.doesNotMatch(r.out, /\x1b\[/, 'no colours in a pipe') })
test('a pipe, as text and as JSON', () => {
  const text = '---- Minecraft Crash Report ----\nDescription: Initializing game\n\njava.lang.OutOfMemoryError: Java heap space in C:\\Users\\mochi\\mods\n\tat a.b.C.d(C.java:1)\n'
  const t = run(['--text', '-'], text); assert.equal(t.code, 1); assert.doesNotMatch(t.out, /mochi/)
  const j = JSON.parse(run(['--json'], text).out); assert.equal(j.kind, 'out-of-memory'); assert.equal(j.crashed, true); assert.equal(j.proof[0].line, 4)
})
test("an empty file is nothing to read: exit code 2", () => assert.equal(run([put(join(root, "none.log"), 1, "")]).code, 2))
test('a gz file', () => { const f = put(join(root, 'old.log.gz'), 1, gzipSync('---- Minecraft Crash Report ----\nDescription: x\n\njava.lang.OutOfMemoryError: Java heap space\n')); assert.match(run([f]).out, /memory/i) })
test('no crash: exit code 0', () => assert.equal(run(['-'], '[12:00:00] [main/INFO]: Setting user: x\n[12:00:01] [Render thread/INFO]: Stopping!\n'.repeat(8)).code, 0))
test('what it cannot read says so: exit code 2', () => { for (const a of [['nope.txt'], [root], ['--wat'], [put(join(root, 'pic.png'), 1, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 1]))]]) { const r = run(a); assert.equal(r.code, 2, a.join()); assert.match(r.err, /^whodunit: .{10,}\n$/); assert.equal(r.out, '') } })
test('--help and --version', () => { assert.match(run(['--help']).out, /whodunit <file>/); assert.match(run(['--version']).out, /^\d+\.\d+\.\d+\n$/) })

const roots = { win32: 'AppData/Roaming', darwin: 'Library/Application Support', linux: '.local/share' }, plain = { win32: 'AppData/Roaming/.minecraft', darwin: 'Library/Application Support/minecraft', linux: '.minecraft' }
for (const platform of ['win32', 'darwin', 'linux']) test(`finds the newest crash on ${platform}`, () => {
  const home = join(root, platform), at = (...p) => join(home, ...p), o = { home, platform, env: {}, cwd: at('nowhere') }, find = () => newest(o)
  assert.equal(find(), null)
  const log = put(at(plain[platform], 'logs/latest.log'), 300); assert.equal(find(), log)
  put(at(plain[platform], 'crash-reports/crash-1.txt'), 900); assert.equal(find(), log, 'an old report does not hide a newer log')
  const report = put(at(plain[platform], 'crash-reports/crash-2.txt'), 301); assert.equal(find(), report, 'the report beats the log of the same session')
  const prism = put(at(roots[platform], 'PrismLauncher/instances/cozy pack/minecraft/crash-reports/crash-3.txt'), 200); assert.equal(find(), prism)
  const rinth = put(at(roots[platform], 'ModrinthApp/profiles/tiny world/hs_err_pid42.log'), 100); assert.equal(find(), rinth)
  const curse = put(at(platform === 'win32' ? 'curseforge' : 'Documents/curseforge', 'minecraft/Instances/Sky/crash-reports/crash-4.txt'), 50); assert.equal(find(), curse)
  o.cwd = at('server'); const server = put(at('server/crash-reports/crash-5.txt'), 10); assert.equal(find(), server)
})
