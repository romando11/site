// shemy.mjs – схемы раздела «По дате рождения». Свои SVG, без картинок и библиотек.
// Все функции возвращают строку SVG. Встроенных стилей нет (их блокирует политика безопасности сайта): цвета задаются классами из raschet.css.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = (x) => Math.round(x * 10) / 10;
const svg = (w, h, cls, label, body) => `<svg class="sh ${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

export const СТИХИЯ_КЛАСС = { дерево: 'wood', огонь: 'fire', земля: 'earth', металл: 'metal', вода: 'water', воздух: 'air' };
const РИМ = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII'];
export const рим = (n) => (n === 22 ? '0' : РИМ[n] ?? String(n));

// ---------- Числа: до трёх кругов с подписью ----------
export function числа(список, подпись = 'Числа даты') {
  const n = список.length, w = 330, шаг = w / n;
  let b = '';
  список.forEach((x, i) => {
    const cx = шаг * i + шаг / 2, главный = i === 0;
    const длинное = String(x.значение).length > 2;
    b += `<circle cx="${r1(cx)}" cy="52" r="${главный ? 40 : 34}" class="${главный ? 'f-deep' : 'f-card k-line'}"/>`
      + `<text x="${r1(cx)}" y="${главный ? 66 : 64}" text-anchor="middle" font-size="${длинное ? (главный ? 30 : 26) : (главный ? 42 : 34)}" class="t-serif ${главный ? 'f-on' : 'f-ink'}">${esc(x.значение)}</text>`
      + `<text x="${r1(cx)}" y="116" text-anchor="middle" font-size="13" class="f-muted">${esc(x.подпись)}</text>`;
    if (x.подпись2) b += `<text x="${r1(cx)}" y="132" text-anchor="middle" font-size="12" class="f-muted">${esc(x.подпись2)}</text>`;
  });
  return svg(w, 138, 'sh-chisla', подпись, b);
}

// ---------- Квадрат Пифагора 3×3 ----------
// ячейки: {1: 2, 2: 0, ...}; подписи: {1: 'характер', ...}. Расположение: столбцы 1-2-3, 4-5-6, 7-8-9 сверху вниз.
export function квадратПифагора(ячейки, подписи) {
  const s = 100, pad = 4;
  let b = '';
  for (let n = 1; n <= 9; n++) {
    const col = Math.floor((n - 1) / 3), row = (n - 1) % 3;
    const x = pad + col * (s + pad), y = pad + row * (s + pad);
    const k = Number(ячейки[n] ?? 0);
    const текст = k ? String(n).repeat(k) : '–';
    const размер = k >= 6 ? 20 : k === 5 ? 24 : k === 4 ? 28 : 34;
    b += `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="10" class="${k >= 3 ? 'f-sand-soft k-sand' : k === 0 ? 'f-none k-line dash' : 'f-card k-line'}"/>`
      + `<text x="${x + s / 2}" y="${y + 56}" text-anchor="middle" font-size="${размер}" class="t-serif ${k ? 'f-ink' : 'f-muted'}">${текст}</text>`
      + `<text x="${x + s / 2}" y="${y + 84}" text-anchor="middle" font-size="12.5" class="f-muted">${esc(подписи[n] ?? '')}</text>`;
  }
  return svg(316, 316, 'sh-pif', 'Квадрат Пифагора: сетка три на три с цифрами даты', b);
}

// ---------- Матрица судьбы: октаграмма ----------
export function матрицаСудьбы(т) {
  const c = 170, R = 128, d = R * Math.SQRT1_2;
  const P = {
    A: [c - R, c], B: [c, c - R], C: [c + R, c], D: [c, c + R],
    F: [c - d, c - d], G: [c + d, c - d], H: [c + d, c + d], I: [c - d, c + d], E: [c, c],
  };
  const линия = (a, b2, cls) => `<line x1="${r1(P[a][0])}" y1="${r1(P[a][1])}" x2="${r1(P[b2][0])}" y2="${r1(P[b2][1])}" class="${cls}"/>`;
  let b = '';
  b += `<polygon points="${['A', 'B', 'C', 'D'].map((k) => P[k].map(r1).join(',')).join(' ')}" class="f-none k-acc w2"/>`;
  b += `<polygon points="${['F', 'G', 'H', 'I'].map((k) => P[k].map(r1).join(',')).join(' ')}" class="f-none k-sand w2"/>`;
  b += линия('A', 'C', 'k-line') + линия('B', 'D', 'k-line') + линия('F', 'H', 'k-line dash') + линия('G', 'I', 'k-line dash');
  // точки на лучах личного квадрата (ближе к центру)
  const внутри = { J: ['A', 0.5], K: ['B', 0.5], L: ['C', 0.5], M: ['D', 0.5] };
  for (const [k, [верш, доля]] of Object.entries(внутри)) {
    if (т[k] == null) continue;
    const x = c + (P[верш][0] - c) * доля, y = c + (P[верш][1] - c) * доля;
    b += `<circle cx="${r1(x)}" cy="${r1(y)}" r="13" class="f-card k-line"/><text x="${r1(x)}" y="${r1(y + 4.5)}" text-anchor="middle" font-size="13" class="f-ink">${esc(т[k])}</text>`;
  }
  const круг = (k, cls, tcls, r) => (т[k] == null ? '' : `<circle cx="${r1(P[k][0])}" cy="${r1(P[k][1])}" r="${r}" class="${cls}"/><text x="${r1(P[k][0])}" y="${r1(P[k][1] + (r > 22 ? 9 : 6.5))}" text-anchor="middle" font-size="${r > 22 ? 26 : 18}" class="t-serif ${tcls}">${esc(т[k])}</text>`);
  for (const k of ['F', 'G', 'H', 'I']) b += круг(k, 'f-card k-sand w2', 'f-ink', 19);
  for (const k of ['A', 'B', 'C', 'D']) b += круг(k, 'f-deep', 'f-on', 21);
  b += круг('E', 'f-sand k-deep w2', 'f-deep-t', 27);
  // подписи вершин
  b += `<text x="${c - R}" y="${c - 30}" text-anchor="middle" font-size="11.5" class="f-muted">день</text>`
    + `<text x="${c + 34}" y="${c - R + 4}" font-size="11.5" class="f-muted">месяц</text>`
    + `<text x="${c + R}" y="${c - 30}" text-anchor="middle" font-size="11.5" class="f-muted">год</text>`
    + `<text x="${c + 34}" y="${c + R + 4}" font-size="11.5" class="f-muted">сумма</text>`;
  return svg(340, 340, 'sh-matrix', 'Матрица судьбы: восьмиконечная схема с числами от 1 до 22', b);
}

// ---------- Карта аркана ----------
export function картаАркана(номер, название, подпись) {
  const слова = String(название).split(' ');
  const строки = слова.length > 1 && название.length > 11 ? [слова.slice(0, Math.ceil(слова.length / 2)).join(' '), слова.slice(Math.ceil(слова.length / 2)).join(' ')] : [название];
  let лучи = '';
  const n = номер === 22 ? 22 : номер;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 2 * Math.PI - Math.PI / 2, активный = i < n;
    const r0 = 30, rr = активный ? 46 : 38;
    лучи += `<line x1="${r1(75 + r0 * Math.cos(a))}" y1="${r1(104 + r0 * Math.sin(a))}" x2="${r1(75 + rr * Math.cos(a))}" y2="${r1(104 + rr * Math.sin(a))}" class="${активный ? 'k-sand w2' : 'k-line'}"/>`;
  }
  const b = `<rect x="3" y="3" width="144" height="224" rx="12" class="f-deep"/>`
    + `<rect x="10" y="10" width="130" height="210" rx="8" class="f-none k-sand"/>`
    + лучи
    + `<circle cx="75" cy="104" r="24" class="f-none k-sand"/>`
    + `<text x="75" y="${рим(номер).length > 4 ? 111 : 113}" text-anchor="middle" font-size="${рим(номер).length > 4 ? 15 : рим(номер).length > 2 ? 19 : 24}" class="t-serif f-sand-t">${рим(номер)}</text>`
    + (подпись ? `<text x="75" y="32" text-anchor="middle" font-size="11" class="f-on-muted caps">${esc(подпись)}</text>` : '')
    + строки.map((s, i) => `<text x="75" y="${(строки.length > 1 ? 180 : 190) + i * 20}" text-anchor="middle" font-size="${название.length > 13 ? 15 : 17}" class="t-serif f-on">${esc(s)}</text>`).join('');
  return svg(150, 230, 'sh-karta', `Аркан ${рим(номер)}: ${название}`, b);
}

// ---------- Круг неба рождения ----------
const ЗНАКИ_ГЛИФ = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const ЗНАК_СТИХИЯ = ['fire', 'earth', 'air', 'water'];
export const ПЛАНЕТА_ГЛИФ = { солнце: '☉', луна: '☽', меркурий: '☿', венера: '♀', марс: '♂', юпитер: '♃', сатурн: '♄', уран: '♅', нептун: '♆', плутон: '♇', северный_узел: '☊' };
const VS = '︎'; // «показывать как знак, а не как эмодзи»

// планеты: [{имя, долгота}], асц: число | null, куспиды: [12 долгот] | null, аспекты: [{точка1, точка2, аспект}]
export function кругНеба({ планеты, асц = null, mc = null, куспиды = null, аспекты = [] }) {
  const c = 180, Rвнеш = 174, Rзн = 144, Rпл = 121, Rвн = 92;
  const поворот = асц ?? 0;
  const угол = (λ) => Math.PI + ((λ - поворот) * Math.PI) / 180;
  const pt = (λ, r) => [r1(c + r * Math.cos(угол(λ))), r1(c - r * Math.sin(угол(λ)))];
  let b = `<circle cx="${c}" cy="${c}" r="${Rвнеш}" class="f-card k-line"/>`;
  // сектора знаков
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = pt(i * 30, Rвнеш), [x2, y2] = pt(i * 30 + 30, Rвнеш), [x3, y3] = pt(i * 30 + 30, Rзн), [x4, y4] = pt(i * 30, Rзн);
    b += `<path d="M${x1} ${y1} A${Rвнеш} ${Rвнеш} 0 0 0 ${x2} ${y2} L${x3} ${y3} A${Rзн} ${Rзн} 0 0 1 ${x4} ${y4} Z" class="el-${ЗНАК_СТИХИЯ[i % 4]} soft k-line"/>`;
    const [gx, gy] = pt(i * 30 + 15, (Rвнеш + Rзн) / 2);
    b += `<text x="${gx}" y="${r1(gy + 6.5)}" text-anchor="middle" font-size="19" class="t-sym f-ink">${ЗНАКИ_ГЛИФ[i]}${VS}</text>`;
  }
  b += `<circle cx="${c}" cy="${c}" r="${Rзн}" class="f-none k-line"/><circle cx="${c}" cy="${c}" r="${Rвн}" class="f-bg k-line"/>`;
  // дома
  if (куспиды) {
    куспиды.forEach((λ, i) => {
      const [x1, y1] = pt(λ, Rвн), [x2, y2] = pt(λ, Rзн);
      b += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${i % 3 === 0 ? 'k-ink' : 'k-line'}"/>`;
    });
  }
  // аспекты внутри
  const дол = Object.fromEntries(планеты.map((p) => [p.имя, p.долгота]));
  for (const a of аспекты) {
    if (!(a.точка1 in дол) || !(a.точка2 in дол) || a.аспект === 'соединение') continue;
    const [x1, y1] = pt(дол[a.точка1], Rвн), [x2, y2] = pt(дол[a.точка2], Rвн);
    const cls = a.аспект === 'трин' || a.аспект === 'секстиль' ? 'k-water' : 'k-fire';
    b += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls} asp"/>`;
  }
  // планеты: разводим подписи, чтобы не слипались
  const список = планеты.filter((p) => ПЛАНЕТА_ГЛИФ[p.имя]).map((p) => ({ ...p, a: (((p.долгота - поворот) % 360) + 360) % 360 })).sort((x, y) => x.a - y.a);
  const мин = 12.5;
  for (let шаг = 0; шаг < 40; шаг++) {
    let двигали = false;
    for (let i = 0; i < список.length; i++) {
      const x = список[i], y = список[(i + 1) % список.length];
      let d = y.a - x.a; if (i === список.length - 1) d += 360;
      if (d < мин && список.length > 1) { const сдвиг = (мин - d) / 2; x.a -= сдвиг; y.a += сдвиг; двигали = true; }
    }
    if (!двигали) break;
  }
  for (const p of список) {
    const λподписи = p.a + поворот;
    const [tx, ty] = pt(p.долгота, Rзн), [tx2, ty2] = pt(p.долгота, Rзн - 7), [lx, ly] = pt(λподписи, Rпл), [mx, my] = pt(λподписи, Rпл + 11);
    const главная = p.имя === 'солнце' || p.имя === 'луна';
    b += `<line x1="${tx}" y1="${ty}" x2="${tx2}" y2="${ty2}" class="k-ink w2"/><line x1="${tx2}" y1="${ty2}" x2="${mx}" y2="${my}" class="k-muted thin"/>`
      + `<circle cx="${lx}" cy="${ly}" r="12" class="${главная ? 'f-sand' : 'f-card'} k-line"/>`
      + `<text x="${lx}" y="${r1(ly + 6)}" text-anchor="middle" font-size="17" class="t-sym f-ink">${ПЛАНЕТА_ГЛИФ[p.имя]}${VS}</text>`;
  }
  // восходящий знак и середина неба
  if (асц != null) {
    const [x1, y1] = pt(асц, Rвн - 6), [x2, y2] = pt(асц, Rвнеш + 4);
    b += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="k-acc w3"/><text x="${c - Rвн + 6}" y="${c - 6}" font-size="12" class="f-acc bold">Асц</text>`;
    if (mc != null) { const [mx1, my1] = pt(mc, Rвн - 6), [mx2, my2] = pt(mc, Rвнеш + 4); const [tx, ty] = pt(mc, Rвн - 20); b += `<line x1="${mx1}" y1="${my1}" x2="${mx2}" y2="${my2}" class="k-acc w2"/><text x="${tx}" y="${r1(ty + 4)}" text-anchor="middle" font-size="11" class="f-acc bold">MC</text>`; }
  }
  return svg(360, 360, 'sh-nebo', 'Круг неба рождения: двенадцать знаков зодиака и положения планет', b);
}

// ---------- Круг двух карт (синастрия): планеты первого на внутреннем кольце, второго – на внешнем ----------
function развести(список, мин) {
  const out = список.map((p) => ({ ...p, a: ((p.долгота % 360) + 360) % 360 })).sort((x, y) => x.a - y.a);
  for (let шаг = 0; шаг < 40; шаг++) {
    let двигали = false;
    for (let i = 0; i < out.length; i++) {
      const x = out[i], y = out[(i + 1) % out.length];
      let d = y.a - x.a; if (i === out.length - 1) d += 360;
      if (d < мин && out.length > 1) { const сдвиг = (мин - d) / 2; x.a -= сдвиг; y.a += сдвиг; двигали = true; }
    }
    if (!двигали) break;
  }
  return out;
}
export function кругДвоих({ первые, вторые }) {
  const c = 180, Rвнеш = 174, Rзн = 146, R2 = 124, R1 = 92, Rвн = 68;
  const угол = (λ) => Math.PI + (λ * Math.PI) / 180;
  const pt = (λ, r) => [r1(c + r * Math.cos(угол(λ))), r1(c - r * Math.sin(угол(λ)))];
  let b = `<circle cx="${c}" cy="${c}" r="${Rвнеш}" class="f-card k-line"/>`;
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = pt(i * 30, Rвнеш), [x2, y2] = pt(i * 30 + 30, Rвнеш), [x3, y3] = pt(i * 30 + 30, Rзн), [x4, y4] = pt(i * 30, Rзн);
    b += `<path d="M${x1} ${y1} A${Rвнеш} ${Rвнеш} 0 0 0 ${x2} ${y2} L${x3} ${y3} A${Rзн} ${Rзн} 0 0 1 ${x4} ${y4} Z" class="el-${ЗНАК_СТИХИЯ[i % 4]} soft k-line"/>`;
    const [gx, gy] = pt(i * 30 + 15, (Rвнеш + Rзн) / 2);
    b += `<text x="${gx}" y="${r1(gy + 6)}" text-anchor="middle" font-size="18" class="t-sym f-ink">${ЗНАКИ_ГЛИФ[i]}${VS}</text>`;
  }
  b += `<circle cx="${c}" cy="${c}" r="${Rзн}" class="f-none k-line"/><circle cx="${c}" cy="${c}" r="${(R1 + R2) / 2}" class="f-none k-line dash"/><circle cx="${c}" cy="${c}" r="${Rвн}" class="f-bg k-line"/>`;
  const кольцо = (список, r, cls) => развести(список.filter((p) => ПЛАНЕТА_ГЛИФ[p.имя]), 13.5).map((p) => {
    const [tx, ty] = pt(p.долгота, Rзн), [lx, ly] = pt(p.a, r);
    return `<line x1="${tx}" y1="${ty}" x2="${lx}" y2="${ly}" class="k-muted thin"/><circle cx="${lx}" cy="${ly}" r="11.5" class="${cls} k-line"/><text x="${lx}" y="${r1(ly + 5.5)}" text-anchor="middle" font-size="16" class="t-sym f-ink">${ПЛАНЕТА_ГЛИФ[p.имя]}${VS}</text>`;
  }).join('');
  b += кольцо(вторые, R2, 'f-card') + кольцо(первые, R1, 'f-sand');
  b += `<text x="${c}" y="${c - 4}" text-anchor="middle" font-size="11" class="f-muted">внутри – первый</text><text x="${c}" y="${c + 12}" text-anchor="middle" font-size="11" class="f-muted">снаружи – второй</text>`;
  return svg(360, 360, 'sh-nebo', 'Круг двух карт: планеты первого человека на внутреннем кольце, второго – на внешнем', b);
}

// ---------- Фаза Луны ----------
export function фазаЛуны(уголФазы, название = 'Фаза Луны') {
  const c = 40, R = 32, φ = ((уголФазы % 360) + 360) % 360;
  const растёт = φ <= 180, k = Math.cos((φ * Math.PI) / 180); // k: 1 – новолуние, −1 – полнолуние
  const rx = r1(Math.abs(k) * R);
  // освещённая часть: полукруг со стороны Солнца плюс (или минус) эллипс терминатора
  const полукруг = растёт ? `M${c} ${c - R} A${R} ${R} 0 0 1 ${c} ${c + R}` : `M${c} ${c - R} A${R} ${R} 0 0 0 ${c} ${c + R}`;
  const назад = растёт ? `A${rx} ${R} 0 0 ${k > 0 ? 0 : 1} ${c} ${c - R}` : `A${rx} ${R} 0 0 ${k > 0 ? 1 : 0} ${c} ${c - R}`;
  const b = `<circle cx="${c}" cy="${c}" r="${R}" class="f-deep"/><path d="${полукруг} ${назад} Z" class="f-sand"/><circle cx="${c}" cy="${c}" r="${R}" class="f-none k-line"/>`;
  return svg(80, 80, 'sh-luna', название, b);
}

// ---------- Бодиграф ----------
const ЦЕНТР_МЕСТО = {
  теменной: [160, 42], аджна: [160, 104], горловой: [160, 172], джи: [160, 246], сердечный: [215, 284],
  сакральный: [160, 338], корневой: [160, 420], селезёночный: [64, 340], солнечное_сплетение: [256, 340],
};
export const ЦЕНТР_НОМЕР = { теменной: 1, аджна: 2, горловой: 3, джи: 4, сердечный: 5, сакральный: 6, солнечное_сплетение: 7, селезёночный: 8, корневой: 9 };
const ИЗГИБ = { 'горловой|селезёночный': [52, 236], 'горловой|солнечное_сплетение': [268, 236], 'горловой|сакральный': [104, 256] };
function фигура(имя, cls) {
  const [x, y] = ЦЕНТР_МЕСТО[имя];
  const p = (pts) => `<polygon points="${pts.map(([a, b2]) => `${x + a},${y + b2}`).join(' ')}" class="${cls}"/>`;
  switch (имя) {
    case 'теменной': return p([[0, -28], [30, 22], [-30, 22]]);
    case 'аджна': return p([[-30, -22], [30, -22], [0, 28]]);
    case 'джи': return p([[0, -31], [31, 0], [0, 31], [-31, 0]]);
    case 'сердечный': return p([[0, -20], [21, 14], [-21, 14]]);
    case 'селезёночный': return p([[-22, -30], [-22, 30], [30, 0]]);
    case 'солнечное_сплетение': return p([[22, -30], [22, 30], [-30, 0]]);
    default: return `<rect x="${x - 24}" y="${y - 24}" width="48" height="48" rx="5" class="${cls}"/>`;
  }
}
// каналыВсе: [[воротаА, воротаБ]], центрВорот: {ворота: центр}, определённые центры и каналы ('2-14').
export function бодиграф({ каналыВсе, центрВорот, определённыеЦентры = [], каналы = [], приглушить = false }) {
  const есть = new Set(каналы);
  const пары = new Map();
  for (const [a, b2] of каналыВсе) {
    const ц1 = центрВорот[a], ц2 = центрВорот[b2];
    if (!ц1 || !ц2 || !ЦЕНТР_МЕСТО[ц1] || !ЦЕНТР_МЕСТО[ц2]) continue;
    const ключ = [ц1, ц2].sort().join('|');
    if (!пары.has(ключ)) пары.set(ключ, []);
    пары.get(ключ).push(есть.has(`${a}-${b2}`) || есть.has(`${b2}-${a}`));
  }
  let фон = '', верх = '';
  for (const [ключ, список] of пары) {
    const [ц1, ц2] = ключ.split('|');
    const [x1, y1] = ЦЕНТР_МЕСТО[ц1], [x2, y2] = ЦЕНТР_МЕСТО[ц2];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    список.forEach((опр, i) => {
      const o = (i - (список.length - 1) / 2) * 7;
      const изг = ИЗГИБ[ключ];
      const d = изг
        ? `M${r1(x1 + nx * o)} ${r1(y1 + ny * o)} Q${r1(изг[0] + nx * o)} ${r1(изг[1] + ny * o)} ${r1(x2 + nx * o)} ${r1(y2 + ny * o)}`
        : `M${r1(x1 + nx * o)} ${r1(y1 + ny * o)} L${r1(x2 + nx * o)} ${r1(y2 + ny * o)}`;
      if (опр) верх += `<path d="${d}" class="f-none k-acc w4"/>`; else фон += `<path d="${d}" class="f-none k-line w3"/>`;
    });
  }
  let ц = '';
  const опрЦ = new Set(определённыеЦентры);
  for (const имя of Object.keys(ЦЕНТР_МЕСТО)) {
    const опр = опрЦ.has(имя), [x, y] = ЦЕНТР_МЕСТО[имя];
    const сдвиг = имя === 'теменной' ? 10 : имя === 'аджна' ? -1 : имя === 'сердечный' ? 8 : имя === 'селезёночный' ? 5 : 5;
    const сдвигX = имя === 'селезёночный' ? -4 : имя === 'солнечное_сплетение' ? 4 : 0;
    ц += фигура(имя, опр ? 'f-sand k-deep w2' : 'f-card k-muted w2') + `<text x="${x + сдвигX}" y="${y + сдвиг}" text-anchor="middle" font-size="14" class="${опр ? 'f-deep-t bold' : 'f-muted'}">${ЦЕНТР_НОМЕР[имя]}</text>`;
  }
  return svg(320, 462, `sh-body${приглушить ? ' dim' : ''}`, 'Бодиграф: девять центров, определённые закрашены, определённые каналы выделены', фон + верх + ц);
}

// ---------- Четыре столпа ба-цзы ----------
// столпы: [{подпись:'Час', столп|null}], порядок как рисовать слева направо.
export function столпыБацзы(столпы, индексДня) {
  const w = 79, gap = 8;
  let b = '';
  столпы.forEach((ст, i) => {
    const x = 3 + i * (w + gap), с = ст.столп;
    b += `<text x="${x + w / 2}" y="17" text-anchor="middle" font-size="13" class="${i === индексДня ? 'f-ink bold' : 'f-muted'}">${esc(ст.подпись)}</text>`;
    const ячейка = (y, знак, строка1, строка2, стихия, главный) => {
      if (!знак) {
        return `<rect x="${x}" y="${y}" width="${w}" height="104" rx="9" class="f-none k-line dash"/><text x="${x + w / 2}" y="${y + 58}" text-anchor="middle" font-size="26" class="f-muted">?</text>`
          + `<text x="${x + w / 2}" y="${y + 86}" text-anchor="middle" font-size="11" class="f-muted">нужно время</text>`;
      }
      const el = СТИХИЯ_КЛАСС[стихия] || 'earth';
      return `<rect x="${x}" y="${y}" width="${w}" height="104" rx="9" class="el-${el} soft"/><rect x="${x}" y="${y}" width="${w}" height="104" rx="9" class="f-none elk-${el} ${главный ? 'w3' : ''}"/>`
        + `<text x="${x + w / 2}" y="${y + 50}" text-anchor="middle" font-size="40" class="t-han f-ink">${esc(знак)}</text>`
        + `<text x="${x + w / 2}" y="${y + 73}" text-anchor="middle" font-size="12.5" class="f-ink">${esc(строка1)}</text>`
        + `<text x="${x + w / 2}" y="${y + 90}" text-anchor="middle" font-size="11.5" class="f-muted">${esc(строка2)}</text>`;
    };
    b += ячейка(26, с?.ствол, с?.ствол_имя, с ? `${с.стихия_ствола} ${с.полярность}` : '', с?.стихия_ствола, i === индексДня);
    b += ячейка(138, с?.ветвь, с?.животное, с?.стихия_ветви, с?.стихия_ветви, false);
  });
  return svg(346, 246, 'sh-bazi', 'Четыре столпа ба-цзы: небесные стволы сверху, земные ветви снизу', b);
}

// ---------- Колесо пяти стихий ----------
const СТИХИИ5 = [['огонь', '火'], ['земля', '土'], ['металл', '金'], ['вода', '水'], ['дерево', '木']];
export function колесоСтихий(баланс, главная) {
  const c = 150, R = 98;
  const pos = СТИХИИ5.map((_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return [c + R * Math.cos(a), c + R * Math.sin(a)]; });
  let b = '';
  // круг порождения и звезда преодоления
  b += `<circle cx="${c}" cy="${c}" r="${R}" class="f-none k-line w2"/>`;
  for (let i = 0; i < 5; i++) { const [x1, y1] = pos[i], [x2, y2] = pos[(i + 2) % 5]; b += `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" class="k-line dash"/>`; }
  СТИХИИ5.forEach(([имя, знак], i) => {
    const [x, y] = pos[i], n = Number(баланс?.[имя] ?? 0), r = 17 + Math.min(n, 5) * 4.5, el = СТИХИЯ_КЛАСС[имя];
    b += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" class="${n ? `el-${el}` : 'f-bg'} ${n ? '' : `elk-${el} dash`}"/>`;
    if (имя === главная) b += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r + 5)}" class="f-none k-ink w2"/>`;
    b += `<text x="${r1(x)}" y="${r1(y + 7)}" text-anchor="middle" font-size="20" class="t-han ${n ? 'f-on' : 'f-muted'}">${знак}</text>`;
    const ly = y < c - 40 ? y - r - 9 : y + r + 17, подпись = `${имя} · ${n}`;
    b += `<text x="${r1(x)}" y="${r1(ly)}" text-anchor="middle" font-size="13" class="f-ink">${подпись}</text>`;
  });
  return svg(300, 300, 'sh-wuxing', 'Колесо пяти стихий: сколько знаков каждой стихии в столпах', b);
}

