(() => {
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Portada: la celda se escribe una vez al cargar ---------- */
  const celda = document.getElementById('tecleo');
  if (celda && !reducido) {
    const original = celda.innerHTML;
    const texto = celda.textContent;
    const inicio = texto.indexOf(']:') + 3; // "In [1]: " aparece ya escrito
    let i = inicio;
    const cursor = '<span class="cursor"></span>';
    const pinta = () => {
      celda.textContent = texto.slice(0, i);
      celda.insertAdjacentHTML('beforeend', cursor);
    };
    pinta();
    const paso = () => {
      i += 1;
      if (i > texto.length) { celda.innerHTML = original; return; }
      pinta();
      setTimeout(paso, 38 + Math.random() * 40);
    };
    setTimeout(paso, 450);
  }

  /* ---------- Trayectoria: CV infográfico ---------- */
  const grafico = document.getElementById('grafico');
  const lista = document.getElementById('hitos');
  const detalle = document.getElementById('detalle');
  const filtros = document.querySelector('.filtros');
  if (!grafico || !lista) return;

  const mes = (s) => { const [a, m] = s.split('-').map(Number); return a * 12 + (m - 1); };
  const ahora = new Date();
  const hoy = ahora.getFullYear() * 12 + ahora.getMonth() + ahora.getDate() / 31;

  const items = [...lista.children].map((li) => ({
    id: li.dataset.id,
    carril: li.dataset.carril,
    inicio: mes(li.dataset.inicio),
    fin: li.dataset.fin ? mes(li.dataset.fin) + 1 : null,
    punto: li.hasAttribute('data-punto'),
    corto: li.dataset.corto || '',
    tec: li.dataset.tec ? li.dataset.tec.split(',') : [],
    org: li.dataset.org,
    titulo: li.querySelector('strong').textContent,
    fechas: li.querySelector('.fechas').textContent,
    desc: li.querySelector('.desc').textContent,
  }));

  // Escala: desde septiembre de 2024 hasta un poco después de hoy
  const desde = mes('2024-09');
  const hasta = Math.max(Math.ceil(hoy) + 3, mes('2027-03'));
  const pos = (m) => ((m - desde) / (hasta - desde)) * 100;

  const interior = document.createElement('div');
  interior.className = 'grafico-interior';

  const eje = document.createElement('div');
  eje.className = 'eje';
  eje.setAttribute('aria-hidden', 'true');
  for (let a = 2025; a * 12 <= hasta; a += 1) {
    const s = document.createElement('span');
    s.textContent = a;
    s.style.left = pos(a * 12) + '%';
    eje.appendChild(s);
  }
  interior.appendChild(eje);

  const botones = new Map();
  const carriles = [...new Set(items.map((x) => x.carril))];
  carriles.forEach((nombre) => {
    const fila = document.createElement('div');
    fila.className = 'carril';
    fila.innerHTML = `<div class="carril-nombre">${nombre}</div><div class="pista"></div>`;
    const pista = fila.querySelector('.pista');
    items.filter((x) => x.carril === nombre).forEach((x) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hito' + (x.punto ? ' punto' : '') + (!x.fin && !x.punto ? ' abierto' : '');
      b.style.left = pos(x.inicio) + '%';
      if (!x.punto) {
        const fin = x.fin ?? hoy;
        b.style.width = (pos(fin) - pos(x.inicio)) + '%';
        b.textContent = x.titulo;
      }
      b.setAttribute('aria-label', `${x.titulo}, ${x.fechas}`);
      b.addEventListener('click', () => muestra(x.id, true));
      pista.appendChild(b);
      // Barras cortas (etapas recientes): el nombre va a su izquierda
      if (!x.punto && pos(x.fin ?? hoy) - pos(x.inicio) < 14) {
        b.classList.add('estrecho');
        const e = document.createElement('span');
        e.className = 'etiqueta-barra';
        e.style.left = pos(x.inicio) + '%';
        e.textContent = x.titulo;
        e.setAttribute('aria-hidden', 'true');
        e.dataset.para = x.id;
        pista.appendChild(e);
      }
      if (x.punto) {
        const e = document.createElement('span');
        e.className = 'etiqueta-punto' + (pista.querySelectorAll('.etiqueta-punto').length % 2 ? ' arriba' : '');
        e.style.left = pos(x.inicio) + '%';
        e.textContent = x.corto;
        e.setAttribute('aria-hidden', 'true');
        pista.appendChild(e);
      }
      botones.set(x.id, b);
    });
    interior.appendChild(fila);
  });

  // Marcador de hoy, alineado con las pistas
  const marca = document.createElement('div');
  marca.className = 'hoy';
  marca.setAttribute('aria-hidden', 'true');
  marca.innerHTML = `<span>${grafico.dataset.hoyTexto}</span>`;
  interior.appendChild(marca);
  const colocaHoy = () => {
    const pista = interior.querySelector('.pista');
    const x = pista.offsetLeft + (pista.offsetWidth * pos(hoy)) / 100;
    marca.style.left = x + 'px';
  };
  grafico.appendChild(interior);
  colocaHoy();
  // En pantallas estrechas, empezar mostrando lo más reciente
  grafico.scrollLeft = grafico.scrollWidth;
  window.addEventListener('resize', colocaHoy);

  function muestra(id, foco) {
    const x = items.find((y) => y.id === id);
    botones.forEach((b, k) => b.setAttribute('aria-current', String(k === id)));
    const tec = x.tec.length ? `<ul class="tec">${x.tec.map((t) => `<li>${t}</li>`).join('')}</ul>` : '';
    detalle.innerHTML = `<h3>${x.titulo}</h3><p class="cuando">${x.org} · ${x.fechas}</p><p>${x.desc}</p>${tec}`;
    if (foco && window.innerWidth < 700) detalle.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'nearest' });
  }
  muestra('gsi', false);

  // Filtros por tecnología, en orden de aparición
  const todas = [...new Set(items.flatMap((x) => x.tec))];
  let activa = null;
  todas.forEach((t) => {
    const f = document.createElement('button');
    f.type = 'button';
    f.className = 'filtro';
    f.textContent = t;
    f.setAttribute('aria-pressed', 'false');
    f.addEventListener('click', () => {
      activa = activa === t ? null : t;
      filtros.querySelectorAll('.filtro').forEach((o) => o.setAttribute('aria-pressed', String(o.textContent === activa)));
      grafico.classList.toggle('filtrando', !!activa);
      items.forEach((x) => {
        const si = !!activa && x.tec.includes(activa);
        botones.get(x.id).classList.toggle('coincide', si);
        const e = grafico.querySelector(`.etiqueta-barra[data-para="${x.id}"]`);
        if (e) e.classList.toggle('coincide', si);
      });
    });
    filtros.appendChild(f);
  });
})();
