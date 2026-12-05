// app.mjs – раздел «По дате рождения»: форма, вывод блоков, совместимость, год, картинка-карта, отклики.
// Работает и на общей странице (/po-date-rozhdeniya/), и на страницах отдельных систем (у них <body data-sistema="...">).
// Ничего не отправляет на сервер: расчёт идёт в браузере. Введённая дата живёт в памяти вкладки; в адресе страницы её нет
// (js/adres.js убирает часть после # сразу при открытии), поэтому счётчик посещений её не видит.
import { собрать, собратьПару, собратьПаруПолностью, собратьГод, данныеКарты, датаСловами, начало, ЧТО_ВНУТРИ } from './bloki.mjs';
import { esc, кругДвоих } from './shemy.mjs';

const $ = (id) => document.getElementById(id);
const БАЗА = new URL('../', import.meta.url); // папка /po-date-rozhdeniya/
const КЛЮЧ_ОТКЛИКОВ = 'raschet-otklik', КЛЮЧ_РАСЧЁТА = 'rz-raschet';
const РЕЖИМ = (document.body.dataset.sistema || '').split(',').map((x) => x.trim()).filter(Boolean); // пусто – общая страница
// Страница совместимости (/sovmestimost/): в одной форме две даты, результат – сопоставление двух расчётов.
const ПАРА = document.body.dataset.stranica === 'sovmestimost';
const ПАРА_ПЛАТНО = ПАРА && document.body.dataset.sovmPaywall === '1'; // флажок sovm_paywall в site-config.json; выключен – всё бесплатно
// Пошаговый режим с платной частью. Включается сборкой (флажок raschety_paywall в _tools/site-config.json): она ставит эти атрибуты на <body>.
// Выключен – страница работает как раньше: все расчёты сразу.
const ПЛАТНО = document.body.dataset.paywall === '1';
const ПЛАТА = {
  цена: document.body.dataset.cena || '',
  кнопка: document.body.dataset.knopka || 'Открыть все расчёты',
  ссылка: document.body.dataset.ssylka || 'https://t.me/Intensivvnimaniebot?start=raschet_full',
  // бесплатные расчёты по порядку; «а/б» – первый, если он строится полностью (есть время и город), иначе второй
  порядок: (document.body.dataset.besplatno || 'chisla,matrica-sudby,bodigraf/natalnaya-karta').split(',').map((x) => x.trim()).filter(Boolean),
};
// «Подробно» – будущий платный контент: показывается только при включённом режиме и только в оплаченных блоках.
// Настоящей проверки оплаты пока нет. Для проверки вёрстки есть отладочный параметр ?debug_paid: он действует только на локальной копии
// (localhost или 127.0.0.1); на рабочем сайте параметр игнорируется.
const ОТЛАДКА = /[?&]debug_paid(=|&|$)/.test(location.search) && ['localhost', '127.0.0.1'].includes(location.hostname);
const ОПЛАЧЕНО = ПЛАТНО && ОТЛАДКА;
const ЗАМОК = ПЛАТНО && !ОПЛАЧЕНО; // платная часть закрыта: пошаговая выдача и карточка оплаты
if (ЗАМОК && !РЕЖИМ.length && !ПАРА) document.body.classList.add('rz-pay'); // страница совместимости от этого режима не зависит
const вставить = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
const написать = (id, текст) => { const el = $(id); if (el) el.textContent = текст; };
const спокойно = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const кЭлементу = (el) => el && el.scrollIntoView({ behavior: спокойно() ? 'auto' : 'smooth', block: 'start' });

// ---------- ленивые загрузки: ядро, тексты, города ----------
let ядроОбещание = null, текстыОбещание = null, городаОбещание = null;
const ядро = () => (ядроОбещание ||= import(new URL('dvizhok/index.mjs', БАЗА).href));
function тексты() {
  return (текстыОбещание ||= (async () => {
    const out = {};
    try {
      const r = await fetch(new URL('teksty/spisok.json', БАЗА));
      if (!r.ok) return out;
      const список = await r.json();
      await Promise.all((список.файлы || []).map(async (имя) => {
        try { const x = await fetch(new URL(`teksty/${имя}`, БАЗА)); if (x.ok) out[имя.replace(/\.json$/, '')] = await x.json(); } catch (e) { /* нет файла – блок покажется без текста */ }
      }));
    } catch (e) { /* без текстов страница работает */ }
    return out;
  })());
}
const норм = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[\s\-–'’.]/g, '');
function города() {
  return (городаОбещание ||= fetch(new URL('goroda.json', БАЗА)).then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d) return null;
    d.поиск = d.города.map((г) => [норм(г[0]), норм(г[1])]);
    return d;
  }).catch(() => null));
}

// ---------- поле «город»: поиск по встроенному списку (одно и то же для основной формы и для второго человека) ----------
function полеГорода(п) {
  const поле = $(`${п}-city`), список = $(`${п}-city-list`), выбран = $(`${п}-city-picked`);
  let место = null, подсказки = [], активная = -1;
  if (!поле || !список) return { место: () => null, задать() {}, текст: () => '', поле: null };
  const скрыть = () => { список.hidden = true; поле.setAttribute('aria-expanded', 'false'); };
  const показать = (д, запрос) => {
    const q = норм(запрос);
    подсказки = [];
    if (д && q.length >= 2) {
      const начало = [], внутри = [];
      for (let i = 0; i < д.города.length && начало.length < 8; i++) {
        const [ру, лат] = д.поиск[i];
        if (ру.startsWith(q) || лат.startsWith(q)) начало.push(i); else if (внутри.length < 8 && q.length >= 3 && (ру.includes(q) || лат.includes(q))) внутри.push(i);
      }
      подсказки = [...начало, ...внутри].slice(0, 8).map((i) => { const г = д.города[i]; return { название: г[0], страна: д.страны[г[2]] || г[2], регион: г[7] || '', широта: г[3], долгота: г[4], часовой_пояс: д.пояса[г[5]], п81: г[8] || 0 }; });
    }
    активная = -1;
    список.innerHTML = подсказки.map((x, i) => `<li role="option" id="${п}-opt-${i}" data-i="${i}"><b>${esc(x.название)}</b><span>${esc([x.регион, x.страна].filter(Boolean).join(', '))}</span></li>`).join('')
      || (q.length >= 2 && д ? `<li class="none">Нет в списке. ${$(`${п}-manual`) ? 'Откройте «Моего города нет в списке» ниже.' : 'Выберите ближайший крупный город.'}</li>` : '');
    список.hidden = !список.innerHTML;
    поле.setAttribute('aria-expanded', String(!список.hidden));
  };
  const выбрать = (i) => {
    const x = подсказки[i]; if (!x) return;
    место = { название: x.название, широта: x.широта, долгота: x.долгота, часовой_пояс: x.часовой_пояс, п81: x.п81 };
    поле.value = x.название;
    if (выбран) выбран.textContent = `Выбран: ${[x.название, x.регион, x.страна].filter(Boolean).join(', ')}`;
    скрыть();
    поле.dispatchEvent(new CustomEvent('rz:gorod'));
  };
  поле.addEventListener('input', async () => { место = null; if (выбран) выбран.textContent = ''; показать(await города(), поле.value); });
  поле.addEventListener('keydown', (ev) => {
    if (список.hidden || !подсказки.length) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      активная = (активная + (ev.key === 'ArrowDown' ? 1 : -1) + подсказки.length) % подсказки.length;
      [...список.children].forEach((li, i) => li.classList.toggle('on', i === активная));
      поле.setAttribute('aria-activedescendant', `${п}-opt-${активная}`);
    } else if (ev.key === 'Enter') { ev.preventDefault(); выбрать(активная >= 0 ? активная : 0); } else if (ev.key === 'Escape') скрыть();
  });
  список.addEventListener('pointerdown', (ev) => { const li = ev.target.closest('li[data-i]'); if (li) { ev.preventDefault(); выбрать(Number(li.dataset.i)); } });
  поле.addEventListener('blur', () => setTimeout(скрыть, 150));
  return {
    место: () => место, текст: () => поле.value.trim(), поле,
    задать(м) { место = м; поле.value = м?.название || ''; if (выбран) выбран.textContent = м ? (м.название ? `Выбран: ${м.название}` : `Координаты: ${м.широта}, ${м.долгота}`) : ''; },
  };
}

