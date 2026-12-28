// Header menu: opens on click, closes on link, outside click or Escape.
const button = document.querySelector('.menu-btn');
const panel = document.getElementById('menu-panel');

function setOpen(open) {
  panel.hidden = !open;
  button.setAttribute('aria-expanded', open);
}

button.addEventListener('click', () => setOpen(panel.hidden));
panel.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
document.addEventListener('click', (e) => { if (!e.target.closest('.menu')) setOpen(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !panel.hidden) { setOpen(false); button.focus(); }
});
