# Exam trainer

A minimal static trainer. Each quiz, midterm or final has a separate tab, practice session, wrong-answer log and correction notes. Packs mix actual source exercises with synthetic practice and brief explanations. sample-course is the first example: **140 questions, 22 real and 118 synthetic**, covering lectures 1–5.

## Study

Open `dist/index.html` after building, or the [hosted trainer](https://mdel2424.github.io/exam-trainer/). Choose an exam, type/topic/source filters, and start. MCQs and calculations are checked automatically. Written answers use a reference rubric and your own rating. Wrong and partial answers enter that exam's log; correct retries retain the history and mark it corrected. **Skip + Review** opens the reference without grading or adding a wrong-answer entry. Checking a blank answer records it as incorrect and opens the review. Filters and corrected-log visibility are independent per exam and save on this device; answers, notes and drafts persist and sync.

Equations use typeset fractions, subscripts, roots, summations and matrices in questions, reference answers and explanations, including the wrong-answer log. MathML and a bundled math font work offline. Pack authors add formatting using the `math` annotations described in [AUTHORING.md](AUTHORING.md).

## Sync across devices

Open **Sync across devices** in the header. Follow its link to create a classic GitHub token with only **gist** selected, then connect once in each browser using tokens from the same GitHub account. The app finds or creates your trainer Gist automatically. You can use a separate token per device. No repository permission or server is needed.

Changes save locally first, upload automatically while the site is open, and refresh on other devices about once a minute. **Sync now** forces a refresh. Offline edits survive reload and upload after reconnection. A browser writes only its own Gist file; attempts merge, cleared notes stay cleared, and independent fields in a shared draft merge. Different practice runs keep the more recently started run as the resume session; all graded attempts remain in the exam's history.

Tokens are stored only in that browser's connection settings and sent only to `api.github.com`. Exported backups and Gist progress files exclude tokens. Disconnect removes the connection token and keeps local/cloud progress. Secret Gists are unlisted and readable by anyone with their link ([GitHub's visibility documentation](https://docs.github.com/en/get-started/writing-on-github/editing-and-sharing-content-with-gists/creating-gists)). Use Sync's backup export/import for an additional copy or when changing site origins.

The first sample-course pack can import compatible old study-app fixed-question history once on the same browser origin. The old course app and the universal trainer have separate Gists and storage keys. Subsequent old-app study activity does not feed this trainer automatically.

## Run and develop

Node 22+ is needed for development. The deployed app is plain HTML/CSS/JavaScript with no runtime dependencies.

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:browser
npm run test:sync
```

Open `dist/index.html` for offline practice, or serve `dist/` with any static HTTP server. Cross-device sync needs network access and works best on the hosted site. Browser tests simulate GitHub; they never use real credentials. Screenshots/reports go to ignored `artifacts/` or `TRAINER_ARTIFACTS_DIR`.

- `web/`: generic UI, question selection/grading, history merge and Gist transport.
- `exams/`: canonical exam packs, registry and source maps.
- `scripts/`: registration, validated build and portable export.
- `tests/`: grading, data/source integrity, progress merge and browser workflows.
- `dist/`: generated site; ignored by Git. The workflow rebuilds it before publishing.
- `.github/workflows/pages.yml`: standalone repository Pages build, tests and deployment.

Edit sources and rebuild; do not hand-edit `dist/`. The schema is [exam.schema.json](exam.schema.json). Preserve exam, question and option IDs so histories retain their meaning. Answer-bearing edits generate a new revision; old correct attempts do not resolve the revised question.

## Add an exam or move the project

Use [AUTHORING.md](AUTHORING.md) and [NEW-EXAM-PROMPT.md](NEW-EXAM-PROMPT.md) with a folder of notes, practice papers and professor guidance. Codex creates and validates a pack; the study site does not upload materials or call an AI service.

Follow [EXTRACTING.md](EXTRACTING.md) to export this folder into a new repository. [AGENTS.md](AGENTS.md) and [HANDOFF.md](HANDOFF.md) preserve the architecture, decisions, sync contract and remaining content gaps for a fresh session.
