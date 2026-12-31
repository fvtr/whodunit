# how good is it?

five sets of real logs that people attached to public github issues. the newest comes first, and it is the only one that measures the version you get.

## the fifth set, 31 december 2026

229 logs with a label, from 229 repositories, one log per owner, no owner from an earlier set. "before" is the version without a line-up, on the same logs.

| | before | this version |
|---|---|---|
| names a wrong mod | 51 of 229 (22%, 17 to 28) | **7 of 229** (3%, 1 to 6) |
| names the right mod, when a mod is to blame | 108 of 209 (52%, 45 to 58) | **47 of 209** (22%, 17 to 29) |
| the right mod is in the line-up (before: named or "also involved") | 117 of 209 (56%, 49 to 63) | **151 of 209** (72%, 66 to 78) |
| the right mod is the first suspect | | **123 of 209** (59%, 52 to 65) |
| crash or no crash | 194 of 229 (85%, 79 to 89) | **211 of 229** (92%, 88 to 95) |
| when it names a mod, that is right | 108 of 159 (68%, 60 to 75) | **47 of 54** (87%, 76 to 94) |
| sees a crash where there was none | 2 of 18 (11%, 3 to 33) | **7 of 18** (39%, 20 to 61) |

the two numbers after a percentage are the 95% interval (wilson).

- it blames far fewer innocent mods, mostly because it names far fewer mods. in 147 of 229 logs it says "not sure who did it". 69 right names of the old version are gone from the headline, 68 of those mods stand in the line-up.
- the goal was written down before the first log was collected: a wrong name in at most 12%, crash or no crash right in at least 92%. both were reached, the first one easily, the second one by a single log: 210 of 229 would have been a miss.
- it hangs on the labels too. 40 logs were labelled a second time, without looking at the first label. 38 agreed. with the second label for the other two it would be 212 of 231, which is 91.8% and a miss. the first labels were sealed before the run, so they count. the second reader was the same language model a few minutes later, so this says little about how good the labels are.
- 33 of the logs were looked for because probably nothing had crashed. without those 33 it named a wrong mod in 5 of 196, and crash or no crash was right in 186 of 196.
- it is worse than before at one thing: a log full of errors from a game that never crashed. it calls that a crash too often.
- 11 real crashes were read as "nothing crashed here".
- the odds of every suspect it showed, against what happened: 10 to 30% was right 28 times of 100, 30 to 50% 31 of 60, 50 to 70% 31 of 59, 70 to 80% 28 of 36, 80 to 85% 42 of 49.
- 34 more logs were left out before the run. most of their threads never settled who it was, a few had no usable answer or weren't about a minecraft crash.
- the weights come from 579 older logs. no odds above 85% are shown, because above that it wasn't right more often.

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

this is the version without a line-up. the numbers are worse than those of the older sets, and fairer:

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

### the first line-ups

the same two sets with the two versions that came before this one. they already showed three suspects, and named one only when their own sum said eight in ten or the loader had written it down. each read its set once, before anything was learned from it:

| | third set, first line-up | fourth set, second line-up |
|---|---|---|
| names a wrong mod | 27 of 181 (15%, 10 to 21) | **23 of 191** (12%, 8 to 17) |
| names the right mod, when a mod is to blame | 52 of 150 (35%) | **52 of 177** (29%, 23 to 36) |
| the right mod is in the line-up | 97 of 150 (65%) | **128 of 177** (72%, 65 to 78) |
| crash or no crash | 154 of 181 (85%) | **182 of 191** (95%, 91 to 98) |
| when it names a mod, that is right | 52 of 76 | 52 of 72 (72%, 61 to 81) |

- the weights come from 597 logs: everything before the fourth set. the limit was chosen on the same logs, always judging a log without the other logs of its owner. that promised a wrong name in 5%. the new set gave 12%.
- the goal was at most 12%. 23 of 191 is 12.04%, so it was missed by one log.
- the odds it shows, against what happened in the fourth set: 30 to 50% was right 30 times of 58, 50 to 70% 45 of 65, 70 to 80% 28 of 37, 80 to 90% only 12 of 18. so read everything above 70% as "about three in four".
- what it got wrong here was used for the version you get: things that aren't mods had been taken for mods, and two mods that the loader names were believed too easily.
- only 2 of the 191 logs had no crash. "crash or no crash" mostly says that it overlooks fewer crashes, not that it never sees one that isn't there.

## the older two sets

also without a line-up. each of these was cut in two before any result was seen. one half was used to write the rules, the other was held back, and logs from one repository always stayed in the same half.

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

- in all five sets a language model read each issue with its comments and wrote down the mod that was fixed, removed or named as the cause by the people in the thread. whodunit's answer was not used.
- 76 more logs were dropped because the thread never settled it.
- when a thread only shows that two mods clash, or that a needs b, both count as right.
- when one side turned out to be at fault, naming the other one counts as wrong. those are the "other side of a clash".
- other spellings of the same mod count too. in the first half some were added after seeing results, in the held-back half before.

#### what was not clean

- the same model wrote the labels and the rules, in all five sets, and it had read the issues of both halves (without knowing which half they were in). it had not seen an answer for a held-back log.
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

time for one log on an apple m5 with node, while the machine was busy: median 5 ms, 95% under 0.2 s, the slowest 1.1 s.

the logs themselves aren't in this repository. they belong to other people.
