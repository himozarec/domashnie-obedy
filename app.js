const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const NATIVE = window.Android || null;               // есть только в установленном приложении (APK)

/* ---------- Данные ---------- */
const row = (n, p) => ({ n, p: String(p) }), head = n => ({ n, h: 1 });
const DEFAULTS = {
  lists: {
    bake: [head('Жареные пирожки'), row('с картошкой', 250), row('с капустой', 250), row('Чебуреки', 480), row('Жареные сосиски в тесте', 380), row('Блины', 100),
      row('Самса слоёная (курица, картошка)', 450), row('Самса «Капля» из рубленого мяса', 550), row('Снэки со сгущёнкой', 450), row('Сосиска в тесте (духовая)', 380),
      row('Орешки со сгущёнкой 1 шт.', 100), row('2 шт.', 195), row('5 шт.', 480)],
    frozen: [head('Манты за 1 кг'), row('Говядина + картошка', 3850), row('Говядина + тыква', 3850), row('Овощные (тыква, картошка, капуста, болгарский перец)', 3050),
      head('Пельмени за 1 кг'), row('Говядина', 3600), row('Куриные', 3100), head('Вареники за 1 кг'), row('Картошка', 2150), row('Творог', 2650), row('Картошка + грибы', 2950),
      head('Самса слоёная за 15 шт'), row('Куриное мясо + картошка + лук', 3650), row('Говядина + лук', 3850), row('Чебуреки (мини) 20 шт', 4600)],
    ready: [head('Готовая продукция:'), row('Манты 1 шт (от 20 шт)', 350), row('Чебуреки мини 1 шт (от 20 шт)', 350), row('Самса 1 шт (от 15 шт)', 320), row('Блины 1 кг', 1650),
      row('Блины с творогом 1 шт (от 10 шт)', 250), row('Блины с мясом 1 шт (от 10 шт)', 400)],
  },
  lunch: '2000',
  footer: 'Доставка с 14.00 до 24.00 часов\nЗаказы принимаются за день вперёд',
  tail: 'Выпечка за отдельную оплату\nСсылка WhatsApp в шапке профиля⬆️ #обедыэкибастуз',
  dishes: {
    soup: ['Борщ', 'Суп харчо', 'Солянка сборная', 'Суп домашняя лапша', 'Деревенский суп', 'Картофельный суп с куриными фрикадельками'],
    meat: ['Курица терияки на гарнир рис', 'Запечённая курица с картошкой', 'Котлета на гарнир гречка', 'Вареники', 'Рулет Ханум', 'Жаркое'],
    salad: ['Салат свекольный', 'Салат крабовый', 'Салат овощной', 'Салат банкир', 'Салат капусточка', 'Салат летний'],
  },
  draft: null, ann: '',
};
const KEY = 'domashnie-obedy';
let db = structuredClone(DEFAULTS);
try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { toast('Не получилось запомнить изменения'); } };

