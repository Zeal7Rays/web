import {envelope, submit as locked} from './formspree.js?v=5d326e482c173b23';

const by = id => document.getElementById(id);
const {products,order=[],labels:t,pending,home,mode,view} = JSON.parse(by('rfqConfig').textContent);
const quote = view==='rfq', form = by('requestForm'), editor=by('editor'), review=by('confirmation');
const key='z7.rfq.'+mode+'.v1', receipt=key+'.received', units=['g','kg','MT'];
const custom=by('rqCustom'), special='custom-request';
if(custom)products[special]={name:t.newItem,revision:'1',grades:[],url:null,
  fields:[{id:'material',label:t.newName,type:'text',required:true}]};
const limit=30, lang=document.documentElement.lang;
const uid=()=>crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const object=v=>v!==null && typeof v==='object' && !Array.isArray(v);
const string=(v,max)=>typeof v==='string' && v.length<=max;
const product=id=>typeof id==='string' && Object.hasOwn(products,id) ? products[id] : null;
const el=(tag,text)=>{
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  return node;
};
let lines=[], invalid=[], corrupt=false, memory=false, lastRaw=null, busy=false;
let timer, requestId=uid(), snapshot='', reviewed=null;

function notify(text) {
  const bar=by('rfqNotice');
  bar.querySelector('span').textContent=text;
  bar.hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>bar.hidden=true,4500);
}
function warnStorage() {
  memory=true;
  if (!by('storageError')) {
    const alert=el('p',t.memory);
    alert.id='storageError';
    alert.setAttribute('role','alert');
    by('main').prepend(alert);
  }
}
function fieldOK(f,v) {
  if (!string(v,200)) return false;
  if (!v.trim()) return !f.required;
  if (f.type==='select') return f.options.includes(v);
  if (f.type==='number') return /^-?\d+(\.\d+)?$/.test(v) && Number.isFinite(+v)
    && (f.min===undefined || +v>=f.min) && (f.max===undefined || +v<=f.max);
  return true;
}
function valid(line,complete=false) {
  if (!object(line) || Object.keys(line).some(k=>!['line_id','product_id','revision','grade_id','quantity','unit','values','notes'].includes(k))) return false;
  const p=product(line.product_id);
  if (!p || line.revision!==p.revision || !string(line.line_id,80) || !/^[\w-]+$/.test(line.line_id)
      || !(p.grades.length?p.grades.some(g=>g.id===line.grade_id):line.grade_id===null)
      || !units.includes(line.unit) || !string(line.notes,1000) || !object(line.values)
      || !string(line.quantity,24)) return false;
  if ((complete || line.quantity!=='') && !quantityOK(line.quantity)) return false;
  return Object.keys(line.values).every(k=>p.fields.some(f=>f.id===k && fieldOK({...f,required:false},line.values[k])))
    && (!complete || p.fields.every(f=>fieldOK(f,line.values[f.id]??'')));
}
function quantityOK(q) {
  return /^\d+(\.\d{1,6})?$/.test(q) && Number(q)>0 && Number(q)<=1e9;
}
function load(force=false) {
  if(memory)return false;
  let raw;
  try {raw=localStorage.getItem(key)} catch {warnStorage();return false}
  if(!force && raw===lastRaw)return false;
  lastRaw=raw;
  lines=[];invalid=[];corrupt=false;
  if(raw===null)return true;
  try {
    if(raw.length>2000000)throw Error();
    const saved=JSON.parse(raw);
    if(saved.version!==1 || !Array.isArray(saved.lines) || saved.lines.length>limit)throw Error();
    const seen=new Set();
    for(const line of saved.lines) {
      if(valid(line) && !seen.has(line.line_id)) {
        seen.add(line.line_id);
        lines.push(line);
      } else invalid.push(line);
    }
  } catch {corrupt=true}
  return true;
}
function count() {
  if(picker)picker.hidden=!review.hidden || !!invalid.length || corrupt;
  if(by('outdated'))by('outdated').hidden=!invalid.length && !corrupt;
  if(by('rqEmpty'))by('rqEmpty').hidden=!!lines.length;
}
function persist() {
  count();
  if(memory || corrupt || invalid.length)return;
  // Only explicitly defined item fields may enter persistent storage.
  const clean=lines.map(line=>{
    const values={};
    for(const f of product(line.product_id).fields) {
      const v=line.values[f.id];
      if(v && fieldOK({...f,required:false},v))values[f.id]=v;
    }
    return {...line,values,quantity:quantityOK(line.quantity)?line.quantity:''};
  });
  const raw=JSON.stringify({version:1,lines:clean});
  try { localStorage.setItem(key,raw); lastRaw=raw; } catch {warnStorage()}
}
function changed() {
  if(!load())return false;
  if(quote && !busy)edit();
  render();notify(t.sync);
  return true;
}
window.addEventListener('storage',e=>{if(e.key===key || e.key===null)changed()});
window.addEventListener('pageshow',()=>changed());

