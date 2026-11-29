import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const C = require('../web/core.js');
const id = process.argv[2];
if (process.argv.length !== 3 || !C.safeId(id) || id === 'demo') {
  throw new Error('Usage: node scripts/register-exam.mjs <private-exam-slug>. The demo slug is reserved.');
}

const examDir = path.join(root, 'private/exams');
const exam = JSON.parse(fs.readFileSync(path.join(examDir, id, 'exam.json'), 'utf8'));
const errors = C.validateExam(exam);
if (exam.id !== id || errors.length) throw new Error(errors.join('\n') || 'Exam id must match its folder');

const target = path.join(examDir, 'index.json');
const registry = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, 'utf8')) : {exams:[]};
if (!registry.exams.includes(id)) {
  registry.exams.push(id);
  fs.writeFileSync(target, JSON.stringify(registry, null, 2) + '\n');
}
console.log(`Registered ${id} for local practice. Run npm run build:private to update the private trainer.`);
