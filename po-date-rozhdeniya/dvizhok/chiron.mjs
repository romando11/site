// chiron.mjs – положение Хирона. В astronomy-engine Хирона нет, поэтому берутся векторы состояния из JPL Horizons (каждые 5 лет)
// и интегрируются до нужного момента встроенным в astronomy-engine интегратором движения малого тела в поле Солнца и планет.
import * as A from './vendor/astronomy.mjs';
import { ХИРОН_ВЕКТОРЫ } from './chiron-data.mjs';
import { норм360, разность } from './time.mjs';

const C = A.C_AUDAY; // скорость света, а. е. в сутки
const ШАГ_СУТОК = 2;
const кэш = new Map();

// Гелиоцентрическое состояние Хирона (экватор J2000) на момент времени astronomy-engine.
function гелио(t) {
  const ключ = Math.round(t.tt * 1440);
  if (кэш.has(ключ)) return кэш.get(ключ);
  const jd = t.tt + 2451545.0;
  const первая = ХИРОН_ВЕКТОРЫ[0][0], последняя = ХИРОН_ВЕКТОРЫ[ХИРОН_ВЕКТОРЫ.length - 1][0];
  if (jd < первая - 1000 || jd > последняя + 1000) throw new Error('Хирон: дата вне диапазона 1897–2102');
  let ближайшая = ХИРОН_ВЕКТОРЫ[0];
  for (const строка of ХИРОН_ВЕКТОРЫ) if (Math.abs(строка[0] - jd) < Math.abs(ближайшая[0] - jd)) ближайшая = строка;
  const [jd0, x, y, z, vx, vy, vz] = ближайшая;
  const t0 = A.AstroTime.FromTerrestrialTime(jd0 - 2451545.0);
  const sim = new A.GravitySimulator(A.Body.Sun, t0, [new A.StateVector(x, y, z, vx, vy, vz, t0)]);
  const всего = t.tt - t0.tt;
  const шагов = Math.max(1, Math.ceil(Math.abs(всего) / ШАГ_СУТОК));
  let состояние = null;
  for (let i = 1; i <= шагов; i++) состояние = sim.Update(A.AstroTime.FromTerrestrialTime(t0.tt + (всего * i) / шагов))[0];
  if (кэш.size > 200) кэш.clear();
  кэш.set(ключ, состояние);
  return состояние;
}

// Видимая геоцентрическая эклиптическая долгота и широта Хирона (эклиптика даты), со световым временем и аберрацией.
function видимое(t, s, сдвигСуток = 0) {
  const tt = t.tt + сдвигСуток;
  const t1 = сдвигСуток ? A.AstroTime.FromTerrestrialTime(tt) : t;
  const земля = A.HelioState(A.Body.Earth, t1);
  // Хирон на момент tt − световое время (линейная экстраполяция от состояния s: за часы движение малого тела прямолинейно с запасом)
  let gx = s.x + s.vx * сдвигСуток - земля.x, gy = s.y + s.vy * сдвигСуток - земля.y, gz = s.z + s.vz * сдвигСуток - земля.z;
  const lt = Math.hypot(gx, gy, gz) / C;
  gx -= s.vx * lt; gy -= s.vy * lt; gz -= s.vz * lt;
  const r = Math.hypot(gx, gy, gz);
  // годичная аберрация: направление смещается на скорость Земли, делённую на скорость света
  const ax = gx / r + земля.vx / C, ay = gy / r + земля.vy / C, az = gz / r + земля.vz / C;
  const e = A.Ecliptic(new A.Vector(ax, ay, az, t1));
  return { долгота: норм360(e.elon), широта: e.elat };
}

export function хирон(дата) {
  const t = A.MakeTime(дата instanceof Date ? дата : new Date(дата));
  const s = гелио(t);
  const сейчас = видимое(t, s);
  const dt = 1 / 24;
  const скорость = разность(видимое(t, s, dt).долгота, видимое(t, s, -dt).долгота) / (2 * dt);
  return { долгота: сейчас.долгота, широта: сейчас.широта, скорость, ретроградность: скорость < 0 };
}
