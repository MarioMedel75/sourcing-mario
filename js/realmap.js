/* Mapa real de China (OpenStreetMap) con MapLibre.
   Eliges un tipo de producto y la cámara vuela hasta la zona de fábricas,
   con sus calles reales y, donde hay datos, edificios en 3D.
   Los datos van empaquetados en data/map/*.txt (ver map-src/build_map_data.py). */
(() => {
  const PHONE = '34611464499';
  const HUBS = [
    { id: 'shenzhen', chip: 'Electrónica', what: 'electrónica', name: 'Electrónica y gadgets', city: 'Shenzhen', zone: 'Huaqiangbei',
      lon: 114.0855, lat: 22.5455, zoom: 15.6, bearing: -28,
      note: 'Shenzhen es el gran centro de la electrónica. En Huaqiangbei están los mercados de componentes, móviles y gadgets.' },
    { id: 'yiwu', chip: 'Regalos y bazar', what: 'regalos y artículos de bazar', name: 'Regalos y pequeños artículos', city: 'Yiwu', zone: 'Mercado de Yiwu',
      lon: 120.1035, lat: 29.333, zoom: 15.2, bearing: 20,
      note: 'Yiwu tiene uno de los mayores mercados mayoristas del mundo: bisutería, decoración, papelería y regalos.' },
    { id: 'guangzhou', chip: 'Ropa', what: 'ropa', name: 'Ropa y textil', city: 'Guangzhou', zone: 'Mercados de ropa',
      lon: 113.258, lat: 23.148, zoom: 15.4, bearing: -15,
      note: 'Junto a la estación de Guangzhou se concentran los mercados mayoristas de ropa, tejidos y complementos.' },
    { id: 'lecong', chip: 'Muebles', what: 'muebles', name: 'Muebles', city: 'Foshan', zone: 'Lecong',
      lon: 113.088, lat: 22.952, zoom: 15, bearing: 12,
      note: 'Lecong, en Foshan, es la referencia en muebles: hogar, oficina, exterior y hostelería.' },
    { id: 'chenghai', chip: 'Juguetes', what: 'juguetes', name: 'Juguetes', city: 'Shantou', zone: 'Chenghai',
      lon: 116.753, lat: 23.469, zoom: 15, bearing: -20,
      note: 'Shantou, sobre todo el distrito de Chenghai, es conocida como la capital del juguete en China.' },
    { id: 'chendai', chip: 'Calzado', what: 'calzado', name: 'Calzado', city: 'Jinjiang', zone: 'Chendai',
      lon: 118.592, lat: 24.822, zoom: 15, bearing: 25,
      note: 'Jinjiang, y en especial Chendai, es uno de los grandes polos del calzado deportivo y de moda.' },
    { id: 'guzhen', chip: 'Iluminación', what: 'iluminación', name: 'Iluminación', city: 'Zhongshan', zone: 'Guzhen',
      lon: 113.19, lat: 22.61, zoom: 15, bearing: -10,
      note: 'Zhongshan, con la zona de Guzhen, es la capital de la iluminación: lámparas, LED y luminarias.' },
    { id: 'yongkang', chip: 'Herramientas', what: 'herramientas', name: 'Herramientas y ferretería', city: 'Yongkang', zone: 'Yongkang',
      lon: 120.045, lat: 28.892, zoom: 15, bearing: 18,
      note: 'Yongkang concentra fábricas de herramientas, ferretería y artículos metálicos.' },
    { id: 'cixi', chip: 'Electrodomésticos', what: 'pequeños electrodomésticos', name: 'Pequeño electrodoméstico', city: 'Ningbo', zone: 'Cixi',
      lon: 121.265, lat: 30.172, zoom: 15, bearing: -22,
      note: 'Ningbo y Cixi fabrican pequeños electrodomésticos, y Ningbo tiene uno de los mayores puertos del mundo.' },
    { id: 'jingdezhen', chip: 'Cerámica', what: 'cerámica y vajilla', name: 'Cerámica y porcelana', city: 'Jingdezhen', zone: 'Jingdezhen',
      lon: 117.208, lat: 29.29, zoom: 15, bearing: 15,
      note: 'Jingdezhen es la ciudad histórica de la porcelana china: vajilla, jarrones y decoración.' },
  ];
  const CHINA_BOUNDS = [[73.5, 18], [134.8, 53.6]];

  const $ = (id) => document.getElementById(id);
  const box = $('map'), msg = $('mapMsg'), wrap = box && box.closest('.map-wrap');
  const chips = $('cities'), back = $('mapBack'), hud = $('mapHud'), status = $('mapStatus');
  if (!box || !chips) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = navigator.connection || {};
  const slowNet = conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');
  const light = slowNet || (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    ((navigator.hardwareConcurrency || 8) <= 4 && /Android/i.test(navigator.userAgent));

  let current = 0, map = null, touched = false, inView = true, orbiting = false, flying = false;
  const markers = [];

  /* ---------- Tarjeta y botones ---------- */
  function showCard(i) {
    const h = HUBS[i];
    $('cityName').textContent = `${h.name} · ${h.city}`;
    $('cityNote').textContent = h.note;
    const cta = $('hubCta');
    cta.textContent = `Quiero importar ${h.what} →`;
    cta.href = `https://wa.me/${PHONE}?text=${encodeURIComponent(`Hola Mario, vengo de tu web. Quiero importar ${h.what}.`)}`;
    chips.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    markers.forEach((m, j) => m.el.classList.toggle('on', j === i));
  }
  HUBS.forEach((h, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = h.chip;
    b.setAttribute('aria-pressed', String(i === 0));
    b.addEventListener('click', () => { touched = true; select(i); });
    chips.appendChild(b);
  });

  function fail(text) {
    if (msg) { msg.textContent = text; msg.hidden = false; }
    wrap && wrap.classList.add('nomap');
  }

  /* ---------- Datos empaquetados ---------- */
  const store = new Map();
  const bundles = new Map();
  const loaded = new Set();
  // Lee la respuesta mostrando el progreso (bytes recibidos).
  async function readAll(res, onProgress) {
    if (!res.body || !onProgress) return res.arrayBuffer();
    const total = Number(res.headers.get('Content-Length')) || 0;
    const reader = res.body.getReader();
    const parts = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.length;
      onProgress(total && got <= total ? `${Math.round((got / total) * 100)} %` : `${Math.round(got / 1024)} KB`);
    }
    const out = new Uint8Array(got);
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out.buffer;
  }
  function fromBase64(text) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
    const s = atob(text);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function loadBundle(name, onProgress) {
    if (bundles.has(name)) return bundles.get(name);
    const p = (async () => {
      const res = await fetch(`data/map/${name}.txt`);
      if (!res.ok) throw new Error(`No se pudo cargar ${name}`);
      let u8 = fromBase64(new TextDecoder().decode(await readAll(res, onProgress)).trim());
      let buf = u8.buffer;
      if (u8[0] === 0x1f && u8[1] === 0x8b) {
        const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
        buf = await new Response(s).arrayBuffer();
        u8 = new Uint8Array(buf);
      }
      const n = new DataView(buf).getUint32(0, true);
      const index = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n)));
      const base = 4 + n;
      for (const k in index) {
        const [o, l] = index[k];
        store.set(/^(font|geo)\//.test(k) ? k : 't/' + k, u8.subarray(base + o, base + o + l));
      }
      loaded.add(name);
    })();
    p.catch(() => bundles.delete(name));
    bundles.set(name, p);
    return p;
  }

  /* ---------- Estilo nocturno (negro y rojo) ---------- */
  const NAME = ['coalesce', ['get', 'name:es'], ['get', 'name:en'], ['get', 'name:latin']];
  const cls = (...c) => ['in', ['get', 'class'], ['literal', c]];
  const roadW = (stops) => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops];
  function chinaGeo() {
    const rings = window.CHINA_SHAPE || [];
    return { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: rings.map((r) => [r]) } };
  }
  function overviewGeo() {
    const empty = { type: 'FeatureCollection', features: [] };
    const b = store.get('geo/overview');
    if (!b) return { hw: empty, lights: empty };
    const d = JSON.parse(new TextDecoder().decode(b));
    const lines = d.roads.map((r) => { const l = []; for (let k = 0; k < r.length; k += 2) l.push([r[k], r[k + 1]]); return l; });
    return {
      hw: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: lines } },
      lights: { type: 'FeatureCollection', features: d.cities.map(([lon, lat, r]) => (
        { type: 'Feature', properties: { r: Math.min(10, r || 10) }, geometry: { type: 'Point', coordinates: [lon, lat] } })) },
    };
  }
  function style() {
    const overview = overviewGeo();
    const layers = [
      { id: 'bg', type: 'background', paint: { 'background-color': ['interpolate', ['linear'], ['zoom'], 5, '#060505', 7, '#100c0b'] } },
      { id: 'china', type: 'fill', source: 'china', maxzoom: 8,
        paint: { 'fill-color': '#15100e', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 5, 1, 7, 0] } },
      { id: 'landuse-res', type: 'fill', source: 'omt', 'source-layer': 'landuse', minzoom: 9,
        filter: cls('residential', 'suburb', 'neighbourhood'),
        paint: { 'fill-color': '#18120f', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0, 11, 1] } },
      { id: 'landuse-ind', type: 'fill', source: 'omt', 'source-layer': 'landuse', minzoom: 8,
        filter: cls('industrial', 'commercial', 'retail'),
        paint: { 'fill-color': '#3b130c', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0, 10, 0.9] } },
      { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water',
        paint: { 'fill-color': '#05101a' } },
      { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 8,
        paint: { 'line-color': '#0a1a2a', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 15, 3] } },
      { id: 'border', type: 'line', source: 'omt', 'source-layer': 'boundary',
        filter: ['all', ['<=', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        paint: { 'line-color': '#4a332c', 'line-width': 0.8, 'line-dasharray': [3, 2] } },
      { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 10, filter: cls('rail'),
        paint: { 'line-color': '#3f302b', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.5, 16, 2], 'line-dasharray': [3, 3] } },
      { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12.5,
        filter: cls('minor', 'service'), layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#3a2520', 'line-width': roadW([13, 0.5, 15, 2, 18, 10]) } },
      { id: 'road-sec', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 8,
        filter: cls('secondary', 'tertiary'), layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#7c2d1d', 'line-width': roadW([8, 0.3, 12, 1, 15, 3.5, 18, 16]) } },
      { id: 'road-glow', type: 'line', source: 'omt', 'source-layer': 'transportation',
        filter: cls('motorway', 'trunk', 'primary'), layout: { 'line-join': 'round' },
        paint: { 'line-color': '#ff3d1f', 'line-opacity': 0.28,
          'line-width': roadW([3, 2.5, 9, 5, 14, 16, 18, 60]), 'line-blur': roadW([3, 2, 9, 4, 14, 12, 18, 40]) } },
      { id: 'road-primary', type: 'line', source: 'omt', 'source-layer': 'transportation',
        filter: cls('primary'), layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#d4462b', 'line-width': roadW([5, 0.3, 10, 0.9, 14, 3, 18, 16]) } },
      { id: 'road-motorway', type: 'line', source: 'omt', 'source-layer': 'transportation',
        filter: cls('motorway', 'trunk'), layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ff7350', 'line-width': roadW([3, 0.6, 6, 0.9, 10, 1.4, 14, 4, 18, 20]),
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.7, 6, 1] } },
      { id: 'hw-glow', type: 'line', source: 'hw', maxzoom: 10, layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#ff3d1f', 'line-blur': 3,
          'line-width': ['interpolate', ['linear'], ['zoom'], 3, 2.5, 7, 7],
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.22, 8, 0.2, 9.5, 0] } },
      { id: 'hw-line', type: 'line', source: 'hw', maxzoom: 10, layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#ff8a5c',
          'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.5, 7, 1.4],
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.6, 8, 0.8, 9.5, 0] } },
      { id: 'city-glow', type: 'circle', source: 'lights', maxzoom: 10,
        paint: { 'circle-color': '#ff6a3a', 'circle-blur': 1,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, ['-', 13, ['get', 'r']], 8, ['*', 3, ['-', 13, ['get', 'r']]]],
          'circle-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.45, 8, 0.25, 9.5, 0] } },
      { id: 'city-dot', type: 'circle', source: 'lights', maxzoom: 10,
        paint: { 'circle-color': '#ffe2cf', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 1.1, 8, 2.4],
          'circle-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.85, 8, 0.6, 9.5, 0] } },
      { id: 'china-glow', type: 'line', source: 'china', maxzoom: 8,
        paint: { 'line-color': '#ff3d1f', 'line-width': 9, 'line-blur': 7,
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0.55, 7, 0] } },
      { id: 'china-line', type: 'line', source: 'china', maxzoom: 8,
        paint: { 'line-color': '#ffc2a8', 'line-width': 1.4, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0.95, 7, 0] } },
      { id: 'zone-fill', type: 'fill', source: 'zone',
        paint: { 'fill-color': '#ff3d1f', 'fill-opacity': 0.1 } },
      { id: 'zone-glow', type: 'line', source: 'zone',
        paint: { 'line-color': '#ff3d1f', 'line-width': 10, 'line-blur': 8, 'line-opacity': 0.6 } },
      { id: 'zone-line', type: 'line', source: 'zone',
        paint: { 'line-color': '#ff8a6a', 'line-width': 1.5, 'line-dasharray': [2, 1.5] } },
    ];
    if (!light) {
      layers.push({ id: 'buildings', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 13,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 8],
            0, '#211816', 30, '#2f201c', 80, '#4a241b', 160, '#7e2a1a', 280, '#c8381f'],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, ['coalesce', ['get', 'render_height'], 8]],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-opacity': 0.95,
          'fill-extrusion-vertical-gradient': true,
        } });
    } else {
      layers.push({ id: 'buildings', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13,
        paint: { 'fill-color': '#3a221c' } });
    }
    layers.push(
      { id: 'road-names', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14,
        filter: ['has', 'name:latin'],
        layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 11,
          'text-max-angle': 30, 'symbol-spacing': 320 },
        paint: { 'text-color': '#a89a8e', 'text-halo-color': '#0b0908', 'text-halo-width': 1.4 } },
      { id: 'place-small', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 12,
        filter: cls('suburb', 'quarter', 'neighbourhood', 'village'),
        layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-letter-spacing': 0.04,
          'text-max-width': 8 },
        paint: { 'text-color': '#b3aa9e', 'text-halo-color': '#0b0908', 'text-halo-width': 1.5 } },
      { id: 'place-city', type: 'symbol', source: 'omt', 'source-layer': 'place',
        filter: cls('city', 'town'),
        layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-letter-spacing': 0.06,
          'text-size': ['interpolate', ['linear'], ['zoom'], 3, 10, 8, 13, 12, 15], 'text-max-width': 8 },
        paint: { 'text-color': '#e9e1d6', 'text-halo-color': '#0b0908', 'text-halo-width': 1.6,
          'text-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.55, 6, 0.9] } },
    );
    return {
      version: 8,
      glyphs: 'sm://font/{fontstack}/{range}',
      sources: {
        omt: { type: 'vector', tiles: ['sm://t/{z}/{x}/{y}'], minzoom: 0, maxzoom: 14,
          attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> · <a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a>' },
        china: { type: 'geojson', data: chinaGeo(), attribution: 'Natural Earth' },
        zone: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
        hw: { type: 'geojson', data: overview.hw },
        lights: { type: 'geojson', data: overview.lights },
      },
      light: { anchor: 'map', color: '#ffe1d0', intensity: 0.4, position: [1.3, 200, 35] },
      layers,
    };
  }

  function circle(lon, lat, meters) {
    const pts = [], R = 6371008.8, n = 64;
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2;
      const dx = (meters * Math.cos(a)) / (R * Math.cos((lat * Math.PI) / 180));
      const dy = (meters * Math.sin(a)) / R;
      pts.push([lon + (dx * 180) / Math.PI, lat + (dy * 180) / Math.PI]);
    }
    return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [pts] } };
  }

  /* ---------- Cámara ---------- */
  function homePadding() {
    const w = box.clientWidth, h = box.clientHeight;
    return { top: h * 0.08, bottom: h * 0.08, left: w * 0.06, right: w * 0.06 };
  }
  function goHome(animate = true) {
    if (!map) return;
    stopOrbit();
    wrap.classList.remove('near');
    back.hidden = true;
    map.getSource('zone')?.setData({ type: 'FeatureCollection', features: [] });
    const cam = map.cameraForBounds(CHINA_BOUNDS, { padding: homePadding() });
    if (!cam) return;
    const opts = { center: cam.center, zoom: cam.zoom, pitch: 0, bearing: 0 };
    animate ? map.flyTo({ ...opts, duration: reduced ? 0 : 2600, curve: 1.3 }) : map.jumpTo(opts);
  }

  let selectToken = 0;
  async function select(i) {
    current = i;
    showCard(i);
    if (!map) return;
    const h = HUBS[i];
    const token = ++selectToken;
    stopOrbit();
    if (!loaded.has(h.id)) setStatus(`Cargando las calles de ${h.zone}…`);
    try {
      await loadBundle(h.id, (p) => token === selectToken && setStatus(`Cargando las calles de ${h.zone}… ${p}`));
    } catch (e) {
      if (token === selectToken) setStatus('No se pudieron cargar las calles. Inténtalo otra vez.');
      return;
    }
    if (token !== selectToken) return;
    setStatus('');
    map.getSource('zone')?.setData(circle(h.lon, h.lat, h.id === 'shenzhen' ? 650 : 900));
    wrap.classList.add('near');
    back.hidden = false;
    flying = true;
    map.flyTo({
      center: [h.lon, h.lat], zoom: light ? h.zoom - 0.6 : h.zoom, pitch: light ? 45 : 62, bearing: h.bearing,
      duration: reduced ? 0 : light ? 3500 : 6500, curve: 1.45, essential: false,
    });
    map.once('moveend', () => {
      if (token !== selectToken) return;
      flying = false;
      if (!reduced && !light) setTimeout(() => token === selectToken && startOrbit(), 600);
    });
  }
  function setStatus(t) {
    if (!status) return;
    status.textContent = t;
    status.hidden = !t;
  }

  /* Giro lento alrededor de la zona */
  let orbitRaf = 0, lastT = 0;
  function startOrbit() {
    if (orbiting || !map) return;
    orbiting = true;
    lastT = performance.now();
    const step = (t) => {
      if (!orbiting) return;
      const dt = Math.min(64, t - lastT);
      lastT = t;
      if (inView && !document.hidden && !map.isMoving()) map.setBearing(map.getBearing() + dt * 0.0035);
      orbitRaf = requestAnimationFrame(step);
    };
    orbitRaf = requestAnimationFrame(step);
  }
  function stopOrbit() {
    orbiting = false;
    cancelAnimationFrame(orbitRaf);
  }

  /* ---------- Arranque ---------- */
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch (e) { return false; }
  }

  function addMarkers() {
    HUBS.forEach((h, i) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'hub' + (i === current ? ' on' : '');
      el.setAttribute('aria-label', `${h.chip}: ${h.zone}, ${h.city}`);
      el.innerHTML = '<i></i><span class="hub-far"></span><span class="hub-near"></span>';
      el.querySelector('.hub-far').textContent = h.city;
      el.querySelector('.hub-near').textContent = h.zone === h.city ? h.city : `${h.zone} · ${h.city}`;
      el.addEventListener('click', (e) => { e.stopPropagation(); touched = true; select(i); });
      const m = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([h.lon, h.lat]).addTo(map);
      markers.push({ el, m });
    });
  }

  function updateHud() {
    if (!hud || !map) return;
    const c = map.getCenter();
    hud.textContent = `${Math.abs(c.lat).toFixed(3)}° ${c.lat >= 0 ? 'N' : 'S'} · ${Math.abs(c.lng).toFixed(3)}° ${c.lng >= 0 ? 'E' : 'O'}`;
  }

  async function init() {
    if (!window.maplibregl) return fail('No se pudo cargar el mapa. Elige un producto y te cuento dónde están las fábricas.');
    if (!hasWebGL() || typeof DecompressionStream === 'undefined') {
      return fail('Tu navegador no puede mostrar el mapa 3D. Elige un producto y te cuento dónde están las fábricas.');
    }
    maplibregl.addProtocol('sm', async (params) => {
      const key = decodeURIComponent(params.url.slice(5));
      const b = store.get(key);
      if (b) return { data: b.slice().buffer };
      if (key.startsWith('font/')) return { data: new ArrayBuffer(0) };
      throw new Error('Fuera de la zona descargada');
    });
    try {
      await loadBundle('china', (p) => { if (msg) msg.textContent = `Cargando el mapa… ${p}`; });
    } catch (e) { return fail('No se pudo cargar el mapa. Elige un producto y te cuento dónde están las fábricas.'); }

    const dpr = window.devicePixelRatio || 1;
    try {
      map = new maplibregl.Map({
        container: box,
        style: style(),
        bounds: CHINA_BOUNDS,
        fitBoundsOptions: { padding: homePadding() },
        minZoom: 2, maxZoom: 17.5, maxPitch: 70,
        maxBounds: [[52, -2], [158, 62]],
        renderWorldCopies: false,
        attributionControl: false,
        cooperativeGestures: true,
        pixelRatio: light ? 1 : Math.min(dpr, 2),
        fadeDuration: 180,
        locale: {
          'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rueda para acercar el mapa',
          'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rueda para acercar el mapa',
          'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
          'NavigationControl.ZoomIn': 'Acercar', 'NavigationControl.ZoomOut': 'Alejar',
          'NavigationControl.ResetBearing': 'Orientar al norte',
          'AttributionControl.ToggleAttribution': 'Créditos del mapa',
          'Map.Title': 'Mapa',
        },
      });
    } catch (e) {
      return fail('Tu navegador no puede mostrar el mapa 3D. Elige un producto y te cuento dónde están las fábricas.');
    }
    // Las teselas fuera de la zona descargada no existen: el mapa usa las de menos detalle.
    map.on('error', () => {});
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    map.on('move', updateHud);
    ['mousedown', 'touchstart', 'wheel'].forEach((ev) => map.getCanvasContainer().addEventListener(ev, () => {
      touched = true;
      if (!flying) stopOrbit();
    }, { passive: true }));

    map.once('load', () => {
      if (msg) msg.hidden = true;
      wrap.classList.add('ready');
      addMarkers();
      updateHud();
      // Demostración: si nadie toca nada, vuela a la primera zona.
      if (!reduced && !slowNet) {
        setTimeout(() => { if (!touched && inView) select(current); }, 1800);
      }
    });

    back?.addEventListener('click', () => { touched = true; selectToken++; goHome(); });
    new ResizeObserver(() => map && map.resize()).observe(box);
    new IntersectionObserver((es) => { inView = es[0].isIntersecting; }).observe(box);
  }

  init();
})();
