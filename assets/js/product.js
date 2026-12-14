const by=id=>document.getElementById(id);
const zoom=by('enlarge'),light=by('lightbox');
if(zoom){
  const thumbs=[...document.querySelectorAll('.thumbs a')];
  let index=0;
  function show(n){
    if(!thumbs.length)return;
    index=(n+thumbs.length)%thumbs.length;
    const current=thumbs[index];
    zoom.href=current.href;
    for(const img of [zoom.querySelector('img'),light.querySelector('img')]){
      img.src=current.href;
      img.alt=current.querySelector('img').alt;
    }
    by('caption').textContent=light.querySelector('p').textContent=current.querySelector('img').alt;
    thumbs.forEach(a=>a.toggleAttribute('aria-current',a===current));
    current.setAttribute('aria-current','true');
  }
  thumbs.forEach((a,i)=>a.onclick=e=>{e.preventDefault();show(i)});
  for(const b of document.querySelectorAll('[data-shift]')){
    b.hidden=false;b.onclick=()=>show(index+Number(b.dataset.shift));
  }
  show(0);
  if(light.showModal){
    zoom.onclick=e=>{e.preventDefault();light.showModal()};
    light.querySelector('button').onclick=()=>light.close();
    light.onclose=()=>zoom.focus({preventScroll:true});
    document.querySelector('.photoSet').onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')show(index+(e.key==='ArrowLeft'?-1:1));
    };
  }
}
const grade=by('grade');
function select(){
  const url=new URL(location.href);
  grade.value=url.searchParams.get('grade');
  if(!grade.value){
    grade.selectedIndex=0;
    if(url.searchParams.has('grade')){url.searchParams.delete('grade');history.replaceState(null,'',url)}
  }
  by('material').dataset.gradeId=grade.value;
  document.querySelectorAll('[data-grade]').forEach(n=>n.hidden=n.dataset.grade!==grade.value);
  for(const s of document.querySelectorAll('.technical')){
    s.hidden=![...s.querySelector('.body').children].some(n=>!n.hidden);
    document.querySelector('.anchors a[href="#'+s.id+'"]').hidden=s.hidden;
  }
  by('gradeControl').hidden=false;
}
if(grade){
  grade.onchange=()=>{
    const url=new URL(location.href);url.searchParams.set('grade',grade.value);
    history.pushState(null,'',url);select();
  };
  addEventListener('popstate',select);select();
}
function highlight(){
  for(const a of document.querySelectorAll('.anchors a')){
    if(a.hash===location.hash)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('hashchange',highlight);highlight();
