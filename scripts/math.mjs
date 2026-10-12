// A deliberately small, strict TeX subset compiled to native MathML at build time.
// No HTML, macros, links, evaluation, or runtime parsing of learner input.
export const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const symbols={alpha:'α',lambda:'λ',rho:'ρ',sigma:'σ',epsilon:'ε',varepsilon:'ε',mu:'μ',phi:'φ',Sigma:'Σ',partial:'∂',times:'×',cdot:'·',le:'≤',leq:'≤',ge:'≥',geq:'≥',approx:'≈',ne:'≠',to:'→',leftarrow:'←',ldots:'…',dots:'…',lceil:'⌈',rceil:'⌉',lVert:'‖',rVert:'‖',vert:'|'};
const functions=new Set(['log','ln','exp','max','min','sin','cos']);
const row=nodes=>`<mrow>${nodes.join('')}</mrow>`;
const token=(tag,text,attrs='')=>`<${tag}${attrs}>${escapeHTML(text)}</${tag}>`;

export function parseMath(tex){
  if(typeof tex!=='string'||!tex.trim()||tex.length>4096)throw new Error('Math needs a nonempty TeX expression (maximum 4096 characters)');
  const matches=[...tex.matchAll(/\\[a-zA-Z]+|\\.|[0-9]+(?:\.[0-9]+)?|\.[0-9]+|[^\s]/gu)],tokens=matches.map(m=>m[0]);
  let pos=0,depth=0;
  const fail=message=>{throw new Error(`${message} near token ${pos+1} in ${tex}`);};
  function groupText(){if(tokens[pos++]!=='{')fail('Expected text group');const start=matches[pos-1].index+1;while(pos<tokens.length&&tokens[pos]!=='}'){const t=tokens[pos++];if(t==='{'||t.startsWith('\\'))fail('Nested commands are not supported in text groups');}const end=matches[pos]?.index;if(tokens[pos++]!=='}')fail('Unclosed text group');return tex.slice(start,end);}
  function sequence(stops=[]){const nodes=[];while(pos<tokens.length&&!stops.includes(tokens[pos]))nodes.push(atom());return row(nodes);}
  function atom(scripts=true){
    if(++depth>64)fail('Math nesting is too deep');
    const t=tokens[pos++];if(t===undefined)fail('Missing expression');let out;
    if(t==='{'){out=sequence(['}']);if(tokens[pos++]!=='}')fail('Unclosed group');}
    else if(t==='}'||t==='_'||t==='^'||t==='&'||t==='\\\\')fail('Unexpected token');
    else if(t==='\\frac'){const top=atom(false),bottom=atom(false);out=`<mfrac>${top}${bottom}</mfrac>`;}
    else if(t==='\\sqrt')out=`<msqrt>${atom(false)}</msqrt>`;
    else if(t==='\\hat'||t==='\\bar')out=`<mover accent="true">${atom(false)}${token('mo',t==='\\hat'?'^':'¯')}</mover>`;
    else if(t==='\\mathrm'||t==='\\text'||t==='\\mathbf')out=token(t==='\\text'?'mtext':'mi',groupText(),t==='\\mathbf'?' mathvariant="bold"':t==='\\mathrm'?' mathvariant="normal"':'');
    else if(t==='\\begin'){
      const environment=groupText();if(!['bmatrix','pmatrix'].includes(environment))fail('Unsupported matrix environment');
      const rows=[];let cells=[];
      while(pos<tokens.length&&tokens[pos]!=='\\end'){
        cells.push(`<mtd>${sequence(['&','\\\\','\\end'])}</mtd>`);
        if(tokens[pos]==='&')pos++;
        else if(tokens[pos]==='\\\\'){pos++;rows.push(`<mtr>${cells.join('')}</mtr>`);cells=[];}
      }
      if(cells.length)rows.push(`<mtr>${cells.join('')}</mtr>`);
      if(tokens[pos++]!=='\\end'||groupText()!==environment)fail('Unclosed matrix');
      if(!rows.length)fail('Empty matrix');const brackets=environment==='bmatrix'?['[',']']:['(',')'];
      out=row([token('mo',brackets[0]),`<mtable>${rows.join('')}</mtable>`,token('mo',brackets[1])]);
    }
    else if(t==='\\sum')out=token('mo','∑',' largeop="true" movablelimits="true"');
    else if(t==='\\left'||t==='\\right')out=atom(false);
    else if(t==='\\,'||t==='\\;'||t==='\\!')out=`<mspace width="${t==='\\!'?'-0.167':t==='\\;'?'0.278':'0.167'}em"/>`;
    else if(t.startsWith('\\')){const command=t.slice(1);if(functions.has(command))out=token('mi',command,' mathvariant="normal"');else if(symbols[command])out=token(/[α-ωΣφ∂]/u.test(symbols[command])?'mi':'mo',symbols[command]);else if(['{','}','|','%'].includes(command))out=token('mo',command);else fail(`Unsupported command ${t}`);}
    else if(/^(?:\d|\.\d)/.test(t))out=token('mn',t);
    else out=token(/^[\p{L}]$/u.test(t)?'mi':'mo',t==='-'?'−':t);
    let sub=null,sup=null;
    while(scripts&&(tokens[pos]==='_'||tokens[pos]==='^')){const kind=tokens[pos++],value=atom(false);if(kind==='_'){if(sub)fail('Duplicate subscript');sub=value;}else{if(sup)fail('Duplicate superscript');sup=value;}}
    const both=t==='\\sum'?'munderover':'msubsup',lower=t==='\\sum'?'munder':'msub',upper=t==='\\sum'?'mover':'msup';
    if(sub&&sup)out=`<${both}>${out}${sub}${sup}</${both}>`;else if(sub)out=`<${lower}>${out}${sub}</${lower}>`;else if(sup)out=`<${upper}>${out}${sup}</${upper}>`;
    depth--;return out;
  }
  return sequence();
}

