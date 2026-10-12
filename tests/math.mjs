import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {parseMath,mathHTML,compileQuestion} from '../scripts/math.mjs';
const require=createRequire(import.meta.url),C=require('../web/core.js');
const fraction=parseMath('s_i=\\frac{b_i-a_i}{\\max(a_i,b_i)}');
assert.match(fraction,/<mfrac>/);assert.equal((fraction.match(/<msub>/g)||[]).length,5);assert.match(fraction,/<mi mathvariant="normal">max<\/mi>/);
assert.match(parseMath('x_i^2'),/<msubsup><mi>x<\/mi><mi>i<\/mi><mn>2<\/mn><\/msubsup>/);
assert.match(parseMath('\\frac{1}{2}^2'),/<msup><mfrac>/);
assert.match(parseMath('\\sqrt{\\frac{2}{3}}'),/<msqrt><mrow><mfrac>/);
assert.match(parseMath('\\hat y+\\sum_k p_k\\log_2 p_k'),/<mover accent="true">/);
assert.match(parseMath('\\sum_{k=1}^N p_k'),/<munderover><mo largeop="true" movablelimits="true">∑<\/mo>/);
assert.match(parseMath('\\begin{bmatrix}8&2\\\\1&1\\end{bmatrix}'),/<mtable><mtr><mtd>/);
assert.match(parseMath('\\text{two words}'),/<mtext>two words<\/mtext>/);
for(const tex of ['x_{','x^^2','\\frac{1}','\\href{url}{text}','\\htmlClass{bad}{x}','\\unknown','\\begin{matrix}1\\end{matrix}','{'.repeat(70)+'x'+'}'.repeat(70)])assert.throws(()=>parseMath(tex));
const unsafe=mathHTML('\\text{<img onerror="bad">}',{text:'<script>&"'});
assert.ok(!unsafe.includes('<img')&&!unsafe.includes('<script'));assert.match(unsafe,/&lt;img/);assert.match(unsafe,/aria-label="&lt;script&gt;&amp;&quot;"/);
const q={id:'fixture',type:'written',prompt:'Use x_i and x. Text: <img src=bad>.',explanation:'x_i is one component of x.',rubric:['Return x_i'],math:[{text:'x',tex:'x'},{text:'x_i',tex:'x_i'}]};
const before=structuredClone(q),formatted=compileQuestion(q);assert.deepEqual(q,before);assert.match(formatted.rendered.prompt,/<msub>/);assert.ok(formatted.rendered.prompt.includes('Text: &lt;img src=bad&gt;.'));assert.equal((formatted.rendered.prompt.match(/<math /g)||[]).length,2);
assert.match(compileQuestion({...q,fields:[{label:'Large number',value:1e21}]}).rendered.values[0],/<mo>×<\/mo><msup><mn>10<\/mn>/);
assert.throws(()=>compileQuestion({...q,math:[{text:'missing',tex:'x'}]}),/does not occur/);
assert.throws(()=>compileQuestion({...q,math:[{text:'comp',tex:'x'}]}),/unused/);
const exam=require('../exams/sample-midterm/exam.json');
const duplicate=structuredClone(exam);duplicate.questions[0].math=[{text:'a',tex:'a'},{text:'a',tex:'b'}];assert.ok(C.validateExam(duplicate).some(e=>e.includes('duplicate math')));
const broken=structuredClone(exam);broken.questions[0].math=[{text:'a',tex:'a',display:'yes'}];assert.ok(C.validateExam(broken).some(e=>e.includes('display must be boolean')));
const context={window:{}};vm.runInNewContext(fs.readFileSync(new URL('../dist/exams.js',import.meta.url),'utf8'),context);
const built=context.window.ExamTrainerExams[0];
for(const source of exam.questions){const rich=built.questions.find(q=>q.id===source.id);assert.deepEqual(JSON.parse(JSON.stringify({...rich,rendered:undefined,revision:undefined})),source);assert.match(rich.revision,/^[0-9a-f]{12}$/);}
const silhouette=built.questions.find(q=>q.id==='w5-silhouette-value');assert.ok(silhouette.rendered.instructions.some(s=>s.includes('<mfrac>')));assert.ok(silhouette.rendered.fields.every(f=>f.includes('<msub>')));assert.match(silhouette.rendered.explanation,/<mfrac>/);
assert.ok(fs.readFileSync(new URL('../dist/fonts/STIXTwoMath-Regular.otf',import.meta.url)).equals(fs.readFileSync(new URL('../web/fonts/STIXTwoMath-Regular.otf',import.meta.url))));
assert.ok(fs.existsSync(new URL('../dist/fonts/LICENSE.txt',import.meta.url)));
// Exercise actual route templates without a browser: source math is rich, all
// learner-controlled drafts/notes remain escaped, and old revisions retain drafts.
function routeHTML(q,route='practice',rich=true){
  const progress=C.blank(),e=C.examProgress(progress,built.id),text='<img src=x onerror=alert(1)>',response={choice:q.options?.find(o=>q.rendered.options[o.id].includes('<math '))?.id||q.options?.[0].id||null,values:q.fields?.map(f=>String(f.value))||[],text};
  e.legacyImported=true;e.session={runId:'math-fixture',createdAt:1,updatedAt:1,ids:[q.id],index:0,indexAt:1,items:{[q.id]:{revision:q.revision,response,order:q.options?.map(o=>o.id)||[],result:q.type==='written'?{pending:true}:C.grade(q,response),updatedAt:1}}};
  C.record(progress,built,q,{id:'math-miss',at:1,outcome:'wrong',response});e.records[q.id].note=text;e.records[q.id].noteAt=1;
  const nodes=new Map(),storage=new Map([['exam-trainer-progress-v1',JSON.stringify(progress)]]);
  const document={getElementById(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',querySelector:()=>null});return nodes.get(id);},addEventListener(){}};
  const browser={document,location:{hash:`#exam/${built.id}/${route}`},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},addEventListener(){}};browser.window=browser;
  const ctx=vm.createContext(browser);vm.runInContext(fs.readFileSync(new URL('../web/core.js',import.meta.url),'utf8'),ctx);
  browser.ExamTrainerExams=[JSON.parse(JSON.stringify(built))];browser.ExamTrainerExams[0].questions[built.questions.findIndex(question=>question.id===q.id)]=JSON.parse(JSON.stringify(q));if(!rich)for(const question of browser.ExamTrainerExams[0].questions)delete question.rendered;
  vm.runInContext(fs.readFileSync(new URL('../web/app.js',import.meta.url),'utf8'),ctx);browser.ExamTrainer.route();
  assert.equal(browser.ExamTrainer.state().exams[built.id].session.items[q.id].response.text,text,'presentation preserves draft revision');
  const html=nodes.get('main').innerHTML;assert.ok(!html.includes('<img'),'learner input cannot create HTML');assert.ok(html.includes('&lt;img'),'learner input remains visible as text');return html;
}
for(const q of built.questions){const html=routeHTML(q);if(q.math?.length)assert.ok(html.includes('<math '),q.id+' uses math in practice');const log=routeHTML(q,'wrong');if(q.math?.length)assert.ok(log.includes('<math '),q.id+' uses math in its log');}
assert.match(routeHTML(silhouette),/class="answer-values"/);assert.match(routeHTML(silhouette),/<mfrac>/);
assert.match(routeHTML(built.questions.find(q=>q.id==='p12')),/<msqrt>/);
const boosting=built.questions.find(q=>q.id==='lecture-gb-second');
for(const route of ['practice','wrong']){const html=routeHTML(boosting,route);assert.match(html,/<table><caption>Lecture worked example/);assert.match(html,/<th scope="col">Current prediction/);assert.match(html,/<th scope="row">1<\/th><td>1500<\/td>/);assert.match(html,/<ol class="question-steps">/);assert.match(html,/<mfrac>/);}
const tableQuestion={...boosting,tables:[{caption:'<img caption>',columns:['<img header>'],rows:[['<img cell>']]}],instructions:['<img instruction>']};delete tableQuestion.rendered;
const tableHTML=routeHTML(tableQuestion);assert.ok(!tableHTML.includes('<img'));assert.ok(tableHTML.includes('&lt;img header&gt;')&&tableHTML.includes('&lt;img cell&gt;')&&tableHTML.includes('&lt;img instruction&gt;'));
const invalidTable=structuredClone(exam);invalidTable.questions[0].tables=[{caption:'Data',columns:['A','B'],rows:[['1']]}];assert.ok(C.validateExam(invalidTable).some(e=>e.includes('table rows must match')));
const invalidSteps=structuredClone(exam);invalidSteps.questions[0].instructions=[''];assert.ok(C.validateExam(invalidSteps).some(e=>e.includes('instructions must')));
assert.ok(!routeHTML(silhouette,'practice',false).includes('<math '),'plain subject packs still render without compiled markup');
console.log('Math checks passed: fractions, script binding, roots, accents, sums, matrices, strict syntax, HTML escaping, exact fragment matching, immutable source data and offline font packaging.');
