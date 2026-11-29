Use the reusable exam trainer in <path-to-exam-trainer>. Read its AGENTS.md and AUTHORING.md.

Create a new quiz/exam page from <material-folder>.
Course: <course>
Assessment: <quiz/midterm/final and date, if known>
Scope: <covered lectures/chapters>
Professor guidance: <comments, emphasis, exclusions, question styles>

Read the relevant materials. Extract real questions from practice exams/quizzes and lecture exercises. Add synthetic variations based on those questions and the lecture concepts, mixing multiple choice with longer questions. Give each question a short explanation, a source location, and an honest real/synthetic label. Keep explanations brief; I'll seek deeper explanations myself. Use supplied solution keys where available and label other answers unofficial. Flag missing material.

Add this under `private/exams/<slug>/` and register it for the private build. Keep the supplied materials under `private/`. Reuse the shared quiz and wrong-answer logging logic; do not modify the shared app for this course. Check the answers, run the private build, and test the new page locally. Preserve existing exams and saved progress. Report the page location and coverage gaps.
