// Home-page glue: the gallery's screens lead to the full work section on the
// about page, and "Home" scrolls back to the top of the film.
document.addEventListener('click', (e) => {
  if (e.target.closest('.g-card')) { location.href = '/about/#work'; return; }
  const home = e.target.closest('a[href="#top"]');
  if (home) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); }
});
