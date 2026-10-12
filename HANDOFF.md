# Project handoff

## What the user asked for

A universal, minimalist midterm/final/quiz trainer: a Codex session consumes a folder of lecture notes, practice papers/quizzes and professor guidance, then adds a separate assessment tab. Questions mix actual source problems and derived practice, use MCQ/calculation/written formats and brief explanations, and log missed answers per exam. sample-course is the initial example. The user requested GitHub Gist cross-device sync and a clean project folder to extract into a new repo.

## Current state

One pack: sample-midterm, Exam Date TBD, lectures 1–5. It has 140 questions: 79 MCQ, 31 calculations, 30 written; 22 real and 118 synthetic. All original 102 IDs and option IDs are preserved. On October 7, the 99-page Week 5 PDF was read and 38 questions added: 6 retained worked-example entries and 32 synthetic checks/variants. Ten prior provisional entries now cite the lecture; c15 keeps its original task and history with an explicit Supplemental extension label because its variance formula is outside confirmed lecture scope. Source provenance and unofficial-answer notices are retained.

October 11 wording review: all 140 questions were reviewed and 21 clarified. Data-heavy questions now use 13 optional tables and 15 numbered instruction sets. The second boosting correction explicitly defines residuals, unscaled leaf outputs, the update and MAE, with prior predictions attached to individual house rows. Other changes address ambiguity about matrix entries, voting, probability ranks, thresholds and rubric requirements. All answer values/tolerances, rubrics, options, IDs and provenance are retained. Revised questions get new revisions automatically; prior attempt history remains. SOURCE-MAP.md records the full review. All five lecture PDFs are now available in ignored materials/; the original practice PDF/key remain absent.

Week 5 notes are now supplied in ignored materials/sample-exam/. They cover clustering, silhouette, SSL assumptions/wrappers, active learning, ensembles, AdaBoost and gradient boosting. The slides confirm a maximum 2-hour pencil-and-paper midterm, 10 MCQs, 5 short answers and 3 longer numerical questions, non-programmable calculators and supplied needed formulas. All lectures so far are covered; textbook-only material is excluded (pp.97–99). The professor's practice solution key is still missing and all keys remain unofficial. Some earlier lecture covers say prior term. Reconcile answers when the key arrives; preserve IDs and let answer-bearing revisions update automatically. Initial study availability was 60–90 minutes/day, but the current shared site deliberately focuses on questions rather than planning.

The portable project builds and tests without any parent/sibling directory. Old sample-course-only generators, metadata and embedding logic remain in the original legacy-course-site/ folder. Original source PDFs remain outside the portable source tree. Newly supplied PDFs can live in ignored materials/; they are excluded from exports and deployment. The old app imports no new trainer progress. This trainer imports compatible fixed-bank legacy history only once when it can see the original local storage key.

## Architecture and invariants

Static HTML + CSS + classic JS scripts; no framework/runtime dependency. Build emits exams.js and copies web assets to dist/. Relative assets/hash routing support file:// offline practice and arbitrary hosted repo paths. Node 22+ and Playwright are development dependencies only.

October 11: mathematical content is typeset throughout practice, reference answers, written rubrics, explanations and wrong-answer logs. `scripts/math.mjs` compiles exact-fragment `math` annotations using a strict TeX subset to native MathML at build time, escaping prose and rejecting malformed/unsupported notation. Annotations also apply to table headers/cells and numbered instructions. `web/fonts/` bundles STIX Two Math with its OFL license. The builder copies nested assets as binary files. Formatting metadata is excluded from the revision hash; canonical tables/instructions are included. Numeric references use aligned label/value rows. Learner-authored text stays escaped and is never parsed as math. See AUTHORING.md for notation syntax.