const picker=by('rqPicker');
function addItems(ids, source=null) {
  if(!quote || busy || !review.hidden || changed() || !ids.length)return;
  if(corrupt || invalid.length){notify(t.stale);return}
  if(lines.length+ids.length>limit){notify(t.limit);return}
  const batch=[];
  for(const id of ids){
    const p=product(id);
    if(!p){notify(t.stale);return}
    const gid=source?.grade_id || p.grades[0]?.id || null;
    if(!source && id!==special && lines.some(l=>l.product_id===id && l.grade_id===gid)){
      notify(p.name+' · '+t.duplicate);return;
    }
    const next={line_id:uid(),product_id:id,revision:p.revision,grade_id:gid,quantity:'',unit:'kg',values:{},notes:''};
    if(!valid(next)){notify(t.stale);return}
    batch.push(next);
  }
  const start=lines.length;
  lines.push(...batch);
  persist();render();
  const first=by('lines').children[start];
  (first.querySelector('[data-key=material]') || first.querySelector('input')).focus();
  return true;
}

if(picker){
  const filter=by('rqFilter'), options=by('rqOptions'), submit=by('rqAddSelected');
  const normalize=s=>s.normalize('NFKC').toLowerCase().trim();
  const boxes=custom?[custom]:[];
  if(custom){custom.value=special;custom.onchange=update}
  const ids=new Set([...order,...Object.keys(products)]);
  for(const id of ids){
    if(id===special)continue;
    const p=product(id);
    if(!p)continue;
    const label=el('label'), box=el('input');
    box.type='checkbox';box.value=id;
    label.append(box,el('span',p.name));
    options.append(label);
    boxes.push(box);
  }
  function update(){
    const q=normalize(filter.value);
    let visible=0, count=0;
    for(const box of boxes){
      if(box===custom){if(custom.checked)count++;continue}
      const match=normalize(product(box.value).name+' '+box.value.replaceAll('-',' ')).includes(q);
      box.parentElement.hidden=!match;
      if(match)visible++;
      if(box.checked)count++;
    }
    by('rqNoMatch').hidden=!!visible;
    by('rqSelected').textContent=count;
    submit.disabled=!count;
  }
  filter.oninput=()=>{options.scrollTop=0;update()};
  options.onchange=update;
  submit.onclick=()=>{
    if(addItems(boxes.filter(b=>b.checked).map(b=>b.value))){
      for(const box of boxes)box.checked=false;
      filter.value='';options.scrollTop=0;update();
    }
  };
  update();
}