// ---------- чтение даты из формы (п – приставка идентификаторов: rz или rz2) ----------
const днейВМесяце = (г, м) => [31, (г % 4 === 0 && г % 100 !== 0) || г % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][м - 1];
const МЕСЯЦ_ПРЕДЛ = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
function прочитатьДату(п) {
  const пД = $(`${п}-d`), пМ = $(`${п}-m`), пГ = $(`${п}-y`), пТ = $(`${п}-t`);
  const д = Number(пД.value), м = Number(пМ.value), гТекст = пГ.value.trim(), г = Number(гТекст), сейчас = new Date();
  if (!пД.value.trim() || !м || !гТекст) return { ошибка: 'Введите день, месяц и год рождения.' };
  if (!/^\d{4}$/.test(гТекст)) return { ошибка: 'Год нужен полностью, четырьмя цифрами: например, 1987.', поле: пГ };
  if (г < 1900 || г > сейчас.getFullYear()) return { ошибка: `Год рождения – от 1900 до ${сейчас.getFullYear()}.`, поле: пГ };
  if (!Number.isInteger(д) || д < 1 || д > 31) return { ошибка: 'День – число от 1 до 31.', поле: пД };
  if (д > днейВМесяце(г, м)) return { ошибка: `В ${МЕСЯЦ_ПРЕДЛ[м - 1]} ${г} года ${днейВМесяце(г, м)} ${днейВМесяце(г, м) === 31 ? 'день' : 'дней'}. Проверьте день.`, поле: пД };
  if (new Date(г, м - 1, д) > сейчас) return { ошибка: 'Эта дата ещё не наступила.', поле: пД };
  return { дата: `${г}-${String(м).padStart(2, '0')}-${String(д).padStart(2, '0')}`, время: пТ && /^\d{1,2}:\d{2}/.test(пТ.value) ? пТ.value.slice(0, 5) : null };
}
function поляДаты(п, ошибкаId) {
  const пД = $(`${п}-d`), пМ = $(`${п}-m`), пГ = $(`${п}-y`);
  if (!пД) return;
  пД.addEventListener('input', () => { пД.value = пД.value.replace(/\D/g, '').slice(0, 2); if (пД.value.length === 2) пМ.focus(); });
  пГ.addEventListener('input', () => { пГ.value = пГ.value.replace(/\D/g, '').slice(0, 4); });
  for (const el of [пД, пМ, пГ]) el.addEventListener('input', () => сообщить(ошибкаId, ''));
}
const сообщить = (id, текст) => { const e = $(id); if (e) { e.textContent = текст || ''; e.hidden = !текст; } };

// ---------- основная форма ----------
const город1 = полеГорода('rz');
const поля = { д: $('rz-d'), м: $('rz-m'), г: $('rz-y'), т: $('rz-t'), шир: $('rz-lat'), дол: $('rz-lon'), смещ: $('rz-off') };
(function заполнитьСмещения() {
  if (!поля.смещ) return;
  let html = '';
  for (let мин = -12 * 60; мин <= 14 * 60; мин += 30) {
    const знак = мин < 0 ? '−' : '+', a = Math.abs(мин), ч = Math.floor(a / 60), м = a % 60;
    if (м && ![210, 270, 330, 390, 570, 630, -210, -570].includes(мин)) continue; // получасовые пояса – только существовавшие
    html += `<option value="${мин < 0 ? '-' : '+'}${String(ч).padStart(2, '0')}:${String(м).padStart(2, '0')}"${мин === 180 ? ' selected' : ''}>${знак}${ч}${м ? ':30' : ''}</option>`;
  }
  поля.смещ.innerHTML = html;
})();
function прочитатьФорму() {
  const r = прочитатьДату('rz');
  if (r.ошибка) return r;
  let мест = город1.место();
  if (!мест && поля.шир && поля.шир.value.trim() && поля.дол.value.trim()) {
    const ш = Number(поля.шир.value.replace(',', '.').replace('−', '-')), дл = Number(поля.дол.value.replace(',', '.').replace('−', '-'));
    if (!Number.isFinite(ш) || !Number.isFinite(дл) || Math.abs(ш) > 90 || Math.abs(дл) > 180) return { ошибка: 'Координаты: широта от −90 до 90, долгота от −180 до 180, через точку.', поле: поля.шир };
    мест = { название: '', широта: ш, долгота: дл, часовой_пояс: поля.смещ.value };
  }
  if (!мест && город1.текст()) return { ошибка: 'Выберите город из списка под полем или сотрите его, чтобы посчитать без города.', поле: город1.поле };
  return { вход: { дата: r.дата, время: r.время, место: мест } };
}