// ---------- Гексаграмма ----------
// линии снизу вверх: 1 – сплошная (ян), 0 – прерванная (инь)
export function гексаграмма(линии, меняющаяся = null, подпись = 'Гексаграмма') {
  let b = '';
  (линии || []).forEach((л, i) => {
    const y = 122 - i * 22, cls = меняющаяся === i + 1 ? 'f-sand k-deep' : 'f-deep';
    b += л ? `<rect x="14" y="${y}" width="112" height="12" rx="2" class="${cls}"/>` : `<rect x="14" y="${y}" width="47" height="12" rx="2" class="${cls}"/><rect x="79" y="${y}" width="47" height="12" rx="2" class="${cls}"/>`;
    if (меняющаяся === i + 1) b += `<circle cx="140" cy="${y + 6}" r="4" class="f-sand k-deep"/>`;
  });
  return svg(150, 146, 'sh-gex', подпись, b);
}

// ---------- Китайский год: круг двенадцати ветвей ----------
const ВЕТВИ12 = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
export function кругВетвей(номерВетви, запись, стихия, подпись = 'Круг двенадцати земных ветвей') {
  const c = 130, R = 104;
  let b = `<circle cx="${c}" cy="${c}" r="${R + 20}" class="f-card k-line"/><circle cx="${c}" cy="${c}" r="${R - 22}" class="f-bg k-line"/>`;
  ВЕТВИ12.forEach((знак, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 6, x = c + R * Math.cos(a), y = c + R * Math.sin(a), тек = i + 1 === номерВетви;
    if (тек) b += `<circle cx="${r1(x)}" cy="${r1(y)}" r="18" class="el-${СТИХИЯ_КЛАСС[стихия] || 'earth'}"/>`;
    b += `<text x="${r1(x)}" y="${r1(y + 7)}" text-anchor="middle" font-size="${тек ? 21 : 17}" class="t-han ${тек ? 'f-on' : 'f-muted'}">${знак}</text>`;
  });
  b += `<text x="${c}" y="${c + 16}" text-anchor="middle" font-size="46" class="t-han f-ink">${esc(запись)}</text>`;
  return svg(260, 260, 'sh-god', подпись, b);
}

