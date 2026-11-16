## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | tests/u34-briefing-privacy/server/demo-world.test.ts > knownNames() (lines 51-64) | The names searched in the four places (pack, port requests, cache file bytes, logs) come only from the U3 people (display names, e-mails) and the Git authors. The U4 lane names, which `materials.ts peopleInputOf` uses to build the scope name index, are not collected. The demo data happens to use the same names, so nothing is missed today. A lane name that differs from the U3 name could leak without the test noticing. | Add the lane names (`DecisionEvent.displayName` of human events in the demo world, minus '미확인') to the searched list. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u34-briefing-privacy/code-generation/code-summary.md > section 2 item 8 and "원문 표본" | The demo world's record-text probe uses 30 demo texts and 0 made-up ones, because the snapshot has no memo field. The four-place scan therefore proves the pack builder reads no raw text from decision events and the backlog. It does not exercise a raw text sitting in a name text (the scope or subject label path). That path is covered only by the unit tests (`privacy.test.ts`, `fact-pack-privacy.test.ts`). AC2.2.1 is met as written. | Accept as is, or add made-up texts of 10 or more characters to intent and space names in `demo-world.ts` so the same four-place scan covers the label gate. | New |
| R-03 | Minor | src/server/u11-briefing/briefing/privacy.ts:299 (joinTexts, neighbour merge) | The only uncovered line (privacy.ts 99.54%, 219/220). Deviation 5 explains it is unreachable because a person piece never disappears. The path target is met (95%). The dead branch is a maintenance trap. | Keep as the design says, or drop the branch and reassert the invariant with a comment. No behaviour change. | New |
| R-04 | Minor | src/server/u11-briefing/briefing/privacy.ts:268-270 (maskUnknownEmails) | `EMAIL_LOCAL.test(text[i])` and `EMAIL_DOMAIN.test(text[i])` read one UTF-16 unit at a time. An astral letter in an e-mail local part or domain is split, so the e-mail is only partly masked. The remaining pieces still go through `keepCharacters`, so no markup survives. The scan is linear (each scan stops at the next '@'). | Iterate by code point, or note the limit in the BR342.1 step 3 comment. | New |
| R-05 | Minor | code-summary.md > section 5 and section 7 | The new unit and integration test count is stated as 68 (+3 perf = 71). The actual run gives 64 server, 3 web and 3 perf files' tests, 70 in all (`npx vitest run --coverage tests/u34-briefing-privacy`: 11 files, 70 passed). The summary's "3,124 + 71" is off by one, and the per-file table needs a re-sum. | Re-count the table and the section 7 total at the checkpoint run. | New |
| R-06 | Minor | git status (working tree) | `.DS_Store` is untracked at the repo root, and `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md` plus `deferred-backlog.md` changes are outside `source-manifest.json`. These are record or knowledge files, not code. | Keep `.DS_Store` out of the commit. Confirm the other two belong to this checkpoint's record commit. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u34-briefing-privacy` | 9 files, 64 passed | Server tests are green, including the demo world (4 places), service LRU and the people door closed failure (500, 0 port calls, 409). |
| `npx vitest run --project web tests/u34-briefing-privacy` | 1 file, 3 passed | The kept-pseudonyms line is covered. |
| `npx vitest run --coverage tests/u34-briefing-privacy` | 11 files, 70 passed. privacy.ts 99.54% lines (only 299 uncovered). people-door.ts is not listed (100%). The global-80% error appears only because the run is scoped to one unit. | The path target of 95% on privacy.ts is met. The global-threshold error comes from scoping. The full-run line coverage (97.22%) was not re-run here. |
| `npx vitest run --coverage tests/u33-briefing-thread` | 24 files, 219 passed. fact-pack.ts 100% lines. The global threshold error is from scoping. | U33 stays green and fact-pack.ts keeps its 95% target. |
| `npx vitest run --project perf tests/u34-briefing-privacy tests/u33-briefing-thread` | 2 files, 10 passed | The perf tests use a 5-run median after a warm-up and the x2 CI factor (`privacy.perf.test.ts` 110-185). U33 perf is green. |
| `npx playwright test tests/e2e/u34-briefing-privacy tests/e2e/u33-briefing-thread` | 7 passed | The axe test on the kept-pseudonyms line (light and dark, 0 violations of any impact) and the U33 e2e are green. |
| `npm run build` then `npx -y node@22 scripts/check-bundle.mjs` | entry 704,747B on Node 22 (judge line 704,815B, tool limit 709,610B). briefing chunk 8,258B of 16,384B. Forbidden entry texts: 0 found. | The entry judge line and the chunk limit are met. |
| Assertion count (`grep -o 'expect(' <file> \| wc -l`, HEAD against the working tree) | U33 fact-pack.test.ts 49 to 49. u31 vitest-config.test.ts 7 to 7. u10 vitest-config.test.ts 100 to 108 (+8). | The counts match the section 4 table. No U33 assertion was lost. |
| Reviewed statically (not run) | `new RegExp` absent from `u11-briefing/briefing/*.ts`. In `privacy.ts` the `g` literals (`PSEUDONYM_FORM`, `SPACE_CONTROLS`, `MARKUP_AND_INVISIBLE`, `NOT_KEPT`, `SPACES`, `ASCII_UPPER`, `PSEUDONYM_IN_PACK`, `PSEUDONYM_IN_TEXT`) are used only with `replace` and `matchAll`. The `test` regexes carry no `g`. | The `lastIndex` state risk is absent. |
| `npm run verify` | Not run (not required by the brief). The orchestrator runs it at the checkpoint. | The code summary reports exit 0. This review did not reproduce it. |

### Summary

I found no Critical or Major flaw. The checked paths hold:

- **Name gate:** every name text goes through `cleanLabel` and `renderLabel`, and `subject.label` is closed by `nameTableOf` after the limit, so no raw name reaches the pack.
- **Hash:** the `people` digest is in `packHashOf` and never in the pack.
- **Reverse step:** `reverseText` has its boundary tests (`superperson 3`, `사람 007`). The table lookup uses the entry's own `packHash`, and a missing table gives `pseudonymsKept`.
- **Closed failure:** `guardPeopleDoor` drops the message and cause, and the 500, no-port-call and 409 cases are tested.

Deviations 1, 5 and 6 do not break the design or requirements. Only Minor items remain (test coverage of lane names, the unreachable branch at line 299, a code-unit e-mail scan, the test count in the summary, and the untracked `.DS_Store`).
