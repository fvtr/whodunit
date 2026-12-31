import type { Answer } from './engine/index.js'
import { analyze } from './engine/index.js'
import { readFiles } from './engine/files.js'
import Reader from './worker?worker&inline'

export interface Done { text: string; name: string; answer: Answer | null }
let now: { stop: () => void } | null = null

/** One job at a time: a new one, or stop(), ends the old one. An ended job never answers. */
export function judge(job: { files: File[] } | { text: string; name: string }): Promise<Done> {
  stop()
  return new Promise((ok, no) => {
    // Safari starts no worker for a page that was opened with a double click. Then the page does the work itself.
    const here = async () => { try { const r = 'files' in job ? await readFiles(job.files) : job; ok({ ...r, answer: r.text.trim() ? analyze(r.text) : null }) } catch (x) { no(x) } }
    const w = new Reader(), late = setTimeout(() => { end(); no(new Error('This takes too long. Cut out the part around the crash and paste that.')) }, 90_000)
    const end = () => { clearTimeout(late); w.terminate(); if (now === mine) now = null }, mine = now = { stop: end }
    w.onmessage = e => { end(); if (e.data.retry) here(); else if (e.data.error) no(new Error(e.data.error)); else ok(e.data) }
    w.onerror = () => { end(); here() }
    w.postMessage(job)
  })
}
export const stop = () => now?.stop()
