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
  const wave = document.querySelector('.wave'), stage = wave.parentNode;
  let queued = false;
  addEventListener('scroll', () => {
    if (queued || scrollY > 1800) return;
    queued = true;
    requestAnimationFrame(() => { stage.style.setProperty('--drift', scrollY * .12 + 'px'); queued = false; });
  }, { passive: true });

  // And the cards travel along it, left to right, over a slow swell. It's one still picture: every card
  // glides to the next card's place, fading into the card that was there, and then it starts over.
  // The path is the one the 3D scene was built with. Without WebGL, the still picture stays.
  const roll = () => {
    const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: false, depth: false });
    if (!gl) return;
    const program = gl.createProgram();
    const add = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, '#version 300 es\n' + code); gl.compileShader(s); gl.attachShader(program, s); };
    add(gl.VERTEX_SHADER, `uniform float t, swell, shift; out vec2 from, to; out float fade;
      // Where the front edge of card i lands in the picture; v runs from its bottom (-1) to its top (1).
      vec2 edge(float i, float v) {
        float u = i / 103., d = u * 2. - 1., b = .12217 * sin(u * 9.), z = v * .87;
        vec3 q = vec3(-.725, .13917 * z, .99027 * z);
        q = vec3(q.x * cos(b) + q.z * sin(b), q.y, q.z * cos(b) - q.x * sin(b));
        q = vec3(q.x * .5 - q.y * .86603, q.x * .86603 + q.y * .5, q.z);
        q += vec3(d * 9.4, 1.1 * cos(d * 3.45575) + 17.9, .85 * sin(d * 3.92699) - .5);
        float far = q.y * .99957 - q.z * .0294;
        return vec2(.5 + 1.38889 * q.x / far, .5 - 3.30688 * (q.y * .0294 + q.z * .99957) / far);
      }
      void main() {
        int cell = gl_VertexID / 6, k = gl_VertexID % 6;
        vec2 c = vec2(cell % 216, cell / 216) + vec2(k == 1 || k == 2 || k == 4, k == 2 || k == 4 || k == 5);
        float i = c.x * .5 - 2., v = c.y * .4 - 1.6;
        vec2 p = edge(i, v);
        from = edge(i - shift, v); to = edge(i - shift + 1., v); fade = shift;
        p.y -= swell * (.05 * sin(6.2832 * (p.x * .85 - t / 9.)) + .016 * sin(6.2832 * (p.x * 1.6 - t / 6.5)));
        gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0, 1);
      }`);
    add(gl.FRAGMENT_SHADER, `precision highp float;
      uniform sampler2D picture; in vec2 from, to; in float fade; out vec4 color;
      void main() { color = mix(texture(picture, from), texture(picture, to), fade); }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wave);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const time = gl.getUniformLocation(program, 't'), swell = gl.getUniformLocation(program, 'swell'), shift = gl.getUniformLocation(program, 'shift');

    let t = 0, along = 0, last = 0, frame = 0;
    const draw = now => {
      frame = requestAnimationFrame(draw);
      const passed = Math.min(now - last, 50) / 1000; // No jump after a pause.
      t += passed;
      last = now;
      const width = Math.min(3200, Math.round(wave.offsetWidth * Math.min(devicePixelRatio, 2)));
      if (canvas.width !== width) { canvas.width = width; canvas.height = Math.round(width * .42); gl.viewport(0, 0, canvas.width, canvas.height); }
      const k = Math.min(t / 3, 1), ease = k * k * (3 - 2 * k); // Starts from the still picture.
      along = (along + passed * ease) % 1; // One card a second.
      gl.uniform1f(time, t);
      gl.uniform1f(swell, ease);
      gl.uniform1f(shift, along);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 216 * 8 * 6);
      wave.style.visibility = 'hidden';
    };
    canvas.className = 'wave';
    canvas.setAttribute('aria-hidden', 'true');
    wave.after(canvas);
    const watch = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) frame = requestAnimationFrame(draw); });
    watch.observe(canvas);
    canvas.addEventListener('webglcontextlost', () => { watch.disconnect(); cancelAnimationFrame(frame); canvas.remove(); wave.style.visibility = ''; });
  };
  wave.decode().then(roll).catch(() => {});
})();
