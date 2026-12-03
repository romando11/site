// ephem.mjs – положения светил: видимые геоцентрические эклиптические долготы на эклиптику и равноденствие даты.
// Основа – astronomy-engine (MIT, Don Cross), файл vendor/astronomy.mjs. Swiss Ephemeris не используется.

import * as A from './vendor/astronomy.mjs';
import { норм360, разность } from './time.mjs';

export { A as Астрономия };

const РАД = Math.PI / 180;

export const ТЕЛА = ['солнце', 'луна', 'меркурий', 'венера', 'марс', 'юпитер', 'сатурн', 'уран', 'нептун', 'плутон'];
const ТЕЛО_БИБЛ = {
  солнце: A.Body.Sun, луна: A.Body.Moon, меркурий: A.Body.Mercury, венера: A.Body.Venus, марс: A.Body.Mars,
  юпитер: A.Body.Jupiter, сатурн: A.Body.Saturn, уран: A.Body.Uranus, нептун: A.Body.Neptune, плутон: A.Body.Pluto,
};

export const время = (дата) => A.MakeTime(дата instanceof Date ? дата : new Date(дата));

// Видимая долгота и широта тела (градусы), эклиптика даты.
export function положение(тело, дата) {
  const t = время(дата);
  if (тело === 'солнце') {
    const s = A.SunPosition(t);
    return { долгота: норм360(s.elon), широта: s.elat };
  }
  if (тело === 'луна') {
    const m = A.EclipticGeoMoon(t);
    return { долгота: норм360(m.lon), широта: m.lat };
  }
  const v = A.GeoVector(ТЕЛО_БИБЛ[тело], t, true); // со световым временем и аберрацией
  const e = A.Ecliptic(v);
  return { долгота: норм360(e.elon), широта: e.elat };
}

export const долгота = (тело, дата) => положение(тело, дата).долгота;

// Суточная скорость по долготе (градусы в сутки), центральная разность ±30 минут.
export function скорость(функцияДолготы, дата) {
  const мс = дата instanceof Date ? дата.getTime() : дата;
  const h = 30 * 60000;
  return разность(функцияДолготы(new Date(мс + h)), функцияДолготы(new Date(мс - h))) * 24;
}

// Средний восходящий узел Луны (Meeus, Astronomical Algorithms, гл. 47), равноденствие даты.
export function среднийУзел(дата) {
  const T = время(дата).tt / 36525;
  return норм360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000);
}

// Истинный (оскулирующий) восходящий узел: линия пересечения мгновенной плоскости орбиты Луны с эклиптикой даты.
export function истинныйУзел(дата) {
  const t = время(дата);
  const st = A.GeoMoonState(t); // EQJ
  const rot = A.Rotation_EQJ_ECT(t);
  const r = A.RotateVector(rot, new A.Vector(st.x, st.y, st.z, t));
  const v = A.RotateVector(rot, new A.Vector(st.vx, st.vy, st.vz, t));
  // момент импульса h = r × v; узел = z × h
  const hx = r.y * v.z - r.z * v.y;
  const hy = r.z * v.x - r.x * v.z;
  return норм360(Math.atan2(hx, -hy) / РАД);
}

// Все точки сразу: { имя: { долгота, широта, скорость, ретроградность } }.
export function всеТела(дата) {
  const d = дата instanceof Date ? дата : new Date(дата);
  const out = {};
  for (const имя of ТЕЛА) {
    const p = положение(имя, d);
    const ск = скорость((x) => долгота(имя, x), d);
    out[имя] = { долгота: p.долгота, широта: p.широта, скорость: ск, ретроградность: ск < 0 };
  }
  const ист = истинныйУзел(d);
  const ср = среднийУзел(d);
  out.северный_узел = { долгота: ист, широта: 0, скорость: скорость(истинныйУзел, d), ретроградность: скорость(истинныйУзел, d) < 0 };
  out.южный_узел = { долгота: норм360(ист + 180), широта: 0, скорость: out.северный_узел.скорость, ретроградность: out.северный_узел.ретроградность };
  out.северный_узел_средний = { долгота: ср, широта: 0, скорость: -0.05295, ретроградность: true };
  return out;
}

// Наклон эклиптики и нутация: { истинный, средний, нутация_долготы (градусы) }.
export function наклон(дата) {
  const e = A.e_tilt(время(дата));
  return { истинный: e.tobl, средний: e.mobl, нутация_долготы: e.dpsi / 3600 };
}

// Местное звёздное время (градусы), истинное (с нутацией). Долгота: восток +.
export function звёздноеВремяГрад(дата, долготаМеста) {
  return норм360(A.SiderealTime(время(дата)) * 15 + долготаМеста);
}

// Момент, когда видимая долгота Солнца равна цель (градусы), поиск от начала вперёд на предел суток.
export function поискДолготыСолнца(цель, начало, предел = 40) {
  const r = A.SearchSunLongitude(норм360(цель), время(начало), предел);
  return r ? r.date : null;
}

// Фаза Луны: угол Луна − Солнце по долготе (0 – новолуние, 180 – полнолуние).
export const уголФазы = (дата) => A.MoonPhase(время(дата));

// Ближайшее новолуние не позже даты (или строго следующее после).
export function новолуниеДо(дата) {
  const d = дата instanceof Date ? дата : new Date(дата);
  const r = A.SearchMoonPhase(0, время(new Date(d.getTime() - 30 * 86400000)), 31);
  let тек = r ? r.date : null;
  // может найтись предыдущее, если до даты их два
  if (тек) {
    const след = A.SearchMoonPhase(0, время(new Date(тек.getTime() + 86400000)), 31);
    if (след && след.date.getTime() <= d.getTime()) тек = след.date;
  }
  return тек;
}
export function новолуниеПосле(дата) {
  const r = A.SearchMoonPhase(0, время(дата), 31);
  return r ? r.date : null;
}

// Восходы Луны между двумя моментами для наблюдателя.
export function восходыЛуны(широта, долготаМеста, от, до) {
  const набл = new A.Observer(широта, долготаМеста, 0);
  const out = [];
  let t = время(от);
  const конец = (до instanceof Date ? до : new Date(до)).getTime();
  for (let i = 0; i < 40; i++) {
    const r = A.SearchRiseSet(A.Body.Moon, набл, +1, t, 3);
    if (!r || r.date.getTime() > конец) break;
    out.push(r.date);
    t = время(new Date(r.date.getTime() + 60000));
  }
  return out;
}

// Уравнение времени (минуты): истинное солнечное время − среднее.
export function уравнениеВремени(дата) {
  const t = время(дата);
  const экв = A.Equator(A.Body.Sun, t, new A.Observer(0, 0, 0), true, true);
  const gast = A.SiderealTime(t); // часы
  let ч = gast - экв.ra; // часовой угол Солнца на Гринвиче
  const ut = ((t.ut % 1) + 1.5) % 1 * 24; // часы UT
  let разн = (ч + 12) - ut; // истинное солнечное − UT
  разн = ((разн + 12) % 24 + 24) % 24 - 12;
  return разн * 60;
}
