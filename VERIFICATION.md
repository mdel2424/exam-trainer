# Verification

Checked October 6, 2026.

- Core checks: unrelated-subject packs, source/answer-reference integrity, balanced question selection, grading boundaries, revisions, isolated exam histories, retained corrections and deduplication.
- Progress checks: concurrent attempts, separate draft fields/questions, empty-note clears, deterministic clock ties, commutative/associative/idempotent merges, caller immutability, new-session selection and malformed progress rejection.
- Standalone browser suite: **161 checks**, at 1280px desktop, 390px mobile, 320px narrow and 640px reflow. Offline practice, option/draft reload, every answer type, self-rating, skipped/partial/wrong logs, retained corrections, notes, exports/imports, legacy migration and blocked storage. Three test assessments prove separate sessions/logs, per-exam filter restoration and corrected visibility, including a quiz and final in the same course. Fixtures are not shipped.
- Gist browser suite: **73 checks** with two independent browser contexts and a simulated GitHub API. One-time discovery, automatic saves, overlapping uploads, separate exam histories with identical question IDs, field-level drafts, offline/reload recovery, edits during uploads, cleared notes, raw-file downloads without auth, token-free exports/cloud files/status, damaged files, unexpected ownership, expired tokens, rate limits, disconnect/reconnect and same-browser tabs. Concurrent first-time connections preserve both backups and select the same canonical Gist.
- Portability: exported source builds and runs core, browser and Gist suites in an isolated `/tmp` folder with no course-site sibling. `npm ci --ignore-scripts --offline` succeeds using the available local package cache. `dist/` is generated from that exported folder.
- Original course compatibility: 99 calculation/model checks, 100 legacy keys, all 14 practice questions and 600 deterministic variants still pass. Separate embedded-trainer and original Pages-path browser checks pass.
- Inspected desktop/narrow bank and wrong-log screenshots, mobile feedback, and connected/setup Gist views. No browser errors or runtime network dependencies during disconnected practice. The GitHub API version and Pages workflow actions were checked against official documentation.

No live GitHub account/token was used for sync tests; actual service permissions and a real cross-device connection need the user's browser setup. Safari/Firefox, physical devices and screen-reader testing were not performed. Schema validation cannot prove answer correctness or source truth. sample-course still flags missing lecture 5 notes and unofficial keys.

Reproduce from the portable folder:

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:browser
npm run test:sync
```

Screenshots/reports go to `artifacts/` (ignored) or `TRAINER_ARTIFACTS_DIR`. Current QA runs use `/tmp/exam-trainer-final-qa` and `/tmp/exam-trainer-portable-qa`.

Only in the original course repository, use `npm run build:trainer` from legacy-course-site/ to refresh its embedded copy, then `npm test`, `npm run test:trainer` and `npm run test:pages` there. The portable project does not depend on that integration.

Publication: output is prepared locally. No new remote repository or authenticated push was made. The current sample-course workflow will publish its embedded copy on the next push; the standalone workflow becomes active when the exported project is put at a new repository root and Pages is configured as described in EXTRACTING.md.
