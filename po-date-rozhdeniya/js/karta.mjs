// karta.mjs – «Сохранить карту картинкой»: PNG 1080×1350, рисуется в браузере на canvas и никуда не отправляется.
// Дата рождения на картинку не попадает, пока человек сам не поставит галочку.

const Ш = 1080, В = 1350;
const ЦВЕТ = { фон: '#17332c', песок: '#e3c28c', песокТёмный: '#c9a468', текст: '#f6f1e7', тихий: '#c5d0c9', wood: '#3f7d5a', fire: '#b9523c', earth: '#a9792f', metal: '#7d848d', water: '#2c6490' };
const ЗАСЕЧКИ = 'Georgia, "Times New Roman", "Songti SC", "Noto Serif CJK SC", "PingFang SC", serif';
const ГРОТЕСК = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const ЗНАКИ = '"Apple Symbols", "Segoe UI Symbol", "Noto Sans Symbols 2", "DejaVu Sans", sans-serif';

// текст по центру, ужимается до ширины; возвращает использованный размер
function строка(ctx, текст, x, y, размер, шрифт, цвет, ширина, вес = 400) {
  let r = размер;
  do { ctx.font = `${вес} ${r}px ${шрифт}`; r -= 2; } while (ширина && ctx.measureText(текст).width > ширина && r > 14);
  ctx.fillStyle = цвет; ctx.fillText(текст, x, y);
  return r + 2;
}
function перенос(ctx, текст, ширина, макс = 2) {
  const слова = String(текст).split(' '), строки = [];
  let тек = '';
  for (const с of слова) {
    if (тек && ctx.measureText(`${тек} ${с}`).width > ширина) { строки.push(тек); тек = с; } else тек = тек ? `${тек} ${с}` : с;
  }
  if (тек) строки.push(тек);
  return строки.slice(0, макс);
}

// данные: { верх: [{метка, знак, заголовок, подзаголовок, вид, стихия}], значения: [{метка, значение}] }, дата: строка или null
export function нарисоватьКарту(данные, дата = null) {
  const c = document.createElement('canvas');
  c.width = Ш; c.height = В;
  const ctx = c.getContext('2d');
  ctx.fillStyle = ЦВЕТ.фон; ctx.fillRect(0, 0, Ш, В);
  ctx.strokeStyle = ЦВЕТ.песокТёмный; ctx.lineWidth = 2; ctx.strokeRect(36, 36, Ш - 72, В - 72);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

  if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
  строка(ctx, 'КАРТА ПО ДАТЕ РОЖДЕНИЯ', Ш / 2, 128, 30, ГРОТЕСК, ЦВЕТ.песок, 900);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  if (дата) строка(ctx, дата, Ш / 2, 182, 34, ЗАСЕЧКИ, ЦВЕТ.тихий, 900);

  // три главные карточки
  const верх = (данные.верх || []).slice(0, 3), шаг = (Ш - 120) / Math.max(верх.length, 1);
  верх.forEach((к, i) => {
    const x = 60 + шаг * i + шаг / 2, y = 345, r = 104;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = к.вид === 'han' && ЦВЕТ[к.стихия] ? ЦВЕТ[к.стихия] : ЦВЕТ.песок; ctx.fill();
    const светлый = к.вид === 'han' && ЦВЕТ[к.стихия];
    const размер = к.вид === 'rim' ? (String(к.знак).length > 4 ? 54 : String(к.знак).length > 2 ? 68 : 86) : к.вид === 'sym' ? 130 : String(к.знак).length > 1 ? 92 : 116;
    ctx.textBaseline = 'middle';
    строка(ctx, String(к.знак).replace('︎', ''), x, y + (к.вид === 'han' ? 4 : 6), размер, к.вид === 'sym' ? ЗНАКИ : ЗАСЕЧКИ, светлый ? '#ffffff' : ЦВЕТ.фон, r * 1.7);
    ctx.textBaseline = 'alphabetic';
    строка(ctx, к.метка, x, y + r + 54, 26, ГРОТЕСК, ЦВЕТ.песок, шаг - 24);
    ctx.font = `400 38px ${ЗАСЕЧКИ}`;
    const строки = перенос(ctx, к.заголовок || '', шаг - 30);
    строки.forEach((s, n) => строка(ctx, s, x, y + r + 104 + n * 44, 38, ЗАСЕЧКИ, ЦВЕТ.текст, шаг - 24));
    if (к.подзаголовок && строки.length < 2) строка(ctx, к.подзаголовок, x, y + r + 104 + строки.length * 44, 24, ГРОТЕСК, ЦВЕТ.тихий, шаг - 24);
  });

  // разделитель
  ctx.strokeStyle = 'rgba(227, 194, 140, 0.45)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(110, 650); ctx.lineTo(Ш - 110, 650); ctx.stroke();

  // значения: два столбца
  const зн = (данные.значения || []).slice(0, 8), рядов = Math.ceil(зн.length / 2), шагY = рядов > 3 ? 128 : 150;
  ctx.textAlign = 'left';
  зн.forEach((з, i) => {
    const x = i % 2 === 0 ? 110 : 580, y = 728 + Math.floor(i / 2) * шагY;
    ctx.font = `400 24px ${ГРОТЕСК}`; ctx.fillStyle = ЦВЕТ.песок; ctx.fillText(з.метка, x, y);
    let r = 36;
    do { ctx.font = `400 ${r}px ${ЗАСЕЧКИ}`; r -= 2; } while (ctx.measureText(з.значение).width > 400 && r > 18);
    ctx.fillStyle = ЦВЕТ.текст; ctx.fillText(з.значение, x, y + 48);
  });

  ctx.textAlign = 'center';
  строка(ctx, 'Традиции о дате рождения: зеркало для вопроса к себе, не прогноз', Ш / 2, В - 122, 24, ГРОТЕСК, ЦВЕТ.тихий, 900);
  строка(ctx, 'doseev.com/po-date-rozhdeniya', Ш / 2, В - 74, 26, ГРОТЕСК, ЦВЕТ.песок, 900);
  return c;
}

// Отдаёт файл человеку: скачивание через временную ссылку. Возвращает обещание с размером файла в байтах.
export function скачатьКарту(canvas, имя = 'karta-po-date-rozhdeniya.png') {
  return new Promise((готово, сбой) => {
    canvas.toBlob((blob) => {
      if (!blob) { сбой(new Error('картинка не собралась')); return; }
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = имя; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      готово(blob.size);
    }, 'image/png');
  });
}
