import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),require=createRequire(import.meta.url),C=require('../web/core.js'),id=process.argv[2];
if(!C.safeId(id))throw new Error('Usage: node scripts/register-exam.mjs <exam-slug>');
const exam=JSON.parse(fs.readFileSync(path.join(root,'exams',id,'exam.json'),'utf8')),errors=C.validateExam(exam);if(exam.id!==id||errors.length)throw new Error(errors.join('\n')||'Exam id must match its folder');
const target=path.join(root,'exams/index.json'),registry=JSON.parse(fs.readFileSync(target,'utf8'));if(!registry.exams.includes(id)){registry.exams.push(id);fs.writeFileSync(target,JSON.stringify(registry,null,2)+'\n');}
console.log(`Registered ${id}. Run npm run build to update the site.`);
