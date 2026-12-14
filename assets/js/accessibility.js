export function stickyHeader() {
  const header = document.querySelector('header');
  const update = () => header.classList.toggle('compact', window.scrollY > 56);
  update();
  window.addEventListener('scroll', update, {passive:true});
}
