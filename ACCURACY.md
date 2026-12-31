# how good is it?

measured on 30 december 2026 with 149 real logs that people attached to public github issues, from 76 repositories.

before the first rule was written, the logs were cut in two. one half was used to write the rules. the other half was held back, and logs from one repository always stayed in the same half, so a mod seen while tuning can't turn up in the test.

| | held back (74) | used for tuning (75) |
|---|---|---|
| crash or no crash | **71 of 74** | 72 of 75 |
| fully right | **51 of 74** (69%) | 62 of 75 (83%) |
| names the right mod, when a mod is to blame | **46 of 61** (75%) | 50 of 55 (91%) |
| the right mod is named or listed as "also involved" | **50 of 61** (82%) | 53 of 55 (96%) |
| blames a wrong mod | **16 of 74** (22%) | 11 of 75 (15%) |
| says "no mod" when the label names none | **3 of 10** | 5 of 11 |
| recognises a log without a crash | **2 of 3** | 7 of 9 |

"fully right" means it said correctly whether there was a crash, and it named the mod of the label, or no mod when the label has none.

time for one log on an apple m5 with node: median 11 ms, 95% under 0.25 s, the slowest (a 7 MB log) 1.2 s.

## what these numbers don't tell you

- **the logs are lopsided.** 121 of the 149 are mod conflicts, because that is what ends up on a mod's issue page. missing mods, old java, full memory and graphics drivers hardly appear. for those there is only [`test/crashes.mjs`](test/crashes.mjs), with a made-up log for every kind of crash it knows. that shows the rules do what they say, not how often they are right in the wild.
- **it names a mod too easily.** where the label names nobody, it still names somebody in 7 of 10 logs.
- **the fix isn't measured.** only the mod and "crash or not" can be checked against a label.
- **the labels aren't perfect.** a language model drafted them and a second one reviewed them, so there is no promise that a person read every log.
- the single answers for the held-back half were never looked at, but the totals were printed several times while the work went on. that is weaker than looking once at the very end.

the logs themselves aren't in this repository. they belong to other people.
