# Verification

October 12 visual cleanup: removed the custom yellow focus ring and Skip to questions link while retaining the high-contrast palette. Build and `npm test` pass. Browser verification was attempted but remains blocked by Chromium's sandbox launch failure; no new screenshot is available.

October 12 compact header: build and `npm test` pass with unchanged question/progress data. Active practice now collapses course/date/scope/notices under Exam details and reduces header/tab/choice spacing. New browser checks measure all 79 MCQs at 1280×720 and 1366×768 (95% fit target through the answer buttons), verify the median-length question and near-top prompt position, expand the retained scope, and produce laptop viewport screenshots. `npm run test:browser` was attempted but Chromium remains blocked by the sandbox; browser inventory is empty. The fit target and new screenshots have not been verified here.

October 12 skip/blank-answer behavior: build and `npm test` pass. New UI-handler tests cover every question type, neutral skipped reviews, saved review state after reload, score/retry exclusion, blank checks recorded once as wrong, numerical partial credit, nonempty written self-rating, version-1 progress validation and immutable historical skipped events after merge. Browser tests include neutral-review and blank-check/reload assertions at each viewport. `npm run test:browser` was attempted but Chromium still cannot launch (`shutdown: Operation not permitted`); `npm run test:sync` was attempted but its simulated API cannot listen on 127.0.0.1 (`EPERM`). New visual screenshots and browser sync results remain unverified here; no live account was used.

October 11 wording review: all 140 questions reviewed; 21 revised with 13 tables and 15 numbered instruction sets. Build and non-browser tests pass, including an independent check of all 13 source/variant tables and house-to-prior-prediction mapping. Recomputed ROC threshold equality and missing-value means from the published tables; all 49 prior Week 5 calculation fixtures still pass. Math/template tests verify structured data and steps in practice/logs, safe escaping, malformed-data rejection and fallback without compiled markup. Compared with the pre-review pack: question/option IDs, option text, keyed answers, values/tolerances, rubrics and provenance remain identical; exactly 21 question revisions changed. Revisions now include tables/instructions, preserving existing hashes when those fields are absent.

Browser tests were attempted again after the wording/table change but Chromium still fails to launch with `shutdown: Operation not permitted`. Browser assertions now cover five-row house tables, labelled given predictions, separate task lists, the explicit second update and table-aware ROC/log checks. These additions and desktop/narrow screenshots remain unverified in this environment. No sync/progress implementation was changed.

The updated source also builds and passes `npm test` after export to `/tmp/exam-trainer-wording-export.g5kU9C/project`, without the course checkout or installed project dependencies.

Math formatting checked October 11, 2026: `npm run build` and `npm test` pass. The math suite checks script binding, fractions, roots, sums, matrices, safe escaping, invalid/unsupported syntax, exact fragment matching, source immutability, bundled font/license output, preserved draft revisions and all 140 practice/log templates (280 routes) using a DOM stub. Compared the pack with the committed version: removing only `math` metadata restores the exact original 140 questions, IDs, answer values and source records.

An isolated export in `/tmp/exam-trainer-math-export.5lMqIc/project` also builds and passes `npm test` without a sibling course repository or dependency installation; it includes the renderer, binary font and license. All 140 generated revision hashes match the pre-formatting pack.

`npm run test:browser` was attempted but Chromium cannot launch in this sandbox (`sandbox_host_linux.cc: shutdown: Operation not permitted`). No connected browser is available. New browser checks cover mathematical options, silhouette fractions and field subscripts, gradient derivatives, confusion matrices, numeric references, written rubrics, log formatting, literal learner input, offline font loading and narrow reflow. These new checks and their desktop/narrow screenshots have not been run successfully here. The previous **229-check** browser result below is from October 7, not a verification of the math change. No sync/progress implementation was changed.

Week 5 refresh checked October 7, 2026. Portability and original-course compatibility results below are from the initial October 6 verification.

