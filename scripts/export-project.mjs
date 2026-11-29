import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2];
if (process.argv.length !== 3) throw new Error('Usage: npm run export:project -- /absolute/path/to/new-folder');
const target = path.resolve(arg);
const destination = path.join(fs.realpathSync(path.dirname(target)), path.basename(target));
if (fs.lstatSync(destination, {throwIfNoEntry:false}) || destination.startsWith(root + path.sep)) {
  throw new Error('Choose a new directory outside this project. Existing files are never overwritten.');
}

// Explicit inventory so an untracked note, backup or assessment is never copied.
const files = [
  '.gitattributes', '.gitignore', '.github/workflows/pages.yml',
  'AGENTS.md', 'AUTHORING.md', 'EXTRACTING.md', 'HANDOFF.md', 'NEW-EXAM-PROMPT.md', 'README.md', 'VERIFICATION.md',
  'exam.schema.json', 'package.json', 'package-lock.json',
  'exams/index.json', 'exams/demo/exam.json', 'exams/demo/SOURCE-MAP.md',
  'scripts/build.mjs', 'scripts/export-project.mjs', 'scripts/math.mjs', 'scripts/register-exam.mjs',
  'tests/browser.cjs', 'tests/core.cjs', 'tests/math.mjs', 'tests/practice-actions.cjs',
  'tests/progress.cjs', 'tests/public-build.mjs', 'tests/sync-browser.cjs',
  'web/app.js', 'web/core.js', 'web/favicon.svg', 'web/fonts/LICENSE.txt', 'web/fonts/STIXTwoMath-Regular.otf',
  'web/index.html', 'web/style.css', 'web/sync.js'
];
for (const name of files) {
  const source = path.join(root, name);
  if (fs.realpathSync(source) !== source || !fs.lstatSync(source).isFile()) {
    throw new Error(`Public export requires a regular file: ${name}`);
  }
}
fs.mkdirSync(destination);
for (const name of files) {
  const output = path.join(destination, name);
  fs.mkdirSync(path.dirname(output), {recursive:true});
  fs.copyFileSync(path.join(root, name), output, fs.constants.COPYFILE_EXCL);
}
console.log(`Public source exported to ${destination}. Run npm run build and npm test there.`);
