const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');const C=require('../web/core.js');
const demo=require('../exams/demo/exam.json');
const source={id:'quiz',title:'Practice quiz'},ref={kind:'real',sources:[{sourceId:'quiz',locator:'Q1'}],basedOn:[]};
const toy={schemaVersion:1,id:'history-final',title:'History final',course:'History',sources:[source],questions:[
{id:'causes',type:'mcq',topic:'Causes',prompt:'Which supplied cause is supported?',options:[{id:'supported',text:'The supported account'},{id:'distractor',text:'An unsupported account'}],answer:'supported',explanation:'Compare the evidence with the claim.',answerStatus:'official',provenance:ref},
{id:'explain',type:'written',topic:'Causes',prompt:'Explain how the evidence supports the account.',rubric:['State the claim','Connect it to the evidence'],explanation:'A causal argument must connect evidence to its claim.',answerStatus:'unofficial',provenance:{...ref,kind:'synthetic',basedOn:['causes']}},
{id:'count',type:'numeric',topic:'Dates',prompt:'A source gives dates 1400 and 1410. What is the interval?',fields:[{label:'Years',value:10,tolerance:0}],explanation:'Subtract the earlier date from the later one.',answerStatus:'unofficial',provenance:{...ref,kind:'synthetic',basedOn:['causes']}}
]};
assert.deepEqual(C.validateExam(demo),[]);assert.deepEqual(C.validateExam(toy),[]);assert.ok(C.validateExam(null).length);assert.ok(C.validateExam({...toy,sources:{}}).length);assert.ok(C.validateExam({...toy,questions:[null]}).length);assert.ok(C.validateExam({...toy,questions:[{...toy.questions[0],options:{}}]}).length);assert.ok(C.validateExam({...toy,questions:[{...toy.questions[2],fields:[null]}]}).length);
for(const transform of [x=>x.questions[0].answer='missing',x=>x.questions[1].provenance.basedOn=['missing'],x=>x.questions[1].provenance.basedOn=['count'],x=>x.sources[0].url='javascript:alert(1)',x=>x.questions[0].options[1].text=x.questions[0].options[0].text,x=>x.questions[2].fields[0].tolerance=-1]){const x=C.clone(toy);transform(x);assert.ok(C.validateExam(x).length);}
assert.deepEqual(C.grade(toy.questions[0],{choice:'supported'}),{outcome:'correct',score:1});assert.equal(C.grade(toy.questions[0],{choice:null}).outcome,'wrong');assert.throws(()=>C.grade(toy.questions[1],{}),/self-rating/);
assert.equal(C.grade(toy.questions[2],{values:['10']}).outcome,'correct');for(const value of ['',null,'NaN','Infinity','11'])assert.equal(C.grade(toy.questions[2],{values:[value]}).outcome,'wrong');
const partial={type:'numeric',fields:[{label:'a',value:1,tolerance:.01},{label:'b',value:2,tolerance:.01}]};assert.equal(C.grade(partial,{values:['1','3']}).outcome,'partial');assert.equal(C.grade(partial,{values:['1','2.005']}).outcome,'correct');
for(let seed=1;seed<100;seed++){let v=seed;const random=()=>{v=v*16807%2147483647;return v/2147483647;};const qs=C.chooseQuestions(demo,{count:4},random);assert.equal(qs.length,4);assert.equal(new Set(qs.map(q=>q.id)).size,4);assert.ok(qs.some(q=>q.type==='mcq')&&qs.some(q=>q.type!=='mcq'));}
assert.equal(C.chooseQuestions(toy,{type:'mcq',origin:'real',count:'all'}).length,1);assert.equal(C.chooseQuestions(toy,{type:'long',origin:'synthetic',count:'all'}).length,2);assert.equal(C.chooseQuestions(toy,{count:2}).length,2);
const doc=C.blank(),qa=toy.questions[0],qb={...qa,id:'causes',revision:2},other={...toy,id:'physics-midterm'};
const attempt=(id,outcome,at=100)=>({id,outcome,at,response:{choice:'distractor'}});
C.record(doc,toy,qa,attempt('first','wrong'));C.record(doc,toy,qa,attempt('first','wrong'));assert.equal(C.summarize(toy,doc).attempts,1);assert.equal(C.mistakes(toy,doc).length,1);assert.equal(C.mistakes(other,doc).length,0);
C.record(doc,toy,qa,attempt('second','correct',200));assert.equal(C.mistakes(toy,doc).length,1);assert.equal(C.mistakes(toy,doc)[0].resolved,true);assert.equal(C.summarize(toy,doc).unresolved.length,0);
assert.equal(C.mistakes({...toy,questions:[qb]},doc)[0].resolved,false);
C.record(doc,other,qa,attempt('another-exam','wrong',300));assert.equal(C.summarize(other,doc).attempts,1);assert.equal(C.summarize(toy,doc).attempts,2);
const left=C.clone(doc),right=C.clone(doc);C.record(left,toy,qa,attempt('left','partial',400));C.record(right,toy,qa,attempt('right','wrong',500));C.examProgress(left,toy.id).records.causes.note='Use the primary source';C.examProgress(left,toy.id).records.causes.noteAt=1000;
const merged=C.merge(left,right);assert.equal(C.summarize(toy,merged).attempts,4);assert.equal(C.examProgress(merged,toy.id).records.causes.note,'Use the primary source');assert.deepEqual(C.merge(merged,merged),merged);
assert.deepEqual(C.normalize({version:1,exams:{'__proto__':{records:{}},'bad-entry':null}}),C.blank());assert.deepEqual(C.normalize({version:77}),C.blank());
assert.equal(C.responseText(toy.questions[2],{values:['0']}),'Years: 0');assert.equal(C.answerText(qa),'The supported account');
console.log('Universal core passed: subject-independent packs, source integrity, balanced mixed sessions, grading boundaries, per-exam isolation, retained mistakes, deduplicated history, revision changes and merged progress.');
