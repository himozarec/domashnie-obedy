// Рисует картинки 1080×1440: меню и объявления на белом прямоугольнике, прайс-листы на бумаге.
const Render = (() => {
  const W = 1080, H = 1440;
  const PANEL = { x: 180, w: 720 };      // белый прямоугольник, как в старых постах
  const PAD = 36, FAT = 0.82;            // жирные цифры чуть сжаты, чтобы совпадать с прежними
  const isFat = c => /[0-9()«».,:!?+%\-–—]/.test(c);
  const img = {};
  const load = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[n.split('.')[0]] = i; ok(); }; i.onerror = () => no(new Error(n)); i.src = 'assets/' + n; });
  let ready;
  const init = () => ready || (ready = Promise.all([
    ...['bg.jpg', 'paper.jpg', 'logo.webp', 'soup.png', 'meat.png', 'salad.png'].map(load),
    document.fonts.load('700 40px Arimo', 'Меню'), document.fonts.load('40px Chango', '123'),
    document.fonts.load('700 40px Source', 'Цена 1'),
  ]).catch(e => { ready = null; throw e; }));

  const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };

  // Короткие предлоги , тире и «тг» не отрываются от соседних слов.
  const glue = s => s.trim().replace(/[ \t]+/g, ' ')
    .replace(/(^|[ (])(в|во|с|со|на|из|и|к|по|от|до|за|для|у|о) (?=\S)/gi, '$1$2\u00a0')
    .replace(/ - (?=\d)/g, '\u00a0- ').replace(/(\d) (?=(тг|шт|кг|ч)(?![а-яё]))/gi, '$1\u00a0');

  const runs = s => s.match(/[0-9()«».,:!?+%\-–—]+|[^0-9()«».,:!?+%\-–—]+/g) || [];
  const fontOf = (r, size) => isFat(r[0]) ? `${size}px Chango, Arimo` : `700 ${size}px Arimo, sans-serif`;
  function width(g, s, size) {
    let w = 0;
    for (const r of runs(s)) { g.font = fontOf(r, size); w += g.measureText(r).width * (isFat(r[0]) ? FAT : 1); }
    return w;
  }
  function draw(g, s, x, y, size) {
    for (const r of runs(s)) {
      g.font = fontOf(r, size);
      const k = isFat(r[0]) ? FAT : 1;
      g.save(); g.translate(x, y); g.scale(k, 1); g.fillText(r, 0, 0); g.restore();
      x += g.measureText(r).width * k;
    }
  }
  // Перенос по словам; возвращает null, если слово не влезло и рвать его нельзя.
  function wrap(s, max, meas, first = 0, force = false) {
    const out = []; let line = '', room = max - first;
    const push = () => { out.push(line); line = ''; room = max; };
    for (let word of s.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (meas(t) <= room) { line = t; continue; }
      if (line) push();
      if (meas(word) <= room) { line = word; continue; }
      if (word.includes('\u00a0')) { const sub = wrap(word.replace(/\u00a0/g, ' '), room, meas, 0, force); if (!sub) return null; line = sub.pop(); out.push(...sub); room = max; continue; }
      if (!force) return null;
      for (const ch of word) { if (line && meas(line + ch) > room) push(); line += ch; }
    }
    out.push(line);
    return out;
  }

  // paras: [{t, icon?, gap?}] — подбирает самый крупный размер, при котором всё помещается
  function panel(paras, max, min) {
    const [c, g] = canvas();
    g.drawImage(img.bg, 0, 0, W, H);
    g.fillStyle = '#fff'; g.shadowColor = '#0005'; g.shadowBlur = 14; g.fillRect(PANEL.x, -30, PANEL.w, H + 60);
    g.shadowColor = 'transparent';
    const bw = PANEL.w - PAD * 2, bh = H - 110;
    let size, lines, total, fits = false;
    for (size = max; size >= min; size -= 1) {
      lines = []; total = 0; let ok = true;
      for (const p of paras) {
        const ic = p.icon ? size * 1.32 : 0;
        const ls = p.t ? wrap(glue(p.t), bw, s => width(g, s, size), ic, size === min) : [''];
        if (!ls || (p.one && ls.length > 1 && size > 46)) { ok = false; break; }
        const gap = lines.length ? (p.gap || 0) * size : 0;
        ls.forEach((t, i) => { const dy = size * 1.2 + (i ? 0 : gap); total += dy; lines.push({ t, dy, icon: i ? null : p.icon, ic: i ? 0 : ic }); });
      }
      if (ok && total <= bh) { fits = true; break; }
    }
    size = Math.max(size, min);
    g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
    let y = Math.max(55, (H - total) / 2);
    for (const l of lines) {
      y += l.dy;
      const w = width(g, l.t, size) + l.ic;
      let x = PANEL.x + (PANEL.w - w) / 2;
      const base = y - size * 0.32;
      if (l.icon) {
        const i = img[l.icon], h = size * 1.08, k = h / Math.max(i.width, i.height);
        g.drawImage(i, x + (h - i.width * k) / 2, base - size * 0.36 - i.height * k / 2, i.width * k, i.height * k);
        x += l.ic;
      }
      draw(g, l.t, x, base, size);
    }
    return { canvas: c, fits };
  }

  // Прайс-лист на бумаге: название слева, цена ровно справа
  function paper(rows, footer, logo) {
    const [c, g] = canvas();
    g.drawImage(img.paper, 0, 0, W, H);
    g.drawImage(img.logo, (W - logo) / 2, 36, logo, logo);
    const L = 84, R = W - 84, top = 36 + logo + 34, foot = footer.split('\n').filter(Boolean);
    let fs = 46; const f = s => `700 ${s}px Source, sans-serif`;
    g.font = f(fs); while (fs > 24 && foot.some(t => g.measureText(t).width > R - L)) g.font = f(--fs);
    const bottom = H - 62 - foot.length * fs * 1.2 - 26;
    let size, lay, total, fits = false;
    for (size = 60; size >= 22; size--) {
      g.font = f(size); lay = []; total = 0; let ok = true;
      const meas = s => g.measureText(s).width;
      rows.forEach((r, i) => {
        const price = r.h || !r.p ? '' : r.p + ' тг';
        const ls = wrap(glue(r.n), R - L - (price ? meas(price) + size * 0.7 : 0), meas, 0, size === 22);
        if (!ls) { ok = false; return; }
        const gap = i ? (r.h ? 0.75 : 0.28) * size : 0;
        total += gap + ls.length * size * 1.14; lay.push({ ls, price, gap });
      });
      if (ok && total <= bottom - top) { fits = true; break; }
    }
    size = Math.max(size, 22);
    const text = (t, x, y, s, fill, edge) => {
      g.font = f(s); g.lineJoin = 'round'; g.lineWidth = s * 0.17; g.strokeStyle = edge;
      g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y);
    };
    let y = top + Math.max(0, (bottom - top - total) / 2);
    for (const r of lay) {
      y += r.gap;
      r.ls.forEach((t, i) => {
        y += size * 1.14; const b = y - size * 0.28;
        text(t, L, b, size, '#fbf2bf', '#37321a');
        if (r.price && i === r.ls.length - 1) { g.font = f(size); text(r.price, R - g.measureText(r.price).width, b, size, '#fbf2bf', '#37321a'); }
      });
    }
    y = bottom + 26; g.textAlign = 'center';
    for (const t of foot) { y += fs * 1.2; g.font = f(fs); g.fillStyle = '#3a0d0d'; g.fillText(t, W / 2 + 2, y + 2); g.fillStyle = '#c4161c'; g.fillText(t, W / 2, y); }
    return { canvas: c, fits };
  }
  return { init, panel, paper };
})();
