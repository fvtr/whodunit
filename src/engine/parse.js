// Turns the text of a log into something the rules can ask questions about.
import { Mods, flat, isLibrary, isWatcher } from './mods.js'

const EXC = /^(?:\[[^\]]*\] ?)*(?:\[[^\]]*\]: ?)?(?:Exception in thread "[^"]*" |Caused by: |Caused by \d+: |Exception message: |Failure message: |Reported exception thrown! ?|Error: |Exception: |.{0,60}?: )?((?:[a-zA-Z_][\w$]*\.)+[A-Z][\w$]*(?:Exception|Error|Throwable|Failure|Death|Interrupt|Crash|Loss)[\w$]*|[a-z]\w*\.[A-Z]\w*Exception|java\.lang\.(?:Error|Exception|Throwable))(?:: ?(.*))?$/

/** Colours and other orders for a terminal, control characters, and the marks that turn the direction of a text around. */
const ODD = /\u001b(?:\[[0-?]*[ -/]*[@-~]|\][^\u0007\u001b\n]*(?:\u0007|\u001b\\)?|[@-Z\\^_])?|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g

export class Log {
  constructor(text) {
    this.text = text = bare(String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(ODD, ''))
    this.lines = text.split('\n')
    // Most of a long log is chatter. The rules only read what is left without it, which makes them ten times faster.
    const keep = []; for (let i = 0; i < this.lines.length; i++) { const l = this.lines[i]; if (l.length < 9000 && !(QUIET.test(l) && !l.includes('rash'))) keep.push(i) }
    this.loud = index(this.lines, keep, 4000)
    this.traces = traces(this.lines)
    this.report = this.lines.findLastIndex(l => l.startsWith('---- Minecraft Crash Report ----') || l.includes('---- Minecraft Crash Report ----'))
    this.facts = index(this.lines, this.lines.length < 6000 ? null : [...this.lines.keys()].filter(i => i < 1500 || this.report >= 0 && i >= this.report || i > this.lines.length - 1500))
    this.env = environment(this); this.mods = new Mods(modList(this)); this.env.mods = this.mods.list.length
    const said = /^\s*Description: (?!This section contains)(.+)$/m, d = this.find(said, Math.max(0, this.report)) || this.report > 0 && this.find(said) // the last report may be cut off; then an earlier one counts
    this.description = d ? { line: d.line, text: d[1].trim() } : null
    this.mods.learn(this.traces.flatMap(t => t.chain.flatMap(e => e.frames.map(f => f.path))))
    Object.assign(this, fatal(this)); this.trouble = null
    if (!this.why || this.why === 'snippet') { const t = trouble(this); if (t && (!this.why || /^(plugin-failed|disconnected|frozen)$/.test(t.kind))) { this.trouble = t; if (t.trace) Object.assign(this, { why: 'trouble', trace: t.trace, chain: t.trace.chain }) } }
  }
  /** First match among the lines that matter, with the number of its line. */
  find(re, fromLine = 0, where = this.loud) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); if (fromLine) g.lastIndex = where.starts[where.at(fromLine, true)] ?? where.text.length
    const m = g.exec(where.text); if (m) m.line = where.line(m.index + (m[0].length - m[0].trimStart().length)); return m
  }
  all(re, most = 40) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'), out = []; let m
    while (out.length < most && (m = g.exec(this.loud.text))) { m.line = this.loud.line(m.index + (m[0].length - m[0].trimStart().length)); m.end = this.loud.line(m.index + m[0].trimEnd().length); out.push(m); if (!m[0]) g.lastIndex++ } return out
  }
}
/** Docker writes the time and the name of the box in front of every line. */
const BOX = /^(?:\d{4}-\d\d-\d\d[ T][\d:.]+Z? [\w.-]{1,40}|[\w.-]{1,40}[-_]\d{1,2}) +\| /
const bare = text => { const first = text.slice(0, 20000).split('\n').slice(0, 60); return first.length > 3 && first.filter(l => BOX.test(l)).length > first.length / 2 ? text.split('\n').map(l => l.replace(BOX, '')).join('\n') : text }
const QUIET = /^.{0,60}[/ ](?:INFO|DEBUG|TRACE)\]/
/** Some lines of the log (never the empty ones) joined to one text, and the way back from a place in it to the line number. */
function index(all, keep, most = 9000) {
  const lines = all.map(l => l.length > most ? l.slice(0, most) : l) // no line of a log is that long, and an endless one would keep the rules busy for hours
  const nums = (keep || lines.map((_, i) => i)).filter(i => /\S/.test(lines[i])), starts = new Int32Array(nums.length); let p = 0; for (let i = 0; i < nums.length; i++) { starts[i] = p; p += lines[nums[i]].length + 1 }
  const seek = (list, v) => { let a = 0, b = list.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (list[m] <= v) a = m; else b = m - 1 } return a }
  return { text: nums.map(i => lines[i]).join('\n'), starts, line: pos => nums[seek(starts, pos)], at: (line, up) => { const i = seek(nums, line); return up && nums[i] < line ? i + 1 : i } }
}

