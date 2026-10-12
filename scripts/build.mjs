import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {compileQuestion} from './math.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url),C=require('../web/core.js');
const check=process.argv.includes('--check');
if(process.argv.some(arg=>arg.startsWith('--')&&arg!=='--check'))throw new Error('Supported option: --check. Course-site embedding belongs in the host repository.');
const ids=JSON.parse(fs.readFileSync(path.join(root,'exams/index.json'),'utf8')).exams;
if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!C.safeId(id)))throw new Error('exams/index.json must register unique exam slugs');
const exams=ids.map(id=>{const exam=JSON.parse(fs.readFileSync(path.join(root,'exams',id,'exam.json'),'utf8'));if(exam.id!==id)throw new Error(`Folder/id mismatch: ${id}`);const errors=C.validateExam(exam);if(errors.length)throw new Error(`${id}:\n${errors.join('\n')}`);return {...exam,questions:exam.questions.map(q=>({...compileQuestion(q),revision:crypto.createHash('sha256').update(JSON.stringify({prompt:q.prompt,type:q.type,options:q.options,answer:q.answer,fields:q.fields,rubric:q.rubric,tables:q.tables,instructions:q.instructions})).digest('hex').slice(0,12)}))};});
const files=new Map();
function assets(dir=''){for(const entry of fs.readdirSync(path.join(root,'web',dir),{withFileTypes:true})){const filename=path.join(dir,entry.name),source=path.join(root,'web',filename);if(entry.isDirectory()){assets(filename);continue;}if(!entry.isFile()||!(/\.(js|css|html|svg|woff2|otf)$/.test(filename)||filename===path.join('fonts','LICENSE.txt')))continue;if(filename.endsWith('.js')){const result=spawnSync(process.execPath,['--check',source],{encoding:'utf8'});if(result.status)throw new Error(result.stderr);}files.set(filename,fs.readFileSync(source));}}
assets();
files.set('exams.js','// Generated from exams/*/exam.json. Run npm run build after editing a pack.\nwindow.ExamTrainerExams = '+JSON.stringify(exams).replace(/</g,'\\u003c')+';\n');files.set('.nojekyll','');
const output=path.join(root,'dist');
if(check){for(const [name,text] of files){const target=path.join(output,name);if(!fs.existsSync(target)||!fs.readFileSync(target).equals(Buffer.from(text)))throw new Error(`Generated output is stale: ${name}. Run npm run build.`);}}
else {fs.mkdirSync(output,{recursive:true});for(const [name,text] of files){fs.mkdirSync(path.dirname(path.join(output,name)),{recursive:true});fs.writeFileSync(path.join(output,name),text);}}
console.log(`${check?'Validated':'Built'} ${exams.length} exam(s), ${exams.reduce((n,e)=>n+e.questions.length,0)} questions.`);
