(() => {
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The practice card: swipe or tap, like Focus.
  const tasks = [['Today · 5:00 PM', 'Call Mom'], ['When you leave · Work', 'Buy milk'], ['Tomorrow · 10:00 AM', 'Book the dentist'], ['Friday · 6:00 PM', 'Water the plants']];
  const card = $('card'), said = $('said');
  let at = 0, startX = null, dx = 0, busy = false;
  const place = (x, o = 1) => { card.style.transform = x ? `translateX(${x}px) rotate(${x / 28}deg)` : ''; card.style.opacity = o; };
  const leave = way => {
    if (busy) return;
    busy = true;
    card.classList.add('glide');
    place(still ? 0 : way * 420, 0);
    said.textContent = way < 0 ? 'That’s one done.' : 'Moved. Minns will bring it back.';
    setTimeout(() => {
      at = (at + 1) % tasks.length;
      [$('when').textContent, $('what').textContent] = tasks[at];
      card.classList.remove('glide');
      if (!still) card.style.transform = 'translateY(14px) scale(.96)';
      card.offsetWidth;
      card.classList.add('glide');
      place(0);
      busy = false;
    }, still ? 0 : 360);
  };
  $('done').onclick = () => leave(-1);
  $('later').onclick = () => leave(1);
  card.addEventListener('pointerdown', e => { if (busy || e.target.closest('button')) return; startX = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.classList.remove('glide'); });
  card.addEventListener('pointermove', e => { if (startX === null) return; dx = e.clientX - startX; if (!still) place(dx * .7); });
  const drop = e => { if (startX === null) return; startX = null; if (e.type === 'pointerup' && Math.abs(dx) > 80) return leave(Math.sign(dx)); card.classList.add('glide'); place(0); };
  card.addEventListener('pointerup', drop);
  card.addEventListener('pointercancel', drop);

  if (still) return;

  // Reminders typing themselves, only while that part is on screen.
  const lines = [
    ['Water the plants every Mon, Wed and Fri at 8am', 'Water the plants', 'Mon, Wed and Fri', '8:00 AM'],
    ['Buy milk when I leave work', 'Buy milk', 'When you leave', 'Work'],
    ['Pay rent on the last day of every month at 9am', 'Pay rent', 'Last day of the month', '9:00 AM'],
  ];
  const typed = $('typed'), read = $('read');
  let line = 0, timer = null, seen = false;
  const wait = (f, ms) => { timer = setTimeout(f, ms); };
  const type = n => {
    const words = lines[line][0];
    typed.textContent = words.slice(0, n);
    if (n < words.length) return wait(() => type(n + 1), 42);
    wait(() => {
      read.replaceChildren(...lines[line].slice(1).map((t, i) => Object.assign(document.createElement(i ? 'span' : 'b'), { textContent: t })));
      read.classList.remove('wait');
      wait(next, 3200);
    }, 300);
  };
  const next = () => { line = (line + 1) % lines.length; read.classList.add('wait'); wait(() => type(0), 350); };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === seen) return;
    seen = e.isIntersecting;
    clearTimeout(timer);
    if (seen) wait(next, 2200);
    else { typed.textContent = lines[line][0]; read.classList.remove('wait'); }
  }, { threshold: .2 }).observe(document.querySelector('.say'));

  // The wave drifts a little slower than the page.
  const wave = document.querySelector('.wave');
  let queued = false;
  addEventListener('scroll', () => {
    if (queued || scrollY > 1800) return;
    queued = true;
    requestAnimationFrame(() => { wave.style.setProperty('--drift', scrollY * .12 + 'px'); queued = false; });
  }, { passive: true });
})();