/** Every exception with its frames; causes hang on the trace they belong to. */
function traces(lines) {
  const out = []; let cur = null, ex = null, quiet = 0
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i]; if (ex && l.startsWith('[')) { const at = l.indexOf(']: \tat '); if (at > 0) l = l.slice(at + 3) } // Forge 1.7 to 1.12 writes every frame as a line of its own
    if (ex && (l.startsWith('\tat ') || /^\s*at [\w.$/<@+%-]/.test(l))) { const f = frame(l, i); if (f) ex.frames.push(f); quiet = 0; continue }
    if (!l || l.length > 6000) { quiet++; continue }
    const cause = l.includes('Caused by')
    if (!cause && !l.includes('xception') && !l.includes('Error') && !l.includes('Throwable') && !l.includes('Crash')) { if (++quiet > 3 && !/^\s*(\.\.\. \d+|Suppressed)/.test(l)) ex = null; continue }
    const m = EXC.exec(l.trim()); if (!m) { if (++quiet > 3) ex = null; continue }
    const next = { type: m[1], short: m[1].split('.').pop(), message: (m[2] || '').trim(), line: i, frames: [], said: l, numbered: /Caused by \d+:/.test(l) }
    if (cause && cur && i - cur.last < 400) cur.chain.push(next); else out.push(cur = { line: i, chain: [next], last: i })
    // Java 17 writes the line break of some messages before the frames
    ex = next; cur.last = i; quiet = 0
  }
  return out
}
export function frame(l, line) {
  let s = l.trim().slice(3).replace(/\$\$Lambda(?:\$\d+)?\/(?:0x)?[0-9a-f]+/, '$$$$Lambda'); const p = s.indexOf('('); if (p < 0) return null
  const head = s.slice(0, p), slash = head.lastIndexOf('/'), path = head.slice(slash + 1), dot = path.lastIndexOf('.'); if (dot < 0) return null
  const jar = (s.match(/~?\[([^\]!]{1,200}?\.jar)/) || head.match(/^([^\s/]+\.jar)\/\//) || [])[1] // Paper writes the file of the plugin in front
  return { line, module: slash < 0 ? '' : head.slice(0, slash), path: path.slice(0, dot), method: path.slice(dot + 1), jar: jar ? jar.split('/').pop() : '', source: s.slice(p + 1, s.indexOf(')', p)) }
}

/** Which of the exceptions ended the game. None is a possible answer. */
function fatal(log) {
  const { lines, traces: ts } = log, byLine = from => ts.find(t => t.line >= from)
  const exit = log.find(/(?:Process (?:exited|crashed) with (?:exit ?)?code:? ?|Exit code:? ?|exit code )(-?\d+)/i), code = exit ? +exit[1] : null
  const hs = log.find(/^#? ?A fatal error has been detected by the Java Runtime Environment/m) || log.find(/^# There is insufficient memory for the Java Runtime Environment to continue/m)
  let trace = null, why = '', unborn = false
  if (log.report >= 0 || log.description) { const from = log.description?.line ?? log.report; trace = byLine(from); if (trace && trace.line > from + 25) trace = null; why = 'report'; trace = deeper(log, trace) }
  if (!trace && !why) {
    const loud = log.all(/(?:\/FATAL\]|\[FATAL\]|Reported exception thrown!|Unreported exception thrown!|Exception in thread "(?:main|Render thread|Server thread|Client thread)"|Encountered an unexpected exception|Failed to start the minecraft server|Minecraft has crashed|Minecraft Crash Report|Exception caught from launcher|Unable to launch|Failed to start Minecraft|Game crashed|#@!@#|Crash report saved to|This crash report has been saved to|Could not execute entrypoint stage|A mod crashed on startup|Exiting launch|Exception in server tick loop|Incompatible mods? (?:set|found)|Mod resolution (?:failed|encountered)|Error during pre-loading phase|Loading errors encountered|Mixin apply (?:for mod \S+ )?failed)[^\n]*/, 60)
      .filter(m => !/Preparing crash report|Unable to launch process|\/(?:DEBUG|TRACE|INFO)\](?!.*(?:Crash report saved|saved to))/.test(log.lines[m.line]) && !((/Mixin apply/.test(m[0]) || /FATAL\]/.test(m[0]) && (/Suppressed additional \d+ model|did not load due to/.test(m[0]) || !/crash|fail|unexpected|exception|error/i.test(m[0]))) && m.line < lines.length - 200)) // a mixin that failed, or a missing picture, while the game went on did not end it
    const last = !loud.length && lines.slice(-8).some(l => /\/FATAL\][^\n]*Preparing crash report/.test(l)); if (last) { why = 'loud'; trace = ts.findLast(t => t.last > lines.length - 200) || null }
    if (loud.length) {
      why = 'loud'
      for (const m of loud) { const t = ts.find(t => t.line >= m.line && t.line <= m.line + 3); if (t) { trace = t; break } }
      trace ??= ts.findLast(t => t.line < loud.at(-1).line && loud.at(-1).line - t.last < 60) || null
    }
  }
  if (why === 'loud' && trace) trace = deeper(log, trace)
  // a mod that could not even be created ends every start, whatever falls over afterwards
  if (why === 'report' || why === 'loud') { const first = log.find(/Failed to create mod instance\. ModID: [\w-]+/), t = first && ts.find(t => t.line >= first.line && t.line <= first.line + 3); if (t && (!trace || t.line < trace.line)) { trace = t; unborn = true } }
  const stamped = lines.slice(0, 400).filter(l => /^\[[^\]]{4,60}\] ?\[[^\]]+\/[A-Z]+\]/.test(l)).length
  // a pasted stack trace without any log around it: somebody cut out what mattered
  if (!trace && !why && ts.length && stamped < 12 && lines.length < 800 && !(stamped && /\/(?:WARN|INFO|DEBUG)\]/.test(lines[ts[0].line - 1] || ''))) { trace = ts.find(t => t.chain.some(e => e.frames.length)) || ts[0]; why = 'snippet' }
  if (!why && code && ![0, 130, 143, 1073741510, -1073741510].includes(code)) { why = 'exit'; trace = ts.findLast(t => t.last > lines.length - 260) || null }
  if (!why && hs) why = 'native'
  return { exit: exit ? { code, line: exit.line } : null, hs, trace, why, unborn, stamped, stopped: (i => i < 0 ? null : { line: i })(lines.findLastIndex(l => l.length < 200 && /: (?:Stopping!|Stopping server|Stopping the server)$/.test(l.trimEnd()))), chain: trace?.chain || [] }
}