// ---------- Даосские часы: двенадцать страж ----------
export function часыСтраж(номерВетви, час, минута) {
  const c = 150, R1 = 138, R2 = 92;
  const pt = (градусы, r) => { const a = ((градусы - 90) * Math.PI) / 180; return [r1(c + r * Math.cos(a)), r1(c + r * Math.sin(a))]; };
  let b = '';
  for (let i = 0; i < 12; i++) {
    const a1 = i * 30 - 15, a2 = i * 30 + 15, тек = i + 1 === номерВетви;
    const [x1, y1] = pt(a1, R1), [x2, y2] = pt(a2, R1), [x3, y3] = pt(a2, R2), [x4, y4] = pt(a1, R2);
    b += `<path d="M${x1} ${y1} A${R1} ${R1} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${R2} ${R2} 0 0 0 ${x4} ${y4} Z" class="${тек ? 'f-deep' : 'f-card'} k-line"/>`;
    const [tx, ty] = pt(i * 30, (R1 + R2) / 2);
    b += `<text x="${tx}" y="${r1(ty + 2)}" text-anchor="middle" font-size="17" class="t-han ${тек ? 'f-on' : 'f-ink'}">${ВЕТВИ12[i]}</text>`;
    const ч1 = (23 + i * 2) % 24;
    b += `<text x="${tx}" y="${r1(ty + 16)}" text-anchor="middle" font-size="9.5" class="${тек ? 'f-on-muted' : 'f-muted'}">${ч1}–${(ч1 + 2) % 24}</text>`;
  }
  b += `<circle cx="${c}" cy="${c}" r="${R2}" class="f-bg k-line"/>`;
  if (час != null) {
    const [hx, hy] = pt(((час + (минута || 0) / 60) / 24) * 360, R2 - 8);
    b += `<line x1="${c}" y1="${c}" x2="${hx}" y2="${hy}" class="k-acc w3"/><circle cx="${c}" cy="${c}" r="5" class="f-acc"/>`
      + `<text x="${c}" y="${c + 44}" text-anchor="middle" font-size="22" class="t-serif f-ink">${String(час).padStart(2, '0')}:${String(минута || 0).padStart(2, '0')}</text>`;
  }
  return svg(300, 300, 'sh-chasy', 'Суточный круг двенадцати страж, выделена стража часа рождения', b);
}

