import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'trainer-build-test-'));
const workspace = path.join(scratch, 'workspace');
const exported = path.join(scratch, 'exported');

function run(cwd, ...args) {
  return spawnSync(process.execPath, args, {cwd, encoding: 'utf8'});
}

function succeeds(result) {
  assert.equal(result.status, 0, result.stderr || result.error?.message);
}

function loadExams(directory) {
  const context = {window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(workspace, directory, 'exams.js'), 'utf8'), context);
  return JSON.parse(JSON.stringify(context.window.ExamTrainerExams));
}

try {
  succeeds(run(root, 'scripts/export-project.mjs', workspace));
  const demo = JSON.parse(fs.readFileSync(path.join(workspace, 'exams/demo/exam.json'), 'utf8'));
  const local = {...demo, id:'local-pack', title:'Local-only fixture marker'};
  fs.mkdirSync(path.join(workspace, 'private/exams/local-pack'), {recursive:true});
  fs.writeFileSync(path.join(workspace, 'private/exams/local-pack/exam.json'), JSON.stringify(local));
  fs.writeFileSync(path.join(workspace, 'tests/personal-notes.txt'), 'Local-only notes');

  succeeds(run(workspace, 'scripts/register-exam.mjs', local.id));
  succeeds(run(workspace, 'scripts/register-exam.mjs', local.id));
  succeeds(run(workspace, 'scripts/build.mjs', '--private'));
  const privateExams = loadExams('dist-private');
  assert.deepEqual(privateExams.map(exam => exam.id), [local.id]);
  assert.equal(privateExams[0].title, local.title);
  succeeds(run(workspace, 'scripts/build.mjs'));
  assert.deepEqual(loadExams('dist').map(exam => exam.id), [demo.id]);
  assert.deepEqual(loadExams('dist-private'), privateExams);

  const stray = path.join(workspace, 'dist/stale-private.js');
  fs.copyFileSync(path.join(workspace, 'dist-private/exams.js'), stray);
  const blockedOutput = run(workspace, 'scripts/build.mjs');
  assert.equal(blockedOutput.status, 1);
  assert.match(blockedOutput.stderr, /Unexpected entry in dist/);
  fs.unlinkSync(stray);
  succeeds(run(workspace, 'scripts/build.mjs', '--check'));

  const registry = path.join(workspace, 'exams/index.json');
  const previous = fs.readFileSync(registry);
  fs.writeFileSync(registry, JSON.stringify({exams:[demo.id, local.id]}));
  const blockedRegistry = run(workspace, 'scripts/build.mjs');
  assert.equal(blockedRegistry.status, 1);
  assert.match(blockedRegistry.stderr, /only accepts the demo exam/);
  fs.writeFileSync(registry, previous);

  succeeds(run(workspace, 'scripts/export-project.mjs', exported));
  for (const excluded of ['private', 'dist-private', 'dist', 'tests/personal-notes.txt', '.git']) {
    assert.ok(!fs.existsSync(path.join(exported, excluded)), `${excluded} is excluded`);
  }
  succeeds(run(exported, 'scripts/build.mjs'));
  assert.equal(fs.readFileSync(path.join(exported, 'dist/exams.js'), 'utf8'), fs.readFileSync(path.join(workspace, 'dist/exams.js'), 'utf8'));
  console.log('Public build and export exclude local packs, notes and stale output.');
} finally {
  fs.rmSync(scratch, {recursive:true, force:true});
}