/** The game got far enough to be played. Before that, a log that simply stops has a reason to. */
const RUNNING = /: Done \(|joined the game|logged in with entity id|Preparing spawn area|Saving chunks|dimensions are saved|Connecting to |Sound engine started|SoundSystem|OpenAL initialized|Created: \d+x\d+/
const PLUGIN = /(?:Could not pass event \S+ to|Error occurred while (?:enabling|disabling)|Task #\d+ for) ([\w .+-]{2,60}?) v?\d\S*|Could not load (?:plugin )?'?(?:[\w./\\ -]{0,80}[\\/])?([\w .+()[\]-]{2,90}?\.jar)'?|Plugin ([\w .+-]{2,60}?) v?\d\S* (?:has )?generated an exception/
const CONNECTION = /Network Disconnect: A fatal|disconnected with reason: Internal Exception|Exception caught in connection|lost connection: Internal Exception|critical exception handling a packet|exception while handling in channel|Failed to (?:en|de)code packet/
const HANGS = /Watchdog Thread\/ERROR\]|[Tt]he server has (?:not responded|stopped responding)|^Full thread dump|^"(?:Server|Render|Client) thread"/
const THREAD = /(?:Render|Server|Client) thread\/(?:ERROR|SEVERE)|(?:Render|Server|Client) thread[^\n]{0,40}STDERR/, MISTAKE = /NullPointer|NoClassDef|NoSuch(?:Method|Field)|IllegalState|IllegalArgument|ClassCast|IndexOutOf|ConcurrentModification|ClassNotFound|UnsupportedOperation|AbstractMethod/
const BROKE = /Error executing task on|uncaughtException|ReportedException|A critical error occurred|crash report handler|Preparing crash report|^Exception in thread "/
/** Nothing in the log says "crash", and still something went wrong: a plugin that fails, a lost connection, a server that hangs, an error the game swallowed, a log that stops halfway. */
function trouble(log) {
  const { lines, traces: ts } = log, late = lines.length < 60 ? -1 : lines.length * .5, after = (i, far) => ts.find(t => t.line >= i && t.line <= i + far) || null, plugins = []
  let lost = -1, hangs = -1, broke = -1, running = false
  lines.forEach((l, i) => {
    if (l.length > 6000) l = l.slice(0, 6000); if (!l) return
    if (!running && RUNNING.test(l)) running = true
    if (/ (?:for|to|enabling|disabling|load|Plugin) /.test(l)) { const m = plugins.length < 40 && !/\/(?:INFO|DEBUG)\]/.test(l) && PLUGIN.exec(l); if (m) plugins.push({ line: i, name: m[1] || m[3], file: m[2] }) }
    if (CONNECTION.test(l)) lost = i; if (hangs < 0 && HANGS.test(l)) hangs = i; if (BROKE.test(l)) broke = i
  })
  if (hangs >= 0) { const at = stack(lines, hangs); if (at || /respond|Full thread/.test(lines[hangs])) return { kind: 'frozen', line: hangs, trace: at && { line: at[0].line, last: at.at(-1).line, chain: [{ type: '', short: '', message: '', line: hangs, frames: at, said: lines[hangs] }] } } }
  if (plugins.length) { const p = plugins[0]; return { kind: 'plugin-failed', line: p.line, plugin: p, trace: after(p.line, 3) } }
  if (lost > late || lost >= 0 && !running) { let t = ts.findLast(t => t.line <= lost && lost - t.last < 40) || after(lost, 3); if (t && !/Connection reset|ClosedChannel|Timeout|timed out/.test(t.chain.map(e => e.type + e.message).join())) return { kind: 'disconnected', line: lost, trace: t } }
  if (broke >= 0 && (!running || broke > late && !log.stopped)) { const t = after(broke, 3) || ts.findLast(t => t.line <= broke && broke - t.last < 5); if (t || !running) return { kind: 'swallowed', line: broke, trace: t } }
  if (!log.stopped) { // a mistake of a mod on one of the game's own threads, in the last tenth of a log that nobody closed: what the player saw last
    const t = ts.findLast(t => t.line > lines.length * .9 && THREAD.test(lines.slice(Math.max(0, t.line - 2), t.line + 1).join('\n')) && MISTAKE.test(t.chain.at(-1).type) && t.chain.some(e => e.frames.slice(0, 4).some(f => { const m = log.mods.frame(f); return m && !isLibrary(m) && !isWatcher(m) })))
    if (t) return { kind: 'swallowed', line: t.line, trace: t }
  }
  if (!log.stamped && lines.length < 800) { const i = lines.findIndex(l => /^\s*at [\w.$/@+-]+\(/.test(l)), f = i < 0 ? [] : lines.slice(i, i + 200).map((l, k) => /^\s*at /.test(l) ? frame(l, i + k) : null).filter(Boolean); if (f.length) return { kind: 'swallowed', line: Math.max(0, i - 1), trace: { line: i, last: i + f.length, chain: [{ type: '', short: '', message: lines[Math.max(0, i - 1)].trim(), line: Math.max(0, i - 1), frames: f, said: '' }] } } }
  if (!running && !log.stopped && lines.some(l => /\/(?:INFO|WARN|ERROR|DEBUG)\]|\] \[[A-Z]+\]/.test(l))) { const end = lines.findLastIndex(l => l.trim()); return { kind: 'cut-off', line: end, trace: ts.findLast(t => t.last > lines.length - 60 && t.chain.some(e => e.frames.length)) || null, starting: lines.some(l => /ModLauncher running|Loading (?:for game )?Minecraft|Loading \d+ mods|\[main\/|\/main\]|modloading-worker|Starting minecraft server|Launching wrapped/i.test(l)) } }
  return null
}
/** What the main thread was doing when a watchdog or a person looked. */
function stack(lines, from) {
  let best = null
  for (let i = from; i < lines.length && i < from + 20000; i++) {
    const quoted = /^"(?:Server|Render|Client) thread"/.test(lines[i]); if (!quoted && !/Current Thread: Server thread/.test(lines[i])) continue
    const out = []; for (let k = i + 1; k < lines.length && k < i + 300; k++) {
      const l = lines[k]; if (quoted ? !l.trim() : /-{12}/.test(l)) break
      const m = quoted ? /^\s*at (.+)/.exec(l) : /\]: ?\t+(?:at )?((?:[^\s(]+\/\/?)?(?:[\w$-]+\.)+[\w$<>-]+\([^)]*\).*)/.exec(l); if (!m) continue
      const jar = /^([^\s/]+\.jar)\/\//.exec(m[1]), f = frame('at ' + m[1], k); if (f) out.push(jar ? { ...f, jar: jar[1] } : f)
    }
    if (out.length && (!best || out.length > best.length)) best = out; if (best && !quoted) break
  }
  return best
}

