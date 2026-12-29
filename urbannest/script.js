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

  // opening: a copy of the hero photo fills the screen, then shrinks exactly onto the real one
  const root = document.documentElement;
  const reveal = () => root.classList.remove('intro');
  const open = async () => {
    const frame = $('.hero-photo');
    const photo = $('img', frame);
    await photo.decode();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (scrollY > 4 || !root.classList.contains('intro')) return;

    const W = root.clientWidth;
    const H = innerHeight;
    const ratio = photo.naturalWidth / photo.naturalHeight;
    // where a photo that covers this box really sits
    const cover = (x, y, w, h) => {
      const width = Math.max(w, h * ratio);
      return { width, x: x + (w - width) / 2, y: y + (h - width / ratio) / 2 };
    };
    const f = frame.getBoundingClientRect();
    const p = photo.getBoundingClientRect();
    const from = cover(0, 0, W, H);
    const to = cover(p.left, p.top, p.width, p.height);

    const box = document.createElement('div');
    const copy = new Image();
    box.className = 'opening';
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = `width:${W}px;height:${H}px`;
    copy.alt = '';
    copy.src = photo.currentSrc;
    copy.style.cssText = `width:${from.width}px;height:${from.width / ratio}px`;
    box.append(copy);
    await copy.decode();
    document.body.append(box);

    const time = { duration: 1400, delay: 900, easing: 'cubic-bezier(.76, 0, .2, 1)', fill: 'both' };
    const moves = [
      box.animate({ clipPath: ['inset(0px 0px 0px 0px)', `inset(${f.top}px ${W - f.right}px ${H - f.bottom}px ${f.left}px)`] }, time),
      copy.animate({ transform: [`translate(${from.x}px, ${from.y}px) scale(1)`, `translate(${to.x}px, ${to.y}px) scale(${to.width / from.width})`] }, time),
      box.animate([], { duration: 2050 }), // the text starts just before the photo lands
    ];
    moves[2].finished.then(reveal);
    // anyone in a hurry can scroll, tap or press a key to speed it up
    const hurry = () => moves.forEach((m) => { m.playbackRate = 3.5; });
    const finish = () => moves.forEach((m) => m.finish());
    const early = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    early.forEach((e) => addEventListener(e, hurry, { passive: true }));
    addEventListener('resize', finish);
    await Promise.all(moves.map((m) => m.finished));
    early.forEach((e) => removeEventListener(e, hurry));
    removeEventListener('resize', finish);
    requestAnimationFrame(() => box.remove());
  };
  if (root.classList.contains('intro')) open().catch(() => $('.opening')?.remove()).finally(reveal);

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
