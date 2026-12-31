# how good is it?

four sets of real logs that people attached to public github issues. the newest comes first, and it is the one to believe.

## the third and the fourth set, 31 december 2026

| | third | fourth |
|---|---|---|
| logs with a label | 181 | 191 |
| from | 181 repositories | 191 repositories, one log per owner |
| names the right mod, when a mod is to blame | **70 of 150** (47%, 39 to 55) | **91 of 177** (51%, 44 to 59) |
| the right mod is named or listed as "also involved" | 78 of 150 (52%) | 103 of 177 (58%) |
| blames a wrong mod | **47 of 181** (26%, 20 to 33) | **55 of 191** (29%, 23 to 36) |
| of those, it named the other side of a clash | 14 of 47 | 10 of 55 |
| crash or no crash | 154 of 181 (85%, 79 to 90) | 165 of 191 (86%, 81 to 91) |
| fully right | 90 of 181 (50%) | 98 of 191 (51%) |
| names nobody, when it crashed and no mod is to blame | 6 of 16 | 5 of 12 |
| recognises a log without a crash | 14 of 15 | 2 of 2 |

the two numbers after a percentage are the 95% interval (wilson).

these are worse than the older sets, and fairer:

- they come from mods, from modpacks and from servers, about a third each. the older two were mostly mods.
- all labels were written from the threads first and sealed with a checksum. only then did any version read a log. each set was run once.
- no owner in one of them is in any other set.
- 44 threads of the third set and 36 of the fourth never settled who it was. those logs were left out.
- "crash" here also means a plugin that didn't start or a server that froze. it missed many of those: 13 of 65 server logs in the fourth set read as "nothing crashed".

when it named a mod, how often was it the wrong one?

| it said | third | fourth |
|---|---|---|
| the log says so itself | 6 of 15 | 7 of 22 |
| likely | 40 of 94 | 45 of 113 |
| a guess | 1 of 5 | 3 of 5 |

### the line-up

the tables above and below are about the version before the line-up. this one shows up to three suspects, and names one only when its own sum says eight in ten or the loader wrote it down. it read each of these sets once, before anything was learned from it:

| | third set, first line-up | fourth set, this version |
|---|---|---|
| names a wrong mod | 27 of 181 (15%, 10 to 21) | **23 of 191** (12%, 8 to 17) |
| names the right mod, when a mod is to blame | 52 of 150 (35%) | **52 of 177** (29%, 23 to 36) |
| the right mod is in the line-up | 97 of 150 (65%) | **128 of 177** (72%, 65 to 78) |
| crash or no crash | 154 of 181 (85%) | **182 of 191** (95%, 91 to 98) |
| when it names a mod, that is right | 52 of 76 | 52 of 72 (72%, 61 to 81) |

- the weights come from 597 logs: everything before the fourth set. the limit was chosen on the same logs, always judging a log without the other logs of its owner. that promised a wrong name in 5%. the new set gave 12%.
- the goal was at most 12%. 23 of 191 is 12.04%, so it was missed by one log.
- the odds it shows, against what happened in the fourth set: 30 to 50% was right 30 times of 58, 50 to 70% 45 of 65, 70 to 80% 28 of 37, 80 to 90% only 12 of 18. so read everything above 70% as "about three in four".
- only 2 of the 191 logs had no crash. "crash or no crash" mostly says that it overlooks fewer crashes, not that it never sees one that isn't there.

## the older two sets

each of these was cut in two before any result was seen. one half was used to write the rules, the other was held back, and logs from one repository always stayed in the same half.

### the second set, 31 december 2026

267 logs from 228 repositories, none of them in the first set.

