// Copy portable source into a NEW directory. No deletion, Git history or browser data.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),arg=process.argv[2];
if(!arg)throw new Error('Usage: npm run export:project -- /absolute/path/to/new-folder');
const target=path.resolve(arg);if(fs.existsSync(target)||target===root||target.startsWith(root+path.sep))throw new Error('Choose a new destination outside this project; existing folders are never overwritten.');
const folders=['.github','exams','scripts','tests','web'];
const files=fs.readdirSync(root).filter(name=>fs.lstatSync(path.join(root,name)).isFile()&&(name.endsWith('.md')||['.gitignore','package.json','package-lock.json','exam.schema.json'].includes(name)));
fs.mkdirSync(target,{recursive:true});
for(const name of [...folders,...files])fs.cpSync(path.join(root,name),path.join(target,name),{recursive:true,filter:file=>{const relative=path.relative(root,file),parts=relative.split(path.sep);return !parts.some(part=>part.startsWith('.env.')||['node_modules','artifacts','.git','.env','test-results','playwright-report'].includes(part))&&!fs.lstatSync(file).isSymbolicLink();}});
console.log(`Portable source exported to ${target}. From there run npm run build and npm test. AGENTS.md and the Pages workflow are included.`);
