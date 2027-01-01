<p align="center"><a href="https://fvtr.github.io/whodunit/"><img src="docs/demo.webp" alt="a crash log is dropped on the page. a light runs down the log, one line catches fire, and the answer reads: OptiFine and Sodium cannot run together. below it three suspects stand up in a line-up: Sodium 31%, OptiFine 28%, Optifabric 12%" width="100%"></a></p>

# whodunit

minecraft crashed. here is who might have done it.

drop the log on **[the page](https://fvtr.github.io/whodunit/)**. it shows a line-up: up to three suspects, how sure it is about each, and the log lines that speak against them. when the evidence is thin it says "not sure who did it" instead of picking somebody. the log stays on your computer: there is no server, and the page's content security policy blocks its scripts from sending anything to another one.

fabric, forge, neoforge, quilt and plain minecraft (java edition), players and servers. takes `.txt`, `.log`, `.gz` and `.zip`, or just paste it.

## or in a terminal

```
npx github:fvtr/whodunit
```

without a file it looks for the newest crash itself: the folder you are in, the normal launcher, prism, modrinth, curseforge, atlauncher, gdlauncher, technic.

```
$ npx github:fvtr/whodunit crash.txt

  Not sure who did it

  A mod made a mistake, and the log does not settle which one. These two were there:
  Lantern Works and Moss Core. Being there is no proof.

  the line-up
  ████████████████      78%  Lantern Works 2.1
                             its code ran when it broke, line 7
                             java.lang.NullPointerException: Rendering screen
  ██                    10%  Moss Core 3.0
                             one of the few mods in there
  ░░                    12%  a mod that this log does not show

  what to try
  1. Did you add or update a mod right before this? Take that one out first.
  2. If not, start with Lantern Works: get the newest version of Lantern Works for
     Minecraft 1.20.1 and Forge and swap it for the old file.
  3. Still crashing? Take out the two one at a time and start the game after each.
```

`--text` prints it for a friend, with your user name, addresses and login codes taken out. `--json` prints everything it knows. needs node 20.

## is it right?

it names a mod in one log out of four, and is right about nine times in ten when it does. for the rest it shows its suspects and says it isn't sure. tried once on 229 real logs from public github issues that nothing here had read before:

| | |
|---|---|
| names a wrong mod | 7 of 229 |
| names the right mod, when a mod did it | 47 of 209 |
| the right mod is in the line-up | 151 of 209 |
| tells a crash from no crash | 211 of 229 |

there were four sets before this one. the versions tried on those named a wrong mod in 12 to 29 of 100 logs, and the last one missed its own limit by a single log.

what it can't do: name a mod that isn't in the log. about one time in four the right one wasn't among its suspects at all. and when nothing crashed, it still saw a crash in 7 of 18 logs. [how that was measured, and what it doesn't tell you](ACCURACY.md).

if it got yours wrong, [send me the log](https://github.com/fvtr/whodunit/issues/new?template=wrong-answer.yml). that is worth more than a star.

## how it works

no ai. it takes the log apart into events, exceptions and their causes, works out which mod every line of a stack trace belongs to (from the mod list, the jar names and the mixin files), and then asks its questions, from the most certain to the least. the first one that fits says what broke. who did it is a sum of clues, with 28 weights learned from 579 real logs. most logs take a few milliseconds, one of several megabytes about a second.

it knows 56 kinds of crash: missing and wrong versions, two mods changing the same code, mixins that failed, the wrong java, no memory, graphics drivers, shaders, damaged worlds, configs and jars, client mods on a server, a full disk, a taken port, and someone pressing F3+C.

## in your own bot or launcher

```js
import { analyze, message } from 'mc-whodunit'

const a = analyze(log)
a.title      // 'Sodium Extra needs Sodium, and it is missing'
a.verdict    // 'accused', 'clash', 'unsure', 'no-mod' or 'nothing'
a.culprit    // { id: 'sodium-extra', name: 'Sodium Extra', … }, or null when it isn't sure
a.suspects   // [{ name: 'Sodium Extra', odds: 0.85, why: 'the log names it', proof: { line: 7, … } }, …]
a.missing    // how likely it is that the right one is not in the log
a.steps      // ['Download Sodium 0.5.x for Minecraft 1.20.1 and Fabric.', …]
a.proof[0]   // { line: 7, text: "net.fabricmc.loader.impl.FormattedException: Mod 'Sodium Extra'…" }
message(a)   // all of it as text to post, names and addresses removed
```

no dependencies. runs in node, a browser or a worker. install it with `npm i github:fvtr/whodunit`.

## build it

```
npm ci
npm test
npm run dev
```

the engine is in [`src/engine`](src/engine), one rule after the other in [`rules.js`](src/engine/rules.js). a new kind of crash needs a rule there and a made-up log in [`test/crashes.mjs`](test/crashes.mjs).

## licence

MIT. the page uses [Mona Sans](https://github.com/github/mona-sans) (OFL) and [React](https://react.dev) (MIT), texts in [`licenses`](licenses).

not an official minecraft product. not approved by or associated with mojang or microsoft.
