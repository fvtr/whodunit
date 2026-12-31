// Reads what people drop: .txt and .log as they are, .gz and .zip with the browser's own unpacker.
import { analyze } from './index.js'

const LOG = /\.(txt|log|crash|out)$/i
const LIMIT = 60_000_000, MANY = 40
const DAMAGED = 'This file is damaged. Copy it again, or paste the text.'

async function unpack(data, how, limit = LIMIT) {
  const from = new Blob([data]).stream().pipeThrough(new DecompressionStream(how)).getReader(), parts = []; let size = 0
  try { for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); if ((size += value.length) > limit) break } } catch { throw new Error(DAMAGED) }
  if (size > limit) { from.cancel().catch(() => {}); throw new Error('Unpacked, this file is far too big for a log.') }
  const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length } return out
}
/** Pictures, programs and other files that are no text. */
const binary = b => { const head = b.subarray(0, 4000); return b[0] < 0xfe && (/^(\x89PNG|GIF8|%PDF|\xff\xd8|MZ|\x7fELF|RIFF|7z\xbc|Rar!)/.test(String.fromCharCode(...b.subarray(0, 8))) || head.filter(c => c === 0).length > head.length / 100) }
function decode(b) {
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b)
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b)
  const text = new TextDecoder('utf-8').decode(b); return text.includes('\ufffd') ? older(b) || text : text
}
/** Old Java on Windows wrote logs in the alphabet of the computer: Cyrillic, Chinese or Western letters. */
function older(b) {
  let high = 0, upper = 0, pairs = 0, valid = 0, until = 0
  for (let i = 0; i < b.length && high < 4000; i++) {
    if (b[i] < 0x80) continue
    high++; if (b[i] >= 0xc0) upper++; if (b[i + 1] >= 0x80 || b[i - 1] >= 0x80) pairs++
    if (i < until) continue
    const n = b[i] >= 0xf0 ? 4 : b[i] >= 0xe0 ? 3 : b[i] >= 0xc2 ? 2 : 0; let k = 1; while (k < n && (b[i + k] & 0xc0) === 0x80) k++
    if (n && k === n) { valid += n; until = i + n } // a letter of UTF-8
  }
  if (!high || valid > high * .8) return '' // UTF-8 with a few broken letters
  if (pairs < high / 2) return new TextDecoder('windows-1252').decode(b)
  if (upper > high * .85) return new TextDecoder('windows-1251').decode(b)
  return new TextDecoder('gb18030').decode(b)
}

/** Every log inside a zip. The list of files stands at its end, so nothing else has to be unpacked. */
export async function unzip(b) {
  try { return await entries(b) } catch (e) { throw e instanceof RangeError ? new Error(DAMAGED) : e } // an address that points out of the file
}
async function entries(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), all = [], out = []
  let e = b.length - 22; while (e >= 0 && e > b.length - 66_000 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) throw new Error('This zip is damaged, or not a zip.')
  let p = v.getUint32(e + 16, true), left = LIMIT
  for (let i = v.getUint16(e + 10, true); i-- && v.getUint32(p, true) === 0x02014b50;) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), big = v.getUint32(p + 24, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true)
    const path = decode(b.subarray(p + 46, p + 46 + n)); p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
    if ((LOG.test(path) || /\.log\.gz$/i.test(path)) && big) all.push({ path, name: path.split(/[\\/]/).pop(), how, size, at })
  }
  // a whole game folder has hundreds of old logs: reports first, then the last log, then the newest names
  const first = f => /crash-|hs_err/i.test(f.name) ? 0 : /^(latest|debug)\.log$/i.test(f.name) ? 1 : 2
  all.sort((x, y) => first(x) - first(y) || (x.name < y.name ? 1 : -1))
  for (const { name, how, size, at } of all.slice(0, MANY)) {
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.subarray(from, from + size)
    try { // what the zip says about sizes can be a lie, so only the real bytes count, all files together
      let data = how === 8 ? await unpack(raw, 'deflate-raw', left) : how === 0 ? raw : null
      if (data && /\.gz$/i.test(name)) data = await unpack(data, 'gzip', left)
      if (!data) continue
      if ((left -= data.length) < 0) break
      if (!binary(data)) out.push({ name, text: decode(data) })
    } catch (e) { if (!out.length && all.length === 1) throw e }
  }
  return out
}

async function readOne(f) {
  if (f.size > LIMIT) throw new Error(`${f.name} is too big. A log is never larger than 60 MB.`)
  const b = new Uint8Array(await f.arrayBuffer())
  if (b[0] === 0x1f && b[1] === 0x8b) { const data = await unpack(b, 'gzip'); if (binary(data)) throw new Error(`There is no log in ${f.name}.`); return [{ name: f.name.replace(/\.gz$/i, ''), text: decode(data) }] }
  if (b[0] === 0x50 && b[1] === 0x4b) {
    const all = await unzip(b); if (!all.length) throw new Error(`There is no log in ${f.name}. Look for .txt or .log files.`)
    return all
  }
  if (b.length && (binary(b) || b[0] === 0xff && b[1] === 0xd8)) throw new Error(`${f.name} is no text file. I can read .txt, .log, .gz and .zip.`)
  return [{ name: f.name, text: decode(b) }]
}

/** Reads all dropped files and takes the one that says the most about a crash. */
export async function readFiles(files) {
  const read = await Promise.allSettled(files.slice(0, 20).map(readOne)), all = read.flatMap(r => r.value || [])
  if (!all.length) throw read.find(r => r.reason)?.reason || new Error('There was nothing in it.')
  if (all.length === 1) return all[0]
  const worth = r => { const a = analyze(r.text); return (a.crashed ? 2 : 0) + a.sure + (a.culprit ? .5 : 0) + (/crash-|hs_err/.test(r.name) ? .2 : 0) }
  return all.map(r => ({ r, w: worth(r) })).sort((a, b) => b.w - a.w)[0].r
}
