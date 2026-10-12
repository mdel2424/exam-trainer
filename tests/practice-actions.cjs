const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../web/core.js');
const base={id:'question',revision:1,topic:'Test',prompt:'Try this question.',explanation:'Review the method.',answerStatus:'unofficial',provenance:{kind:'real',sources:[{sourceId:'source',locator:'Q1'}]}},questions=[
{...base,type:'mcq',options:[{id:'yes',text:'Yes'},{id:'no',text:'No'}],answer:'yes'},
{...base,type:'numeric',fields:[{label:'Zero',value:0,tolerance:0},{label:'Two',value:2,tolerance:0}]},
{...base,type:'written',rubric:['Explain the method']}
];
function harness(q,storage=new Map()){
  const exam={schemaVersion:1,id:'review-exam',title:'Review',course:'Test',sources:[{id:'source',title:'Test'}],questions:[q]},doc=C.blank();
  if(!storage.has('exam-trainer-progress-v1')){const p=C.examProgress(doc,exam.id);p.session={runId:'run',createdAt:1,updatedAt:1,ids:[q.id],index:0,items:{}};storage.set('exam-trainer-progress-v1',JSON.stringify(doc));}
  const listeners={},nodes=new Map(),form={id:'answer-form',data:{}};
  const browser={location:{hash:'#exam/review-exam/practice'},document:{getElementById(id){if(id==='answer-form')return form;if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',querySelector:()=>null});return nodes.get(id);},addEventListener:(name,fn)=>listeners[name]=fn},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},FormData:class{constructor(f){this.f=f;}get(k){return this.f.data[k]??null;}},addEventListener(){},scrollTo(){}};
  browser.window=browser;const ctx=vm.createContext(browser);vm.runInContext(fs.readFileSync('web/core.js','utf8'),ctx);browser.ExamTrainerExams=[exam];vm.runInContext(fs.readFileSync('web/app.js','utf8'),ctx);browser.ExamTrainer.route();
  return {storage,form,html:()=>nodes.get('main').innerHTML,state:()=>JSON.parse(JSON.stringify(browser.ExamTrainer.state())),submit:()=>listeners.submit({target:form,preventDefault(){}}),click:action=>listeners.click({target:{closest:()=>({dataset:{action}})}}),reload:()=>harness(q,storage)};
}
for(const q of questions){
  let h=harness(q);assert.ok(!h.html().includes(' required '),'blank form can submit');h.form.data={choice:'yes','value-0':'0','value-1':'2',text:'Saved draft'};h.click('skip');assert.equal(h.state().exams['review-exam'].session.items.question.result.outcome,'skipped');assert.equal(h.state().exams['review-exam'].session.items.question.response.text,'Saved draft');assert.equal(C.summarize({id:'review-exam',questions:[q]},h.state()).attempts,0);assert.deepEqual(h.state().exams['review-exam'].records,{});assert.match(h.html(),/Review · not graded/);assert.ok(!h.html().includes('data-action="rate"'));C.validateProgress(h.state());
  h=h.reload();assert.match(h.html(),/Review · not graded/);h.click('next');assert.match(h.html(),/No graded answers/);assert.deepEqual(h.state().exams['review-exam'].records,{});h.click('retry-session');assert.match(h.html(),/Session complete/);
  h=harness(q);h.form.data={text:'   '};h.submit();let a=h.state().exams['review-exam'].records.question.attempts;assert.equal(a.length,1);assert.equal(a[0].outcome,'wrong');assert.equal(a[0].selfGraded,false);assert.match(h.html(),/Incorrect/);assert.match(h.html(),/Review the method/);h.submit();assert.equal(h.state().exams['review-exam'].records.question.attempts.length,1);h=h.reload();assert.match(h.html(),/Incorrect/);assert.equal(h.state().exams['review-exam'].records.question.attempts.length,1);C.validateProgress(h.state());
}
const partial=harness(questions[1]);partial.form.data={'value-0':'0'};partial.submit();assert.equal(partial.state().exams['review-exam'].records.question.attempts[0].outcome,'partial');
const written=harness(questions[2]);written.form.data={text:'A reasoned attempt.'};written.submit();assert.equal(written.state().exams['review-exam'].session.items.question.result.pending,true);assert.deepEqual(written.state().exams['review-exam'].records,{});assert.match(written.html(),/data-action="rate"/);
// Preserve v1 events during imports/merges; derive queues from graded attempts.
const exam={id:'review-exam',questions:[questions[0]]},legacy=C.blank(),record=outcome=>C.record(legacy,exam,questions[0],{id:outcome,at:{wrong:1,correct:2,skipped:3}[outcome],outcome,response:{choice:null}});
record('skipped');const snapshot=C.clone(legacy);assert.equal(C.mistakes(exam,legacy).length,0);assert.equal(C.summarize(exam,legacy).attempts,0);assert.deepEqual(legacy,snapshot);record('wrong');record('correct');assert.equal(C.mistakes(exam,C.merge(legacy,snapshot))[0].resolved,true);assert.equal(C.summarize(exam,legacy).attempts,2);assert.equal(legacy.exams['review-exam'].records.question.attempts.length,3);
console.log('Practice actions passed: neutral skips, blank checks for every type, reload/deduplication, partial numbers, written self-rating, v1 validation and historical-skip merge compatibility.');
