# Project handoff

The trainer is a static HTML, CSS and JavaScript app. The public build contains an original demo. Personal packs live under `private/exams/` and use the separate local output `dist-private/`. Public Pages deploys `dist/`. The source export copies an explicit list of public files into a new folder without Git history. See [EXTRACTING.md](EXTRACTING.md).

## Architecture

- `web/core.js` validates packs, selects questions, grades MCQ and numeric answers, normalizes and merges progress and derives mistake queues. Written answers use self-rating. Skipping opens an ungraded review. Checking a blank answer records a miss.
- `web/app.js` owns hash routes, practice, the wrong-answer log, device-local preferences, progress and backup import/export. Optional legacy migration settings come from the pack.
- `web/sync.js` handles optional GitHub Gist discovery, the per-device outbox, retries, polling and connection UI.
- `scripts/build.mjs` validates the selected registry and builds `exams.js` with revision hashes and native MathML. The included math font works offline. Relative assets and hash routing support opening `index.html` directly or hosting under a subpath.

## Progress and sync

Progress is `{version:1, exams:{[examId]:{records,session,legacyImported}}}`. Records contain append-only attempt events and a timestamped note. Session drafts have stable run and question IDs. Same-run responses merge by field and timestamp. When separate runs collide, the newer creation time determines which run resumes. Graded attempts from both are retained. Use timestamps from `nextTime(doc)` and preserve deterministic tie-breaking.

Browser keys are `exam-trainer-progress-v1` for progress, `exam-trainer-ui-v1` for device-local preferences, `exam-trainer-sync-settings-v1` for connection settings, `exam-trainer-sync-outbox-v1` for pending changes and `exam-trainer-device-id` for the writer identifier. Backup import merges histories. Backups and progress exclude credentials.

A secret Gist has an `exam-trainer-sync.json` marker containing `{app:"exam-trainer",version:1}`. Each connected browser writes only its `exam-trainer-device-<id>.json` file with `{app:"exam-trainer",version:1,device,progress}`. Discovery validates owner, visibility, format and progress before merging. Multiple matching Gists are reconciled to the oldest canonical Gist while preserving backups. The token goes to `api.github.com` only. Truncated payloads are downloaded without a token from `gist.githubusercontent.com`. A secret Gist is unlisted and its link grants read access.

Autosave debounces writes and keeps the durable outbox across reloads. Edits during an upload remain pending. Open pages poll about once a minute and refresh on focus and reconnection. Manual sync can bypass the usual write delay. Disconnect removes connection settings and keeps progress. See [VERIFICATION.md](VERIFICATION.md) for test commands.