function control(parent,label,name,v,update,options=null,required=false,max=200) {
  const wrap=el('label',label+(required?' *':''));
  const input=el(options?'select':max>200?'textarea':'input');
  input.dataset.key=name;
  if(options)for(const [key,text] of options)input.add(new Option(text,key));
  else input.maxLength=max;
  input.required=required;input.value=v;
  input.addEventListener(options?'change':'input',()=>{
    if(changed())return;
    input.setCustomValidity('');
    update(input.value,input);
    persist();
  });
  wrap.append(input);parent.append(wrap);
  return input;
}
function render() {
  count();
  if(!form)return;
  editor.hidden=!review.hidden || (quote && (!lines.length || invalid.length>0 || corrupt));
  if(!quote)return;
  const container=by('lines');
  container.replaceChildren();
  for(const [i,line] of lines.entries()){
    const p=product(line.product_id);
    const row=el('section'),head=el('div'),title=el('h3'),actions=el('div');
    row.className='rqItem';head.className='rqHead';actions.className='rqActions';
    title.append((i+1)+'. ');
    if(p.url) {
      const a=el('a',p.name);
      a.href=p.url;title.append(a);
    } else title.append(line.product_id===special?p.name:p.name+' · '+pending);
    const more=el('button',t.more),remove=el('button',t.remove);
    more.type=remove.type='button';
    more.onclick=()=>addItems([line.product_id],line);
    remove.onclick=()=>{
      if(changed())return;
      lines=lines.filter(l=>l!==line);persist();render();
    };
    actions.append(more,remove);head.append(title,actions);row.append(head);
    const primary=el('div'),fields=el('div');
    primary.className='rqGrid rqMain';fields.className='rqGrid';
    const grades=p.grades.map(g=>[g.id,g.name]);
    const select=control(primary,t.grade,'grade_id',line.grade_id||'',(v,node)=>{
      if(!confirm(t.confirmGrade)){node.value=line.grade_id;return}
      line.grade_id=v;line.values={};line.notes='';render();
      by('lines').children[i].querySelector('select').focus();
    },grades.length?grades:[['',t.unspecified]]);
    select.disabled=!grades.length;
    control(primary,t.quantity,'quantity',line.quantity,v=>line.quantity=v,null,true,24).inputMode='decimal';
    control(primary,t.unit,'unit',line.unit,v=>line.unit=v,units.map(v=>[v,v]),true);
    for(const f of p.fields) {
      const options=f.type==='select'?[['','—'],...f.options.map(x=>[x,x])]:null;
      const field=control(fields,f.label+(f.unit?' ('+f.unit+')':''),f.id,line.values[f.id]||'',
                          v=>line.values[f.id]=v,options,f.required);
      if(f.type==='number')field.inputMode='decimal';
    }
    if(line.product_id===special){row.append(fields,primary);select.parentElement.hidden=true}
    else row.append(primary,fields);
    control(row,t.notes,'notes',line.notes,v=>line.notes=v,null,false,1000);
    container.append(row);
  }
}
if(by('discard'))by('discard').onclick=()=>{
  if(changed())return;
  invalid=[];corrupt=false;persist();render();
};