// ---------- Цолькин: число майя (точки и черты) ----------
export function числоМайя(n, подпись = 'Число майя') {
  const черты = Math.floor(n / 5), точки = n % 5;
  let b = '', y = 74;
  for (let i = 0; i < черты; i++) { b += `<rect x="20" y="${y - 12}" width="80" height="11" rx="5" class="f-deep"/>`; y -= 18; }
  if (точки) { const ш = 80 / точки; for (let i = 0; i < точки; i++) b += `<circle cx="${r1(20 + ш * i + ш / 2)}" cy="${y - 8}" r="6.5" class="f-deep"/>`; }
  return svg(120, 84, 'sh-maya', подпись, b);
}

// ---------- Кольцо 27 стоянок Луны ----------
export function кольцоНакшатр(номер) {
  const c = 70, R = 56;
  let b = '';
  for (let i = 0; i < 27; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 27, тек = i + 1 === номер;
    b += `<circle cx="${r1(c + R * Math.cos(a))}" cy="${r1(c + R * Math.sin(a))}" r="${тек ? 7 : 3.2}" class="${тек ? 'f-sand k-deep' : 'f-line'}"/>`;
  }
  b += `<text x="${c}" y="${c + 12}" text-anchor="middle" font-size="34" class="t-serif f-ink">${номер}</text>`;
  return svg(140, 140, 'sh-nak', 'Двадцать семь стоянок Луны, выделена стоянка рождения', b);
}

