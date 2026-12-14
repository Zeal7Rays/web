export function languageLinks() {
  const names = new Intl.DisplayNames([document.documentElement.lang], {type:'language'});
  for (const link of document.querySelectorAll('.languages a')) {
    link.title = names.of(link.lang);
  }
}