- Core checks: unrelated-subject packs, source/answer-reference integrity, balanced question selection, grading boundaries, revisions, isolated exam histories, retained corrections and deduplication.
- Week 5 content: all 99 PDF pages read, worked tables/formulas/figures visually inspected, 38 questions added, 10 provisional entries reconciled and the legacy out-of-scope variance exercise labelled supplemental. Independent Python and permanent Node fixtures recompute 12 numerical questions / 49 answer values, both boosting rounds, entropy log bases, source precision and every midpoint rain-stump split. Original question/option IDs are preserved.
- Progress checks: concurrent attempts, separate draft fields/questions, empty-note clears, deterministic clock ties, commutative/associative/idempotent merges, caller immutability, new-session selection and malformed progress rejection.
- Standalone browser suite: **229 checks**, at 1280px desktop, 390px mobile, 320px narrow and 640px reflow. Offline practice, option/draft reload, every answer type, self-rating, skipped/partial/wrong logs, retained corrections, notes, exports/imports, legacy migration and blocked storage. Three test assessments prove separate sessions/logs, per-exam filter restoration and corrected visibility, including a quiz and final in the same course. Week 5 MCQs, lecture calculations, rain-stump self-rating, source labels and wrong-log entries are exercised in every profile; all three original boosting stages accept one-decimal answers and reflow on narrow screens. Fixtures are not shipped.
- Gist browser suite: **73 checks** with two independent browser contexts and a simulated GitHub API. One-time discovery, automatic saves, overlapping uploads, separate exam histories with identical question IDs, field-level drafts, offline/reload recovery, edits during uploads, cleared notes, raw-file downloads without auth, token-free exports/cloud files/status, damaged files, unexpected ownership, expired tokens, rate limits, disconnect/reconnect and same-browser tabs. Concurrent first-time connections preserve both backups and select the same canonical Gist.
- Portability: exported source builds and runs core, browser and Gist suites in an isolated `/tmp` folder with no course-site sibling. `npm ci --ignore-scripts --offline` succeeds using the available local package cache. `dist/` is generated from that exported folder.
- Original course compatibility: 99 calculation/model checks, 100 legacy keys, all 14 practice questions and 600 deterministic variants still pass. Separate embedded-trainer and original Pages-path browser checks pass.
- Inspected desktop/narrow bank and new Week 5 gradient-boosting/uncertainty screenshots; initial wrong-log, mobile feedback and connected/setup Gist views were also inspected. No browser errors or runtime network dependencies during disconnected practice. The GitHub API version and Pages workflow actions were checked against official documentation.

No live GitHub account/token was used for sync tests; actual service permissions and a real cross-device connection need the user's browser setup. Safari/Firefox, physical devices and screen-reader testing were not performed. Schema validation cannot prove answer correctness or source truth. Week 5 notes are now supplied. The practice-exam solution key is still missing, so every answer remains labelled unofficial. c15 explicitly remains outside confirmed lecture scope.

Reproduce from the portable folder:

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:browser
npm run test:sync
```

Screenshots/reports go to `artifacts/` (ignored) or `TRAINER_ARTIFACTS_DIR`. The October 7 browser runs write to artifacts/. Initial isolated runs used /tmp/exam-trainer-final-qa and /tmp/exam-trainer-portable-qa. PDF extraction and independent scratch calculations for Week 5 are in /tmp/exam-trainer-qa, outside the published site.

Only in the original course repository, use `npm run build:trainer` from legacy-course-site/ to refresh its embedded copy, then `npm test`, `npm run test:trainer` and `npm run test:pages` there. The portable project does not depend on that integration.

Publication: the standalone repository and Pages site exist. The wording/table update is local and has not been committed, pushed or deployed by this session. The standalone Publish exam trainer workflow builds/tests and publishes dist/ on the next main push with Pages configured for GitHub Actions. Source PDFs remain ignored and are not in the deployment.
