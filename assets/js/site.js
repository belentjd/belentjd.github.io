(() => {
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EN = document.documentElement.lang === 'en';
  const raiz = EN ? '../' : '';
  const T = (es, en) => (EN ? en : es);
  if (!reducido) document.documentElement.classList.add('anima');

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* =========================================================
     1. Trayectoria (CV infográfico)
     ========================================================= */
  const grafico = document.getElementById('grafico');
  const lista = document.getElementById('hitos');
  const detalle = document.getElementById('detalle');
  const filtros = document.querySelector('.filtros');
  let filtraTec = () => {};

  if (grafico && lista) {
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
    let orden = 0;
    [...new Set(items.map((x) => x.carril))].forEach((nombre) => {
      const fila = document.createElement('div');
      fila.className = 'carril';
      fila.innerHTML = `<div class="carril-nombre">${esc(nombre)}</div><div class="pista"></div>`;
      const pista = fila.querySelector('.pista');
      items.filter((x) => x.carril === nombre).forEach((x) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'hito' + (x.punto ? ' punto' : '') + (!x.fin && !x.punto ? ' abierto' : '');
        b.style.left = pos(x.inicio) + '%';
        b.style.setProperty('--j', orden++);
        if (!x.punto) {
          b.style.width = (pos(x.fin ?? hoy) - pos(x.inicio)) + '%';
          b.textContent = x.titulo;
        }
        b.setAttribute('aria-label', `${x.titulo}, ${x.fechas}`);
        b.addEventListener('click', () => muestra(x.id, true));
        pista.appendChild(b);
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

    const marca = document.createElement('div');
    marca.className = 'hoy';
    marca.setAttribute('aria-hidden', 'true');
    marca.innerHTML = `<span>${esc(grafico.dataset.hoyTexto)}</span>`;
    interior.appendChild(marca);
    const colocaHoy = () => {
      const pista = interior.querySelector('.pista');
      marca.style.left = pista.offsetLeft + (pista.offsetWidth * pos(hoy)) / 100 + 'px';
    };
    grafico.appendChild(interior);
    colocaHoy();
    grafico.scrollLeft = grafico.scrollWidth;
    window.addEventListener('resize', colocaHoy);

    function muestra(id, foco) {
      const x = items.find((y) => y.id === id);
      botones.forEach((b, k) => b.setAttribute('aria-current', String(k === id)));
      const tec = x.tec.length ? `<ul class="tec">${x.tec.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
      detalle.innerHTML = `<h3>${esc(x.titulo)}</h3><p class="cuando">${esc(x.org)} · ${esc(x.fechas)}</p><p>${esc(x.desc)}</p>${tec}`;
      if (foco && window.innerWidth < 700) detalle.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'nearest' });
    }
    muestra('gsi', false);

    let activa = null;
    filtraTec = (t, forzar) => {
      activa = activa === t && !forzar ? null : t;
      filtros.querySelectorAll('.filtro').forEach((o) => o.setAttribute('aria-pressed', String(o.textContent === activa)));
      grafico.classList.toggle('filtrando', !!activa);
      items.forEach((x) => {
        const si = !!activa && x.tec.includes(activa);
        botones.get(x.id).classList.toggle('coincide', si);
        const e = grafico.querySelector(`.etiqueta-barra[data-para="${x.id}"]`);
        if (e) e.classList.toggle('coincide', si);
      });
    };
    [...new Set(items.flatMap((x) => x.tec))].forEach((t) => {
      const f = document.createElement('button');
      f.type = 'button';
      f.className = 'filtro';
      f.textContent = t;
      f.setAttribute('aria-pressed', 'false');
      f.addEventListener('click', () => filtraTec(t));
      filtros.appendChild(f);
    });
  }

  /* =========================================================
     2. Las secciones se «ejecutan» al llegar a ellas
     ========================================================= */
  const secciones = [...document.querySelectorAll('.seccion')];
  const kernel = document.createElement('div');
  kernel.className = 'kernel';
  kernel.setAttribute('aria-hidden', 'true');
  kernel.innerHTML = '<span class="estado"></span><span>Python 3</span><span class="celda-actual">In [1]</span>';
  document.body.appendChild(kernel);
  const celdaActual = kernel.querySelector('.celda-actual');
  let ocupadas = 0;
  const ocupado = (si) => {
    ocupadas += si ? 1 : -1;
    kernel.classList.toggle('ocupado', ocupadas > 0);
  };

  secciones.forEach((sec) => {
    sec.querySelectorAll(':scope > .envoltorio > :not(.entrada)').forEach((h, i) => h.style.setProperty('--i', i));
    sec.querySelectorAll('.serie tbody tr').forEach((tr, k) => tr.style.setProperty('--k', k));
    const p = sec.querySelector('.entrada .prompt');
    if (p) p.dataset.num = p.textContent.replace(':', '');
  });

  const ejecuta = (sec) => {
    if (sec.dataset.hecho) return;
    sec.dataset.hecho = '1';
    const prompt = sec.querySelector('.entrada .prompt');
    const instr = sec.querySelector('.entrada .instr');
    if (reducido || !prompt || !instr) { sec.classList.add('ejecutada'); return; }
    const num = prompt.textContent;
    const texto = instr.textContent;
    prompt.textContent = 'In [*]:';
    instr.textContent = '';
    sec.classList.add('corriendo');
    ocupado(true);
    let i = 0;
    const paso = () => {
      i += 1;
      instr.textContent = texto.slice(0, i);
      if (i < texto.length) { setTimeout(paso, 22); return; }
      setTimeout(() => {
        prompt.textContent = num;
        sec.classList.remove('corriendo');
        sec.classList.add('ejecutada');
        ocupado(false);
      }, 260);
    };
    setTimeout(paso, 120);
  };

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { ejecuta(e.target); obs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    secciones.forEach((s) => obs.observe(s));

    const vigia = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        const p = e.target.querySelector('.entrada .prompt');
        celdaActual.textContent = p ? p.dataset.num : 'In [1]';
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secciones.forEach((s) => vigia.observe(s));
    const portada = document.querySelector('.portada');
    if (portada) {
      new IntersectionObserver(([e]) => { if (e.isIntersecting) celdaActual.textContent = 'In [1]'; }, { rootMargin: '-45% 0px -50% 0px' }).observe(portada);
    }
  } else {
    secciones.forEach((s) => s.classList.add('ejecutada'));
  }

  // Brillo que sigue al ratón en las secciones oscuras
  document.querySelectorAll('.seccion.oscura').forEach((sec) => {
    sec.addEventListener('pointermove', (ev) => {
      const r = sec.getBoundingClientRect();
      sec.style.setProperty('--mx', ev.clientX - r.left + 'px');
      sec.style.setProperty('--my', ev.clientY - r.top + 'px');
    });
  });

  /* =========================================================
     3. Consola de la portada
     ========================================================= */
  const cuerpo = document.getElementById('consola-cuerpo');
  const tecleo = document.getElementById('tecleo');
  const form = document.getElementById('consola-form');
  const input = document.getElementById('consola-input');
  const sugerencias = document.getElementById('sugerencias');
  const consola = document.getElementById('consola');

  const verSeccion = T('ver sección', 'see section');
  const ir = (id) => `  <a href="#${id}">${verSeccion}</a>`;
  const tabla = (filas) => {
    const ancho = Math.max(...filas.map((f) => f[0].length));
    return '\n' + filas.map(([k, v]) => `${k.padEnd(ancho + 2)}${v}`).join('\n');
  };
  const contacto = 'email     <a href="mailto:belentejido7@gmail.com">belentejido7@gmail.com</a>\n'
    + 'linkedin  <a href="https://www.linkedin.com/in/bel%C3%A9n-tejido-palacios-5b34083b4/" rel="noopener">Belén Tejido Palacios</a>\n'
    + 'github    <a href="https://github.com/belentjd" rel="noopener">belentjd</a>';

  const comandos = EN ? {
    'help(belen)': () => '\nTry:\n  belen.head()\n  belen["about_me"]\n  belen["skills"]\n  belen.projects\n  belen["ballet"]   belen["scouts"]   belen["iaeste"]   belen["travel"]\n  belen.contact()\n  belen.cv()',
    'belen.head()': () => tabla([['name', 'Belén Tejido Palacios'], ['studies', 'Data Engineering, ETSIT-UPM'], ['researches', 'NARRATIA, at the GSI'], ['builds', 'RADIANT (Saturno Labs)'], ['from', 'Gijón, living in Madrid'], ['looking_for', 'a job and collaborations']]),
    'belen["about_me"]': () => '"I work with data about people so that it ends up serving those people."' + ir('sobre-mi'),
    'belen["skills"]': () => "['Python', 'SQL', 'SPARQL', 'RDF', 'pandas', 'scikit-learn', 'Docker', 'Git', 'AWS']" + ir('trayectoria'),
    'belen.projects': () => tabla([['NARRATIA', 'user profiling, European project'], ['RADIANT', 'rules and ML for atopic dermatitis']]) + '\n' + ir('proyectos').trim(),
    'belen["ballet"]': () => 'True  # these days I do ballet',
    'belen["scouts"]': () => 'True  # I was a scout',
    'belen["travel"]': () => 'True  # this summer I’d like an internship abroad',
    'belen["iaeste"]': () => '"Active member: I find paid internships for international students."',
    'belen.contact()': () => '\n' + contacto,
    'belen.cv()': () => `<a href="${raiz}assets/cv/CV-Belen-Tejido-Palacios.pdf" download>CV-Belen-Tejido-Palacios.pdf</a> (Spanish)`,
  } : {
    'help(belen)': () => '\nPrueba con:\n  belen.head()\n  belen["sobre_mi"]\n  belen["habilidades"]\n  belen.proyectos\n  belen["ballet"]   belen["scouts"]   belen["iaeste"]   belen["viajar"]\n  belen.contacto()\n  belen.cv()',
    'belen.head()': () => tabla([['nombre', 'Belén Tejido Palacios'], ['estudia', 'Ingeniería y Sistemas de Datos, ETSIT-UPM'], ['investiga', 'NARRATIA, en el GSI'], ['desarrolla', 'RADIANT (Saturno Labs)'], ['origen', 'Gijón, vive en Madrid'], ['busca', 'empleo y colaboraciones']]),
    'belen["sobre_mi"]': () => '"Trabajo con datos sobre personas para que acaben sirviendo a esas personas."' + ir('sobre-mi'),
    'belen["habilidades"]': () => "['Python', 'SQL', 'SPARQL', 'RDF', 'pandas', 'scikit-learn', 'Docker', 'Git', 'AWS']" + ir('trayectoria'),
    'belen.proyectos': () => tabla([['NARRATIA', 'perfilado de usuarios, proyecto europeo'], ['RADIANT', 'reglas y ML para la dermatitis atópica']]) + '\n' + ir('proyectos').trim(),
    'belen["ballet"]': () => 'True  # ahora hago ballet',
    'belen["scouts"]': () => 'True  # fui scout',
    'belen["viajar"]': () => 'True  # este verano me gustaría hacer prácticas fuera',
    'belen["iaeste"]': () => '"Miembro activo: consigo prácticas remuneradas para estudiantes internacionales."',
    'belen.contacto()': () => '\n' + contacto,
    'belen.cv()': () => `<a href="${raiz}assets/cv/CV-Belen-Tejido-Palacios.pdf" download>CV-Belen-Tejido-Palacios.pdf</a>`,
  };
  const sugeridos = EN
    ? ['belen.head()', 'belen["skills"]', 'belen["ballet"]', 'belen.contact()', 'help(belen)']
    : ['belen.head()', 'belen["habilidades"]', 'belen["ballet"]', 'belen.contacto()', 'help(belen)'];
  const normaliza = (s) => s.trim().replace(/'/g, '"').replace(/\s+/g, '').replace(/^help\(\)$/, 'help(belen)').toLowerCase();
  const claves = Object.keys(comandos);

  let n = 2;
  const ejecutaComando = (texto) => {
    const limpio = texto.trim();
    if (!limpio) return;
    const clave = claves.find((k) => normaliza(k) === normaliza(limpio));
    let salida;
    if (clave) {
      salida = `<span class="out"><span class="o">Out[${n}]:</span> ${comandos[clave]()}</span>`;
    } else {
      const m = limpio.match(/\[["'](.+?)["']\]/);
      const err = m ? `KeyError: '${esc(m[1])}'` : `NameError: ${esc(limpio)}`;
      salida = `<span class="err">${err}</span>\n<span class="out">${T('Escribe help(belen) para ver qué puedes preguntar.', 'Type help(belen) to see what you can ask.')}</span>`;
    }
    const pre = document.createElement('pre');
    pre.innerHTML = `<span class="p">In [${n}]:</span> ${esc(limpio)}\n${salida}`;
    cuerpo.appendChild(pre);
    while (cuerpo.children.length > 4) cuerpo.removeChild(cuerpo.children[0]);
    cuerpo.scrollTop = cuerpo.scrollHeight;
    n += 1;
  };

  const activaConsola = () => {
    if (!consola) return;
    consola.hidden = false;
    consola.classList.add('aparece');
    sugeridos.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = c;
      b.addEventListener('click', () => ejecutaComando(c));
      sugerencias.appendChild(b);
    });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      ejecutaComando(input.value);
      input.value = '';
    });
  };

  // La primera celda se escribe sola y después la consola queda abierta
  if (tecleo && !reducido) {
    const original = tecleo.innerHTML;
    const texto = tecleo.textContent;
    let i = texto.indexOf(']:') + 3;
    const pinta = () => {
      tecleo.textContent = texto.slice(0, i);
      tecleo.insertAdjacentHTML('beforeend', '<span class="cursor"></span>');
    };
    pinta();
    const paso = () => {
      i += 1;
      if (i > texto.length) { tecleo.innerHTML = original; activaConsola(); return; }
      pinta();
      setTimeout(paso, 38 + Math.random() * 40);
    };
    setTimeout(paso, 450);
  } else {
    activaConsola();
  }

  /* =========================================================
     3a. Fotos de «Fuera del trabajo»
     ========================================================= */
  document.querySelectorAll('.extras').forEach((extras) => {
    const visor = extras.querySelector('.visor');
    const fotos = [...visor.querySelectorAll('img[data-para]')];
    if (!fotos.length) return;
    extras.classList.add('con-fotos');
    const pieFoto = document.createElement('span');
    pieFoto.className = 'pie-foto';
    pieFoto.setAttribute('aria-hidden', 'true');
    visor.appendChild(pieFoto);
    const giros = [-5, 4, -2, 6, -4, 3];
    fotos.forEach((f, i) => {
      f.style.setProperty('--rot', giros[i % giros.length] + 'deg');
      f.style.setProperty('--dx', (i % 2 ? 0.6 : -0.6) + 'rem');
    });
    const filas = [...extras.querySelectorAll('tr[data-foto]')].filter((tr) => fotos.some((f) => f.dataset.para === tr.dataset.foto));
    let actual = null;
    const activa = (clave) => {
      actual = clave;
      fotos.forEach((f) => f.classList.toggle('activa', f.dataset.para === clave));
      filas.forEach((tr) => tr.classList.toggle('activa', tr.dataset.foto === clave));
      pieFoto.textContent = `belen["${clave}"]`;
    };
    let tocado = false;
    filas.forEach((tr) => {
      tr.classList.add('tiene-foto');
      tr.tabIndex = 0;
      const elige = () => { tocado = true; activa(tr.dataset.foto); };
      tr.addEventListener('mouseenter', elige);
      tr.addEventListener('focus', elige);
      tr.addEventListener('click', elige);
    });
    activa(filas[0].dataset.foto);
    // si nadie toca nada, las fotos rotan solas
    if (!reducido && filas.length > 1) {
      setInterval(() => {
        if (tocado || document.hidden) return;
        const i = filas.findIndex((tr) => tr.dataset.foto === actual);
        activa(filas[(i + 1) % filas.length].dataset.foto);
      }, 3500);
    }
  });

  /* =========================================================
     3b. Vídeo CV: crece al deslizar y tiene portada propia
     ========================================================= */
  const secVideo = document.getElementById('video');
  const pista = secVideo && secVideo.querySelector('.video-pista');
  const video = document.getElementById('videocv');
  const portadaVideo = document.getElementById('video-portada');
  if (pista && !reducido) {
    let pendiente = false;
    const actualiza = () => {
      pendiente = false;
      const r = pista.getBoundingClientRect();
      const vh = window.innerHeight;
      const prog = Math.min(Math.max((vh - r.top) / (vh * 1.4), 0), 1);
      const suave = 1 - Math.pow(1 - prog, 3);
      secVideo.style.setProperty('--p', suave.toFixed(4));
      secVideo.classList.toggle('noche', prog > 0.3);
    };
    const pide = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(actualiza); } };
    window.addEventListener('scroll', pide, { passive: true });
    window.addEventListener('resize', pide);
    actualiza();
  }
  if (video && portadaVideo) {
    portadaVideo.hidden = false;
    video.controls = false;
    portadaVideo.addEventListener('click', () => {
      portadaVideo.classList.add('fuera');
      video.controls = true;
      const intento = video.play();
      if (intento && intento.catch) intento.catch(() => {});
      video.focus({ preventScroll: true });
    });
    video.addEventListener('ended', () => {
      portadaVideo.classList.remove('fuera');
      video.controls = false;
      video.currentTime = 0;
    });
  }

  /* =========================================================
     4. Grafo de conocimiento de la portada
     ========================================================= */
  const canvas = document.getElementById('grafo-canvas');
  const pie = document.getElementById('grafo-tripletas');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');

  // [id, etiqueta, grupo, destino]. Grupos: yo, proyecto, tec, lugar, personal
  const N = [
    ['belen', 'Belén', 'yo', null],
    ['narratia', 'NARRATIA', 'proyecto', 'proyectos'],
    ['radiant', 'RADIANT', 'proyecto', 'proyectos'],
    ['segb', 'SEGB', 'proyecto', 'github'],
    ['etsit', 'ETSIT-UPM', 'lugar', 'trayectoria'],
    ['gijon', 'Gijón', 'lugar', 'sobre-mi'],
    ['madrid', 'Madrid', 'lugar', 'sobre-mi'],
    ['python', 'Python', 'tec', 'Python'],
    ['sparql', 'SPARQL', 'tec', 'SPARQL'],
    ['rdf', 'RDF', 'tec', 'RDF'],
    ['aws', 'AWS', 'tec', 'AWS'],
    ['sklearn', 'scikit-learn', 'tec', 'scikit-learn'],
    ['pandas', 'Pandas', 'tec', 'Pandas'],
    ['docker', 'Docker', 'tec', 'Docker'],
    ['agentes', T('Agentes de IA', 'AI agents'), 'tec', T('Agentes de IA', 'AI agents')],
    ['ballet', 'ballet', 'personal', 'fuera'],
    ['scouts', 'scouts', 'personal', 'fuera'],
    ['viajar', T('viajar', 'travel'), 'personal', 'fuera'],
    ['iaeste', 'IAESTE', 'personal', 'fuera'],
  ];
  const P = {
    investigaEn: ['investigaEn', 'researchesIn'], desarrolla: ['desarrolla', 'builds'], contribuyeA: ['contribuyeA', 'contributesTo'],
    estudiaEn: ['estudiaEn', 'studiesAt'], crecioEn: ['crecioEn', 'grewUpIn'], viveEn: ['viveEn', 'livesIn'],
    aprende: ['aprende', 'learns'], usa: ['usa', 'uses'], registraEn: ['registraEn', 'logsTo'], ensena: ['ensena', 'teaches'],
    practica: ['practica', 'practises'], colaboraEn: ['colaboraEn', 'volunteersAt'], fue: ['fue', 'was'], leGusta: ['leGusta', 'loves'], despliegaEn: ['despliegaEn', 'deploysTo'],
  };
  const A = [
    ['belen', 'investigaEn', 'narratia'], ['belen', 'desarrolla', 'radiant'], ['belen', 'contribuyeA', 'segb'],
    ['belen', 'estudiaEn', 'etsit'], ['belen', 'crecioEn', 'gijon'], ['belen', 'viveEn', 'madrid'],
    ['belen', 'aprende', 'aws'], ['belen', 'practica', 'ballet'], ['belen', 'fue', 'scouts'], ['belen', 'leGusta', 'viajar'], ['belen', 'colaboraEn', 'iaeste'],
    ['narratia', 'usa', 'rdf'], ['narratia', 'usa', 'sparql'], ['narratia', 'usa', 'agentes'], ['narratia', 'registraEn', 'segb'],
    ['narratia', 'usa', 'python'], ['segb', 'usa', 'rdf'], ['radiant', 'usa', 'python'], ['radiant', 'usa', 'sklearn'],
    ['radiant', 'despliegaEn', 'aws'], ['etsit', 'ensena', 'pandas'], ['etsit', 'ensena', 'docker'], ['etsit', 'ensena', 'python'],
    ['etsit', 'ensena', 'sparql'],
  ];

  const nodos = N.map(([id, label, grupo, destino], k) => ({ id, label, grupo, destino, k, x: 0, y: 0, vx: 0, vy: 0, fijo: false }));
  const porId = Object.fromEntries(nodos.map((x) => [x.id, x]));
  const aristas = A.map(([a, p, b]) => ({ a: porId[a], b: porId[b], p: P[p][EN ? 1 : 0] }));
  const yo = porId.belen;

  const foto = new Image();
  foto.src = raiz + 'assets/img/foto.jpg';

  let W = 0, H = 0, dpr = 1, iniciado = false;
  const radio = (x) => (x.grupo === 'yo' ? Math.max(34, Math.min(W, H) * 0.11) : x.grupo === 'proyecto' ? 9 : 6.5);
  const anchoEtiqueta = (x) => {
    ctx.font = (x.grupo === 'proyecto' ? '600 14px' : '500 13px') + ' "Fira Sans", sans-serif';
    return ctx.measureText(x.label).width;
  };

  const dimensiona = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (!iniciado) {
      nodos.forEach((x, i) => {
        const ang = (i / nodos.length) * Math.PI * 2;
        const d = x.grupo === 'yo' ? 0 : x.grupo === 'tec' ? 0.4 : 0.26;
        x.x = W / 2 + Math.cos(ang) * W * d;
        x.y = H / 2 + Math.sin(ang) * H * d;
      });
      iniciado = true;
    }
  };

  let t = 0;
  const fisica = () => {
    t += 1;
    const cx = W / 2, cy = H / 2;
    const escala = Math.min(W, H) / 520;
    for (let i = 0; i < nodos.length; i++) {
      for (let j = i + 1; j < nodos.length; j++) {
        const a = nodos[i], b = nodos[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        const d2 = Math.max(dx * dx + dy * dy, 80);
        const f = (3600 * escala * escala) / d2;
        const d = Math.sqrt(d2);
        dx /= d; dy /= d;
        a.vx -= dx * f; a.vy -= dy * f;
        b.vx += dx * f; b.vy += dy * f;
      }
    }
    const L = Math.min(W, H) * 0.3;
    aristas.forEach(({ a, b }) => {
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const largo = a === yo || b === yo ? L : L * 0.6;
      const f = (d - largo) * 0.012;
      a.vx += (dx / d) * f; a.vy += (dy / d) * f;
      b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
    });
    nodos.forEach((x) => {
      x.vx += (cx - x.x) * 0.003;
      x.vy += (cy - x.y) * 0.003;
      if (!reducido) {
        x.vx += Math.sin(t * 0.011 + x.k * 1.7) * 0.03;
        x.vy += Math.cos(t * 0.013 + x.k * 2.3) * 0.03;
      }
      x.vx *= 0.82; x.vy *= 0.82;
      if (x.fijo) { x.vx = 0; x.vy = 0; return; }
      if (x === yo) { x.x += (cx - x.x) * 0.08; x.y += (cy - x.y) * 0.08; return; }
      x.x += x.vx; x.y += x.vy;
      const dxy = Math.hypot(x.x - yo.x, x.y - yo.y) || 1;
      const minimo = radio(yo) + radio(x) + 44;
      if (dxy < minimo) {
        x.x = yo.x + ((x.x - yo.x) / dxy) * minimo;
        x.y = yo.y + ((x.y - yo.y) / dxy) * minimo;
      }
      const m = radio(x) + 6;
      x.x = Math.max(m, Math.min(W - m - anchoEtiqueta(x) - 8, x.x));
      x.y = Math.max(m, Math.min(H - m, x.y));
    });
  };

  let sobre = null, arrastrando = null;
  let t0 = null;
  let aparicion = reducido ? Infinity : 0;
  const ease = (v) => 1 - Math.pow(1 - Math.min(Math.max(v, 0), 1), 3);
  const escalaNodo = (x) => ease((aparicion - x.k * 70) / 380);
  const vecinos = (x) => aristas.filter((e) => e.a === x || e.b === x);

  const dibuja = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const foco = sobre || arrastrando;
    const conectados = new Set();
    if (foco) vecinos(foco).forEach((e) => { conectados.add(e.a); conectados.add(e.b); });

    if (!reducido) { const ahora = performance.now(); if (t0 === null) t0 = ahora; aparicion = ahora - t0; }
    aristas.forEach((e) => {
      const activa = foco && (e.a === foco || e.b === foco);
      const sale = Math.min(escalaNodo(e.a), escalaNodo(e.b));
      if (sale <= 0) return;
      ctx.strokeStyle = activa ? 'rgba(31, 78, 121, 0.9)' : foco ? 'rgba(31, 78, 121, 0.08)' : 'rgba(31, 78, 121, 0.22)';
      ctx.lineWidth = activa ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.a.x + (e.b.x - e.a.x) * sale, e.a.y + (e.b.y - e.a.y) * sale); ctx.stroke();
    });
    if (foco) {
      aristas.filter((e) => e.a === foco || e.b === foco).forEach((e) => {
        // la etiqueta va hacia el extremo lejano, para que no se amontonen junto al nodo
        const otro = e.a === foco ? e.b : e.a;
        const mx = foco.x + (otro.x - foco.x) * 0.62, my = foco.y + (otro.y - foco.y) * 0.62;
        ctx.font = '400 11px "Fira Code", monospace';
        ctx.textAlign = 'center';
        const w = ctx.measureText(':' + e.p).width + 8;
        ctx.fillStyle = 'rgba(244, 247, 250, 0.92)';
        ctx.fillRect(mx - w / 2, my - 16, w, 15);
        ctx.fillStyle = '#1f4e79';
        ctx.fillText(':' + e.p, mx, my - 5);
      });
    }

    nodos.forEach((x) => {
      const sc = escalaNodo(x);
      if (sc <= 0) return;
      const r = radio(x) * sc;
      const apagado = foco && !conectados.has(x) && x !== foco;
      ctx.globalAlpha = (apagado ? 0.28 : 1) * sc;
      if (x === yo) {
        ctx.save();
        ctx.beginPath(); ctx.arc(x.x, x.y, r, 0, Math.PI * 2); ctx.closePath();
        ctx.fillStyle = '#c9d6e2'; ctx.fill();
        if (foto.complete && foto.naturalWidth) {
          ctx.clip();
          ctx.drawImage(foto, x.x - r, x.y - r, r * 2, r * 2);
        }
        ctx.restore();
        ctx.lineWidth = 3; ctx.strokeStyle = '#1f4e79';
        ctx.beginPath(); ctx.arc(x.x, x.y, r + 1.5, 0, Math.PI * 2); ctx.stroke();
      } else {
        const g = x === foco ? r + 3 : r;
        ctx.beginPath(); ctx.arc(x.x, x.y, g, 0, Math.PI * 2);
        if (x.grupo === 'proyecto') { ctx.fillStyle = '#1f4e79'; ctx.fill(); }
        else if (x.grupo === 'tec') { ctx.fillStyle = '#6fb1dc'; ctx.fill(); }
        else if (x.grupo === 'lugar') { ctx.fillStyle = '#0f2a44'; ctx.fill(); }
        else { ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#e5566a'; ctx.stroke(); }
        ctx.fillStyle = '#0f2a44';
        ctx.font = (x.grupo === 'proyecto' ? '600 14px' : '500 13px') + ' "Fira Sans", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(x.label, x.x + g + 6, x.y + 4.5);
      }
      ctx.globalAlpha = 1;
    });
  };

  const tripletas = (x) => {
    pie.textContent = x ? vecinos(x).slice(0, 3).map((e) => `:${e.a.id} :${e.p} :${e.b.id} .`).join('\n') : '';
  };

  const punto = (ev) => {
    const r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  };
  const busca = ({ x, y }) => {
    let mejor = null, dm = Infinity;
    nodos.forEach((nd) => {
      const d = Math.hypot(nd.x - x, nd.y - y);
      if (d < radio(nd) + 12 && d < dm) { mejor = nd; dm = d; }
    });
    return mejor;
  };

  let inicio = null, movido = false;
  canvas.addEventListener('pointerdown', (ev) => {
    const nd = busca(punto(ev));
    if (!nd) return;
    inicio = punto(ev); movido = false;
    if (ev.pointerType === 'mouse') {
      arrastrando = nd; nd.fijo = true;
      canvas.setPointerCapture(ev.pointerId);
      canvas.classList.add('agarrando');
    } else {
      sobre = nd; tripletas(nd);
    }
    despierta();
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = punto(ev);
    if (arrastrando) {
      if (inicio && Math.hypot(p.x - inicio.x, p.y - inicio.y) > 4) movido = true;
      arrastrando.x = p.x; arrastrando.y = p.y;
      despierta();
      return;
    }
    if (ev.pointerType !== 'mouse') return;
    const nd = busca(p);
    if (nd !== sobre) {
      sobre = nd; tripletas(nd);
      canvas.classList.toggle('sobre-nodo', !!nd);
      despierta();
    }
  });
  canvas.addEventListener('pointerup', (ev) => {
    const nd = arrastrando || busca(punto(ev));
    if (arrastrando) { arrastrando.fijo = false; arrastrando = null; canvas.classList.remove('agarrando'); }
    if (nd && inicio && !movido && nd.destino) {
      const comp = reducido ? 'auto' : 'smooth';
      if (nd.grupo === 'tec') {
        filtraTec(nd.destino, true);
        document.getElementById('trayectoria').scrollIntoView({ behavior: comp });
      } else {
        document.getElementById(nd.destino).scrollIntoView({ behavior: comp });
      }
    }
    inicio = null;
    despierta();
  });
  canvas.addEventListener('pointerleave', () => {
    if (!arrastrando && sobre) { sobre = null; tripletas(null); canvas.classList.remove('sobre-nodo'); despierta(); }
  });

  // Bucle de animación: solo corre mientras el grafo se ve
  let visible = true, corriendo = false, quietos = 0;
  const bucle = () => {
    fisica();
    dibuja();
    const energia = nodos.reduce((s, x) => s + Math.abs(x.vx) + Math.abs(x.vy), 0);
    quietos = energia < 0.6 ? quietos + 1 : 0;
    // con movimiento reducido se para en cuanto el grafo se asienta
    if (visible && !(reducido && quietos > 30 && !arrastrando)) requestAnimationFrame(bucle);
    else corriendo = false;
  };
  function despierta() {
    quietos = 0;
    if (!corriendo && visible && W) { corriendo = true; requestAnimationFrame(bucle); }
  }

  const arranca = () => {
    dimensiona();
    for (let k = 0; k < 500; k++) fisica();
    despierta();
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(arranca); else arranca();
  foto.addEventListener('load', () => { if (W) { dibuja(); despierta(); } });
  window.addEventListener('resize', () => { dimensiona(); dibuja(); despierta(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) despierta(); }).observe(canvas);
  }
})();