export function mathHTML(tex,{text=tex,display=false}={}){
  return `<span class="math-${display?'block':'inline'}"><math xmlns="http://www.w3.org/1998/Math/MathML" display="${display?'block':'inline'}" aria-label="${escapeHTML(text)}">${parseMath(tex)}</math></span>`;
}

function numberHTML(value){const text=String(Number(value.toFixed(6))),scientific=text.match(/^(-?[\d.]+)e([+-]?\d+)$/);return mathHTML(scientific?`${scientific[1]}\\times10^{${Number(scientific[2])}}`:text,{text});}

export function compileQuestion(q){
  const content=[q.prompt,q.explanation,...(q.instructions||[]),...(q.tables||[]).flatMap(t=>[t.caption,...t.columns,...t.rows.flat()]),...(q.options||[]).map(o=>o.text),...(q.fields||[]).map(f=>f.label),...(q.rubric||[])];
  const annotations=(q.math||[]).map(m=>{if(!content.some(t=>t.includes(m.text)))throw new Error(`${q.id}: math fragment does not occur in question content: ${m.text}`);return {...m,html:mathHTML(m.tex,m)};}).sort((a,b)=>b.text.length-a.text.length);
  const used=new Set();
  function format(text){
    let html='',plain='';
    for(let i=0;i<text.length;){
      const m=annotations.find(m=>text.startsWith(m.text,i)&&(!/^[\p{L}\p{N}_]/u.test(m.text)||!/[\p{L}\p{N}_]/u.test(text[i-1]||''))&&(!/[\p{L}\p{N}_]$/u.test(m.text)||!/[\p{L}\p{N}_]/u.test(text[i+m.text.length]||'')));
      if(m){html+=escapeHTML(plain)+m.html;plain='';i+=m.text.length;used.add(m.text);}else plain+=text[i++];
    }
    return html+escapeHTML(plain);
  }
  const rendered={prompt:format(q.prompt),explanation:format(q.explanation),instructions:(q.instructions||[]).map(format),tables:(q.tables||[]).map(t=>({caption:format(t.caption),columns:t.columns.map(format),rows:t.rows.map(row=>row.map(format))})),options:Object.fromEntries((q.options||[]).map(o=>[o.id,format(o.text)])),fields:(q.fields||[]).map(f=>format(f.label)),values:(q.fields||[]).map(f=>numberHTML(f.value)),rubric:(q.rubric||[]).map(format)};
  for(const m of annotations)if(!used.has(m.text))throw new Error(`${q.id}: unused or shadowed math fragment: ${m.text}`);
  return {...q,rendered};
}
