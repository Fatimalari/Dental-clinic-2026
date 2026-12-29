{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // header: away while scrolling down, back while scrolling up
  const header = $('.header');
  let last = scrollY;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - last) < 6) return;
    header.classList.toggle('is-hidden', scrollY > last && scrollY > 160);
    last = scrollY;
  }, { passive: true });

  // text rise
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach((el) => seen.observe(el));

  // parallax: each photo slides up inside its frame between entering and leaving the screen, easing towards the scroll position
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const frames = $$('.hero-photo, .about-photo, .service, .home, .cta').map((frame) => ({ frame, img: $('img', frame), at: null }));
  let time = 0;
  let moving = false;
  const drift = (now) => {
    const step = 1 - Math.exp(-Math.max(0, Math.min(now - time, 50)) / 110);
    time = now;
    moving = false;
    const shifts = frames.map((f) => {
      const { top, height } = f.frame.getBoundingClientRect();
      const goal = Math.max(0, Math.min(1, (innerHeight - top) / (innerHeight + height)));
      const seenNow = height && top < innerHeight && top + height > 0;
      f.at = f.at === null || !seenNow || Math.abs(goal - f.at) < .0004 ? goal : f.at + (goal - f.at) * step;
      if (f.at !== goal) moving = true;
      return f.at * (f.img.offsetHeight - height);
    });
    frames.forEach((f, i) => { f.img.style.translate = calm.matches ? '' : `0 ${(-shifts[i]).toFixed(2)}px`; });
    if (moving) requestAnimationFrame(drift);
  };
  const startDrift = () => {
    if (moving) return;
    moving = true;
    time = performance.now();
    requestAnimationFrame(drift);
  };
  addEventListener('scroll', startDrift, { passive: true });
  addEventListener('resize', startDrift);
  calm.addEventListener('change', startDrift);
  startDrift();

  // dialogs
  $$('[data-open]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    $('dialog[open]')?.close();
    $('#' + b.dataset.open).showModal();
  }));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('.close, nav a')) d.close();
  }));

  // listings: the tabs and the search bar work together
  const homes = $$('.home');
  const tabs = $$('.filters button');
  const search = $('.search');
  const show = () => {
    const deal = $('.filters [aria-pressed="true"]').dataset.deal;
    const { words, type, price, place } = Object.fromEntries(new FormData(search));
    const [priceDeal, max] = price ? price.split('-') : [];
    let n = 0;
    for (const h of homes) {
      const d = h.dataset;
      const text = h.textContent.toLowerCase();
      const ok = (!deal || d.deal === deal)
        && (!type || d.type === type)
        && (!place || d.place === place)
        && (!price || (d.deal === priceDeal && +d.price <= +max))
        && words.toLowerCase().split(/\s+/).every((w) => text.includes(w));
      h.hidden = !ok;
      n += ok;
    }
    $('.result').textContent = n === 1 ? '1 property' : `${n} properties`;
    $('.none').hidden = n > 0;
    startDrift();
  };
  const pick = (deal) => tabs.forEach((t) => t.setAttribute('aria-pressed', t.dataset.deal === deal));
  tabs.forEach((t) => t.addEventListener('click', () => { pick(t.dataset.deal); show(); }));
  const go = () => $('#listings').scrollIntoView();
  search.addEventListener('submit', (e) => { e.preventDefault(); pick(''); show(); go(); });
  $$('[data-all]').forEach((b) => b.addEventListener('click', () => { search.reset(); pick(''); show(); }));
  $$('.heart').forEach((h) => h.addEventListener('click', () => h.setAttribute('aria-pressed', h.getAttribute('aria-pressed') !== 'true')));

  // sample forms: nothing is sent anywhere
  $$('form[data-sample]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = $('.note', f);
    note.textContent = f.dataset.sample;
    note.classList.add('is-done');
    f.reset();
  }));
}
