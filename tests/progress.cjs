const assert=require('node:assert/strict'),C=require('../web/core.js');
const exam={id:'course-midterm'},q={id:'same-id',revision:'rev1',prompt:'A question',type:'written'};
const attempt=(id,at)=>({id,at,outcome:'wrong',response:{text:id}});
const base=C.blank();C.record(base,exam,q,attempt('original',100));
const s={runId:'shared-run',createdAt:100,ids:['same-id','second'],index:0,indexAt:100,updatedAt:100,items:{}};
const item=()=>({revision:'rev1',response:{choice:null,values:['',''],text:''},responseAt:{choice:0,text:0,values:[0,0]},order:[],result:null,resultAt:0,updatedAt:100});
s.items['same-id']=item();C.examProgress(base,exam.id).session=s;
const a=C.clone(base),b=C.clone(base),c=C.clone(base);
C.record(a,exam,q,attempt('desktop',200));C.record(b,exam,q,attempt('phone',200));
const x=a.exams[exam.id].session.items['same-id'],y=b.exams[exam.id].session.items['same-id'];
x.response.values[0]='42';x.responseAt.values[0]=200;x.updatedAt=200;
y.response.values[1]='84';y.responseAt.values[1]=300;y.updatedAt=300;
c.exams[exam.id].session.items.second=item();c.exams[exam.id].session.items.second.response.text='Another question';c.exams[exam.id].session.items.second.responseAt.text=400;c.exams[exam.id].session.index=1;c.exams[exam.id].session.indexAt=400;
a.exams[exam.id].records[q.id].note='Correction';a.exams[exam.id].records[q.id].noteAt=400;
b.exams[exam.id].records[q.id].note='';b.exams[exam.id].records[q.id].noteAt=500;
const union=C.merge(C.merge(a,b),c);
assert.deepEqual(union.exams[exam.id].session.items['same-id'].response.values,['42','84']);
assert.equal(union.exams[exam.id].session.items.second.response.text,'Another question');
assert.equal(union.exams[exam.id].session.index,1);assert.equal(union.exams[exam.id].records[q.id].note,'');
assert.equal(union.exams[exam.id].records[q.id].attempts.length,3);
const equal=(a,b)=>assert.equal(C.canonical(a),C.canonical(b));
equal(C.merge(a,b),C.merge(b,a));equal(C.merge(C.merge(a,b),c),C.merge(a,C.merge(b,c)));equal(C.merge(union,union),union);
// Reading and merging never mutates a caller's document.
const before=C.clone(a);C.merge(a,b);equal(before,a);
// Equal clock conflicts converge in either direction.
const tied=C.clone(a);tied.exams[exam.id].records[q.id].note='Different';equal(C.merge(a,tied),C.merge(tied,a));
// A late edit in an old session cannot replace a deliberately started new run.
const old=C.clone(union),fresh=C.clone(union);old.exams[exam.id].session.updatedAt=9000;
fresh.exams[exam.id].session={...C.clone(s),runId:'new-run',createdAt:800,updatedAt:800};
assert.equal(C.merge(old,fresh).exams[exam.id].session.runId,'new-run');
// Exam IDs namespace both questions and drafts.
C.record(b,{id:'course-final'},q,attempt('final',600));const all=C.merge(union,b);
assert.equal(all.exams['course-final'].records[q.id].attempts.length,1);assert.equal(all.exams[exam.id].records[q.id].attempts.length,3);
assert.ok(C.nextTime(all)>600);
for(const mutate of [d=>d.version=2,d=>d.exams[exam.id].records[q.id].attempts[0].outcome='invalid',d=>d.exams[exam.id].session.ids=['same-id','same-id'],d=>d.exams[exam.id].session.items['same-id'].result={outcome:'invalid'},d=>d.exams[exam.id].session.items['same-id'].result={outcome:'correct',fields:{}},d=>d.exams[exam.id].session.items['same-id'].responseAt.text=-1]){const invalid=C.clone(all);mutate(invalid);assert.throws(()=>C.validateProgress(invalid));}
equal(C.validateProgress(all),C.normalize(all));
console.log('Progress merge checks passed: concurrent attempts, independent draft fields/questions, cleared notes, convergent ties, pure/idempotent/associative merges, new sessions, exam isolation and damaged-data rejection.');