/** Two reports hide their story: Forge hangs the real one under "Suppressed", and the watchdog writes what the server was doing into a list of threads. */
function deeper(log, trace) {
  if (/ModLoadingException/.test(trace?.chain.at(-1).type) && !trace.chain.some(e => e.frames.some(f => log.mods.frame(f)))) { const next = log.traces.find(t => t.line > trace.line && t.line < trace.line + 9); if (next) return next }
  if (!trace || trace.chain.some(e => e.frames.some(f => log.mods.frame(f)))) return trace
  const end = log.lines.findIndex((l, i) => i > trace.line && l.startsWith('-- ')), inside = log.traces.find(t => t.line > trace.line && (end < 0 || t.line < end) && /^\s*Suppressed: /.test(log.lines[t.line]) && t.chain.some(e => /[Mm]ixin|Injection/.test(e.type) || e.frames.some(f => log.mods.frame(f))))
  if (inside) return inside
  const at = /Watching Server/.test(log.description?.text) ? log.lines.findIndex((l, i) => i > trace.line && /^\s*(?:Threads: )?"Server thread"/.test(l)) : -1; if (at < 0) return trace
  const frames = []; for (let i = at + 1; i < log.lines.length && i < at + 400 && log.lines[i].trim(); i++) if (/^\s*at /.test(log.lines[i])) { const f = frame(log.lines[i], i); if (f) frames.push(f) }
  return frames.length ? { ...trace, chain: [...trace.chain, { ...trace.chain.at(-1), frames }] } : trace
}

