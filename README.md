<p align="center"><a href="https://fvtr.github.io/whodunit/"><img src="docs/demo.webp" alt="a crash log is dropped on the page. a light runs down the log, one line catches fire, and the answer reads: OptiFine and Sodium cannot run together" width="100%"></a></p>

# whodunit

minecraft crashed. here is who did it.

drop the log on **[the page](https://fvtr.github.io/whodunit/)**. it reads the whole thing, shows the line it thinks matters, names the mod it suspects and tells you what to try. the log stays on your computer: there is no server, and the page's content security policy blocks its scripts from sending anything to another one.

fabric, forge, neoforge, quilt and plain minecraft (java edition), players and servers. takes `.txt`, `.log`, `.gz` and `.zip`, or just paste it.

## or in a terminal

```
npx github:fvtr/whodunit
```

without a file it looks for the newest crash itself: the folder you are in, the normal launcher, prism, modrinth, curseforge, atlauncher, gdlauncher, technic.

```
$ npx github:fvtr/whodunit crash-2024-11-02.txt

  Sodium Extra needs Sodium, and it is missing

  Sodium Extra cannot work without Sodium (0.5.x), and it is not in your mods folder.

  how to fix it
  1. Download Sodium 0.5.x for Minecraft 1.20.1 and Fabric.
  2. Put the file into your mods folder.
  3. Start the game again.

  who did it   Sodium Extra 0.5.4
  also there   Sodium
  your game    Minecraft 1.20.1, Fabric, Java 17
  how sure     the log says so itself
  the proof    line 7 of 17
  net.fabricmc.loader.impl.FormattedException: Mod 'Sodium Extra' (sodium-extra) 0.5.…
```

`--text` prints it for a friend, with your user name and any addresses taken out. `--json` prints everything it knows. needs node 20.

## is it right?

about half the time. i tried it on four sets of real logs from public github issues. none of its rules were written from them:

| | first set | second | third | fourth |
|---|---|---|---|---|
| logs | 74 | 133 | 181 | 191 |
| names the right mod, when a mod did it | 46 of 61 | 70 of 109 | 70 of 150 | **91 of 177** |
| blames the wrong mod | 18 of 74 | 26 of 133 | 47 of 181 | **55 of 191** |
| tells a crash from no crash | 71 of 74 | 122 of 133 | 154 of 181 | **165 of 191** |

the third and fourth are the ones to believe: their labels were locked away before any version had read a log, and almost a third of those logs come from servers. in more than one of four it names the wrong mod.

what it can't do: tell you when it is wrong. "the log says so itself" was wrong in 13 of 37 of those headlines, because a log can say what is missing and not whose fault that is. so don't blame an author because of it. it shows you the line: read that, and update the mod before you complain to anybody. [how that was measured, and what it doesn't tell you](ACCURACY.md).

if it got yours wrong, [send me the log](https://github.com/fvtr/whodunit/issues/new?template=wrong-answer.yml). that is worth more than a star.

## how it works

no ai. it takes the log apart into events, exceptions and their causes, works out which mod every line of a stack trace belongs to (from the mod list, the jar names and the mixin files), and then asks 44 questions, from the most certain to the least. the first one that fits is the answer. most logs take a few milliseconds, one of several megabytes about a second.

it knows 49 kinds of crash: missing and wrong versions, two mods changing the same code, mixins that failed, the wrong java, no memory, graphics drivers, shaders, damaged worlds, configs and jars, client mods on a server, a full disk, a taken port, and someone pressing F3+C.

## in your own bot or launcher

```js
import { analyze, message } from 'mc-whodunit'

const a = analyze(log)
a.title      // 'Sodium Extra needs Sodium, and it is missing'
a.culprit    // { id: 'sodium-extra', name: 'Sodium Extra', version: '0.5.4', file: '' }
a.steps      // ['Download Sodium 0.5.x for Minecraft 1.20.1 and Fabric.', …]
a.proof[0]   // { line: 7, text: "net.fabricmc.loader.impl.FormattedException: Mod 'Sodium Extra'…" }
a.certainty  // 'stated' (the log says it), 'likely' or 'a guess'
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
