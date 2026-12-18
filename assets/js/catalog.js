const $=id=>document.getElementById(id);
const root=$('catalog'), {scope,base,source}=root.dataset, size=Number(root.dataset.size);
const {t,d,names,industries,industryOrder,request,empty}=JSON.parse($('labels').textContent);
const lang=document.documentElement.lang;
const normalize=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
const el=(tag,text)=>{
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  return node;
};
const groups=['category','element','type','form','purity','industry','doc'].filter(k=>!scope||k!=='category');
const elements={};
const label=(key,v)=>key==='element'&&elements[v]?v+' — '+elements[v]:key==='category'?names[v]:key==='industry'?(industries[v]||v):key==='doc'?v.toUpperCase():Object.hasOwn(t,v)?t[v]:v;
const values=(r,k)=>k==='category'?r.categories:r[k];
const detail=/^\/(?:(?:ko|ja)\/)?product\/[a-z0-9-]+\.html$/;
const asset=/^\/assets\/catalog\/[a-z0-9-]+\.(?:webp|png|jpg|jpeg)$/;
function product(r,i){
  const article=el('article'),pic=el('div'),info=el('div'),title=el('h2');
  article.className='product';article.dataset.id=r.id;
  pic.className='thumb';
  if(asset.test(r.picture)){
    const img=el('img');
    img.alt=r.alt;img.width=480;img.height=360;img.loading=i<4?'eager':'lazy';img.src=r.picture;
    pic.append(img);
  }else pic.textContent=r.element.join(' · ')||t.missing;
  if(detail.test(r.url)){
    const link=el('a',r.name);link.className='openDetail';link.append(el('span',d.details+' →'));link.href=r.url;title.append(link);
  }else title.textContent=r.name+' · '+t.pending;
  if(r.illustration){
    const badge=el('span',d.illustration);badge.className='illustrative';info.append(badge);
  }
  info.append(el('small',names[r.category]),title,el('p',[...r.element,...r.type,...r.form,...r.purity].map(v=>label('',v)).join(' · ')));
  if(r.request) info.append(el('p',request));
  for(const [url,type] of Object.entries(r.files)){
    if(!/^\/assets\/catalog\/[a-z0-9-]+\.pdf$/.test(url))continue;
    const link=el('a',type.toUpperCase());link.href=url;link.className='download';info.append(link);
  }
  article.append(pic,info);
  for(const [name,values] of [[t.element,r.element],[t.form,r.form],[t.purity,r.purity],['CAS No.',r.cas]]){
    const cell=el('div',values.map(v=>label('',v)).join(' · ')||'—');
    cell.className='cell';cell.dataset.caption=name;article.append(cell);
  }
  const end=el('div',r.url?'→':'—');end.className='cell end';article.append(end);
  return article;
}