function environment(log) {
  const g = (re, i = 1) => { const m = log.find(re, 0, log.facts); return m ? m[i].trim() : '' }, head = {}
  head.minecraft = g(/^\s*Minecraft Version: ?([\w.\-]+)/m) || g(/Loading Minecraft ([\w.\-]+) with/) || g(/fml\.mcVersion, ([\d.]+)/) || g(/Starting minecraft server version ([\w.]+)/) || g(/for Minecraft ([\d.]+) loading/) || g(/Minecraft (?:version|Version ID)[: ]+([\d.]+)/i) || g(/--version,? ([\d.]+)(?=[,\s\]])/) || g(/MinecraftForge v?[\d.]+ for Minecraft ([\d.]+)/)
  const tries = [['NeoForge', /(?:fml\.neoForgeVersion, |NeoForge(?: mod loading, version | Version: |: net\.neoforged:|: )|(?<![\w-])neoforge-)(\d\d+\.\d+[\w.\-]*\d|\d\d+\.\d)/], ['Quilt', /Quilt Loader(?: |: )v?(\d[\w.\-+]*)/], ['Quilt', /quilt-loader-(\d[\w.\-+]*?)\.jar/], ['Fabric', /(?:Fabric Loader |with Fabric Loader |fabric-loader-|fabricloader[ :@]+(?:Fabric Loader )?)v?(\d+\.\d+(?:\.\d+)?)/], ['Forge', /(?:fml\.forgeVersion, |MinecraftForge v|Forge Mod Loader version |Minecraft Forge |net\.minecraftforge:|forge-1[\d.]+-|Forge: |FML: )(\d+\.[\d.]+\d)/]]
  const found = tries.map(([n, re]) => [n, log.find(re, 0, log.facts)]).filter(x => x[1]).sort((a, b) => ['Quilt', 'NeoForge'].includes(b[0]) - ['Quilt', 'NeoForge'].includes(a[0]))
  if (found[0]) { head.loader = found[0][0]; head.loaderVersion = found[0][1][1].replace(/[-.]$/, '') }
  else if (/net\.neoforged\./.test(log.facts.text)) head.loader = 'NeoForge'; else if (/net\.fabricmc\.loader|at knot\//.test(log.facts.text)) head.loader = 'Fabric'; else if (/net\.minecraftforge\./.test(log.facts.text)) head.loader = 'Forge'
  if (!head.minecraft && head.loader === 'NeoForge') { const m = /^(\d\d)\.(\d+)\./.exec(head.loaderVersion || ''); if (m) head.minecraft = +m[1] >= 26 ? `${m[1]}.${m[2]}` : `1.${m[1]}${m[2] === '0' ? '' : '.' + m[2]}` }
  head.java = g(/^\s*Java Version: ?([\w.+\-]+)/m) || g(/[Jj]ava (?:version|is version) "?([\d._]+)/) || g(/^# JRE version: .*?\(?(?:build )?(\d+[\d._]*)/m); const j = /^1\.(\d+)/.exec(head.java) || /^(\d+)/.exec(head.java); head.javaMajor = j ? +j[1] : 0
  head.system = g(/^\s*Operating System: ?(.+)$/m) || g(/^OS: ?(.+)$/m)
  const mem = log.find(/^\s*Memory: [^\n]{0,160}?up to \d+ bytes \((\d+) ?Mi?B\)/m); head.maxMemory = mem ? +mem[1] : (m => m ? (/g/i.test(m[2]) ? 1024 : 1) * +m[1] : 0)(log.find(/-Xmx(\d+)([mMgG])/, 0, log.facts))
  head.gpu = g(/^\s*(?:GL_RENDERER|Backend API|OpenGL Renderer|Graphics card #0 name|GPU|GL Renderer): ?(.+)$/mi).replace(/ GL version.*$/, '').replace(/\/PCIe\/SSE2/, '').replace(/^Backend API: /, '')
  head.server = !/Type: Integrated Server/.test(log.facts.text) && /DedicatedServer|dedicated_server|DEDICATED_SERVER|net\.minecraft\.server\.Main|MinecraftServer\.main|Is Modded:.*Server brand|--gui|nogui/.test(log.facts.text) && !/Render thread|Client thread|net\.minecraft\.client\.main\.Main\.main|client\.Minecraft\.run/.test(log.facts.text)
  return head
}

function modList(log) {
  const out = new Map(), add = m => { const k = flat(m.id); if (!k || k === 'modid' || /^-+$/.test(m.id)) return; const o = out.get(k); if (!o) out.set(k, m); else for (const f of ['file', 'version', 'name']) o[f] ||= m[f] }
  let fabric = 0, loading = 0
  for (const l of log.lines) {
    if (l.length > 1200 || l.length < 5) continue
    let m
    if (l.includes('|')) {
      const c = l.split('|').map(s => s.trim())
      if (c.length >= 4 && /\.jar$|^minecraft$/i.test(c[0].replace(/^.*[\]:] /, '')) && /^[a-z][\w\-.]*$/i.test(c[2])) { add({ id: c[2], name: c[1], version: c[3], file: c[0].replace(/^.*[\]:] /, '') }); continue } // Forge 1.13+, NeoForge
      if (c.length >= 6 && /^[UCHIJADE]+$/.test(c[1]) && c[2] !== 'ID') { add({ id: c[2], name: c[2], version: c[3], file: /\.jar$/.test(c[4]) ? c[4] : '' }); continue } // Forge 1.12
      if (c.length >= 7 && /^\d+$/.test(c[1]) && /^[a-z][\w\-]*$/.test(c[3])) { add({ id: c[3], name: c[2], version: c[4], file: (c.find(x => /\.jar$/.test(x)) || '').split(/[\\/]/).pop() }); continue } // Quilt
    }
    if (l.includes('{') && (m = /^\s*(?:U[CHIJADE]+|[UCHIJADE]{3,})\s+([\w\-]+)\{([^}]*)\} \[([^\]]*)\] \(([^)]*)\)/.exec(l))) { add({ id: m[1], name: m[3], version: m[2], file: /\.jar$/.test(m[4]) ? m[4] : '' }); continue } // Forge 1.7 to 1.10
    if (/^\s*Fabric Mods:/.test(l)) { fabric = 1; continue }
    if (fabric) { if ((m = /^\s{2,}([a-z][\w\-]*): (.+?)(?: (\S*\d\S*))?$/.exec(l))) { add({ id: m[1], name: m[2], version: m[3] || '', depth: l.search(/\S/) }); continue } if (/^\t\S/.test(l)) fabric = 0 }
    if (/Loading \d+ mods:/.test(l)) { loading = 1; continue }
    if (loading) { if ((m = /^[\s|\\-]*- ([a-z][\w\-]*) (\S+)/.exec(l))) { add({ id: m[1], name: '', version: m[2] }); continue } loading = 0 }
    if (/^\s*Suspected Mods?: /.test(l)) for (m of l.matchAll(/(?:^\s*Suspected Mods?: |, )([^,()][^()]{0,60}) \(([a-z][\w-]*)\)/g)) add({ id: m[2], name: m[1] })
    if ((m = /\]: (?:\[([\w.-]{2,40})\] )?(?:Enabling|Loading(?: server plugin)?) ([\w.-]{2,40}) v\d\S*/.exec(l)) && (!m[1] || flat(m[1]) === flat(m[2]))) add({ id: m[2], name: m[2], plugin: true }) // Bukkit and its family
    if (l.startsWith('\t\t') && (m = /^\t\t(.{2,60}?) (\S*\d\S*) \(([a-z][\w]*)\)$/.exec(l))) add({ id: m[3], name: m[1], version: m[2] })
  }
  return [...out.values()].filter(m => !['minecraft', 'java', 'mcp', 'fml', 'forge', 'neoforge', 'fabricloader', 'quiltloader', 'mixinextras'].includes(flat(m.id)))
}
