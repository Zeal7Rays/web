export function navigation() {
  const byId = id => document.getElementById(id);
  const products = byId('products'), mega = byId('mega');
  const drawer = byId('drawer'), open = byId('open');
  const desktop = matchMedia('(min-width:1200px)');
  const toggle = visible => {
    products.setAttribute('aria-expanded', String(visible));
    mega.hidden = !visible;
  };
  products.addEventListener('click', () => toggle(mega.hidden));
  const nav = products.closest('nav');
  for (const event of ['click','focusin']) {
    document.addEventListener(event, e => {
      if (!nav.contains(e.target) || e.target.closest('.desktop > a')) toggle(false);
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !mega.hidden) {
      toggle(false);
      products.focus();
    }
  });
  open.addEventListener('click', () => {
    drawer.querySelector('details').open = !document.body.classList.contains('review');
    open.setAttribute('aria-expanded','true');
    drawer.showModal();
  });
  byId('close').addEventListener('click', () => drawer.close());
  drawer.addEventListener('click', e => {
    if (e.target === drawer && e.clientX < drawer.getBoundingClientRect().left) drawer.close();
  });
  drawer.addEventListener('click', e => {
    if (e.target.closest('a')) drawer.close();
  });
  drawer.addEventListener('close', () => {
    open.setAttribute('aria-expanded','false');
    if (open.offsetWidth) open.focus({preventScroll:true});
  });
  function reset() {
    toggle(false);
    if (drawer.open) drawer.close();
    open.hidden = desktop.matches;
    products.hidden = !desktop.matches;
  }
  reset();
  window.addEventListener('resize',reset);
  window.addEventListener('pageshow',reset);
  document.documentElement.classList.add('enhanced');
}


