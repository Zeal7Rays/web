const root = document.querySelector('.finder');
const find = s => root.querySelector(s);
const home = root.dataset.home === '1';
const labels = JSON.parse(find('#finderLabels').textContent);
const grid = find('#efTiles'), panel = find('#efPanel'), modes = find('.efModes');
const tiles = [...grid.children], atoms = [...root.querySelectorAll('.atom')];
const symbol = c => c?.dataset.symbol || c?.value || '';
const map = new Map([...atoms, ...tiles].map(c => [symbol(c), c]));
const initial = tiles.find(c => symbol(c)==='W') || tiles[0];
const status = find('#efStatus'), neutral = status.textContent;
const catalog = find('.efCatalog'), base = catalog.pathname, original = catalog.firstChild.textContent;
const more = find('.efMore'), clear = find('.efClear'), expand = find('.efExpand');
const search = find('.efSearch'), input = find('input'), hits = find('#efHits');
const products = find('.efProducts'), list = find('.efList');
const narrow = matchMedia('(max-width:767px)');
const limit = 12;
const norm = s => s.normalize('NFKC').trim().toLowerCase();
let periodic = false, expanded = false, current = null;

function visibleCells() {
  return (periodic ? atoms : tiles).filter(c => !c.disabled && !c.hidden);
}
function rove(target) {
  const visible = visibleCells();
  const chosen = visible.find(c => symbol(c)===symbol(target)) || visible[0];
  for (const c of [...atoms,...tiles]) c.tabIndex = c===chosen ? 0 : -1;
}
function reveal(c) {
  if (!periodic || !c) return;
  const cell = atoms.find(a => a.value===symbol(c));
  const box = find('.efScroll');
  box.scrollLeft += cell.getBoundingClientRect().left - box.getBoundingClientRect().left
    - (box.clientWidth - cell.clientWidth)/2;
}
function layout() {
  const foldable = home && narrow.matches && tiles.length > limit;
  list.hidden = !tiles.length || !(periodic && matchMedia('(max-width:900px)').matches || foldable);
  if (expand) {
    expand.hidden = !foldable;
    expand.textContent = expanded ? labels.collapse : labels.expand;
    expand.setAttribute('aria-expanded',String(expanded));
  }
  // Keep an out-of-range selection in the last slot without reordering the DOM.
  const collapsed = foldable && !expanded;
  const pinned = collapsed && tiles.indexOf(current) >= limit;
  const cutoff = pinned ? limit - 1 : limit;
  tiles.forEach((tile,i) => {
    tile.hidden = collapsed && i >= cutoff && tile !== current;
  });
  grid.hidden = periodic || !tiles.length;
  if (panel) {
    panel.hidden = !periodic;
    for (const button of modes.children)
      button.setAttribute('aria-pressed',String(periodic === (button.dataset.view==='periodic')));
  }
  rove(current);
  reveal(current);
}
function updateLink(url, value) {
  if (value) url.searchParams.set('element',value);
  else url.searchParams.delete('element');
  if (value) url.searchParams.delete('efClear');
  else if (tiles.length) url.searchParams.set('efClear','1');
}
function display(c, push=false, mode=periodic, message='') {
  periodic = !home && mode;
  const value = symbol(c), selected = c && !c.disabled;
  const url = new URL(location.href);
  if (push) {
    updateLink(url,value);
    if (!home) {
      if (periodic) url.searchParams.set('view','periodic');
      else if (url.searchParams.has('view')) url.searchParams.set('view','available');
    }
    const state = {...history.state, cleared: !c};
    if (url.href!==location.href) history.pushState(state,'',url);
    else history.replaceState(state,'',url);
  }
  hits.hidden = true;
  input.value = '';
  if (current !== c) {
    products.replaceChildren();
    if (selected) products.append(find('#ef-'+value).content.cloneNode(true));
  }
  current = c;
  if (home && tiles.indexOf(c)>=limit) expanded=true;
  for (const item of [...tiles,...atoms]) {
    if (!item.disabled) item.setAttribute('aria-pressed',String(symbol(item)===value));
  }
  list.value = selected ? value : '';
  clear.hidden = !c;
  const heading = home && narrow.matches && c ? value+' · '+c.dataset.label : c && summary(c);
  status.textContent = message || (c ? heading+' · '+count(c) : neutral);
  catalog.href = base + (selected ? '?element='+value : '');
  catalog.firstChild.textContent = selected ? labels.all+' ' : original;
  if (more) {
    const full = new URL(more.href);
    full.searchParams.set('view','periodic');
    updateLink(full, value);
    more.href = full.href;
  }
  for (const a of document.querySelectorAll('.languages a')) {
    const target = new URL(url);
    target.pathname = a.pathname;
    if (!home) updateLink(target,value);
    // Home already carries explicit selections in its URL.
    a.href=target.href;
  }
  layout();
}
function restore() {
  const params = new URLSearchParams(location.search);
  const q = norm(params.get('element') || '');
  const target = q ? [...map.values()].find(c=>norm(symbol(c))===q) || initial
                   : (params.get('efClear')==='1' || history.state?.cleared) ? null : initial;
  display(target,false,params.get('view')==='periodic');
}
function summary(c) {
  return symbol(c)+' · '+c.dataset.label+' · '+labels.number+' '+c.dataset.number;
}
function count(c) {
  return c.disabled ? labels.unlisted : labels.count+' '+c.dataset.count;
}
function matches(q) {
  const entries = [...map.values()];
  const exact = entries.find(c=>norm(symbol(c))===q || c.dataset.number===q);
  if (exact) return [exact];
  const names = c=>c.dataset.names.split('|').map(norm);
  const named = entries.filter(c=>names(c).includes(q));
  return named.length ? named : (periodic ? entries : tiles).filter(c=>names(c).some(n=>n.includes(q)));
}
function suggest() {
  hits.replaceChildren();
  const q=norm(input.value);
  hits.hidden=!q;
  if (!q) return;
  const options=matches(q);
  if (!options.length) {
    hits.textContent=labels.missing;
    const link=document.createElement('a');
    link.href=base+'?'+new URLSearchParams({q:input.value.trim()});
    link.textContent=original.trim();
    hits.append(link);
  }
  for (const c of options) {
    const row=document.createElement(c.disabled ? 'span' : 'button');
    row.textContent=summary(c)+' · '+count(c);
    if (!c.disabled) row.onclick=()=>{display(c,true);input.focus({preventScroll:true});};
    hits.append(row);
  }
}
function navigate(event) {
  const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const cell=event.currentTarget;
  if (!periodic && event.key===' ') {event.preventDefault();cell.click();return;}
  if (!Object.hasOwn(dirs,event.key)) return;
  event.preventDefault();
  const [dx,dy]=dirs[event.key];
  const pos=c=>periodic ? [+c.style.gridColumnStart,+c.style.gridRowStart] : [c.offsetLeft,c.offsetTop];
  const [x,y]=pos(cell);
  const distance=c=>{
    const [a,b]=pos(c), along=(a-x)*dx+(b-y)*dy, across=Math.abs((a-x)*dy-(b-y)*dx);
    return along>0 && (periodic || !across) ? along+20*across : Infinity;
  };
  const next=visibleCells().filter(c=>Number.isFinite(distance(c))).sort((a,b)=>distance(a)-distance(b))[0];
  if (next) {rove(next);next.focus();reveal(next);}
}
for (const tile of tiles) {
  tile.setAttribute('role','button');
  tile.onclick=e=>{e.preventDefault();display(tile,true);};
}
for (const cell of [...tiles,...atoms]) if (!cell.disabled) cell.onkeydown=navigate;
if (panel) {
  find('.efScroll').onsubmit=e=>{
    e.preventDefault();
    if (e.submitter) display(map.get(e.submitter.value),true);
  };
  for (const button of modes.children) button.onclick=()=>{
    const full=button.dataset.view==='periodic';
    if (!full && current?.disabled) display(null,true,false,labels.unlisted);
    else display(current,true,full);
  };
  modes.hidden=false;
}
if (expand) expand.onclick=()=>{expanded=!expanded;layout();};
list.onchange=()=>list.value ? display(map.get(list.value),true) : clear.click();
clear.onclick=()=>{display(null,true);input.focus({preventScroll:true});};
input.oninput=suggest;
input.onkeydown=e=>{
  if(e.key==='Escape'){input.value='';suggest();}
  if(e.key==='ArrowDown'){e.preventDefault();hits.querySelector('button')?.focus();}
};
search.onsubmit=e=>{
  e.preventDefault();
  const q=norm(input.value);
  const options=q ? matches(q) : [];
  if(options.length===1)display(options[0],true);
  else suggest();
};
search.hidden=false;
window.addEventListener('popstate',restore);
for (const mq of [narrow,matchMedia('(max-width:900px)')]) mq.addEventListener('change',layout);
restore();
