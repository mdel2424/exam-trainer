# Material folder → exam page

The author is a Codex session with access to the materials. The student-facing site is a simple question trainer.

1. Read the material folder and the user's scope: course, assessment, covered units, professor comments and any question-style constraints. Inventory every relevant document, its title/date and page locators. Inspect equations, tables and diagrams visually when text extraction is ambiguous. Record unreadable or missing material and finish independent coverage without pretending it was supplied.
2. Extract actual questions from practice exams, quizzes and lecture exercises. Preserve inputs, subparts, units, assumptions and task wording where it affects the answer. Condense wording only without changing the task. Mark these `real`. Converting an open-ended question into an MCQ, changing its numbers or introducing a new scenario makes it `synthetic`.
3. Derive synthetic variants from real question patterns: different numbers, a boundary case, a plausible misconception, or the same mechanism in a changed scenario. Use `basedOn` to reference the real question ID. Concept checks with no actual source exercise may cite lecture concepts directly; say so in `provenance.note`, rather than inventing a source question. Prefer brief explanations (usually 1–3 sentences) and concise written-answer rubrics. Keep difficult derivations in the learner's source notes, not an entire lecture in feedback.
4. Build a mix of MCQs and longer questions appropriate to the supplied material. Include numerical calculations where the sources support them. Plausible distractors must have exactly one defensible correct answer under the stated assumptions. Every question has a source locator, explanation, topic and `answerStatus`. Use `official` only when an actual supplied solution key supports the answer; otherwise use `unofficial`. Check numerical answers independently, including units, logarithm bases, rounding and ties. Include provisional-topic notices where applicable.
5. Create `private/exams/<slug>/exam.json` and a human-readable `SOURCE-MAP.md` in the same directory. Use a unique slug such as `algebra-quiz-2` and keep source materials in `private/`. The `demo` slug is reserved for the public build. IDs remain stable when wording is revised. Do not rename old IDs to recycle them for different questions. Document any deliberate coverage gap and the relationship between professor notes, source tasks and generated questions.
6. Run `node scripts/register-exam.mjs <slug>`, `npm run build:private`, then `npm run build` and `npm test` from the project root. Open `dist-private/index.html` and exercise at least one MCQ and one longer question, then its wrong-answer log. Existing browser tests exercise a second unrelated subject and per-exam isolation. They are not a substitute for checking a new pack's mathematical/content answers.
7. Keep `dist-private/` on your device. The included Pages workflow publishes the public demo from `dist/`. Report question counts, source coverage and unresolved gaps. Add a course by editing pack data.

## Exam data contract

See `exam.schema.json`. Minimal top-level fields:

```json
{
  "schemaVersion": 1,
  "id": "course-midterm-2027",
  "course": "Course title",
  "title": "Course · Midterm",
  "scope": "Units 1–4",
  "sources": [{"id": "practice", "title": "Practice midterm", "file": "practice.pdf"}],
  "questions": []
}
```

An empty question array is a drafting skeleton and fails validation until populated. Register only complete packs. Optional `tabLabel` (a short assessment name for the exam tab), `examDate`, `description` and `notices` describe the user's actual scope, not guessed details.

Every question needs `id`, `type`, `topic`, `prompt`, `explanation`, `answerStatus`, and:

```json
"provenance": {
  "kind": "real",
  "sources": [{"sourceId": "practice", "locator": "Q3 · PDF p.4"}],
  "basedOn": [],
  "note": "Task and data retained; wording condensed."
}
```

Use `kind: "synthetic"` and `basedOn: ["original-question-id"]` for a variant. Each referenced base must be a real question in the same pack. Source URLs, if used, must be HTTP(S). Local source paths are descriptive filenames. Keep them in private packs with the source maps.

MCQ: `type: "mcq"`, `options: [{"id":"a", "text":"..."}, ...]`, and `answer: "a"`. At least two unique options, one correct option ID. Options shuffle without changing their identity.

Numerical: `type: "numeric"`, `fields: [{"label":"...", "value":42, "tolerance":0.002}]`. All expected values are finite and tolerances nonnegative; integer counts can use zero tolerance. State percentage/decimal conventions and units in the prompt. Typed reasoning is saved, but only these fields are auto-checked.

Written: `type: "written"`, `rubric: ["Key point", "Reasoning or evidence", "Consequence"]`. The learner writes first, compares the reference, then marks right/partly right/wrong. The site does not claim to evaluate prose.

For questions with several rows of data or subparts, keep `prompt` as the introduction and use optional `tables` and `instructions`:

```json
"tables": [{
  "caption": "Postcard packs",
  "columns": ["Pack", "Cards", "Price ($)"],
  "rows": [["A", "4", "6"], ["B", "6", "12"]]
}],
"instructions": [
  "Compute the price per card for each pack.",
  "Enter each unit price in dollars."
]
```

Every cell is a plain string; row lengths must match the headers. Tables render between the introduction and numbered instructions in both practice and the wrong-answer log. Their content supports `math` annotations too. Tables and instructions are answer-bearing data and are included in the question revision. Formatting a real source exercise this way preserves its status when task/data are unchanged. Identify rows consistently in the answer labels; distinguish intermediate step outputs from final updated values, state units/sign conventions, and tell the learner which written scratch-work parts are not automatically graded. A rubric must not silently require a task absent from the prompt.

## Mathematical notation

Keep canonical question/answer strings readable as plain text. Add optional `math` annotations to typeset exact fragments in the prompt, options, field labels, rubric and explanation:

```json
"math": [
  {"text": "a_i", "tex": "a_i"},
  {"text": "b_i", "tex": "b_i"},
  {"text": "s_i=(b_i−a_i)/max(a_i,b_i)",
   "tex": "s_i=\\frac{b_i-a_i}{\\max(a_i,b_i)}", "display": true}
]
```

Use `display: true` for a separate equation panel; omit it for inline math. Each `text` must exactly match content in that question. Longer fragments take precedence, and letters/numbers cannot match inside longer words. Duplicate, unused or completely shadowed annotations fail the build. Prefer annotating a whole equation over its individual pieces. Formatting-only annotations do not change question revisions, answers, tolerances or saved drafts.

`scripts/math.mjs` compiles a strict TeX subset to native MathML during the build. Supported notation: numbers/operators, groups `{...}`, `_`/`^`, `\frac`, `\sqrt`, `\hat`, `\bar`, `\sum`, `\mathrm`, `\mathbf`, `\text`, `\left`/`\right`, `\begin{bmatrix}`/`\begin{pmatrix}` (cells `&`, rows `\\`), `\log`, `\ln`, `\exp`, `\max`, `\min`, `\sin`, `\cos`, and the symbol commands listed in that module. Use braces around fraction arguments and compound scripts. Unknown commands and malformed expressions fail instead of rendering silently. HTML, links and custom macros are unsupported. Extend the renderer with tests if a new pack needs more notation.

The builder escapes ordinary prose and produces `rendered` fields; do not author HTML or edit these generated fields. Expected numeric values are typeset automatically. Learner answers, scratch work and correction notes stay literal text. The bundled STIX Two Math font and its license live in `web/fonts/`, so equations need no network connection. Inspect fraction, matrix and long-equation layouts at desktop and narrow widths when authoring.

Unknown optional content fields are retained, allowing course metadata without UI changes. Build-time validation checks source/parent references and duplicate IDs. It cannot establish that a source citation or answer is true; the author must inspect the sources.