/* ---------- Даты ---------- */
const DAYS = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const short = d => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${pad(d.getFullYear() % 100)}`;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = () => plus(new Date(), 0);

/* ---------- Экраны ---------- */
let screen = 'home';
function show(name) {
  screen = name;
  $$('.screen').forEach(s => s.hidden = s.id !== name);
  if (name === 'home') $('#homeDate').textContent = `на завтра, ${short(plus(today(), 1))}`;
  if (name === 'menu') openMenu();
  if (name === 'ann') $('#annText').value = db.ann;
  if (name === 'prices') openPrices();
  scrollTo(0, 0);
}
const go = name => { history.pushState({ s: name }, ''); show(name); };
let onSheetClose = null;
addEventListener('popstate', e => {
  if (!$('#shade').hidden) { hideSheet(); if (e.state?.s === screen) return; }
  const s = e.state?.s || 'home';
  show(s === 'result' && !shots.length ? 'home' : s);
});
history.replaceState({ s: 'home' }, '');
$$('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
$$('[data-back]').forEach(b => b.onclick = () => history.back());

let toastTimer;
function toast(text, undo) {
  const t = $('#toast'); t.replaceChildren(el('span', { textContent: text }));
  if (undo) t.append(el('button', { textContent: 'Вернуть', onclick: () => { undo(); t.classList.remove('on'); } }));
  t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), undo ? 6000 : 3200);
}
function sheet(...kids) {
  $('#sheet').replaceChildren(...kids); $('#sheet').scrollTop = 0; $('#shade').hidden = false; document.body.style.overflow = 'hidden';
  history.pushState({ s: screen, sheet: 1 }, '');
}
function hideSheet() { $('#shade').hidden = true; document.body.style.overflow = ''; const f = onSheetClose; onSheetClose = null; f?.(); }
const closeSheet = then => { onSheetClose = then || null; history.back(); };
$('#shade').onclick = e => { if (e.target.id === 'shade') closeSheet(); };

const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; };
const cap1 = s => s.replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase());

/* ---------- Меню ---------- */
const DISHES = [
  { k: 'soup', emoji: '🍲', name: 'Первое', ph: 'Например: Борщ', err: 'Напишите первое' },
  { k: 'meat', emoji: '🍗', name: 'Второе', ph: 'Например: Жаркое', err: 'Напишите второе' },
  { k: 'salad', emoji: '🥗', name: 'Салат', ph: 'Например: Салат летний', err: 'Напишите салат' },
];
DISHES.forEach((d, i) => {
  const ta = el('textarea', { id: 'f-' + d.k, rows: 1, placeholder: d.ph, enterKeyHint: i < 2 ? 'next' : 'done', autocapitalize: 'sentences' });
  const box = el('section', { className: 'box', id: 'b-' + d.k },
    el('div', { className: 'dish-h' }, el('img', { src: `assets/${d.k}.png`, alt: '' }), el('label', { htmlFor: ta.id, textContent: d.name }),
      el('button', { className: 'pick', textContent: 'Выбрать', onclick: () => pickDish(d, ta) })), ta);
  ta.oninput = () => { if (ta.value.includes('\n')) ta.value = ta.value.replace(/\n/g, ' '); db.draft[d.k] = ta.value; db.draft.edited = iso(today()); save(); grow(ta); clearErr(box); };
  ta.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); i < 2 ? $('#f-' + DISHES[i + 1].k).focus() : ta.blur(); } };
  $('#fields').append(box);
});
const clearErr = box => { box.classList.remove('bad'); box.querySelector('.err')?.remove(); };
const setErr = (box, text) => { clearErr(box); box.classList.add('bad'); box.append(el('p', { className: 'err', textContent: text })); };

function openMenu() {
  // Новый день — чистое меню на завтра. Начатое сегодня не пропадает.
  if (!db.draft || db.draft.edited !== iso(today())) { db.draft = { edited: iso(today()), date: iso(plus(today(), 1)), soup: '', meat: '', salad: '' }; save(); }
  DISHES.forEach(d => { const t = $('#f-' + d.k); t.value = db.draft[d.k]; clearErr($('#b-' + d.k)); grow(t); });
  drawDate();
  setTimeout(() => readyPrices().catch(() => { }), 300);
}
function drawDate() {
  const d = fromIso(db.draft.date), n = Math.round((d - today()) / 864e5);
  $('#dDay').textContent = DAYS[d.getDay()]; $('#dNum').textContent = short(d); $('#dInput').value = db.draft.date;
  $('#dRel').textContent = n < 0 ? 'Этот день уже прошёл' : ['Сегодня', 'Завтра', 'Послезавтра'][n] || `Через ${n} дн.`;
  $('#dRel').classList.toggle('past', n < 0);
}
const setDate = s => { db.draft.date = s; save(); drawDate(); };
$('#dPrev').onclick = () => setDate(iso(plus(fromIso(db.draft.date), -1)));
$('#dNext').onclick = () => setDate(iso(plus(fromIso(db.draft.date), 1)));
$('#dInput').onchange = e => e.target.value ? setDate(e.target.value) : drawDate();
if (matchMedia('(pointer:fine)').matches) $('#dInput').onclick = e => { try { e.target.showPicker(); } catch { } };

function pickDish(d, ta) {
  const list = el('div');
  const fill = () => list.replaceChildren(...db.dishes[d.k].map((name, i) => el('div', { className: 'opt' },
    el('button', { textContent: name, onclick: () => closeSheet(() => { ta.value = name; ta.oninput(); }) }),
    el('button', { textContent: '✕', ariaLabel: 'Убрать из списка: ' + name, onclick: () => { db.dishes[d.k].splice(i, 1); save(); fill(); toast('Убрано из списка', () => { db.dishes[d.k].splice(i, 0, name); save(); fill(); }); } }))));
  fill();
  sheet(el('h2', { textContent: d.name }), list, el('button', { className: 'add', textContent: 'Закрыть', onclick: () => closeSheet() }));
}

const priceLine = r => r.h || !r.p ? r.n : `${r.n} - ${r.p} тг`;
const bakeLines = () => [...db.lists.bake.map(priceLine), `Стоимость бизнес-ланча ${db.lunch} тг`];
const pricePics = () => [
  { name: 'Выпечка', ...Render.panel(bakeLines().map((t, i, a) => ({ t, gap: i === a.length - 1 ? 0.5 : 0.12 })), 60, 20) },
  { name: 'Полуфабрикаты', ...Render.paper(db.lists.frozen, db.footer, 210) },
  { name: 'Готовая продукция', ...Render.paper(db.lists.ready, db.footer, 330) },
];

// Прайс-листы готовятся заранее и переделываются только после изменения цен.
const toShot = async p => ({ name: p.name, fits: p.fits, blob: await new Promise(r => p.canvas.toBlob(r, 'image/jpeg', 0.94)) });
let priceCache = { key: '', pics: null };
function readyPrices() {
  const key = JSON.stringify([db.lists, db.lunch, db.footer]);
  if (priceCache.key !== key) {
    const pics = Render.init().then(() => Promise.all(pricePics().map(toShot)));
    priceCache = { key, pics };
    pics.catch(() => { if (priceCache.pics === pics) priceCache = { key: '', pics: null }; });
  }
  return priceCache.pics;
}

$('#menuGo').onclick = () => {
  const m = {}; let bad = null;
  DISHES.forEach(d => { m[d.k] = cap1($('#f-' + d.k).value); if (!m[d.k]) { setErr($('#b-' + d.k), d.err); bad ||= d; } });
  if (bad) { $('#b-' + bad.k).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  DISHES.forEach(d => { const l = db.dishes[d.k], i = l.findIndex(x => x.toLowerCase() === m[d.k].toLowerCase()); if (i >= 0) l.splice(i, 1); l.unshift(m[d.k]); l.length = Math.min(l.length, 60); });
  save();
  const date = fromIso(db.draft.date), t1 = `Меню на ${short(date)}`, t2 = `(${DAYS[date.getDay()]})`;
  const caption = [t1, t2, ...DISHES.map(d => `${d.emoji} ${m[d.k]}`), ...bakeLines(), db.tail].join('\n');
  finish('menu', 'menu-' + db.draft.date, caption, async () => [await toShot(
    { name: 'Меню', ...Render.panel([{ t: t1 }, { t: t2 }, ...DISHES.map(d => ({ t: m[d.k], icon: d.k, gap: 0.14, one: m[d.k].length <= 20 }))], 62, 24) }), ...await readyPrices()]);
};

/* ---------- Объявление ---------- */
$('#annText').oninput = e => { db.ann = e.target.value; save(); clearErr(e.target.parentNode); };
$$('[data-quick]').forEach(b => b.onclick = () => {
  const n = +b.dataset.quick; $('#annText').value = `${n ? 'Завтра' : 'Сегодня'}\n${short(plus(today(), n))}\nВЫХОДНОЙ`; $('#annText').oninput({ target: $('#annText') });
});
$('#annClear').onclick = () => { const old = db.ann, t = $('#annText'); if (!old) return; const set = v => { t.value = v; t.oninput({ target: t }); }; set(''); toast('Текст стёрт', () => set(old)); };
$('#annGo').onclick = () => {
  const text = db.ann.trim();
  if (!text) return setErr($('#annText').parentNode, 'Сначала напишите текст');
  finish('ann', 'obyavlenie-' + iso(today()), `${text}\n\n${db.tail.split('\n').pop()}`, async () => [await toShot(
    { name: 'Объявление', ...Render.panel(text.split('\n').map(t => ({ t: t.trim() })), 92, 22) })]);
};

/* ---------- Цены ---------- */
const TABS = { bake: 'Выпечка и бизнес-ланч', frozen: 'Полуфабрикаты', ready: 'Готовая продукция' };
let tab = 'bake';
function priceInput(value, label, set) {
  const i = el('input', { className: 'inp', inputMode: 'numeric', value, ariaLabel: 'Цена: ' + label });
  i.onfocus = () => i.select();
  i.oninput = () => { i.value = i.value.replace(/\D/g, '').slice(0, 6); if (i.value) { value = i.value; set(value); save(); } };
  i.onblur = () => { if (!i.value) i.value = value; };
  i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
  return i;
}
function openPrices() {
  $('#tabs').replaceChildren(...Object.entries(TABS).map(([k, t]) => el('button', { textContent: t, className: k === tab ? 'on' : '', onclick: () => { tab = k; openPrices(); } })));
  const list = db.lists[tab];
  $('#rows').replaceChildren(...list.map((r, i) => el('div', { className: 'row' + (r.h ? ' head' : '') },
    el('button', { textContent: r.n, onclick: () => editRow(i) }), ...(r.h ? [] : [priceInput(r.p, r.n, v => r.p = v), el('small', { textContent: 'тг' })]))));
  if (tab === 'bake') $('#extra').replaceChildren(el('div', { className: 'row' }, el('button', { textContent: 'Бизнес-ланч', tabIndex: -1 }), priceInput(db.lunch, 'Бизнес-ланч', v => db.lunch = v), el('small', { textContent: 'тг' })));
  else {
    const t = el('textarea', { id: 'footer', rows: 2, value: db.footer }); t.oninput = () => { db.footer = t.value; save(); grow(t); };
    $('#extra').replaceChildren(el('label', { className: 'lab', htmlFor: 'footer', textContent: 'Красный текст внизу' }), t); grow(t);
  }
}
function editRow(i) {
  const list = db.lists[tab], isNew = i == null, r = isNew ? { n: '', p: '' } : list[i];
  const n = el('textarea', { id: 'rn', rows: 2, value: r.n, placeholder: 'Например: Беляши' }), p = el('input', { id: 'rp', className: 'inp', inputMode: 'numeric', value: r.p || '' });
  const err = el('p', { className: 'err' });
  const ok = () => {
    const name = n.value.replace(/\s+/g, ' ').trim(), price = p.value.replace(/\D/g, '').slice(0, 6);
    if (!name) return void (err.textContent = 'Напишите название');
    if (!r.h && !price) return void (err.textContent = 'Напишите цену');
    const next = r.h ? { n: name, h: 1 } : { n: name, p: price };
    isNew ? list.push(next) : list[i] = next; save(); closeSheet(openPrices); toast('Сохранено');
  };
  sheet(el('h2', { textContent: isNew ? 'Новая строка' : 'Изменить строку' }), el('label', { className: 'lab', htmlFor: 'rn', textContent: 'Название' }), n,
    ...(r.h ? [] : [el('label', { className: 'lab', htmlFor: 'rp', textContent: 'Цена, тг' }), p]), err,
    el('button', { className: 'go', textContent: 'Сохранить', onclick: ok }),
    ...(isNew ? [] : [el('button', { className: 'danger', textContent: 'Удалить строку', onclick: () => { list.splice(i, 1); save(); closeSheet(openPrices); toast('Строка удалена', () => { list.splice(i, 0, r); save(); openPrices(); }); } })]),
    el('button', { className: 'add', style: 'margin:12px 0 0', textContent: 'Закрыть', onclick: () => closeSheet() }));
}
$('#rowAdd').onclick = () => editRow();
$('#pricesGo').onclick = () => finish('prices', 'ceny-' + iso(today()),
  [...bakeLines(), '', ...db.lists.frozen.map(priceLine), '', ...db.lists.ready.map(priceLine), '', db.footer, db.tail.split('\n').pop()].join('\n'), readyPrices);

/* ---------- Готовые картинки ---------- */
let shots = [], base = '', onlyFirst = false, busy = false;
const chosen = () => onlyFirst ? shots.slice(0, 1) : shots;
async function finish(kind, name, caption, make) {
  if (busy) return; busy = true;
  const btn = $('#' + screen + 'Go'), label = btn.textContent;
  btn.textContent = 'Готовлю фото…'; btn.classList.add('wait');
  try {
    await pause(30);                                  // чтобы надпись успела появиться
    await Render.init();
    const pics = await make();
    shots.forEach(s => URL.revokeObjectURL(s.url));
    shots = pics.map((p, i) => ({ title: p.name, blob: p.blob, url: URL.createObjectURL(p.blob), file: `${name}-${i + 1}.jpg`, uri: null }));
    base = kind; onlyFirst = false; $('#cap').value = caption;
    $('#seg').hidden = kind !== 'menu';
    ['#sSave', '#sCopy', '#sInsta'].forEach(s => $(s).classList.remove('done', 'next')); mark();
    go('result'); drawShots();
    const long = pics.find(p => !p.fits); if (long) toast(`Слишком много текста: «${long.name}». Сделайте короче.`);
  } catch (e) { console.error(e); toast('Не получилось сделать картинку. Попробуйте ещё раз.'); }
  finally { busy = false; btn.textContent = label; btn.classList.remove('wait'); }
}
function drawShots() {
  const c = chosen(), s = $('#strip');
  s.replaceChildren(...c.map(x => el('img', { src: x.url, alt: x.title }))); s.classList.toggle('one', c.length === 1); s.scrollLeft = 0;
  $$('#seg button').forEach(b => b.classList.toggle('on', (b.dataset.n === 'one') === onlyFirst));
  countShots();
}
function countShots() {
  const s = $('#strip'), c = chosen(); if (!c.length || !s.children[0]) return;
  const i = c.length < 2 ? 0 : Math.min(c.length - 1, Math.round(s.scrollLeft / Math.max(1, s.scrollWidth - s.clientWidth) * (c.length - 1)));
  $('#count').textContent = c.length > 1 ? `${c[i].title} · ${i + 1} из ${c.length}` : c[0].title;
}
$('#strip').onscroll = countShots;
$$('#seg button').forEach(b => b.onclick = () => { onlyFirst = b.dataset.n === 'one'; $('#sSave').classList.remove('done'); mark(); drawShots(); });
function mark(id) {
  if (id) $(id).classList.add('done');
  let found = false;
  ['#sSave', '#sCopy', '#sInsta'].forEach((s, n) => { const b = $(s), d = b.classList.contains('done'); b.querySelector('i').textContent = d ? '✓' : n + 1; b.classList.toggle('next', !d && !found); if (!d) found = true; });
}
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
const pause = ms => new Promise(r => setTimeout(r, ms));

// Сохраняем с конца, чтобы в галерее меню стояло первым.
async function saveNative(list) {
  for (const s of [...list].reverse()) {
    if (s.uri) continue;
    const r = NATIVE.saveImage(s.file, await b64(s.blob));
    if (r === 'PERMISSION') return 'permission';
    if (!r.startsWith('content:')) return 'error';
    s.uri = r;
  }
  return 'ok';
}
const failText = r => r === 'permission' ? 'Нажмите «Разрешить», потом ещё раз' : 'Не получилось сохранить. Проверьте, есть ли место в телефоне.';
$('#sSave').onclick = async () => {
  if (busy) return; busy = true;
  try {
    const list = chosen();
    if (NATIVE) { const r = await saveNative(list); if (r !== 'ok') return toast(failText(r)); }
    else for (const s of [...list].reverse()) { const a = el('a', { href: s.url, download: s.file }); document.body.append(a); a.click(); a.remove(); await pause(500); }
    mark('#sSave'); toast(list.length > 1 ? `Сохранено: ${list.length} фото` : 'Фото сохранено');
  } catch (e) { console.error(e); toast(failText()); } finally { busy = false; }
};
$('#sCopy').onclick = async () => {
  const t = $('#cap').value;
  try { NATIVE ? NATIVE.copyText(t) : await navigator.clipboard.writeText(t); }
  catch { $('details').open = true; $('#cap').select(); if (!document.execCommand('copy')) return toast('Не получилось скопировать'); }
  mark('#sCopy'); toast('Описание скопировано');
};
$('#sInsta').onclick = () => {
  if (NATIVE) { if (!NATIVE.openInstagram()) return toast('Instagram не найден в телефоне'); } else window.open('https://www.instagram.com/', '_blank');
  mark('#sInsta');
};
$('#sShare').onclick = async () => {
  try {
    if (NATIVE) { const r = await saveNative(chosen()); if (r !== 'ok') return toast(failText(r)); NATIVE.shareImages(JSON.stringify(chosen().map(s => s.uri))); return; }
    const files = chosen().map(s => new File([s.blob], s.file, { type: 'image/jpeg' }));
    if (navigator.canShare?.({ files })) await navigator.share({ files }); else toast('Здесь это не работает. Сохраните фото.');
  } catch (e) { if (e.name !== 'AbortError') toast('Не получилось отправить'); }
};

show('home');
Render.init().catch(() => { });
if (!NATIVE && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
