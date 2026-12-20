/* Sourcing Mario — interacción de la página (el mapa está en realmap.js) */
{
  const $ = id => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Cuenta atrás: día 1 = 13 dic 2026, vuelo = 3 mar 2027 ---------- */
  const START = new Date(2026, 11, 13);
  const FLIGHT = new Date(2027, 2, 3);
  const TOTAL = 80;
  const DAY = 86400000;
  const MONTHS = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];

  const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const todayIdx = () => Math.round((midnight(new Date()) - START) / DAY) + 1; // 1..80
  const state = i => { const t = todayIdx(); return i < t ? 'p' : i === t ? 't' : ''; };

  function drawDays() {
    const days = Array.from({ length: TOTAL }, (_, k) => {
      const d = new Date(START.getTime() + k * DAY);
      return { i: k + 1, label: `Día ${k + 1} · ${d.getDate()} ${MONTHS[d.getMonth()]}` };
    });
    $('cal').innerHTML = days.map(d => `<span class="${state(d.i)}" title="${d.label}">${d.i}</span>`).join('');
  }
  drawDays();

  const pad = n => String(n).padStart(2, '0');
  function tick() {
    let ms = Math.max(0, FLIGHT - new Date());
    const d = Math.floor(ms / DAY); ms -= d * DAY;
    const h = Math.floor(ms / 3600000); ms -= h * 3600000;
    const m = Math.floor(ms / 60000); ms -= m * 60000;
    $('kD').textContent = d; $('kH').textContent = pad(h);
    $('kM').textContent = pad(m); $('kS').textContent = pad(Math.floor(ms / 1000));
  }
  tick(); setInterval(tick, 1000);
  setInterval(drawDays, 60000);

  /* ---------- Tarjetas con inclinación 3D al pasar el ratón ---------- */
  if (!reduce && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.tilt').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.transform = `rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 10}deg) translateZ(0)`;
        card.style.setProperty('--mx', x * 100 + '%');
        card.style.setProperty('--my', y * 100 + '%');
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  /* ---------- Barra superior, barco del proceso y botón flotante ---------- */
  const nav = $('top'), route = $('route'), fill = $('railFill'), ship = $('ship');
  const steps = [...route.querySelectorAll('.steps li')];
  const hero = document.querySelector('.hero'), contact = $('contacto'), wa = $('waFloat');
  function onScroll() {
    nav.classList.toggle('solid', scrollY > 30);
    const r = route.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.3)));
    fill.style.width = p * 100 + '%';
    fill.style.setProperty('--h', p * 100 + '%');
    ship.style.left = p * 100 + '%';
    steps.forEach((li, i) => li.classList.toggle('on', p >= i / steps.length + 0.02));
    const pastHero = hero.getBoundingClientRect().bottom < 0;
    const atContact = contact.getBoundingClientRect().top < vh * 0.85;
    wa.classList.toggle('show', pastHero && !atContact);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Ficha de contacto: prepara el mensaje de WhatsApp ---------- */
  const PHONE = '34611464499';
  const fields = ['fName', 'fCompany', 'fProduct', 'fQty', 'fMsg'];
  function buildWa() {
    const [name, company, product, qty, msg] = fields.map(id => $(id).value.trim());
    const lines = ['Hola Mario, vengo de tu web.'];
    if (name) lines.push(`Soy ${name}${company ? ` (${company})` : ''}.`);
    if (product) lines.push(`Quiero importar: ${product}.`);
    if (qty) lines.push(`Cantidad aproximada: ${qty}.`);
    if (msg) lines.push(msg);
    $('waSend').href = `https://wa.me/${PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
  }
  $('ficha').addEventListener('input', buildWa);
  buildWa();
}
