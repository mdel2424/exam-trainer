# Project handoff

## What the user asked for

A universal, minimalist midterm/final/quiz trainer: a Codex session consumes a folder of lecture notes, practice papers/quizzes and professor guidance, then adds a separate assessment tab. Questions mix actual source problems and derived practice, use MCQ/calculation/written formats and brief explanations, and log missed answers per exam. sample-course is the initial example. The user requested GitHub Gist cross-device sync and a clean project folder to extract into a new repo.

## Current state

One pack: sample-midterm, Exam Date TBD, lectures 1–5. It has 102 questions: 59 MCQ, 19 calculations, 24 written; 16 real and 86 synthetic. The original 100-question bank was reused and two actual lecture exercises were added. Source provenance and unofficial-answer notices are retained.

Lecture 5 notes are still missing (semi-supervised learning, active learning, ensembles). Supplemental questions are provisional. The professor's practice solution key has not been supplied. Some lecture covers say prior term. Reconcile the existing pack when missing notes/solutions arrive; preserve IDs and let answer-bearing revisions update automatically. Initial study availability was 60–90 minutes/day, but the current shared site deliberately focuses on questions rather than planning.

The portable project builds and tests without any parent/sibling directory. Old sample-course-only generators, metadata and embedding logic remain in the original legacy-course-site/ folder. The source PDFs also remain outside this project. The old app imports no new trainer progress. This trainer imports compatible fixed-bank legacy history only once when it can see the original local storage key.

## Architecture and invariants

Static HTML + CSS + classic JS scripts; no framework/runtime dependency. Build emits exams.js and copies web assets to dist/. Relative assets/hash routing support file:// offline practice and arbitrary hosted repo paths. Node 22+ and Playwright are development dependencies only.

- web/core.js: exam validation, balanced sessions, automatic MCQ/numeric grading, progress normalization/validation, deterministic merge, mistake queues. Written answers require explicit self-rating.
- web/app.js: #exam/<slug>/practice, #exam/<slug>/wrong and global #sync routes. Per-exam sessions, filters and corrected-log visibility; local autosave, backups and optional legacy import.
- web/sync.js: optional GitHub REST transport, discovery, per-browser Gist files, outbox, retry/polling and connection UI.
- exams/index.json: registered packs. Each exams/<slug>/ has canonical exam.json and SOURCE-MAP.md. exam.schema.json describes authoring data; the builder checks references too.
- tests/core.cjs and progress.cjs: structural/content contracts, independent course fixtures and merge invariants. tests/browser.cjs checks offline/mobile/local persistence. tests/sync-browser.cjs exercises two devices against a simulated GitHub API.

Progress: {version:1, exams:{[examId]:{records,session,legacyImported}}}. Records hold append-only attempts and note/noteAt. Attempts include UUID, time, outcome, response and question revision snapshot. Session has runId/createdAt, IDs, index/indexAt and items; each item has response fields with individual timestamps, grading state/resultAt and a shuffled option order. Same-run drafts merge by field; concurrent new runs resume the newer-created run. Older runs' graded attempts stay in records. Conflicting edits to the same field use timestamp plus a deterministic value tie-break; history is never replaced by a session choice. Not a full archive of every ungraded concurrent run.

## Gist connection contract

Local keys: exam-trainer-ui-v1 (device-local per-exam filter/log preferences), exam-trainer-progress-v1, exam-trainer-sync-settings-v1 (token/account/gist), exam-trainer-sync-outbox-v1 (device/doc/dirty), exam-trainer-device-id. No token lives in the progress document.

Secret Gist marker exam-trainer-sync.json contains {app:'exam-trainer', version:1}. Each browser file exam-trainer-device-<id>.json contains {app:'exam-trainer',version:1,device,progress}. Discovery uses the authenticated account, merges matching Gists and selects the oldest canonical Gist; periodic discovery reconciles simultaneous initial creations without deleting backups. PATCH changes only the writer's file.

API host api.github.com, version 2026-03-10 (checked against GitHub Docs on October 6, 2026). Raw truncated files are fetched from gist.githubusercontent.com without a token. Incoming data must have expected owner/visibility/version and valid progress before any merge. No server/OAuth app needed: connect once per browser with a classic token carrying gist scope, or an equivalent supported Gists-write token. Setup links to the classic-token form. Tokens from the same GitHub account discover the same trainer backup. Secret Gists are unlisted, readable by anyone with the URL, and include all exam progress; the UI says this.

Autosave debounce ~1.2 seconds; automated writes spaced at least 20 seconds. Visible open pages poll every minute and refresh on focus/reconnection. Outbox survives reload. In-flight edits stay dirty. Authentication/permission errors require user correction; network/rate-limit errors retry with backoff. Sync runs while the app is open, not as an operating-system background service. Manual Sync now can bypass the normal write delay.

## Moving and publishing

EXTRACTING.md has exact local-copy/new-Git/GitHub-Pages/progress steps. scripts/export-project.mjs exports an allowlisted source tree to a new destination without Git metadata, PDFs, dist/, dependencies or QA artifacts. AGENTS.md is inside the exported repository root and applies to all future sessions. No external skill files or this conversation are required for ordinary maintenance.

The original sample-course site was already hosted at https://example.invalid/course-site/. The current changes are local; no new repository or authenticated push has been performed. The new repo's included Pages workflow builds and tests before publishing. Browser credentials are configured after opening the new hosted page, never through deployment secrets. Sync or export before changing origins and reconnect/import afterwards.

See VERIFICATION.md for current checks and limits. Use NEW-EXAM-PROMPT.md to author another assessment. Preserve this project's minimal scope and stable IDs when continuing.
