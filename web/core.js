(function (root) {
  'use strict';
  const types=['mcq','numeric','written'], outcomes=['correct','partial','wrong','skipped'];
  const safeId=x=>typeof x==='string'&&/^[a-z][a-z0-9-]*$/.test(x)&&!['constructor','prototype'].includes(x);
  const clone=x=>JSON.parse(JSON.stringify(x));
  function validateExam(exam) {
    const errors=[],need=(ok,msg)=>{if(!ok)errors.push(msg);};
    need(exam&&exam.schemaVersion===1,'schemaVersion must be 1');
    if(!exam||typeof exam!=='object')return ['Exam must be an object'];
    need(safeId(exam.id),'Exam id must be a lowercase slug');
    need(typeof exam.title==='string'&&exam.title.trim(),'Exam needs a title');
    need(typeof exam.course==='string'&&exam.course.trim(),'Exam needs a course');
    need(Array.isArray(exam.sources)&&exam.sources.length,'Exam needs sources');
    need(Array.isArray(exam.questions)&&exam.questions.length,'Exam needs questions');
    if(!Array.isArray(exam.sources)||!Array.isArray(exam.questions))return errors;
    const sources=new Set(),ids=new Set();
    for(const s of exam.sources||[]){if(!s||typeof s!=='object'){errors.push('Invalid source object');continue;}need(safeId(s.id),'Source needs a safe id');need(!sources.has(s.id),`Duplicate source: ${s.id}`);sources.add(s.id);need(typeof s.title==='string'&&s.title.trim(),`${s.id}: source title required`);if(s.url)need(/^https?:\/\//.test(s.url),`${s.id}: source URL must be HTTP(S)`);}
    for(const q of exam.questions||[]){if(!q||typeof q!=='object'){errors.push('Invalid question object');continue;}need(safeId(q.id),`Unsafe question id: ${q.id}`);need(!ids.has(q.id),`Duplicate question: ${q.id}`);ids.add(q.id);need(types.includes(q.type),`${q.id}: unsupported type`);for(const name of ['prompt','explanation','topic'])need(typeof q[name]==='string'&&q[name].trim(),`${q.id}: ${name} required`);need(['real','synthetic'].includes(q.provenance?.kind),`${q.id}: real/synthetic provenance required`);need(Array.isArray(q.provenance?.sources)&&q.provenance.sources.length,`${q.id}: source locators required`);need(q.provenance?.basedOn===undefined||Array.isArray(q.provenance.basedOn),`${q.id}: basedOn must be an array`);for(const s of Array.isArray(q.provenance?.sources)?q.provenance.sources:[]){if(!s||typeof s!=='object'){errors.push(`${q.id}: invalid source locator`);continue;}need(sources.has(s.sourceId),`${q.id}: unknown source ${s.sourceId}`);need(typeof s.locator==='string'&&s.locator.trim(),`${q.id}: locator required`);}need(['official','unofficial'].includes(q.answerStatus),`${q.id}: answerStatus required`);
      if(q.type==='mcq'){need(Array.isArray(q.options)&&q.options.length>=2,`${q.id}: at least two options required`);const opts=new Set();for(const o of Array.isArray(q.options)?q.options:[]){if(!o||typeof o!=='object'){errors.push(`${q.id}: invalid option`);continue;}need(safeId(o.id),`${q.id}: safe option id required`);need(!opts.has(o.id),`${q.id}: duplicate option id`);opts.add(o.id);need(typeof o.text==='string'&&o.text.trim(),`${q.id}: option text required`);}need(opts.has(q.answer),`${q.id}: answer must identify an option`);need(new Set((Array.isArray(q.options)?q.options:[]).filter(Boolean).map(o=>o.text)).size===opts.size,`${q.id}: duplicate option text`);}
      if(q.type==='numeric'){need(Array.isArray(q.fields)&&q.fields.length,`${q.id}: fields required`);for(const f of Array.isArray(q.fields)?q.fields:[]){if(!f||typeof f!=='object'){errors.push(`${q.id}: invalid numeric field`);continue;}need(typeof f.label==='string'&&f.label.trim(),`${q.id}: numeric field label required`);need(Number.isFinite(f.value),`${q.id}: finite numeric answer required`);need(Number.isFinite(f.tolerance)&&f.tolerance>=0,`${q.id}: nonnegative tolerance required`);}}
      if(q.type==='written')need(Array.isArray(q.rubric)&&q.rubric.length&&q.rubric.every(x=>typeof x==='string'&&x.trim()),`${q.id}: written answer rubric required`);
      if(q.instructions!==undefined)need(Array.isArray(q.instructions)&&q.instructions.length&&q.instructions.every(x=>typeof x==='string'&&x.trim()),`${q.id}: instructions must be nonempty text steps`);
      if(q.tables!==undefined){need(Array.isArray(q.tables)&&q.tables.length,`${q.id}: tables must be a nonempty array`);for(const t of Array.isArray(q.tables)?q.tables:[]){if(!t||typeof t!=='object'){errors.push(`${q.id}: invalid question table`);continue;}need(typeof t.caption==='string'&&t.caption.trim(),`${q.id}: table caption required`);need(Array.isArray(t.columns)&&t.columns.length&&t.columns.every(x=>typeof x==='string'&&x.trim()),`${q.id}: table columns required`);need(Array.isArray(t.rows)&&t.rows.length&&t.rows.every(row=>Array.isArray(row)&&row.length===t.columns?.length&&row.every(cell=>typeof cell==='string')),`${q.id}: table rows must match columns and contain text cells`);}}
      if(q.math!==undefined){need(Array.isArray(q.math),`${q.id}: math must be an array`);const fragments=new Set();for(const m of Array.isArray(q.math)?q.math:[]){if(!m||typeof m!=='object'){errors.push(`${q.id}: invalid math fragment`);continue;}need(typeof m.text==='string'&&m.text.trim(),`${q.id}: math text required`);need(typeof m.tex==='string'&&m.tex.trim()&&m.tex.length<=4096,`${q.id}: math TeX required (maximum 4096 characters)`);need(m.display===undefined||typeof m.display==='boolean',`${q.id}: math display must be boolean`);need(!fragments.has(m.text),`${q.id}: duplicate math fragment`);fragments.add(m.text);}}
    }
    for(const q of exam.questions.filter(Boolean))for(const id of Array.isArray(q.provenance?.basedOn)?q.provenance.basedOn:[]){need(id!==q.id&&ids.has(id),`${q.id}: invalid basedOn ${id}`);const base=exam.questions.find(x=>x&&x.id===id);need(base?.provenance?.kind==='real',`${q.id}: basedOn must reference a real source question`);}
    return errors;
  }
  function shuffle(a,random=Math.random){const r=a.slice();for(let i=r.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;}
  function chooseQuestions(exam,{type='all',origin='all',topic='all',count=10,ids=null}={},random=Math.random){
    const pool=exam.questions.filter(q=>(type==='all'||(type==='long'?q.type!=='mcq':q.type===type))&&(origin==='all'||q.provenance.kind===origin)&&(topic==='all'||q.topic===topic)&&(!ids||ids.includes(q.id)));
    const n=count==='all'?pool.length:Math.max(0,Math.min(pool.length,Number(count)||0));let out;
    if(type==='all'&&n>=2){const mc=shuffle(pool.filter(q=>q.type==='mcq'),random),long=shuffle(pool.filter(q=>q.type!=='mcq'),random);out=[];let takeMC=random()<.5;while(out.length<n&&(mc.length||long.length)){const group=takeMC?mc:long,other=takeMC?long:mc;out.push((group.length?group:other).pop());takeMC=!takeMC;}}
    else out=shuffle(pool,random).slice(0,n);
    if(origin==='all'&&n>=2)for(const kind of ['real','synthetic']){if(out.some(q=>q.provenance.kind===kind)||!pool.some(q=>q.provenance.kind===kind))continue;const candidates=shuffle(pool.filter(q=>q.provenance.kind===kind),random);const candidate=candidates.find(q=>out.some(x=>x.type===q.type))||candidates[0];const index=out.findIndex(q=>q.type===candidate.type);out[index>=0?index:out.length-1]=candidate;}
    return out;
  }
  function grade(q,response){
    if(q.type==='mcq'){const valid=q.options.some(o=>o.id===response.choice);return {outcome:valid&&response.choice===q.answer?'correct':'wrong',score:valid&&response.choice===q.answer?1:0};}
    if(q.type==='numeric'){const fields=q.fields.map((f,i)=>{const raw=String(response.values?.[i]??'').trim(),value=Number(raw),ok=raw!==''&&Number.isFinite(value)&&Math.abs(value-f.value)<=f.tolerance;return {...f,actual:raw,ok};});const good=fields.filter(f=>f.ok).length;return {outcome:good===fields.length?'correct':good?'partial':'wrong',score:good/fields.length,fields};}
    throw new Error('Written answers require a rubric comparison and self-rating');
  }
  function blank(){return {version:1,exams:{}};}
  const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  const time=x=>Number.isFinite(x)&&x>=0?x:0;
  const later=(a,b,at,bt)=>bt>at||bt===at&&canonical(b)>canonical(a)?b:a;
  function cleanResponse(r={}) { return {choice:typeof r.choice==='string'?r.choice:null,values:Array.isArray(r.values)?Array.from(r.values,x=>String(x??'')):[],text:typeof r.text==='string'?r.text:''}; }
  function cleanSession(s) {
    if(!s||!Array.isArray(s.ids)||!s.ids.length||s.ids.some(id=>!safeId(id)))return null;
    const out={runId:typeof s.runId==='string'?s.runId:'legacy-'+s.ids.join('-'),createdAt:time(s.createdAt)||time(s.updatedAt),ids:s.ids.slice(),index:Number.isInteger(s.index)?s.index:0,indexAt:time(s.indexAt)||time(s.updatedAt),items:{},updatedAt:time(s.updatedAt)};
    for(const [id,a] of Object.entries(s.items||{}))if(safeId(id)&&a&&typeof a==='object')out.items[id]={revision:a.revision||1,response:cleanResponse(a.response),responseAt:{choice:time(a.responseAt?.choice),text:time(a.responseAt?.text),values:Array.isArray(a.responseAt?.values)?Array.from(a.responseAt.values,time):[]},order:Array.isArray(a.order)?a.order.filter(safeId):[],result:a.result?clone(a.result):null,resultAt:Number.isFinite(a.resultAt)?time(a.resultAt):time(a.updatedAt)||time(s.updatedAt),attemptId:typeof a.attemptId==='string'?a.attemptId:null,updatedAt:time(a.updatedAt)||time(s.updatedAt)};
    return out;
  }
  function normalize(data){
    const out=blank();if(data?.version!==1||!data.exams||typeof data.exams!=='object')return out;
    for(const [id,e] of Object.entries(data.exams)){
      if(!safeId(id)||!e||typeof e!=='object')continue;const records={};
      for(const [qid,r] of Object.entries(e.records||{})){
        if(!safeId(qid)||!r||typeof r!=='object')continue;
        const attempts=(Array.isArray(r.attempts)?r.attempts:[]).filter(a=>a&&typeof a.id==='string'&&Number.isFinite(a.at)&&outcomes.includes(a.outcome)&&a.response&&typeof a.response==='object').map(a=>({id:a.id,at:a.at,outcome:a.outcome,response:cleanResponse(a.response),questionId:qid,revision:a.revision||1,prompt:typeof a.prompt==='string'?a.prompt:'',type:types.includes(a.type)?a.type:'written',selfGraded:!!a.selfGraded}));
        records[qid]={attempts,note:typeof r.note==='string'?r.note:'',noteAt:time(r.noteAt)};
      }
      out.exams[id]={records,session:cleanSession(e.session),legacyImported:!!e.legacyImported};
    }return out;
  }
  function validateProgress(data){
    const object=x=>x&&typeof x==='object'&&!Array.isArray(x),stamp=x=>Number.isFinite(x)&&x>=0,response=r=>object(r)&&(r.choice===undefined||r.choice===null||typeof r.choice==='string')&&(r.text===undefined||typeof r.text==='string')&&(r.values===undefined||Array.isArray(r.values)&&r.values.every(v=>typeof v==='string'||Number.isFinite(v))),fail=()=>{throw new Error('Saved progress has an unsupported or damaged format. Local progress is unchanged.');};
    if(!object(data)||data.version!==1||!object(data.exams))fail();
    for(const [id,e] of Object.entries(data.exams)){
      if(!safeId(id)||!object(e)||!object(e.records))fail();
      for(const [qid,r] of Object.entries(e.records)){
        if(!safeId(qid)||!object(r)||!Array.isArray(r.attempts)||typeof r.note!=='string'||!stamp(r.noteAt))fail();
        for(const a of r.attempts)if(!object(a)||typeof a.id!=='string'||!a.id||!stamp(a.at)||!outcomes.includes(a.outcome)||!response(a.response))fail();
      }
      const s=e.session;if(s!==null&&s!==undefined&&(!object(s)||!Array.isArray(s.ids)||!s.ids.length||s.ids.some(id=>!safeId(id))||new Set(s.ids).size!==s.ids.length||!object(s.items)||!Number.isInteger(s.index)||s.index<0||s.index>s.ids.length||!stamp(s.updatedAt)))fail();
      if(s){
        for(const k of ['createdAt','indexAt'])if(s[k]!==undefined&&!stamp(s[k]))fail();
        if(s.runId!==undefined&&(typeof s.runId!=='string'||!s.runId))fail();
        for(const [id,a] of Object.entries(s.items)){
          if(!safeId(id)||!s.ids.includes(id)||!object(a)||!response(a.response)||a.order!==undefined&&(!Array.isArray(a.order)||!a.order.every(safeId)))fail();
          for(const k of ['updatedAt','resultAt'])if(a[k]!==undefined&&!stamp(a[k]))fail();
          if(a.responseAt!==undefined&&(!object(a.responseAt)||!stamp(a.responseAt.choice)||!stamp(a.responseAt.text)||!Array.isArray(a.responseAt.values)||!a.responseAt.values.every(stamp)))fail();
          if(a.result){const r=a.result;if(!object(r)||!(r.pending===true||outcomes.includes(r.outcome))||r.score!==undefined&&(!Number.isFinite(r.score)||r.score<0||r.score>1))fail();
            if(r.fields!==undefined&&(!Array.isArray(r.fields)||!r.fields.every(f=>object(f)&&typeof f.label==='string'&&Number.isFinite(f.value)&&stamp(f.tolerance)&&typeof f.actual==='string'&&typeof f.ok==='boolean')))fail();
          }
        }
      }
    }
    return normalize(data);
  }
  function examProgress(doc,id){return doc.exams[id]||={records:{},session:null,legacyImported:false};}
  function mergeSession(a,b){
    if(!a)return b;if(!b)return a;
    if(a.runId!==b.runId)return clone(later(a,b,a.createdAt,b.createdAt));
    const out=clone(a),nav=later(a,b,a.indexAt,b.indexAt);out.index=nav.index;out.indexAt=Math.max(a.indexAt,b.indexAt);out.updatedAt=Math.max(a.updatedAt,b.updatedAt);
    for(const [id,y] of Object.entries(b.items)){
      const x=out.items[id];if(!x){out.items[id]=clone(y);continue;}
      if(x.revision!==y.revision){out.items[id]=clone(later(x,y,x.updatedAt,y.updatedAt));continue;}
      for(const f of ['choice','text']){x.response[f]=later(x.response[f],y.response[f],x.responseAt[f],y.responseAt[f]);x.responseAt[f]=Math.max(x.responseAt[f],y.responseAt[f]);}
      const n=Math.max(x.response.values.length,y.response.values.length);for(let i=0;i<n;i++){x.response.values[i]=later(x.response.values[i]??'',y.response.values[i]??'',time(x.responseAt.values[i]),time(y.responseAt.values[i]));x.responseAt.values[i]=Math.max(time(x.responseAt.values[i]),time(y.responseAt.values[i]));}
      const result=later({result:x.result,attemptId:x.attemptId},{result:y.result,attemptId:y.attemptId},x.resultAt,y.resultAt);x.result=result.result;x.attemptId=result.attemptId;x.resultAt=Math.max(x.resultAt,y.resultAt);x.order=canonical(x.order)<canonical(y.order)?x.order:y.order;x.updatedAt=Math.max(x.updatedAt,y.updatedAt);
    }return out;
  }
  function merge(a,b){const out=normalize(a),right=normalize(b);for(const [id,e] of Object.entries(right.exams)){const target=examProgress(out,id);for(const [qid,r] of Object.entries(e.records)){const before=target.records[qid]||{attempts:[],note:'',noteAt:0},union=new Map();for(const attempt of [...before.attempts,...r.attempts]){const prev=union.get(attempt.id);union.set(attempt.id,prev?later(prev,attempt,prev.at,attempt.at):attempt);}target.records[qid]={attempts:[...union.values()].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)),note:later(before.note,r.note,before.noteAt,r.noteAt),noteAt:Math.max(before.noteAt,r.noteAt)};}target.legacyImported||=e.legacyImported;target.session=mergeSession(target.session,e.session);}return out;}
  function nextTime(doc){let max=Date.now();for(const e of Object.values(doc.exams)){for(const r of Object.values(e.records)){max=Math.max(max,r.noteAt,...r.attempts.map(a=>a.at));}const s=e.session;if(s){max=Math.max(max,s.updatedAt,s.indexAt,s.createdAt);for(const a of Object.values(s.items))max=Math.max(max,a.updatedAt,a.resultAt,...Object.values(a.responseAt||{}).flat());}}return max+1;}
  function record(doc,exam,q,attempt){if(!outcomes.includes(attempt.outcome))throw new Error('Invalid attempt outcome');const p=examProgress(doc,exam.id),r=p.records[q.id]||={attempts:[],note:'',noteAt:0};if(!r.attempts.some(a=>a.id===attempt.id))r.attempts.push({...clone(attempt),questionId:q.id,revision:q.revision||1,prompt:q.prompt,type:q.type});return r;}
  function mistakes(exam,doc){const p=examProgress(doc,exam.id);return exam.questions.map(q=>{const r=p.records[q.id],a=(r?.attempts||[]).filter(x=>x.outcome!=='skipped'),misses=a.filter(x=>x.outcome!=='correct'),last=a.at(-1);return {q,record:r,misses,last,resolved:last?.outcome==='correct'&&last.revision===(q.revision||1)};}).filter(x=>x.misses.length).sort((a,b)=>Number(a.resolved)-Number(b.resolved)||(b.last?.at||0)-(a.last?.at||0));}
  function summarize(exam,doc){const records=examProgress(doc,exam.id).records,all=Object.values(records).flatMap(r=>r.attempts).filter(a=>a.outcome!=='skipped');return {attempts:all.length,answered:Object.keys(records).filter(id=>records[id].attempts.some(a=>a.outcome!=='skipped')).length,correct:all.filter(a=>a.outcome==='correct').length,mistakes:mistakes(exam,doc),unresolved:mistakes(exam,doc).filter(x=>!x.resolved)};}
  function responseText(q,r){if(q.type==='mcq')return q.options.find(o=>o.id===r.choice)?.text||'(unanswered)';if(q.type==='numeric')return q.fields.map((f,i)=>`${f.label}: ${r.values?.[i]||'(unanswered)'}`).join('\n');return r.text||'(unanswered)';}
  function answerText(q){return q.type==='mcq'?q.options.find(o=>o.id===q.answer).text:q.type==='numeric'?q.fields.map(f=>`${f.label}: ${Number(f.value.toFixed(6))}`).join('\n'):q.rubric.join('\n');}
  const api={types,outcomes,safeId,validateExam,shuffle,chooseQuestions,grade,blank,normalize,examProgress,merge,record,mistakes,summarize,responseText,answerText,clone,canonical,validateProgress,nextTime,mergeSession};root.ExamTrainerCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
