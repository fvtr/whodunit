#!/usr/bin/env node
import { readFileSync, statSync } from 'node:fs'
import { basename } from 'node:path'
import { stdin, stdout, stderr, argv, env, exit } from 'node:process'
import { analyze, message, percent } from '../src/engine/index.js'
import { readFiles } from '../src/engine/files.js'
import { newest } from './find.mjs'

const HELP = `whodunit: reads a Minecraft crash and shows who might have done it

  whodunit                 finds the newest crash on this computer
  whodunit <file> ...      .txt, .log, .gz or .zip. several files: the one that says the most wins
  whodunit -               reads from a pipe

  --text                   plain words to paste to a friend, with names, addresses and login codes taken out
  --json                   everything it found, for scripts
  --version, --help

exit codes: 0 no crash in there, 1 it found a crash, 2 it could not read anything`

const args = argv.slice(2), flags = args.filter(a => a.startsWith('--')), names = args.filter(a => !a.startsWith('--'))
const stop = m => { stderr.write(`whodunit: ${m}\n`); exit(2) }
if (flags.includes('--help')) { stdout.write(HELP + '\n'); exit(0) }
if (flags.includes('--version')) { stdout.write(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version + '\n'); exit(0) }
const odd = flags.find(f => !['--text', '--json', '--color'].includes(f)); if (odd) stop(`I don't know ${odd}. Try --help.`)

const pipe = async () => { const b = []; for await (const c of stdin) b.push(c); return new File(b, 'stdin') }
const open = n => { try { if (statSync(n).isDirectory()) stop(`${n} is a folder. Give me the log inside it.`); return new File([readFileSync(n)], basename(n)) } catch (e) { stop(e.code === 'ENOENT' ? `there is no ${n}` : `I can't read ${n} (${e.code || e.message})`) } }

let found = '', read
if (!names.length && stdin.isTTY) { found = newest(); if (!found) stop('I found no crash on this computer. Give me the file: whodunit crash-report.txt'); names.push(found) }
try { read = await readFiles(names.length && names[0] !== '-' ? names.map(open) : [await pipe()]) } catch (e) { stop(e.message) }
const a = analyze(read.text)

if (flags.includes('--json')) stdout.write(JSON.stringify({ file: read.name, ...a, ms: undefined }, null, 2) + '\n')
else if (flags.includes('--text')) stdout.write(message(a) + '\n')
else {
  const color = flags.includes('--color') || (stdout.isTTY && !('NO_COLOR' in env)), c = (n, s) => color ? `\x1b[${n}m${s}\x1b[0m` : s
  const width = Math.min(stdout.columns || 88, 92) - 4, nf = new Intl.NumberFormat('en')
  const wrap = (text, pad = '') => { const lines = ['']; for (const w of text.split(/\s+/)) { if (lines.at(-1) && lines.at(-1).length + w.length + 1 > width - pad.length) lines.push(''); lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + w } return lines.join('\n  ' + pad) }
  const row = (k, v) => v && `  ${c('2', k.padEnd(13))}${v}`, e = a.env
  const out = [found && c('2', `  ${found}\n`), `  ${c(a.crashed ? '1;38;5;203' : '1', wrap(a.title))}`, '', `  ${wrap(a.what)}`, '']
  if (a.crashed && a.suspects.length) { // as long as it is likely
    const it = a.verdict === 'accused' ? 1 : a.verdict === 'clash' ? 2 : 0, bar = (n, hot) => `${c(hot ? '38;5;203' : '38;5;138', '█'.repeat(Math.max(1, Math.round(n * 20))).padEnd(20))} ${percent(n).padStart(4)}`, pad = ' '.repeat(25), seen = new Set()
    out.push(`  ${c('1', 'the line-up')}`)
    a.suspects.forEach((s, i) => {
      out.push(`  ${bar(s.odds, i < it)}  ${c('1', s.name || s.id)}${s.version ? ` ${s.version}` : ''}`, `  ${pad}  ${s.why}${s.proof ? `, line ${nf.format(s.proof.line)}` : ''}`)
      if (s.proof && !seen.has(s.proof.line)) { seen.add(s.proof.line); const room = width - 27; out.push(`  ${pad}  ${c('38;5;209', s.proof.text.length > room ? s.proof.text.slice(0, room - 1) + '…' : s.proof.text)}`) }
    })
    if (a.missing >= .1) out.push(`  ${c('2', '░'.repeat(Math.max(1, Math.round(a.missing * 20))).padEnd(20))} ${percent(a.missing).padStart(4)}  a mod that this log does not show`)
    out.push('')
  }
  if (a.steps.length) out.push(`  ${c('1', !a.crashed ? 'what you can do' : a.culprit || !a.suspects.length ? 'how to fix it' : 'what to try')}`, ...a.steps.map((s, i) => `  ${c('38;5;203', i + 1 + '.')} ${wrap(s, '   ')}`), '')
  out.push(
    row('your game', [e.minecraft && `Minecraft ${e.minecraft}`, e.loader && `${e.loader} ${e.loaderVersion || ''}`.trim(), e.javaMajor && `Java ${e.javaMajor}`].filter(Boolean).join(', ')),
    row('how sure', a.culprit && 'likely, not certain'),
    row(a.crashed && a.proof[0] ? 'it broke at' : 'the log', a.proof[0] ? `line ${nf.format(a.proof[0].line)} of ${nf.format(a.lines)}` : `${nf.format(a.lines)} lines read`),
    a.proof[0] && `  ${c('38;5;209', a.proof[0].text.length > width ? a.proof[0].text.slice(0, width - 1) + '…' : a.proof[0].text)}`)
  stdout.write('\n' + out.filter(x => x || x === '').join('\n') + '\n\n')
}
process.exitCode = a.crashed ? 1 : a.kind === 'empty' ? 2 : 0 // no exit(): on Windows it can cut a long answer short in a pipe
