// Reads and judges a log beside the page, so the page stays alive while a big one is read.
import { analyze } from './engine/index.js'
import { readFiles } from './engine/files.js'

onmessage = async (e: MessageEvent<{ files?: File[]; text?: string; name?: string }>) => {
  try { const r = e.data.files ? await readFiles(e.data.files) : { text: e.data.text!, name: e.data.name! }; postMessage({ ...r, answer: r.text.trim() ? analyze(r.text) : null }) }
  catch (x) { postMessage(x instanceof DOMException ? { retry: true } : { error: (x as Error).message }) }
}