// ---------- Биоритмы ----------
export function биоритмы(днейОтРождения) {
  const w = 340, h = 170, x0 = 10, x1 = 330, y0 = 84, амп = 62, от = -7, до = 21;
  const X = (д) => x0 + ((д - от) / (до - от)) * (x1 - x0);
  const кривая = (период, cls) => {
    let d = '';
    for (let д = от; д <= до; д += 0.5) d += `${д === от ? 'M' : 'L'}${r1(X(д))} ${r1(y0 - амп * Math.sin((2 * Math.PI * (днейОтРождения + д)) / период))}`;
    return `<path d="${d}" class="f-none ${cls} w2"/>`;
  };
  let b = `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y0}" class="k-line"/>`;
  for (let д = от; д <= до; д += 7) b += `<line x1="${r1(X(д))}" y1="${y0 - амп - 6}" x2="${r1(X(д))}" y2="${y0 + амп + 6}" class="k-line thin"/><text x="${r1(X(д))}" y="${h - 4}" text-anchor="middle" font-size="11" class="f-muted">${д === 0 ? 'сегодня' : (д > 0 ? '+' : '−') + Math.abs(д) + ' дн.'}</text>`;
  b += `<line x1="${r1(X(0))}" y1="${y0 - амп - 10}" x2="${r1(X(0))}" y2="${y0 + амп + 8}" class="k-ink"/>`;
  b += кривая(23, 'k-fire') + кривая(28, 'k-water dash2') + кривая(33, 'k-wood dash3');
  return svg(w, h, 'sh-bio', 'График трёх синусоид: 23, 28 и 33 дня', b);
}
