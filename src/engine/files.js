// Reads what people drop: .txt and .log as they are, .gz and .zip with the browser's own unpacker.
import { analyze } from './index.js'

const LOG = /\.(txt|log|crash|out)$/i
const LIMIT = 60_000_000

async function unpack(data, how) {
  const from = new Blob([data]).stream().pipeThrough(new DecompressionStream(how)).getReader(), parts = []; let size = 0
  try { for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); if ((size += value.length) > LIMIT) break } } catch { throw new Error('This file is damaged. Copy it again, or paste the text.') }
  if (size > LIMIT) { from.cancel().catch(() => {}); throw new Error('Unpacked, this file is far too big for a log.') }
  const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length } return out
}
/** Pictures, programs and other files that are no text. */
const binary = b => { const head = b.subarray(0, 4000); return b[0] < 0xfe && (/^(\x89PNG|GIF8|%PDF|\xff\xd8|MZ|\x7fELF|RIFF|7z\xbc|Rar!)/.test(String.fromCharCode(...b.subarray(0, 8))) || head.filter(c => c === 0).length > head.length / 100) }
function decode(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b)
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b)
  return new TextDecoder('utf-8').decode(b)
}

/** Every log inside a zip. The list of files stands at its end, so nothing else has to be unpacked. */
export async function unzip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = []
  let e = b.length - 22; while (e >= 0 && e > b.length - 66_000 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) throw new Error('This zip is damaged, or not a zip.')
  let p = v.getUint32(e + 16, true), sum = 0
  for (let i = v.getUint16(e + 10, true); i-- && v.getUint32(p, true) === 0x02014b50;) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), big = v.getUint32(p + 24, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true)
    const name = decode(b.subarray(p + 46, p + 46 + n)); p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
    if (!(LOG.test(name) || /\.log\.gz$/i.test(name)) || !big || (sum += big) > LIMIT || out.length > 40) continue
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.subarray(from, from + size)
    let data = how === 8 ? await unpack(raw, 'deflate-raw') : how === 0 ? raw : null
    if (data && /\.gz$/i.test(name)) data = await unpack(data, 'gzip')
    if (data) out.push({ name: name.split('/').pop(), text: decode(data) })
  }
  return out
}

async function readOne(f) {
  if (f.size > LIMIT) throw new Error(`${f.name} is too big. A log is never larger than 60 MB.`)
  const b = new Uint8Array(await f.arrayBuffer())
  if (b[0] === 0x1f && b[1] === 0x8b) return [{ name: f.name.replace(/\.gz$/i, ''), text: decode(await unpack(b, 'gzip')) }]
  if (b[0] === 0x50 && b[1] === 0x4b) {
    const all = await unzip(b); if (!all.length) throw new Error(`There is no log in ${f.name}. Look for .txt or .log files.`)
    return all
  }
  if (b.length && (binary(b) || b[0] === 0xff && b[1] === 0xd8)) throw new Error(`${f.name} is no text file. I can read .txt, .log, .gz and .zip.`)
  return [{ name: f.name, text: decode(b) }]
}

/** Reads all dropped files and takes the one that says the most about a crash. */
export async function readFiles(files) {
  const all = (await Promise.all(files.slice(0, 20).map(readOne))).flat()
  if (!all.length) throw new Error('There was nothing in it.')
  if (all.length === 1) return all[0]
  const worth = r => { const a = analyze(r.text); return (a.crashed ? 2 : 0) + a.sure + (a.culprit ? .5 : 0) + (/crash-|hs_err/.test(r.name) ? .2 : 0) }
  return all.map(r => ({ r, w: worth(r) })).sort((a, b) => b.w - a.w)[0].r
}