| | held back (133) | used for the rules (134) |
|---|---|---|
| crash or no crash | **122 of 133** (92%) | 123 of 134 |
| fully right | **88 of 133** (66%) | 100 of 134 (75%) |
| names the right mod, when a mod is to blame | **70 of 109** (64%) | 78 of 108 (72%) |
| the right mod is named or listed as "also involved" | **77 of 109** (71%) | 87 of 108 (81%) |
| blames a wrong mod | **26 of 133** (20%) | 18 of 134 (13%) |
| of those, it named the other side of a clash | 12 of 26 | 7 of 18 |
| says "no mod" when none is to blame | **10 of 11** | 3 of 5 |
| recognises a log without a crash | **12 of 13** | 18 of 21 |

"fully right" means it said correctly whether there was a crash, and it named the mod of the label, or no mod when the label has none.

#### did the new rules help?

on the logs they were written from, a lot. on the others, hardly. the same logs with the rules from the day before:

| | held back, before → after | used for the rules, before → after |
|---|---|---|
| right mod named | 67 → 70 of 109 | 58 → 78 of 108 |
| wrong mod blamed | 27 → 26 of 133 | 31 → 18 of 134 |

that is why a number from the logs you tuned on is worth nothing. the goal was 85% right and 10% wrong. it was not reached.

#### how sure is "sure"?

when it named a mod, how often was it the wrong one?

| it said | held back | used for the rules |
|---|---|---|
| the log says so itself | 6 of 15 | 1 of 8 |
| likely | 20 of 79 | 14 of 78 |
| a guess | 0 of 2 | 3 of 10 |

so the first line is no better than the second. the log does say what is wrong there, but not always whose fault it is: "a needs b" can be the mistake of a, of b, or of the pack that forgot b. until this measurement the tool called that "certain". it doesn't any more.

#### how the labels were made

- in all four sets a language model read each issue with its comments and wrote down the mod that was fixed, removed or named as the cause by the people in the thread. whodunit's answer was not used.
- 76 more logs were dropped because the thread never settled it.
- when a thread only shows that two mods clash, or that a needs b, both count as right.
- when one side turned out to be at fault, naming the other one counts as wrong. those are the "other side of a clash".
- other spellings of the same mod count too. in the first half some were added after seeing results, in the held-back half before.

#### what was not clean

- the same model wrote the labels and the rules, in all four sets, and it had read the issues of both halves (without knowing which half they were in). it had not seen an answer for a held-back log.
- the held-back half was run once with the final rules, and then twice more for the two comparison tables above. nothing was changed because of it except the word "certain".
- no person has checked every label.

### the first set, 30 december 2026

149 logs from 76 repositories.

| | held back (74), then → now | used for the rules (75), then → now |
|---|---|---|
| crash or no crash | 71 → **71 of 74** | 72 → 72 of 75 |
| fully right | 51 → **51 of 74** (69%) | 62 → 62 of 75 |
| names the right mod, when a mod is to blame | 46 → **46 of 61** (75%) | 50 → 50 of 55 |
| named or listed as "also involved" | 50 → **52 of 61** (85%) | 53 → 53 of 55 |
| blames a wrong mod | 16 → **18 of 74** (24%) | 11 → 11 of 75 |
| says "no mod" when the label names none | 3 → **3 of 10** | 5 → 5 of 11 |
| recognises a log without a crash | 2 → **2 of 3** | 7 → 7 of 9 |

the totals of this held-back half were printed several times while the first rules were written, so it is weaker than the second one.

## what these numbers don't tell you

- **the logs are lopsided.** they come from the issue pages of mods, so nearly all of them are about a mod that broke. missing mods, old java, full memory and graphics drivers hardly appear. for those there is only [`test/crashes.mjs`](test/crashes.mjs), with a made-up log for every kind of crash it knows. that shows the rules do what they say, not how often they are right in the wild.
- **some logs don't hold the answer.** people attach the wrong file, or the cause only came out in the comments. nobody could name the mod from those, and they still count as misses.
- **the fix isn't measured.** only the mod and "crash or not" can be checked against a label.

time for one log on an apple m5 with node, while the machine was busy: median 7 ms, 95% under 0.3 s, the slowest (6.5 MB) 1.2 s.

the logs themselves aren't in this repository. they belong to other people.