function catalog(data){
  for(const r of data)Object.assign(elements,r.elementNames);
  $('advance').hidden=false;
  const rail=root.querySelector('.categories');
  $('advance').onclick=()=>rail.scrollLeft=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2?0:rail.scrollLeft+rail.clientWidth*.7;
  $('resetFilters').onclick=()=>{
    $('q').value='';sort='recommended';for(const k of groups)filters[k]=[];commit();
  };
  const rows=data.filter(r=>!scope||r.categories.includes(scope));
  const symbols=new Set(data.flatMap(r=>r.element.map(normalize)));
  const collator=new Intl.Collator(lang,{numeric:true,sensitivity:'base'});
  for(const r of rows){
    r.words=normalize([...r.terms,...r.element,...r.purity].join(' '));
    r.atomic=Math.min(...r.numbers);
  }
  const sorts={recommended:null,'name-asc':(a,b)=>collator.compare(a.name,b.name),
    'name-desc':(a,b)=>collator.compare(b.name,a.name),atomic:(a,b)=>a.atomic-b.atomic};
  for(const k of ['added','updated']){
    if(rows.some(r=>r[k])) sorts[k]=(a,b)=>(b[k]||'').localeCompare(a[k]||'');
    else $('sort').querySelector('[value='+k+']').remove();
  }
  const options={},boxes=[];
  for(const k of groups){
    const field=el('fieldset'),list=el('div');
    const legend=el('legend'),toggle=el('button',k==='category'?d.choose:t[k]);
    toggle.setAttribute('aria-expanded','true');
    toggle.onclick=()=>{list.hidden=!list.hidden;toggle.setAttribute('aria-expanded',String(!list.hidden))};
    legend.append(toggle);field.append(legend,list);
    options[k]=k==='industry'&&t.industryFallback?(industryOrder||Object.keys(industries)):[...new Set(rows.flatMap(r=>values(r,k)))];
    if(k==='element')options[k].sort((a,b)=>Number(b==='W')-Number(a==='W')||collator.compare(a,b));
    else if(k==='industry'&&t.industryFallback){} 
    else if(k!=='category')options[k].sort(collator.compare);
    else options[k]=[...root.querySelectorAll('.categories a')].map(a=>a.pathname.split('/').at(-2)).filter(v=>options[k].includes(v));
    for(const v of options[k]){
      const l=el('label'),box=el('input'),count=el('span');
      box.type='checkbox';box.name=k;box.value=v;
      l.append(box,label(k,v),count);list.append(l);boxes.push({box,count,k,v});
    }
    if(options[k].length)$('facets').append(field);
  }
  let q,filters,page,sort,timer,editing=false;
  function read(){
    clearTimeout(timer);editing=false;
    const params=new URLSearchParams(location.search);
    q=(params.get('q')||'').slice(0,120).trim();
    const n=Number(params.get('page')??(location.pathname.match(/\/page\/(\d+)\/$/)?.[1]||1));
    page=Number.isSafeInteger(n)&&n>0?n:1;
    sort=Object.hasOwn(sorts,params.get('sort'))?params.get('sort'):'recommended';
    filters={};
    for(const k of groups){
      const selected=new Set(params.getAll(k));
      filters[k]=options[k].filter(v=>selected.has(v));
      if(k==='industry'&&t.industryFallback)filters[k].push(...[...selected].filter(v=>!options[k].includes(v)).slice(0,12));
    }
    $('q').value=q;render('replaceState');
  }
  function query(n){
    const params=new URLSearchParams();
    if(q)params.set('q',q);
    for(const k of groups)for(const v of filters[k])params.append(k,v);
    if(sort!=='recommended')params.set('sort',sort);
    if(n>1)params.set('page',n);
    return params.size?'?'+params:'';
  }
  function compatible(r,purity,docs){
    if(!purity.length||!docs.length)return true;
    return r.pairs.some(g=>purity.includes(g.purity)&&docs.some(v=>r.common.includes(v)||g.doc.includes(v)));
  }
  function matches(r,skip){
    for(const k of groups){
      if(skip!==k&&filters[k].length&&!filters[k].some(v=>values(r,k).includes(v)))return false;
    }
    return skip==='doc'||skip==='purity'||compatible(r,filters.purity,filters.doc);
  }
  function render(method='pushState'){
    const tokens=normalize(q).split(' ').filter(Boolean);
    const found=rows.filter(r=>tokens.every(w=>{
      if(/^[a-z]$/.test(w)||symbols.has(w))return r.element.some(s=>s.toLowerCase()===w);
      if(/^\d+n$/.test(w))return r.purity.some(s=>normalize(s)===w);
      if(/^\d+-\d+-\d+$/.test(w))return r.terms.some(s=>normalize(s)===w);
      return r.words.includes(w);
    }));
    const result=found.filter(r=>matches(r));
    if(sorts[sort])result.sort((a,b)=>sorts[sort](a,b)||a.id.localeCompare(b.id));
    const total=result.length,last=Math.max(1,Math.ceil(total/size));
    page=Math.min(page,last);
    const start=(page-1)*size;
    $('sort').value=sort;
    $('count').textContent=t.results+' · '+(total?start+1:0)+'–'+Math.min(total,start+size)+' / '+total;
    $('cards').replaceChildren(...result.slice(start,start+size).map((r,i)=>{
      const card=product(r,i);
      if(t.upstream&&filters.industry.some(k=>r.industryRoles?.[k]==='upstream'))
        card.querySelector('.openDetail')?.parentElement.after(el('small',t.upstream));
      return card;
    }));
    const industryTitle=$('industryTitle');
    if(industryTitle){
      industryTitle.hidden=!filters.industry.length;
      industryTitle.textContent=t.industry+' · '+filters.industry.map(v=>industries[v]||t.unknownIndustry||v).join(' / ');
    }
    $('empty').hidden=!!total;
    $('empty').textContent=rows.length?t.none:empty;
    $('chips').replaceChildren();
    function chip(text,action){
      const button=el('button',text);
      button.onclick=()=>{action();commit();$('q').focus({preventScroll:true})};
      $('chips').append(button);
    }
    if(q)chip(q+' ×',()=>{$('q').value=''});
    for(const k of groups){
      const subset=found.filter(r=>matches(r,k));
      for(const b of boxes.filter(b=>b.k===k)){
        b.box.checked=filters[k].includes(b.v);
        b.count.textContent=subset.filter(r=>values(r,k).includes(b.v)&&
          compatible(r,k==='purity'?[b.v]:filters.purity,k==='doc'?[b.v]:filters.doc)).length;
        if(b.box.checked)chip(label(k,b.v)+' ×',()=>{filters[k]=filters[k].filter(x=>x!==b.v)});
      }
    }
    for(const v of filters.industry.filter(v=>!options.industry.includes(v)))
      chip((t.unknownIndustry||v)+' ×',()=>{filters.industry=filters.industry.filter(x=>x!==v)});
    if($('chips').childElementCount||sort!=='recommended')chip(t.reset,()=>{
      $('q').value='';sort='recommended';for(const k of groups)filters[k]=[];
    });
    const suffix=query(page);
    const staticPage=!suffix||suffix==='?page='+page;
    const url=staticPage&&page>1?base+'page/'+page+'/':base+suffix;
    if(location.pathname+location.search!==url)history[method](null,'',url);
    for(const a of document.querySelectorAll('.languages a')){
      a.href=(a.lang==='en'?'':'/'+a.lang)+base.replace(/^\/(ja|ko)\//,'/')+suffix;
    }
    if($('global'))$('global').search=query(1);
    $('pages').replaceChildren();
    function link(n,text,current=false){
      const a=el('a',text);
      a.href=staticPage?(n===1?base:base+'page/'+n+'/'):base+query(n);
      if(current)a.setAttribute('aria-current','page');
      a.onclick=e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey)return;
        e.preventDefault();page=n;render();$('q').focus({preventScroll:true});$('tools').scrollIntoView();
      };
      $('pages').append(a);
    }
    if(page>1)link(page-1,t.prev);
    if(last>1)for(let i=1;i<=last;i++)if(i===1||i===last||Math.abs(i-page)<=2)link(i,i,i===page);
    if(page<last)link(page+1,t.next);
  }
  function commit(method='pushState'){
    clearTimeout(timer);editing=false;q=$('q').value.trim().slice(0,120);page=1;render(method);
  }
  $('q').oninput=()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>{commit(editing?'replaceState':'pushState');editing=true},110);
  };
  $('query').onsubmit=e=>{e.preventDefault();commit()};
  $('facets').onchange=e=>{
    const {name}=e.target;
    filters[name]=boxes.filter(b=>b.k===name&&b.box.checked).map(b=>b.v);
    commit();
  };
  $('sort').onchange=e=>{sort=e.target.value;commit()};
  function view(v){
    $('compare').hidden=v!=='list';
    $('cards').classList.toggle('list',v==='list');
    for(const b of root.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v));
  }
  let saved;
  try{saved=localStorage.getItem('catalogView')}catch{}
  view(saved==='list'?'list':'grid');
  for(const b of root.querySelectorAll('[data-view]'))b.onclick=()=>{
    view(b.dataset.view);try{localStorage.setItem('catalogView',b.dataset.view)}catch{}
  };
  const dialog=$('mobileFilters');
  $('showFilters').onclick=()=>{$('mobileSlot').append($('facets'));dialog.showModal()};
  $('dismiss').onclick=()=>dialog.close();
  dialog.onclose=()=>{$('desktopFilters').append($('facets'));$('showFilters').focus()};
  matchMedia('(min-width:1024px)').onchange=e=>{if(e.matches)dialog.close()};
  window.addEventListener('popstate',read);
  read();
  for(const id of ['actions','facets','tools'])$(id).hidden=false;
  root.dataset.ready='true';
  if($('industryFallback'))$('industryFallback').hidden=true;
  if(location.hash==='#q')$('q').focus();
}
fetch(source).then(response=>{
  if(!response.ok)throw Error('index');
  return response.json();
}).then(catalog).catch(()=>{$('loadError').hidden=false});