- web/core.js: exam validation, balanced sessions, automatic MCQ/numeric grading, progress normalization/validation, deterministic merge, mistake queues. Written answers require explicit self-rating.
- web/app.js: #exam/<slug>/practice, #exam/<slug>/wrong and global #sync routes. Per-exam sessions, filters and corrected-log visibility; local autosave, backups and optional legacy import.
- web/sync.js: optional GitHub REST transport, discovery, per-browser Gist files, outbox, retry/polling and connection UI.
- exams/index.json: registered packs. Each exams/<slug>/ has canonical exam.json and SOURCE-MAP.md. exam.schema.json describes authoring data; the builder checks references too.
- tests/core.cjs, sample-pack.cjs, sample-data.cjs, progress.cjs and math.mjs: structural/content contracts, independent numerical/source-table fixtures, merge invariants and mathematical rendering/escaping. Math checks exercise every question's practice/log template in a DOM stub, including tables/steps, preserved drafts and plain-pack fallback. tests/browser.cjs checks offline/mobile/local persistence and has math/font/table/reflow/screenshot checks. tests/sync-browser.cjs exercises two devices against a simulated GitHub API.

Progress: {version:1, exams:{[examId]:{records,session,legacyImported}}}. Records hold append-only attempts and note/noteAt. Attempts include UUID, time, outcome, response and question revision snapshot. Session has runId/createdAt, IDs, index/indexAt and items; each item has response fields with individual timestamps, grading state/resultAt and a shuffled option order. Same-run drafts merge by field; concurrent new runs resume the newer-created run. Older runs' graded attempts stay in records. Conflicting edits to the same field use timestamp plus a deterministic value tie-break; history is never replaced by a session choice. Not a full archive of every ungraded concurrent run.

## Gist connection contract

Local keys: exam-trainer-ui-v1 (device-local per-exam filter/log preferences), exam-trainer-progress-v1, exam-trainer-sync-settings-v1 (token/account/gist), exam-trainer-sync-outbox-v1 (device/doc/dirty), exam-trainer-device-id. No token lives in the progress document.

Secret Gist marker exam-trainer-sync.json contains {app:'exam-trainer', version:1}. Each browser file exam-trainer-device-<id>.json contains {app:'exam-trainer',version:1,device,progress}. Discovery uses the authenticated account, merges matching Gists and selects the oldest canonical Gist; periodic discovery reconciles simultaneous initial creations without deleting backups. PATCH changes only the writer's file.

API host api.github.com, version 2026-03-10 (checked against GitHub Docs on October 6, 2026). Raw truncated files are fetched from gist.githubusercontent.com without a token. Incoming data must have expected owner/visibility/version and valid progress before any merge. No server/OAuth app needed: connect once per browser with a classic token carrying gist scope, or an equivalent supported Gists-write token. Setup links to the classic-token form. Tokens from the same GitHub account discover the same trainer backup. Secret Gists are unlisted, readable by anyone with the URL, and include all exam progress; the UI says this.

Autosave debounce ~1.2 seconds; automated writes spaced at least 20 seconds. Visible open pages poll every minute and refresh on focus/reconnection. Outbox survives reload. In-flight edits stay dirty. Authentication/permission errors require user correction; network/rate-limit errors retry with backoff. Sync runs while the app is open, not as an operating-system background service. Manual Sync now can bypass the normal write delay.

## Moving and publishing

EXTRACTING.md has exact local-copy/new-Git/GitHub-Pages/progress steps. scripts/export-project.mjs exports an allowlisted source tree to a new destination without Git metadata, PDFs, dist/, dependencies or QA artifacts. AGENTS.md is inside the exported repository root and applies to all future sessions. No external skill files or this conversation are required for ordinary maintenance.

The standalone repository is https://github.com/mdel2424/exam-trainer and its site is https://mdel2424.github.io/exam-trainer/. Its deployed files matched the tested initial build when checked October 6. The wording review is local; this session has not pushed or deployed it. Build and non-browser tests pass. Chromium cannot launch in this session's sandbox (`sandbox_host_linux.cc: shutdown: Operation not permitted`), so the extended browser suite and new screenshots remain unverified here. The included Pages workflow runs browser tests before publishing. Browser credentials are configured after opening the hosted page, never through deployment secrets. Sync or export before changing origins and reconnect/import afterwards.

See VERIFICATION.md for current checks and limits. Use NEW-EXAM-PROMPT.md to author another assessment. Preserve this project's minimal scope and stable IDs when continuing.
