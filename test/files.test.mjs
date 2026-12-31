import assert from 'node:assert/strict'
import { test } from 'node:test'
import { crc32, deflateRawSync, gzipSync } from 'node:zlib'
import { readFiles } from '../src/engine/files.js'

const file = (name, data) => new File([data], name)
/** A small zip, written by hand: the local entries, the list of them, the end. */
export function zip(entries, store = false) {
  const local = [], central = []; let at = 0
  for (const [name, text] of entries) {
    const n = Buffer.from(name), raw = Buffer.from(text), data = store ? raw : deflateRawSync(raw), head = Buffer.alloc(30), list = Buffer.alloc(46), crc = crc32 ? crc32(raw) : 0
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(store ? 0 : 8, 8); head.writeUInt32LE(crc, 14); head.writeUInt32LE(data.length, 18); head.writeUInt32LE(raw.length, 22); head.writeUInt16LE(n.length, 26)
    list.writeUInt32LE(0x02014b50, 0); list.writeUInt16LE(20, 6); list.writeUInt16LE(store ? 0 : 8, 10); list.writeUInt32LE(crc, 16); list.writeUInt32LE(data.length, 20); list.writeUInt32LE(raw.length, 24); list.writeUInt16LE(n.length, 28); list.writeUInt32LE(at, 42)
    local.push(head, n, data); central.push(list, n); at += 30 + n.length + data.length
  }
  const c = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(c.length, 12); end.writeUInt32LE(at, 16)
  return Buffer.concat([...local, c, end])
}
const CRASH = '---- Minecraft Crash Report ----\nDescription: Ticking entity\n\njava.lang.NullPointerException\n\tat a.b.C.d(C.java:1)\n', CHAT = '[12:00:00] [main/INFO]: Setting things up\n'.repeat(20)

test('plain text', async () => assert.deepEqual(await readFiles([file('latest.log', CHAT)]), { name: 'latest.log', text: CHAT }))
test('gz', async () => assert.equal((await readFiles([file('2026-12-01-1.log.gz', gzipSync(CRASH))])).text, CRASH))
for (const store of [false, true]) test(`zip, ${store ? 'stored' : 'packed'}: the crash report wins over the log`, async () => { const r = await readFiles([file('logs.zip', zip([['logs/latest.log', CHAT], ['mods/a.jar', 'PK'], ['crash-reports/crash-2026-12-01_20.00.00-client.txt', CRASH]], store))]); assert.equal(r.text, CRASH); assert.match(r.name, /crash-2026/) })
test('several files at once: the crash report wins', async () => assert.equal((await readFiles([file('latest.log', CHAT), file('crash-2026-12-01_20.00.00-client.txt', CRASH)])).text, CRASH))
test('a zip without a log says so', async () => { await assert.rejects(readFiles([file('mods.zip', zip([['mods/a.jar', 'PK']]))]), e => e.message.length > 10 && !/undefined/.test(e.message)) })
test('a picture says so', async () => { await assert.rejects(readFiles([file('screen.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 1]))]), e => e.message.length > 10) })
test('a damaged gz says so', async () => { await assert.rejects(readFiles([file('x.log.gz', Buffer.from([0x1f, 0x8b, 8, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]))]), e => e.message.length > 10) })
test('old alphabets: Russian, Chinese and German Windows', async () => {
  const cp = s => Buffer.from([...s].map(c => { const n = c.codePointAt(0); return n < 128 ? n : n - 0x410 + 0xc0 }))
  assert.equal((await readFiles([file('a.log', cp('[ERROR]: недостаточно памяти\n'))])).text, '[ERROR]: недостаточно памяти\n')
  assert.equal((await readFiles([file('a.log', Buffer.concat([Buffer.from('[ERROR]: '), Buffer.from('d3cecfb7c4dab4e6b2bbd7e3', 'hex')]))])).text, '[ERROR]: 游戏内存不足')
  assert.equal((await readFiles([file('a.log', Buffer.from('C:\\Spiele\\f\xfcr J\xf6rg', 'latin1'))])).text, 'C:\\Spiele\\für Jörg')
  assert.equal((await readFiles([file('a.log', Buffer.concat([Buffer.from('память '.repeat(9)), Buffer.from([0xd0])]))])).text, 'память '.repeat(9) + '\ufffd', 'UTF-8 that was cut off stays UTF-8')
})
test('a game folder with more logs than it reads: the reports come first', async () => assert.equal((await readFiles([file('all.zip', zip([...Array.from({ length: 80 }, (_, i) => [`logs/2026-01-${i}.log`, CHAT]), ['crash-reports/crash-1.txt', CRASH]]))])).name, 'crash-1.txt'))
test('a zip with addresses that point outside is damaged, not a crash of the program', async () => { const z = zip([['a.log', CRASH]]); z.writeUInt32LE(0x7ffffff0, z.lastIndexOf(Buffer.from([0x50, 0x4b, 1, 2])) + 42); await assert.rejects(readFiles([file('a.zip', z)]), /damaged/) })
test('many files that are small in the zip and huge outside stay under the limit', async () => { const t = Date.now(), r = await readFiles([file('b.zip', zip(Array.from({ length: 40 }, (_, i) => [`b${i}.txt`, Buffer.alloc(9e6, 'a ')])))]); assert.ok(r.text.length <= 9e6); assert.ok(Date.now() - t < 60_000) })
test('a picture next to a log does not matter', async () => assert.equal((await readFiles([file('p.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])), file('crash-1.txt', CRASH)])).text, CRASH))