// ---------- расчёт как строка (для ссылки и для памяти вкладки) ----------
function вСтроку(вход) {
  const p = new URLSearchParams();
  p.set('d', вход.дата);
  if (вход.время) p.set('t', вход.время);
  if (вход.место) { p.set('lat', вход.место.широта); p.set('lon', вход.место.долгота); p.set('tz', вход.место.часовой_пояс); if (вход.место.название) p.set('g', вход.место.название); if (вход.место.п81) p.set('p81', вход.место.п81); }
  return '#' + p.toString().replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',');
}
function изСтроки(строка) {
  const h = String(строка || '').replace(/^#/, '');
  if (!/(^|&)d=\d{4}-\d{2}-\d{2}(&|$)/.test(h)) return null;
  const p = new URLSearchParams(h.replace(/\+/g, '%2B'));
  const [г, м, д] = p.get('d').split('-').map(Number);
  if (г < 1900 || г > new Date().getFullYear() || м < 1 || м > 12 || д < 1 || д > днейВМесяце(г, м)) return null;
  const вход = { дата: p.get('d'), время: /^\d{1,2}:\d{2}$/.test(p.get('t') || '') ? p.get('t') : null, место: null };
  const ш = Number(p.get('lat')), дл = Number(p.get('lon')), пояс = p.get('tz');
  if (p.get('lat') !== null && Number.isFinite(ш) && Number.isFinite(дл) && Math.abs(ш) <= 90 && Math.abs(дл) <= 180 && пояс && /^[A-Za-z0-9_+\-:/]{1,40}$/.test(пояс)) вход.место = { название: (p.get('g') || '').slice(0, 60), широта: ш, долгота: дл, часовой_пояс: пояс, п81: [1, 2].includes(Number(p.get('p81'))) ? Number(p.get('p81')) : 0 };
  return вход;
}
const запомнить = (строка) => { try { sessionStorage.setItem(КЛЮЧ_РАСЧЁТА, строка); } catch (e) { /* хранилище закрыто */ } };
const вспомнить = () => { if (window.__rzAdres) return window.__rzAdres; try { return sessionStorage.getItem(КЛЮЧ_РАСЧЁТА); } catch (e) { return null; } };
function вФорму(вход) {
  const [г, м, д] = вход.дата.split('-').map(Number);
  поля.д.value = д; поля.м.value = String(м); поля.г.value = г;
  if (поля.т) поля.т.value = вход.время || '';
  город1.задать(вход.место);
  if (вход.место && !вход.место.название && поля.шир) { поля.шир.value = вход.место.широта; поля.дол.value = вход.место.долгота; if ([...поля.смещ.options].some((o) => o.value === вход.место.часовой_пояс)) поля.смещ.value = вход.место.часовой_пояс; $('rz-manual').open = true; }
  if ((вход.время || вход.место) && $('rz-more')) $('rz-more').open = true;
}

// ---------- поправки поясов (расчёты/движок/README.md, «Ограничения») ----------
const ЗОНЫ_С_ИСТОРИЕЙ = /^(Europe\/(Moscow|Kaliningrad|Samara|Volgograd|Saratov|Ulyanovsk|Astrakhan|Kirov|Simferopol|Kyiv|Kiev|Minsk|Zaporozhye|Uzhgorod)|Asia\/(Yekaterinburg|Omsk|Novosibirsk|Barnaul|Tomsk|Novokuznetsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Khandyga|Vladivostok|Ust-Nera|Magadan|Sakhalin|Srednekolymsk|Kamchatka|Anadyr|Almaty|Qyzylorda|Qostanay|Aqtobe|Aqtau|Atyrau|Oral|Tbilisi|Yerevan|Baku))$/;
const смещениеСтрокой = (сек) => { const a = Math.abs(сек), ч = Math.floor(a / 3600), м = Math.round((a % 3600) / 60); return `${сек < 0 ? '-' : '+'}${String(ч).padStart(2, '0')}:${String(м).padStart(2, '0')}`; };
function уточнитьПояс(я, вход) {
  const заметки = [];
  if (!вход.время || !вход.место) return { вход, заметки };
  let пояс = вход.место.часовой_пояс;
  const момент = `${вход.дата}T${вход.время.padStart(5, '0')}`;
  if (вход.место.п81 && момент >= '1981-10-01T00:00' && момент < '1982-04-01T01:00') {
    if (вход.место.п81 === 1) {
      // СССР, 01.10.1981–01.04.1982: регион жил на час впереди своей нынешней зоны, отдельной зоны IANA у него нет (таблица ядра ussr-1981.json)
      пояс = смещениеСтрокой(я.подготовить(вход).смещение_сек + 3600);
      заметки.push(`С 1 октября 1981 по 1 апреля 1982 года этот регион жил на час впереди своего обычного времени. В расчёте это учтено: время рождения принято как UTC${пояс.replace(/^([+-])0?(\d+):00$/, '$1$2')}. Если знаете, что в документах время записано иначе, сдвиньте его на час и сравните.`);
    } else {
      заметки.push('С 1 октября 1981 по 1 апреля 1982 года время в этом регионе могло на час отличаться от принятого в расчёте: источники расходятся. Проверьте восходящий знак, сдвинув время на час.');
    }
  } else if (вход.дата < '1970-01-01' && пояс.includes('/') && !ЗОНЫ_С_ИСТОРИЕЙ.test(пояс)) {
    заметки.push('Для дат до 1970 года браузер может не знать, какое время тогда действовало в этом месте. Если восходящий знак выглядит неверно, откройте «Моего города нет в списке» и задайте координаты и часы от Гринвича вручную.');
  }
  return { вход: пояс === вход.место.часовой_пояс ? вход : { ...вход, место: { ...вход.место, часовой_пояс: пояс } }, заметки };
}

// ---------- разметка блоков ----------
// «Подробно» в текстах – объект { суть: [абзацы], сила: [пункты], ловушка: [пункты], вопросы_на_неделю: [3], практика: { название, текст } };
// старый вид (строка) тоже понимаем. Без оплаты или без поля остаётся «коротко».
function подробныйHtml(п) {
  if (!п) return '';
  if (typeof п === 'string') return `<p>${esc(п)}</p>`;
  if (typeof п !== 'object') return '';
  const список = (x) => (Array.isArray(x) ? x : typeof x === 'string' ? [x] : []).filter((y) => typeof y === 'string' && y.trim());
  const суть = список(п.суть), сила = список(п.сила), ловушка = список(п.ловушка), вопросы = список(п.вопросы_на_неделю);
  const практика = п.практика && typeof п.практика === 'object' && п.практика.текст ? п.практика : null;
  const html = `${суть.map((x) => `<p>${esc(x)}</p>`).join('')}${сила.length ? `<h5>Где ваша сила</h5><ul>${сила.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${ловушка.length ? `<h5>Где ловушка</h5><ul>${ловушка.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${вопросы.length ? `<h5>Вопросы на неделю</h5><ol>${вопросы.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${практика ? `<div class="rz-practice"><span>Практика${практика.название ? `: ${esc(String(практика.название).toLowerCase())}` : ''}</span><p>${esc(практика.текст)}</p></div>` : ''}`;
  return html ? `<div class="rz-pd">${html}</div>` : '';
}
// текст значения: оплачено и есть «подробно» – расширенный, иначе «коротко»
const глубина = (a) => (ОПЛАЧЕНО && a.подробный && подробныйHtml(a.подробный)) || (a.текст ? `<p>${esc(a.текст)}</p>` : '');
const абзацHtml = (a) => `${a.заголовок ? `<h4>${esc(a.заголовок)}</h4>` : ''}${глубина(a)}`;
const фактыHtml = (b) => (b.факты.length ? `<dl class="rz-facts">${b.факты.map((f) => `<div><dt>${esc(f.метка)}</dt><dd>${esc(f.значение)}</dd></div>`).join('')}</dl>` : '');
const пунктHtml = (x) => `<div class="rz-d-i"><h4>${esc(x.название)}</h4>${x.html || `${x.заголовок ? `<p class="rz-d-t">${esc(x.заголовок)}</p>` : ''}${глубина(x)}${x.вопрос ? `<p class="rz-d-q">${esc(x.вопрос)}</p>` : ''}`}</div>`;
const практикаHtml = (b) => (b.практика ? `<div class="rz-practice"><span>Практика (1–3 минуты)${b.практика_название ? `: ${esc(b.практика_название.toLowerCase())}` : ''}</span><p>${esc(b.практика)}</p>${b.оговорка ? `<p class="rz-practice-n">${esc(b.оговорка)}</p>` : ''}</div>` : '');
const ссылкаHtml = (b) => (b.ссылка ? `<p class="rz-ext"><a href="${esc(b.ссылка.href)}" rel="noopener nofollow" target="_blank">${esc(b.ссылка.текст)}</a></p>` : '');
const фигураHtml = (b) => b.схема || (b.значение ? `<p class="rz-val">${esc(b.значение)}</p>` : '');
function откликHtml(b, отклики, пошагово = false) {
  if (пошагово && (!b.отклик || !b.абзацы.length)) return `<div class="rz-fb" data-fb="${esc(b.id)}"><button type="button" data-dalshe>Дальше</button></div>`;
  if (!b.отклик || !b.абзацы.length) return '';
  const выбран = отклики[b.id];
  const подсказка = пошагово ? '<p class="rz-fb-hint">Ответ откроет следующий расчёт.</p>' : '';
  return `${подсказка}<div class="rz-fb" data-fb="${esc(b.id)}" role="group" aria-label="Узнаёте себя?"><span>Узнаёте себя?</span>${[['da', 'Да'], ['otchasti', 'Отчасти'], ['net', 'Нет']].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${выбран === v}">${t}</button>`).join('')}<em class="rz-fb-ok" role="status">${выбран ? 'Отмечено' : ''}</em></div>`;
}
// Полное содержимое блока: схема слева, всё остальное справа. «Ещё в этой системе» и паспорт свёрнуты, если не сказано раскрыть.
function телоБлока(b, отклики, раскрыть = false) {
  const замок = b.замок ? `<div class="rz-lock"><p>${esc(b.замок.текст)}</p><button type="button" class="rz-lock-btn" data-open="${esc(b.замок.поле)}">${esc(b.замок.кнопка)}</button></div>` : '';
  const подробно = b.подробно.length ? `<details class="rz-d"${раскрыть ? ' open' : ''}><summary>${esc(b.подробно_название || 'Ещё в этой системе')}${b.подробно.length > 1 ? ` (${b.подробно.length})` : ''}</summary>${b.подробно.map(пунктHtml).join('')}</details>` : '';
  return `<div class="rz-b-grid">
<div class="rz-b-fig">${фигураHtml(b)}${b.доп_схема || ''}</div>
<div class="rz-b-txt">${замок}${b.заголовок ? `<p class="rz-b-title">${esc(b.заголовок)}</p>` : ''}${фактыHtml(b)}${b.абзацы.map(абзацHtml).join('')}
${практикаHtml(b)}
${b.вопрос ? `<div class="rz-q"><span>Вопрос к себе</span><p>${esc(b.вопрос)}</p></div>` : ''}
${b.расхождение ? `<p class="rz-diff">${esc(b.расхождение)}</p>` : ''}
${b.пометки.map((п) => `<p class="rz-note">${esc(п)}</p>`).join('')}${подробно}
${ссылкаHtml(b)}
${b.паспорт ? `<details class="rz-pass"${раскрыть ? ' open' : ''}><summary>Паспорт системы</summary><p>${esc(b.паспорт)}</p></details>` : ''}
${откликHtml(b, отклики)}</div>
</div>`;
}
// Блок целиком (страницы отдельных систем): всё раскрыто.
function блокHtml(b, номер, отклики, раскрыть = false) {
  return `<article class="rz-b${раскрыть ? ' rz-b-big' : ''}" id="b-${esc(b.id)}">
<header class="rz-b-h">${номер ? `<span class="rz-b-n">${String(номер).padStart(2, '0')}</span>` : ''}<div><h3>${esc(b.название)}</h3><p>${esc(b.суть || '')}</p></div></header>
${телоБлока(b, отклики, раскрыть)}
</article>`;
}
// Короткий блок ленты: схема, главное значение, одно-два предложения и один вопрос. Остальное – под «Подробнее».
function блокКратко(b, номер, отклики, { предложений = 2, пошагово = false } = {}) {
  const а = b.абзацы[0] || null, части = а ? начало(а.текст, предложений) : { начало: '', остаток: '' };
  const замок = b.замок ? `<p class="rz-lock-line">${esc(b.замок.текст)} <button type="button" class="rz-link" data-open="${esc(b.замок.поле)}">${esc(b.замок.кнопка)}</button></p>` : '';
  const внутри = [
    (ОПЛАЧЕНО && а?.подробный && подробныйHtml(а.подробный)) || (части.остаток ? `<p>${esc(части.остаток)}</p>` : ''), b.абзацы.slice(1).map(абзацHtml).join(''), фактыHtml(b), b.доп_схема ? `<div class="rz-b-fig">${b.доп_схема}</div>` : '', практикаHtml(b),
    b.пометки.map((п) => `<p class="rz-note">${esc(п)}</p>`).join(''), b.подробно.map(пунктHtml).join(''), ссылкаHtml(b),
    b.паспорт ? `<div class="rz-d-i"><h4>Паспорт системы</h4><p class="rz-pass-p">${esc(b.паспорт)}</p></div>` : '',
  ].join('');
  return `<article class="rz-b rz-brief${пошагово ? ' rz-step' : ''}" id="b-${esc(b.id)}">
<header class="rz-b-h">${номер ? `<span class="rz-b-n">${String(номер).padStart(2, '0')}</span>` : ''}<div><h3>${esc(b.название)}</h3><p>${esc(b.суть || '')}</p></div></header>
<div class="rz-b-grid">
<div class="rz-b-fig">${фигураHtml(b)}</div>
<div class="rz-b-txt">${b.заголовок ? `<p class="rz-b-title">${esc(b.заголовок)}</p>` : ''}${а?.заголовок ? `<h4>${esc(а.заголовок)}</h4>` : ''}${части.начало ? `<p>${esc(части.начало)}</p>` : ''}
${b.вопрос ? `<div class="rz-q"><span>Вопрос к себе</span><p>${esc(b.вопрос)}</p></div>` : ''}
${!пошагово && b.расхождение ? `<p class="rz-diff">${esc(b.расхождение)}</p>` : ''}${замок}
${внутри && !пошагово ? `<details class="rz-d rz-d-more"><summary>Подробнее</summary>${внутри}</details>` : ''}
${откликHtml(b, отклики, пошагово)}</div>
</div>
</article>`;
}
// Свёрнутая строка: название и главное значение; по нажатию раскрывается блок целиком.
const строкаHtml = (b, отклики) => `<details class="rz-acc" id="b-${esc(b.id)}"><summary><span class="rz-acc-n">${esc(String(b.название).replace(/\s*[(:].*$/, ''))}</span><span class="rz-acc-v">${esc(b.главное || '')}</span></summary><div class="rz-acc-in"><p class="rz-acc-s">${esc(b.суть || '')}</p>${телоБлока(b, отклики)}</div></details>`;
const верхHtml = (карточки) => карточки.map((к) => `<li><a class="rz-tc" href="#b-${esc(к.якорь)}" data-go="b-${esc(к.якорь)}"><span class="rz-tc-z ${к.вид || ''} ${к.стихия ? 'el-' + к.стихия : ''}">${esc(к.знак)}</span><span class="rz-tc-t"><small>${esc(к.метка)}</small><strong>${esc(к.заголовок || '')}</strong>${к.подзаголовок ? `<em>${esc(к.подзаголовок)}</em>` : ''}</span></a></li>`).join('');
const пунктыHtml = (пункты) => пункты.map((x) => `<li><h4>${esc(x.название)}</h4>${x.факт ? `<p class="rz-p-f">${esc(x.факт)}</p>` : ''}${x.заголовок ? `<p class="rz-p-t">${esc(x.заголовок)}</p>` : ''}${x.текст ? `<p>${esc(x.текст)}</p>` : ''}${x.вопрос ? `<p class="rz-p-q">${esc(x.вопрос)}</p>` : ''}</li>`).join('');
const читатьОтклики = () => { try { return JSON.parse(localStorage.getItem(КЛЮЧ_ОТКЛИКОВ) || '{}') || {}; } catch (e) { return {}; } };

// ---------- пошаговый режим: три бесплатных расчёта по очереди, дальше карточка-замок ----------
const склСистем = (n) => { const d = n % 10, dd = n % 100; return d === 1 && dd !== 11 ? 'система' : d >= 2 && d <= 4 && (dd < 12 || dd > 14) ? 'системы' : 'систем'; };
// Карточка оплаты. В ней только названия систем и что каждая показывает: личные значения в разметку не попадают.
// закрытые – системы, которых человек ещё не видел; открытые – бесплатные, показанные коротко (в платной части они идут полностью).
function замокHtml(закрытые, открытые = []) {
  const n = закрытые.length;
  const строка = (b, полностью) => {
    const [имя, что] = ЧТО_ВНУТРИ[b.id] || [String(b.название).replace(/\s*[(:].*$/, ''), b.суть || ''];
    return `<li><span class="rz-lk-n"><b>${esc(имя.replace(/ полностью$/, '') + (полностью ? ' полностью' : ''))}</b>${что ? `: ${esc(что)}` : ''}</span>${полностью ? '' : '<span class="rz-lk-v" aria-hidden="true">скрыто</span><span class="rz-vh">значение закрыто</span>'}</li>`;
  };
  let ещё = [];
  try { ещё = JSON.parse(document.body.dataset.chto || '[]'); } catch (e) { ещё = []; }
  return `<section class="rz-lockcard" id="rz-zamok" aria-labelledby="rz-zamok-h">
<h3 id="rz-zamok-h">Ещё ${n} ${склСистем(n)} по вашей дате</h3>
<div class="rz-lk-top"><a class="btn" href="${esc(ПЛАТА.ссылка)}" data-cta="paywall">${esc(ПЛАТА.кнопка)}</a>${ПЛАТА.цена ? `<span class="rz-cena">${esc(ПЛАТА.цена)}</span>` : ''}</div>
<p class="rz-lk-h">Что вы получите</p>
<ul class="rz-locked">${закрытые.map((b) => строка(b, false)).join('')}${открытые.map((b) => строка(b, true)).join('')}</ul>
${ещё.length ? `<ul class="rz-lk-more">${ещё.map((x) => `<li>${esc(x.tekst || '')}</li>`).join('')}</ul>` : ''}
<div class="rz-lk-top"><a class="btn" href="${esc(ПЛАТА.ссылка)}" data-cta="paywall">${esc(ПЛАТА.кнопка)}</a>${ПЛАТА.цена ? `<span class="rz-cena">${esc(ПЛАТА.цена)}</span>` : ''}</div>
<p class="under">Откроется Telegram. Дату рождения мы туда не передаём.</p>
</section>`;
}
let шаги = null; // { ids: [id бесплатных по порядку], открыто: сколько показано, все: [блоки] }
function бесплатные(вид) {
  const все = [...вид.блоки, ...вид.ещё], ids = [];
  for (const запись of ПЛАТА.порядок) {
    const варианты = запись.split('/').map((x) => x.trim()).filter(Boolean);
    const годные = варианты.map((id) => все.find((b) => b.id === id)).filter(Boolean);
    const выбор = годные.find((b) => !b.замок) || годные[годные.length - 1]; // «а/б»: первый без оговорки «нужно время», иначе последний
    if (выбор && !ids.includes(выбор.id)) ids.push(выбор.id);
  }
  return { ids, все };
}
function показатьШаг(i, прокрутить) {
  const место = $('rz-blocks'); if (!место || !шаги) return;
  let html = '';
  if (i < шаги.ids.length) {
    const b = шаги.все.find((x) => x.id === шаги.ids[i]);
    html = блокКратко(b, i + 1, {}, { предложений: 1, пошагово: true }); // прошлые ответы не подсвечиваем: каждый расчёт начинается с чистого вопроса
  } else if (!$('rz-zamok')) {
    html = замокHtml(шаги.все.filter((b) => !шаги.ids.includes(b.id)), шаги.все.filter((b) => шаги.ids.includes(b.id)));
  }
  if (!html) return;
  место.insertAdjacentHTML('beforeend', html);
  const новый = место.lastElementChild;
  новый.classList.add('rz-in');
  if (прокрутить) кЭлементу(новый);
}
function следующийШаг(система) {
  if (!шаги) return;
  const i = шаги.ids.indexOf(система);
  if (i < 0 || i + 1 < шаги.открыто) return; // уже отвечали на этот блок
  шаги.открыто = i + 2;
  try { sessionStorage.setItem('rz-shag', JSON.stringify({ строка: текущий.строка, открыто: шаги.открыто })); } catch (e) { /* хранилище закрыто */ }
  показатьШаг(i + 1, true);
}

// ---------- расчёт и вывод ----------
let текущий = null; // { вход (как ввёл человек), уточнённый (с поправкой пояса), вид, строка }
async function показать(вход, { прокрутить = true } = {}) {
  const кнопка = $('rz-go');
  кнопка.disabled = true; кнопка.textContent = 'Считаю…';
  сообщить('rz-err', '');
  try {
    const [я, тк] = await Promise.all([ядро(), тексты()]);
    const уточнено = уточнитьПояс(я, вход);
    const р = я.всё(уточнено.вход);
    let сводЯдра = null;
    try { if (typeof я.свод === 'function') сводЯдра = я.свод(уточнено.вход); } catch (e) { сводЯдра = null; }
    const вид = собрать(р, тк, уточнено.вход, я, сводЯдра);
    for (const e of вид.ошибки || []) console.error('Блок не построен:', e);
    if (!вид.блоки.length) throw new Error('пустой результат');
    текущий = { вход, уточнённый: уточнено.вход, вид, строка: вСтроку(вход) };
    запомнить(текущий.строка);
    const заметки = [...уточнено.заметки, ...(р.пометки || []).filter((п) => /неоднозначное|несуществующее/.test(п)).map((п) => `В этот день переводили часы: ${п}.`)];
    написать('rz-tz-note', заметки.join(' '));
    if ($('rz-tz-note')) $('rz-tz-note').hidden = !заметки.length;
    написать('rz-who-line', [датаСловами(вход.дата), вход.время, вход.место?.название || (вход.место ? `${вход.место.широта}, ${вход.место.долгота}` : null)].filter(Boolean).join(' · ') + (вход.время ? '' : ' · время не указано'));
    const отклики = читатьОтклики();
    if (РЕЖИМ.length) {
      // страница одной системы: её блок целиком, остальное – ссылкой на общую страницу
      const все = [...вид.блоки, ...вид.ещё], свои = РЕЖИМ.map((id) => все.find((b) => b.id === id)).filter(Boolean);
      вставить('rz-blocks', свои.length ? свои.map((b) => блокHtml(b, 0, отклики, true)).join('') : '<p class="rz-note">Этот расчёт сейчас на проверке и временно скрыт. Остальные системы по вашей дате доступны по ссылке ниже.</p>');
      const ост = $('rz-ostalnoe'); if (ост) ост.href = new URL(текущий.строка, БАЗА).href;
      if (ЗАМОК) { // своя система бесплатно и целиком, остальные – замком
        вставить('rz-zamok-box', замокHtml(все.filter((b) => !свои.includes(b))));
        const блокСсылки = document.querySelector('.rz-ost'); if (блокСсылки) блокСсылки.hidden = true;
      }
    } else if (ЗАМОК) {
      // общая страница, пошагово: сначала один расчёт; ответ «Узнаёте себя?» открывает следующий
      шаги = { ...бесплатные(вид), открыто: 1 };
      try { const было = JSON.parse(sessionStorage.getItem('rz-shag') || 'null'); if (было && было.строка === текущий.строка) шаги.открыто = Math.min(Math.max(1, было.открыто), шаги.ids.length + 1); } catch (e) { /* начнём с первого */ }
      вставить('rz-blocks', '');
      for (let i = 0; i < шаги.открыто; i++) показатьШаг(i, false);
    } else {
      вставить('rz-top', верхHtml(вид.верх));
      const зачем = $('zachem'), карточки = $('rz-top');
      if (зачем && карточки) карточки.after(зачем); // абзац «Зачем я показываю расчёты» встаёт сразу под тремя карточками
      вставить('rz-blocks', вид.лента.map((b, i) => блокКратко(b, i + 1, отклики)).join(''));
      вставить('rz-extra', вид.прочее.map((b) => строкаHtml(b, отклики)).join(''));
      вставить('rz-svod', вид.свод.строки.map((с) => `<li><span class="rz-svod-z ${с.класс === 'num' ? 'num' : 'el-' + с.класс}">${esc(с.знак)}</span><p>${esc(с.текст)}</p></li>`).join(''));
      написать('rz-svod-q', вид.свод.вопрос);
      // общие подписи – из teksty/stranitsa.json, если он есть; иначе остаётся то, что стоит в разметке
      const пд = тк.stranitsa?.подписи;
      if (пд?.противоречия) написать('rz-contra', пд.противоречия);
      if (пд?.свод?.заголовок) написать('rz-svod-h', пд.свод.заголовок);
      if (пд?.свод?.подзаголовок) написать('rz-svod-sub', пд.свод.подзаголовок);
      if (пд?.главный_вопрос) написать('rz-svod-ql', пд.главный_вопрос);
      показатьГод(я, тк);
      показатьСегодня(я);
      вставить('rz-para-out', ''); if ($('rz-para-out')) $('rz-para-out').hidden = true;
      if ($('rz-karta-prev')) $('rz-karta-prev').hidden = true;
    }
    $('rz-out').hidden = false;
    document.body.classList.add('rz-done');
    if (прокрутить) { const h = $('rz-out-h'); кЭлементу(h); h.focus({ preventScroll: true }); }
  } catch (e) {
    console.error(e);
    сообщить('rz-err', 'Не получилось посчитать. Проверьте дату и попробуйте ещё раз; если не помогает, обновите страницу.');
  } finally {
    кнопка.disabled = false; кнопка.textContent = 'Показать';
  }
}

// ---------- «Ваш год» ----------
function показатьГод(я, тк) {
  const бокс = $('rz-god-box');
  if (!бокс || typeof я.год_вперёд !== 'function') return;
  try {
    const сейчас = new Date(), год = сейчас.getMonth() >= 10 ? сейчас.getFullYear() + 1 : сейчас.getFullYear(); // с ноября показываем следующий год
    const г = собратьГод(я.год_вперёд(текущий.уточнённый, год), тк, текущий.уточнённый, сейчас);
    if (!г.пункты.length) { бокс.hidden = true; return; }
    написать('rz-god-h', `Ваш ${г.год} год`);
    написать('rz-god-v', г.пункты.slice(0, 2).map((x) => x.название.replace(/^Личный год: /, 'личный год ')).join(' · '));
    вставить('rz-god', пунктыHtml(г.пункты));
    написать('rz-god-pass', г.паспорт);
    бокс.hidden = false;
  } catch (e) { console.error('Блок «Ваш год» не построен:', e); бокс.hidden = true; }
}

// ---------- «Сегодня для вас»: счёт на сегодняшний день, только проверенные части, без текстов ----------
function показатьСегодня(я) {
  const бокс = $('rz-segodnya-box');
  if (!бокс || typeof я.сегодня !== 'function') return;
  try {
    const т = я.сегодня(текущий.уточнённый), ok = (x) => x && x.проверено === true;
    const ЗНАК_В = { Овен: 'Овне', Телец: 'Тельце', Близнецы: 'Близнецах', Рак: 'Раке', Лев: 'Льве', Дева: 'Деве', Весы: 'Весах', Скорпион: 'Скорпионе', Стрелец: 'Стрельце', Козерог: 'Козероге', Водолей: 'Водолее', Рыбы: 'Рыбах' };
    const факты = [], коротко = [];
    if (ok(т.нумерология) && т.нумерология.личный_день) { факты.push(['Личный день', `${т.нумерология.личный_день} (личный месяц ${т.нумерология.личный_месяц}, личный год ${т.нумерология.личный_год})`]); коротко.push(`личный день ${т.нумерология.личный_день}`); }
    if (ok(т.луна) && т.луна.знак) { факты.push(['Луна сегодня', `в ${ЗНАК_В[т.луна.знак] || т.луна.знак}, ${т.луна.фаза}${т.луна.луна_в_знаке_рождения ? '; это знак вашей Луны при рождении' : ''}`]); коротко.push(`Луна в ${ЗНАК_В[т.луна.знак] || т.луна.знак}`); коротко.push(т.луна.фаза); }
    if (ok(т.бацзы_дня) && т.бацзы_дня.столп) факты.push(['День по китайскому календарю', `${т.бацзы_дня.столп} – ${т.бацзы_дня.стихия_ствола} ${т.бацзы_дня.полярность}, ${т.бацзы_дня.животное}`]);
    if (ok(т.цолькин) && т.цолькин.знак) факты.push(['День у майя', `${т.цолькин.число} ${т.цолькин.знак}${т.цолькин.день_рождения_по_цолькину ? ' – ваш день рождения по этому счёту' : ''}`]);
    if (!факты.length) { бокс.hidden = true; return; }
    написать('rz-segodnya-v', коротко.join(' · '));
    вставить('rz-segodnya', факты.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join(''));
    бокс.hidden = false;
  } catch (e) { console.error('Блок «Сегодня для вас» не построен:', e); бокс.hidden = true; }
}

// ---------- события основной формы ----------
$('rz-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (ПАРА) { сравнитьИзФормы(); return; }
  const r = прочитатьФорму();
  if (r.ошибка) { сообщить('rz-err', r.ошибка); if (r.поле) r.поле.focus(); return; }
  показать(r.вход);
});
поляДаты('rz', 'rz-err');
if (город1.поле) город1.поле.addEventListener('rz:gorod', () => сообщить('rz-err', ''));
if ($('rz-more')) $('rz-more').addEventListener('toggle', () => { if ($('rz-more').open) города(); });

// ---------- совместимость: вторая дата ----------
const город2 = полеГорода('rz2');

// ---------- страница совместимости: две даты в одной форме ----------
let пара = null; // { в1, в2, строка }
const строкаВторого = (в) => вСтроку(в).replace(/^#/, '').split('&').map((x) => x.replace(/^([a-z0-9]+)=/, '$12=')).join('&');
function второйИзСтроки(строка) {
  const p = new URLSearchParams(String(строка || '').replace(/^#/, '').replace(/\+/g, '%2B')), q = new URLSearchParams();
  for (const [k, v] of p) if (/2$/.test(k) && k !== 'p812') q.set(k.slice(0, -1), v); else if (k === 'p812') q.set('p81', v);
  return изСтроки('#' + q.toString());
}
function второгоВФорму(в) {
  const [г, м, д] = в.дата.split('-').map(Number);
  $('rz2-d').value = д; $('rz2-m').value = String(м); $('rz2-y').value = г;
  if ($('rz2-t')) $('rz2-t').value = в.время || '';
  город2.задать(в.место);
  if ((в.время || в.место) && $('rz2-more')) $('rz2-more').open = true;
}
const парныйПунктHtml = (x, сФигурой) => `<article class="rz-b rz-pair${сФигурой ? '' : ' rz-pair-s'}"${x.id ? ` id="p-${esc(x.id)}"` : ''}>
<header class="rz-b-h"><div><h3>${esc(x.название)}</h3>${x.факт ? `<p>${esc(x.факт)}</p>` : ''}</div></header>
<div class="rz-b-grid">${сФигурой && x.схема ? `<div class="rz-b-fig">${x.схема}${x.примечание ? `<p class="rz-cap">${esc(x.примечание)}</p>` : ''}</div>` : ''}
<div class="rz-b-txt">${x.нужно ? `<p class="rz-note">${esc(x.нужно)}</p>` : ''}${x.заголовок ? `<h4>${esc(x.заголовок)}</h4>` : ''}${x.легко || x.по_разному ? `${x.легко ? `<p><b>Где вам легко.</b> ${esc(x.легко)}</p>` : ''}${x.по_разному ? `<p><b>Где вы устроены по-разному.</b> ${esc(x.по_разному)}</p>` : ''}` : (x.текст ? `<p>${esc(x.текст)}</p>` : '')}
${(x.части || []).map((ч) => `<div class="rz-d-i"><h4>${esc(ч.заголовок)}</h4>${ч.текст ? `<p>${esc(ч.текст)}</p>` : ''}${ч.вопрос ? `<p class="rz-d-q">${esc(ч.вопрос)}</p>` : ''}</div>`).join('')}
${x.вопрос ? `<div class="rz-q"><span>Вопрос друг к другу</span><p>${esc(x.вопрос)}</p></div>` : ''}</div>
</div>
</article>`;
async function показатьПару(в1, в2, { прокрутить = true } = {}) {
  const кнопка = $('rz-go');
  кнопка.disabled = true; кнопка.textContent = 'Считаю…';
  сообщить('rz-err', '');
  try {
    const [я, тк] = await Promise.all([ядро(), тексты()]);
    const у1 = уточнитьПояс(я, в1), у2 = уточнитьПояс(я, в2);
    const п = я.совместимость(у1.вход, у2.вход);
    // круг двух карт для синастрии: положения планет каждого берём из его личного расчёта
    let круг = '';
    try {
      const планеты = (в) => { const з = я.всё(в).западная; return з && з.проверено === true && з.планеты ? ['солнце', 'луна', 'меркурий', 'венера', 'марс', 'юпитер', 'сатурн', 'уран', 'нептун', 'плутон'].filter((k) => з.планеты[k] && (k !== 'луна' || в.время)).map((k) => ({ имя: k, долгота: з.планеты[k].долгота })) : []; };
      const а = планеты(у1.вход), б2 = планеты(у2.вход);
      if (а.length && б2.length) круг = кругДвоих({ первые: а, вторые: б2 });
    } catch (e) { круг = ''; }
    const вид = собратьПаруПолностью(п, тк, { точно1: Boolean(в1.время && в1.место), точно2: Boolean(в2.время && в2.место), время1: Boolean(в1.время), время2: Boolean(в2.время), круг });
    if (!вид.сферы.length && !вид.верх.length) throw new Error('нет проверенных блоков совместимости');
    пара = { в1, в2, строка: `${вСтроку(в1)}&${строкаВторого(в2)}` };
    запомнить(пара.строка);
    const кто = (в) => [датаСловами(в.дата), в.время, в.место?.название].filter(Boolean).join(', ');
    написать('rz-who-line', `Первый: ${кто(в1)}. Второй: ${кто(в2)}.`);
    const заметки = [...у1.заметки.map((x) => `Первый человек: ${x}`), ...у2.заметки.map((x) => `Второй человек: ${x}`)];
    написать('rz-tz-note', заметки.join(' ')); if ($('rz-tz-note')) $('rz-tz-note').hidden = !заметки.length;
    написать('rz-sf-ogovorka', вид.оговорка);
    if ($('rz-sf-bez')) { $('rz-sf-bez').hidden = !вид.без_времени; написать('rz-sf-bez-t', вид.без_времени ? `${вид.без_времени} С временем разбор станет полнее.` : ''); }
    // шапка пары: одна схема на двоих
    вставить('rz-shapka', `<div class="rz-shapka">${вид.шапка.map((x, i) => `<div class="rz-sh-col"><p class="rz-sh-who">${esc(x.кто)}</p><p class="rz-sh-date">${esc(датаСловами((i ? в2 : в1).дата).replace(/ года$/, ''))}</p>
<div class="rz-sh-z">${x.путь != null ? `<span class="rz-duo-z num">${esc(x.путь)}<small>число пути</small></span>` : ''}${x.стихия ? `<span class="rz-duo-z han el-${esc(x.стихия.класс)}">${esc(x.стихия.знак)}<small>${esc(x.стихия.имя)}</small></span>` : ''}</div>
<dl class="rz-sh-dl">${x.солнце ? `<div><dt>Солнце</dt><dd>${esc(x.солнце)}</dd></div>` : ''}${x.луна ? `<div><dt>Луна</dt><dd>${esc(x.луна)}</dd></div>` : ''}${x.год ? `<div><dt>Год</dt><dd>${esc(x.год)}</dd></div>` : ''}</dl></div>`).join('')}</div>`);
    const сфераHtml = (с) => `<section class="rz-sf" id="sf-${esc(с.якорь)}"><h3>${esc(с.заголовок)}</h3>${с.вступление ? `<p class="rz-sf-in">${esc(с.вступление)}</p>` : ''}
${с.факты.map((ф) => `<div class="rz-fakt">${ф.заголовок ? `<h4>${esc(ф.заголовок)}</h4>` : ''}<p class="rz-fakt-src">${esc(ф.источник)}</p><p>${esc(ф.текст)}</p></div>`).join('')}
${с.вопрос ? `<div class="rz-q"><span>Вопрос к паре</span><p>${esc(с.вопрос)}</p></div>` : ''}
${с.практика ? `<div class="rz-practice"><span>Практика для двоих${с.практика.название ? `: ${esc(с.практика.название.toLowerCase())}` : ''}</span><p>${esc(с.практика.текст)}</p></div>` : ''}</section>`;
    const открытые = ПАРА_ПЛАТНО ? вид.сферы.slice(0, 2) : вид.сферы, закрытые = ПАРА_ПЛАТНО ? вид.сферы.slice(2) : [];
    вставить('rz-toc', `${открытые.map((с) => `<a href="#sf-${esc(с.якорь)}" data-go="sf-${esc(с.якорь)}">${esc(с.заголовок)}</a>`).join('')}${ПАРА_ПЛАТНО ? '' : '<a href="#po-sistemam" data-go="po-sistemam">По системам</a>'}`);
    вставить('rz-blocks', открытые.map(сфераHtml).join(''));
    const поСистемам = $('po-sistemam');
    if (ПАРА_ПЛАТНО) {
      вставить('rz-nizhe', ''); if (поСистемам) поСистемам.hidden = true;
      вставить('rz-zamok-box', закрытые.length ? `<section class="rz-lockcard" id="rz-zamok"><h3>Ещё ${закрытые.length} ${закрытые.length === 1 ? 'сфера' : закрытые.length < 5 ? 'сферы' : 'сфер'} вашего разбора</h3><ul class="rz-locked">${закрытые.map((x) => `<li><span class="rz-lk-n"><b>${esc(x.заголовок)}</b></span><span class="rz-lk-v" aria-hidden="true">скрыто</span></li>`).join('')}<li><span class="rz-lk-n"><b>По системам</b>: числа, знаки и таблицы</span><span class="rz-lk-v" aria-hidden="true">скрыто</span></li></ul><div class="rz-lk-top"><a class="btn" href="${esc(ПЛАТА.ссылка)}" data-cta="sovm">${esc(ПЛАТА.кнопка)}</a>${ПЛАТА.цена ? `<span class="rz-cena">${esc(ПЛАТА.цена)}</span>` : ''}</div></section>` : '');
    } else {
      вставить('rz-nizhe', `${вид.верх.map((x) => парныйПунктHtml(x, true)).join('')}${вид.ниже.map((x) => парныйПунктHtml(x, false)).join('')}${вид.таблицы.map((x) => `<div class="rz-d-i rz-tab"><h4>${esc(x.название)}</h4>${x.html}</div>`).join('')}`);
      if (поСистемам) { поСистемам.hidden = !(вид.верх.length || вид.ниже.length || вид.таблицы.length); поСистемам.open = false; }
    }
    написать('rz-para-pass', вид.паспорт);
    $('rz-out').hidden = false;
    if (прокрутить) { const h = $('rz-out-h'); кЭлементу(h); h.focus({ preventScroll: true }); }
  } catch (e) {
    console.error(e);
    сообщить('rz-err', 'Не получилось посчитать. Проверьте обе даты и попробуйте ещё раз.');
  } finally {
    кнопка.disabled = false; кнопка.textContent = 'Сравнить';
  }
}
function сравнитьИзФормы() {
  const r1 = прочитатьФорму();
  if (r1.ошибка) { сообщить('rz-err', `Первый человек: ${r1.ошибка}`); if (r1.поле) r1.поле.focus(); return; }
  const r2 = прочитатьДату('rz2');
  if (r2.ошибка) { сообщить('rz-err', `Второй человек: ${r2.ошибка}`); ($('rz2-d') && (r2.поле || $('rz2-d'))).focus(); return; }
  if (!город2.место() && город2.текст()) { сообщить('rz-err', 'Второй человек: выберите город из списка под полем или сотрите его.'); город2.поле.focus(); return; }
  показатьПару(r1.вход, { дата: r2.дата, время: r2.время, место: город2.место() });
}
if (ПАРА) {
  if ($('rz2-m') && !$('rz2-m').options.length) $('rz2-m').innerHTML = поля.м.innerHTML;
  поляДаты('rz2', 'rz-err');
  if ($('rz2-more')) $('rz2-more').addEventListener('toggle', () => { if ($('rz2-more').open) города(); });
}
if ($('rz2-form')) {
  if ($('rz2-m') && !$('rz2-m').options.length) $('rz2-m').innerHTML = поля.м.innerHTML;
  поляДаты('rz2', 'rz2-err');
  if ($('rz2-more')) $('rz2-more').addEventListener('toggle', () => { if ($('rz2-more').open) города(); });
  $('rz2-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!текущий) return;
    const r = прочитатьДату('rz2');
    if (r.ошибка) { сообщить('rz2-err', r.ошибка); if (r.поле) r.поле.focus(); return; }
    if (!город2.место() && город2.текст()) { сообщить('rz2-err', 'Выберите город из списка под полем или сотрите его.'); город2.поле.focus(); return; }
    сообщить('rz2-err', '');
    try {
      const [я, тк] = await Promise.all([ядро(), тексты()]);
      const второй = уточнитьПояс(я, { дата: r.дата, время: r.время, место: город2.место() }).вход;
      const п = собратьПару(я.совместимость(текущий.уточнённый, второй), тк);
      if (!п.пункты.length) throw new Error('нет проверенных блоков совместимости');
      вставить('rz-para-out', `<p class="rz-para-who">Вы: ${esc(датаСловами(текущий.вход.дата))}. Второй человек: ${esc(датаСловами(r.дата))}.</p><ul class="rz-punkty">${пунктыHtml(п.пункты)}</ul><details class="rz-pass"><summary>Как это считается</summary><p>${esc(п.паспорт)}</p></details>`);
      $('rz-para-out').hidden = false;
      кЭлементу($('rz-para-out'));
    } catch (e) {
      console.error(e);
      сообщить('rz2-err', 'Не получилось посчитать совместимость. Проверьте вторую дату.');
    }
  });
}

// ---------- картинка-карта ----------
if ($('rz-karta-btn')) {
  $('rz-karta-btn').addEventListener('click', async () => {
    if (!текущий) return;
    const статус = $('rz-karta-st');
    try {
      const { нарисоватьКарту, скачатьКарту } = await import('./karta.mjs');
      const сДатой = $('rz-karta-data') && $('rz-karta-data').checked;
      const canvas = нарисоватьКарту(данныеКарты(текущий.вид), сДатой ? датаСловами(текущий.вход.дата) : null);
      const размер = await скачатьКарту(canvas, сДатой ? 'karta-po-date-rozhdeniya-s-datoj.png' : 'karta-po-date-rozhdeniya.png');
      const превью = $('rz-karta-prev');
      if (превью) { const img = new Image(); img.src = canvas.toDataURL('image/png'); img.alt = 'Карта по дате рождения: главные значения расчёта'; img.width = 1080; img.height = 1350; превью.replaceChildren(img); превью.hidden = false; }
      if (статус) статус.textContent = `Картинка сохранена (${Math.round(размер / 1024)} КБ). Если скачивание не началось, нажмите на картинку и удерживайте, чтобы сохранить.`;
    } catch (e) {
      console.error(e);
      if (статус) статус.textContent = 'Не получилось собрать картинку в этом браузере.';
    }
  });
}

// ---------- кнопки внутри результата ----------
document.addEventListener('click', (ev) => {
  const t = ev.target;
  const go = t.closest('[data-go]');
  if (go) { ev.preventDefault(); const цель = $(go.dataset.go); if (цель && цель.tagName === 'DETAILS') цель.open = true; кЭлементу(цель); return; }
  const open = t.closest('[data-open]');
  if (open) {
    if ($('rz-more')) $('rz-more').open = true;
    города();
    const поле = open.dataset.open === 'город' ? город1.поле : поля.т;
    кЭлементу($('forma'));
    setTimeout(() => поле && поле.focus({ preventScroll: true }), 350);
    return;
  }
  const дальше = t.closest('[data-dalshe]');
  if (дальше) { if (ЗАМОК && !РЕЖИМ.length) следующийШаг(дальше.closest('.rz-fb').dataset.fb); return; }
  const fb = t.closest('.rz-fb button');
  if (fb) {
    const бокс = fb.closest('.rz-fb'), система = бокс.dataset.fb, ответ = fb.dataset.v;
    бокс.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === fb)));
    бокс.querySelector('.rz-fb-ok').textContent = 'Отмечено';
    try { const все = читатьОтклики(); все[система] = ответ; localStorage.setItem(КЛЮЧ_ОТКЛИКОВ, JSON.stringify(все)); } catch (e) { /* хранилище закрыто – не страшно */ }
    // событие для счётчика, если он подключён; дата рождения в событие не попадает
    if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: 'raschet_otklik', sistema: система, otvet: ответ });
    document.dispatchEvent(new CustomEvent('raschet:otklik', { detail: { sistema: система, otvet: ответ } }));
    if (ЗАМОК && !РЕЖИМ.length) следующийШаг(система);
  }
});
if ($('rz-edit')) $('rz-edit').addEventListener('click', () => { кЭлементу($('forma')); setTimeout(() => поля.д.focus({ preventScroll: true }), 350); });
if ($('rz-copy')) {
  $('rz-copy').addEventListener('click', async () => {
    const строка = ПАРА ? пара?.строка : текущий?.строка;
    if (!строка) return;
    const ссылка = location.origin + location.pathname + строка, статус = $('rz-copied');
    try {
      await navigator.clipboard.writeText(ссылка);
      статус.textContent = ПАРА ? 'Ссылка скопирована. В ней есть обе даты: отправляйте тем, кому доверяете.' : 'Ссылка скопирована. В ней есть ваша дата: отправляйте тем, кому доверяете.';
    } catch (e) {
      // буфер обмена недоступен: показываем ссылку, чтобы её можно было скопировать руками
      статус.innerHTML = '<label>Скопируйте ссылку на свой расчёт:<input type="text" readonly class="rz-link-field"></label>';
      const поле = статус.querySelector('input'); поле.value = ссылка; поле.focus(); поле.select();
    }
  });
}

// ---------- абзац «Зачем я показываю расчёты»: свёрнут до двух строк ----------
const зачемБлок = $('zachem');
if (зачемБлок) {
  const кнопкаЕщё = зачемБлок.querySelector('[data-more]');
  зачемБлок.classList.add('clamp');
  const раскрытьЗачем = () => { зачемБлок.classList.remove('clamp'); if (кнопкаЕщё) кнопкаЕщё.hidden = true; };
  if (кнопкаЕщё) { кнопкаЕщё.hidden = false; кнопкаЕщё.addEventListener('click', раскрытьЗачем); }
  document.querySelectorAll('a[href="#zachem"]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); раскрытьЗачем(); кЭлементу(зачемБлок); }));
}

// ---------- запуск ----------
const сохранённый = изСтроки(вспомнить());
if (ПАРА) {
  const второй = второйИзСтроки(вспомнить());
  if (сохранённый) вФорму(сохранённый);
  if (второй) второгоВФорму(второй);
  if (сохранённый && второй) показатьПару(сохранённый, второй, { прокрутить: false });
  else (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => { ядро().catch(() => {}); тексты(); });
} else if (сохранённый) { вФорму(сохранённый); показать(сохранённый, { прокрутить: false }); } else {
  // подгружаем ядро заранее, пока человек вводит дату
  (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => { ядро().catch(() => {}); тексты(); });
}