function status(text) {
  by('rqStatus').textContent=text;
  if(text)by('rqStatus').focus();
}
function edit() {
  if(!form)return;
  review.hidden=true;count();editor.hidden=quote && !lines.length;
  review.querySelector('pre').textContent='';review.querySelector('.rqSummary').replaceChildren();
  reviewed=null;
  status('');
}
function data() {
  if(quote && (!lines.length || invalid.length || corrupt)){status(t.stale);return}
  for(const input of form.querySelectorAll('input,textarea,select')){
    input.setCustomValidity('');
    if((input.required && !input.value.trim()) || (input.maxLength>0 && input.value.length>input.maxLength))
      input.setCustomValidity(t.invalidInput);
  }
  if(quote)for(const [i,line] of lines.entries()) {
    const row=by('lines').children[i];
    const mark=k=>row.querySelector('[data-key="'+k+'"]').setCustomValidity(t.invalidInput);
    if(!quantityOK(line.quantity))mark('quantity');
    for(const f of product(line.product_id).fields)if(!fieldOK(f,line.values[f.id]??''))mark(f.id);
    if(!valid(line,true) && !row.querySelector(':invalid')){status(t.invalidInput);return}
  }
  if(!form.checkValidity()){status(t.invalidInput);form.reportValidity();return}
  const details={};
  for(const input of form.querySelectorAll('[name]')) {
    if(input.type==='checkbox' && !input.checked)continue;
    if(input.value.trim())details[input.name]=input.name==='consent'?t.agree:input.value.trim();
  }
  const items=quote?lines.map(l=>{
    const p=product(l.product_id);
    return {...l,quantity:Number(l.quantity),name:p.name,grade:p.grades.find(g=>g.id===l.grade_id)?.name||t.unspecified,
      specifications:p.fields.filter(f=>l.values[f.id]).map(f=>({id:f.id,label:f.label,unit:f.unit||'',value:l.values[f.id]}))};
  }):[];
  return {type:view,locale:lang,items,details,consent_version:mode==='live'?'2026-12-14':'draft-7'};
}
function plain(payload) {
  const text=[t[view]];
  for(const [i,l] of payload.items.entries()) {
    text.push('',(i+1)+'. '+l.name,t.grade+' · '+l.grade,t.quantity+' · '+l.quantity+' '+l.unit);
    for(const f of l.specifications)text.push(f.label+' · '+f.value+' '+f.unit);
    if(l.notes)text.push(t.notes+' · '+l.notes);
  }
  text.push('');
  for(const [k,v] of Object.entries(payload.details))text.push(k==='consent'?v:t[k]+' · '+v);
  return text.join('\n');
}
if(form){
  form.onsubmit=e=>{
    e.preventDefault();
    if(busy || (quote && changed()))return;
    const payload=data();
    if(!payload)return;
    const raw=JSON.stringify(payload);
    if(snapshot!==raw)requestId=uid();
    snapshot=raw;
    reviewed=quote?structuredClone(lines):[];
    review.querySelector('pre').textContent=plain(payload);
    review.querySelector('.rqSummary').replaceChildren();
    const section = heading => {
      const dl=el('dl');
      review.querySelector('.rqSummary').append(el('h3',heading),dl);
      return (label,value)=>dl.append(el('dt',label),el('dd',value));
    };
    payload.items.forEach((item,i)=>{
      const add=section((i+1)+'. '+item.name);
      add(t.grade,item.grade);
      add(t.quantity,item.quantity+' '+item.unit);
      item.specifications.forEach(f=>add(f.label,f.value+' '+f.unit));
      if(item.notes)add(t.notes,item.notes);
    });
    const common=['date','terms','destination','pack','common'];
    const showDetails=(label,entries)=>{
      if(!entries.length)return;
      const detail=section(label);
      for(const [k,v] of entries)detail(k==='consent'?t.required:t[k],Array.isArray(v)?v.join(', '):v);
    };
    showDetails(t.delivery,Object.entries(payload.details).filter(([k])=>common.includes(k)));
    showDetails(t.buyer,Object.entries(payload.details).filter(([k])=>!common.includes(k)));
    editor.hidden=true;review.hidden=false;count();status('');
    review.querySelector('h2').focus();
  };
  by('edit').onclick=()=>{edit();form.querySelector('input').focus()};
}
if(by('send'))by('send').onclick=async()=>{
  if(busy || !reviewed || (quote && changed()))return;
  const payload=data();
  if(!payload || JSON.stringify(payload)!==snapshot){edit();status(t.sync);return}
  const sent=reviewed;
  busy=true;
  by('edit').disabled=by('send').disabled=true;
  if(by('scenario'))by('scenario').disabled=true;
  status(t.busy);
  let timeout;
  try{
    const submit=locked;
    const response=await Promise.race([
      submit(envelope({...payload,request_id:requestId},plain(payload)),by('scenario')?.value),
      new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('timeout')),mode==='live'?20000:1500)})
    ]);
    if(response?.status!==200 || response.accepted!==true || response.request_id!==requestId)throw Error();
    if(quote) {
      load();
      // Changes made after review, including edits to the same ID, must survive.
      lines=lines.filter(l=>!sent.some(s=>JSON.stringify(l)===JSON.stringify(s)));
      if(!corrupt && invalid.length){
        // Preserve unavailable rows from another tab exactly as stored.
        const filtered=JSON.parse(lastRaw).lines.filter(l=>!sent.some(s=>JSON.stringify(l)===JSON.stringify(s)));
        try {localStorage.setItem(key, JSON.stringify({version:1,lines:filtered}))} catch {warnStorage()}
      } else persist();
    }
    form.reset();review.querySelector('pre').textContent='';review.querySelector('.rqSummary').replaceChildren();
    snapshot='';reviewed=null;
    try {sessionStorage.setItem(receipt,'1')}catch{}
    location.replace(home+'thank-you.html');
  }catch(error){
    status(error.message==='timeout'?t.uncertain:t.failure);
    busy=false;
    by('edit').disabled=by('send').disabled=false;
    if(by('scenario'))by('scenario').disabled=false;
  }finally{clearTimeout(timeout)}
};
if(by('receipt') && (mode==='preview'||mode==='live')){
  try{
    if(sessionStorage.getItem(receipt)==='1')by('receipt').textContent=t.done;
    sessionStorage.removeItem(receipt);
  }catch{}
}
load(true);
render();
