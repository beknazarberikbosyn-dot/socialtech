// Task templates: every topic × three difficulties, with different numbers each time.
// A generated task is fully described by its id ("g.<topic>.<level>.<seed>"), so the
// student's device, the server and the teacher panel all rebuild exactly the same task.
// This is what lets the diagnostic ask a second question, a repeat run differ from the
// first one, and the three checks (before / after / later) use different tasks.

import { TASKS, type L10n, type Task } from "./graph.js";

export type Difficulty = -1 | 0 | 1;

type R = { int: (a: number, b: number) => number; pick: <T>(xs: T[]) => T };
type Out = { text: L10n; answer: number; step: string; why: string; choices?: string[]; pisa?: boolean };
type Tpl = (r: R) => Out;

function rng(seed: number): R {
  // neighbouring seeds must not give look-alike tasks
  let s = Math.imul(seed + 1, 0x9e3779b1) ^ (seed >>> 7);
  const next = () => {
    let t = (s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next();
  const int = (a: number, b: number) => a + Math.floor(next() * (b - a + 1));
  return { int, pick: (xs) => xs[int(0, xs.length - 1)] };
}

const L = (ru: string, kk: string, en: string): L10n => ({ ru, kk, en });
/** 3 → "3", −3 → "−3", 0.5 → "0,5" */
const n = (x: number) => String(Math.round(x * 1e6) / 1e6).replace("-", "−").replace(".", ",");
/** number inside an expression: negative in brackets */
const br = (x: number) => (x < 0 ? `(${n(x)})` : n(x));
const plus = (x: number) => (x < 0 ? `− ${n(-x)}` : `+ ${n(x)}`);
const calc = (expr: string): L10n => L(`Вычисли ${expr}.`, `${expr} есепте.`, `Calculate ${expr}.`);
const solve = (eq: string): L10n => L(`Реши уравнение ${eq}.`, `${eq} теңдеуін шеш.`, `Solve ${eq}.`);
const ineq = (eq: string): L10n => L(`Реши неравенство ${eq}.`, `${eq} теңсіздігін шеш.`, `Solve ${eq}.`);
const asFraction = (t: L10n): L10n =>
  L(`${t.ru} Ответ можно записать дробью (3/4) или десятичной дробью.`, `${t.kk} Жауапты бөлшекпен (3/4) немесе ондық бөлшекпен жаз.`, `${t.en} Write the answer as a fraction (3/4) or a decimal.`);

/** Shuffles choices; the right one is first in `opts`. */
function choose(r: R, opts: string[]): { choices: string[]; answer: number } {
  const xs = [...opts];
  for (let i = xs.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return { choices: xs, answer: xs.indexOf(opts[0]) };
}
const rays = (r: R, sign: ">" | "<", v: number) => choose(r, [`x ${sign} ${n(v)}`, `x ${sign === ">" ? "<" : ">"} ${n(v)}`, `x ${sign} ${n(-v)}`, `x ${sign === ">" ? "<" : ">"} ${n(-v)}`]);
/** Russian plural: 1 ученик, 2 ученика, 5 учеников. */
const pl = (x: number, one: string, few: string, many: string) => {
  const [a, b] = [x % 10, x % 100];
  return `${x} ${a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many}`;
};
const time = (h: number, m: number) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

const T: Record<string, [Tpl, Tpl, Tpl]> = {
  "r-find": [
    (r) => {
      const [bread, milk, rice, oil] = [r.int(15, 22) * 10, r.int(38, 48) * 10, r.int(60, 75) * 10, r.int(100, 130) * 10];
      const [ru, kk, en, a, b] = r.pick([
        ["рис дороже молока", "Күріш сүттен", "is rice than milk", rice, milk],
        ["масло дороже хлеба", "Май наннан", "is oil than bread", oil, bread],
        ["масло дороже риса", "Май күріштен", "is oil than rice", oil, rice],
      ] as [string, string, string, number, number][]);
      return {
        pisa: true, answer: a - b, step: `${a} − ${b}`, why: `${a} − ${b} = ${a - b}`,
        text: L(`Ценник в магазине: хлеб — ${bread} ₸, молоко — ${milk} ₸, рис — ${rice} ₸, масло — ${oil} ₸. На сколько тенге ${ru}?`,
          `Дүкендегі баға: нан — ${bread} ₸, сүт — ${milk} ₸, күріш — ${rice} ₸, май — ${oil} ₸. ${kk} неше теңгеге қымбат?`,
          `Shop prices: bread ${bread} ₸, milk ${milk} ₸, rice ${rice} ₸, oil ${oil} ₸. How many tenge more expensive ${en}?`),
      };
    },
    (r) => {
      const h0 = r.int(6, 8);
      const hs = [h0, h0 + 2, h0 + 5, h0 + 8, h0 + 11];
      const ms = hs.map(() => r.int(1, 5) * 10 - 5);
      const dur = r.pick([40, 50, 70, 80]);
      const k = r.int(1, 3);
      const by = Math.ceil((hs[k] * 60 + ms[k] + dur) / 60) * 60; // the next full hour after arrival
      const list = hs.map((x, i) => time(x, ms[i])).join(", ");
      return {
        pisa: true, answer: hs[k], step: `${time(hs[k], ms[k])} + ${dur} → ${time(Math.floor((hs[k] * 60 + ms[k] + dur) / 60), (hs[k] * 60 + ms[k] + dur) % 60)}`, why: `${time(hs[k], ms[k])} → ${hs[k]}`,
        text: L(`Автобусы отправляются в ${list}. В пути ${dur} мин. Нужно приехать не позже ${time(by / 60, 0)}. Во сколько отправляется последний подходящий автобус? (запиши только часы)`,
          `Автобустар ${list} уақытында шығады. Жол — ${dur} мин. ${time(by / 60, 0)}-ден кешікпей жету керек. Соңғы қолайлы автобус сағат нешеде шығады? (тек сағатты жаз)`,
          `Buses leave at ${list}. The trip takes ${dur} min. You must arrive no later than ${time(by / 60, 0)}. When does the last suitable bus leave? (write the hour only)`),
      };
    },
    (r) => {
      const [a, b, start, over] = [r.int(18, 22), r.int(24, 28), r.int(1000, 2000), r.int(2, 9) * 10];
      const used = 100 + over;
      const sum = 100 * a + over * b;
      return {
        pisa: true, answer: sum, step: `${start + used} − ${start} = ${used} = 100 + ${over}`, why: `100 · ${a} + ${over} · ${b} = ${sum}`,
        text: L(`Тариф: первые 100 кВт·ч — по ${a} ₸, всё сверх 100 кВт·ч — по ${b} ₸. Счётчик: было ${start}, стало ${start + used}. Сколько тенге платить?`,
          `Тариф: алғашқы 100 кВт·сағ — ${a} ₸-ден, 100-ден асқаны — ${b} ₸-ден. Есептегіш: басында ${start}, соңында ${start + used}. Қанша теңге төлеу керек?`,
          `Tariff: the first 100 kWh cost ${a} ₸ each, everything above 100 kWh costs ${b} ₸ each. The meter went from ${start} to ${start + used}. How many tenge to pay?`),
      };
    },
  ],
  "r-interpret": [
    (r) => {
      const [a, b] = [r.int(2, 4), r.int(3, 12)];
      return {
        pisa: true, answer: a * b, step: `1 → ${a}`, why: `${a} · ${b} = ${a * b}`,
        text: L(`Инструкция: «Норма — ${a} мешка удобрения на 1 гектар». У фермера ${b} га. Сколько мешков нужно по норме?`,
          `Нұсқаулық: «Норма — 1 гектарға ${a} қап тыңайтқыш». Фермерде ${b} га бар. Норма бойынша неше қап керек?`,
          `Instructions: “The norm is ${a} bags of fertiliser per hectare.” A farmer has ${b} ha. How many bags does the norm require?`),
      };
    },
    (r) => {
      const [seats, full] = [r.pick([18, 25, 40, 45]), r.int(2, 5)];
      const kids = seats * full + r.int(1, seats - 2);
      return {
        pisa: true, answer: full + 1, step: `${seats} · ${full} = ${seats * full} < ${kids}`, why: `${seats} · ${full} < ${kids} → ${full} + 1 = ${full + 1}`,
        text: L(`На экскурсию ${kids % 10 === 1 && kids % 100 !== 11 ? "едет" : "едут"} ${pl(kids, "ученик", "ученика", "учеников")}. В одном автобусе ${pl(seats, "место", "места", "мест")}, стоять нельзя. Сколько автобусов нужно заказать?`,
          `Экскурсияға ${kids} оқушы барады. Бір автобуста ${seats} орын бар, тұруға болмайды. Неше автобус керек?`,
          `${kids} students go on a trip. One bus has ${seats} seats and nobody may stand. How many buses are needed?`),
      };
    },
    (r) => {
      const limit = r.pick([5000, 8000, 10000]);
      const enough = r.int(0, 1) === 1;
      const price = limit + (enough ? r.int(1, 5) * 1000 : -r.int(1, 4) * 500);
      const pay = enough ? price * 0.9 : price;
      return {
        pisa: true, answer: pay, step: enough ? `${price} ≥ ${limit}` : `${price} < ${limit}`, why: enough ? `${price} · 0,9 = ${pay}` : `${price} < ${limit} → ${pay}`,
        text: L(`Объявление: «Скидка 10% на покупки от ${limit} ₸». Покупка стоит ${price} ₸. Сколько тенге заплатит покупатель?`,
          `Хабарландыру: «${limit} ₸-ден басталатын сатып алуға 10% жеңілдік». Сатып алу құны — ${price} ₸. Сатып алушы қанша теңге төлейді?`,
          `Notice: “10% off purchases of ${limit} ₸ or more.” The purchase costs ${price} ₸. How many tenge does the customer pay?`),
      };
    },
  ],
  fractions: [
    (r) => {
      const d = r.pick([4, 5, 8, 10]);
      const a = r.int(1, d - 2);
      const b = r.int(1, d - 1 - a);
      return { text: asFraction(calc(`${a}/${d} + ${b}/${d}`)), answer: (a + b) / d, step: `(${a} + ${b})/${d}`, why: `${a + b}/${d} = ${n((a + b) / d)}` };
    },
    (r) => {
      const [p, q, all] = r.pick([[4, 5, 20], [2, 5, 10], [4, 10, 20], [8, 5, 40], [8, 4, 8], [2, 8, 8]]);
      const odd = (x: number) => r.pick(Array.from({ length: x - 1 }, (_, i) => i + 1).filter((i) => x === 5 || (i % 2 && i % 5)));
      const [a, b] = [odd(p), odd(q)];
      const [x, y] = [(a * all) / p, (b * all) / q];
      const minus = x > y && r.int(0, 1) === 1;
      const v = (minus ? x - y : x + y) / all;
      const s = minus ? "−" : "+";
      return { text: asFraction(calc(`${a}/${p} ${s} ${b}/${q}`)), answer: v, step: `${x}/${all} ${s} ${y}/${all}`, why: `${minus ? x - y : x + y}/${all} = ${n(v)}` };
    },
    (r) => {
      const [a, b, k, c] = [r.int(1, 5), r.pick([3, 7]), r.int(2, 4), r.pick([1, 2, 5])];
      const v = (a * k) / c;
      return { text: asFraction(calc(`(${a}/${b}) : (${c}/${b * k})`)), answer: v, step: `${a}/${b} · ${b * k}/${c}`, why: `${a * k}/${c} = ${n(v)}` };
    },
  ],
  negatives: [
    (r) => {
      const [a, b] = [r.int(5, 20), r.int(2, 18)];
      return { text: calc(`−${a} + ${b}`), answer: b - a, step: `−${a} → +${b}`, why: `−${a} + ${b} = ${n(b - a)}` };
    },
    (r) => {
      const [a, b] = [-r.int(2, 9), r.pick([-1, 1]) * r.int(2, 9)];
      return { text: calc(`${br(a)} · ${br(b)}`), answer: a * b, step: `${-a} · ${Math.abs(b)} = ${Math.abs(a * b)}`, why: `${br(a)} · ${br(b)} = ${n(a * b)}` };
    },
    (r) => {
      const [a, b, c] = [r.int(3, 15), r.int(2, 6), r.int(2, 6)];
      return { text: calc(`−${a} − (−${b}) · ${c}`), answer: b * c - a, step: `(−${b}) · ${c} = −${b * c}`, why: `−${a} + ${b * c} = ${n(b * c - a)}` };
    },
  ],
  percent: [
    (r) => {
      const [p, k] = [r.pick([5, 10, 15, 20, 30, 40]), r.int(2, 9) * 100];
      return { text: L(`Найди ${p}% от ${k}.`, `${k} санының ${p}%-ын тап.`, `Find ${p}% of ${k}.`), answer: (p * k) / 100, step: `1% = ${k / 100}`, why: `${k / 100} · ${p} = ${(p * k) / 100}` };
    },
    (r) => {
      const [p, k] = [r.pick([10, 20, 25, 30]), r.int(4, 30) * 1000];
      const v = (k * (100 - p)) / 100;
      return {
        pisa: true, answer: v, step: `${p}% = ${(k * p) / 100}`, why: `${k} − ${(k * p) / 100} = ${v}`,
        text: L(`Обувь стоила ${k} ₸. Скидка ${p}%. Сколько тенге она стоит теперь?`, `Аяқ киім ${k} ₸ тұрды. Жеңілдік — ${p}%. Енді қанша теңге тұрады?`, `Shoes cost ${k} ₸. The discount is ${p}%. What do they cost now, in tenge?`),
      };
    },
    (r) => {
      const [base, p] = [r.pick([20, 40, 60, 80, 100, 120, 200]), r.pick([5, 10, 15, 20, 25, 30])];
      const now = base + (base * p) / 100;
      return {
        pisa: true, answer: p, step: `${n(now)} − ${base} = ${n(now - base)}`, why: `${n(now - base)} : ${base} · 100 = ${p}`,
        text: L(`В кружок ходили ${base} человек, стали ходить ${n(now)}. На сколько процентов выросло число участников?`,
          `Үйірмеге ${base} адам қатысатын, енді ${n(now)} адам. Қатысушылар неше пайызға көбейді?`, `A club had ${base} members and now has ${n(now)}. By what percentage did it grow?`),
      };
    },
  ],
  ratio: [
    (r) => {
      const [k, a, b] = [r.int(2, 6), r.int(2, 4), r.int(5, 9)];
      return {
        answer: k * b, step: `${k * a} : ${a} = ${k}`, why: `${k} · ${b} = ${k * b}`,
        text: L(`На ${a} л сока нужно ${pl(k * a, "яблоко", "яблока", "яблок")}. Сколько яблок нужно на ${b} л?`, `${a} л шырынға ${k * a} алма керек. ${b} л-ге неше алма керек?`, `${a} l of juice take ${k * a} apples. How many apples for ${b} l?`),
      };
    },
    (r) => {
      const [km, cm] = [r.pick([1, 2, 3, 5]), r.int(3, 12)];
      const s = `1 : ${km}00 000`;
      return {
        pisa: true, answer: km * cm, step: `1 см = ${km} км`, why: `${km} · ${cm} = ${km * cm}`,
        text: L(`Масштаб карты ${s}. На карте между сёлами ${cm} см. Сколько километров между ними?`, `Карта масштабы ${s}. Картада ауылдар арасы ${cm} см. Олардың арасы неше километр?`, `The map scale is ${s}. Two villages are ${cm} cm apart on the map. How many kilometres is that?`),
      };
    },
    (r) => {
      const [a, b, k] = [r.int(2, 4), r.int(5, 7), r.int(3, 9)];
      return {
        pisa: true, answer: a * k, step: `${(a + b) * k} : (${a} + ${b}) = ${k}`, why: `${a} · ${k} = ${a * k}`,
        text: L(`Цемент и песок смешивают в отношении ${a} : ${b}. Всего нужно ${(a + b) * k} кг смеси. Сколько килограммов цемента взять?`, `Цемент пен құмды ${a} : ${b} қатынасында араластырады. Барлығы ${(a + b) * k} кг қоспа керек. Неше килограмм цемент алу керек?`, `Cement and sand are mixed ${a} : ${b}. You need ${(a + b) * k} kg in total. How many kilograms of cement?`),
      };
    },
  ],
  expressions: [
    (r) => {
      const [a, b, x] = [r.int(2, 9), r.int(1, 12), r.int(2, 8)];
      return { text: L(`Найди значение ${a}x − ${b} при x = ${x}.`, `x = ${x} болғанда ${a}x − ${b} мәнін тап.`, `Find the value of ${a}x − ${b} when x = ${x}.`), answer: a * x - b, step: `${a} · ${x} = ${a * x}`, why: `${a * x} − ${b} = ${n(a * x - b)}` };
    },
    (r) => {
      const [base, q, d] = [r.pick([2, 3, 5, 10]), r.int(2, 5), r.int(1, 3)];
      const p = q + d;
      const s = "⁰¹²³⁴⁵⁶⁷⁸⁹";
      return { text: calc(`${base}${s[p]} : ${base}${s[q]}`), answer: base ** (p - q), step: `${p} − ${q} = ${p - q}`, why: `${base}${s[p - q]} = ${base ** (p - q)}` };
    },
    (r) => {
      const [a, x] = [r.int(2, 6), r.int(3, 12)];
      return {
        answer: 2 * a * x + a * a, step: `(x + ${a})² = x² + ${2 * a}x + ${a * a}`, why: `${2 * a} · ${x} + ${a * a} = ${2 * a * x + a * a}`,
        text: L(`Найди значение (x + ${a})² − x² при x = ${x}.`, `x = ${x} болғанда (x + ${a})² − x² мәнін тап.`, `Find the value of (x + ${a})² − x² when x = ${x}.`),
      };
    },
  ],
  "linear-eq": [
    (r) => {
      const [a, x, b] = [r.int(2, 7), r.int(2, 9), r.int(1, 12)];
      return { text: solve(`${a}x + ${b} = ${a * x + b}`), answer: x, step: `${a}x = ${a * x}`, why: `x = ${a * x} : ${a} = ${x}` };
    },
    (r) => {
      const [a, x, c] = [r.int(2, 6), -r.int(1, 7), r.int(1, 9)];
      return { text: solve(`${c} − ${a}x = ${c - a * x}`), answer: x, step: `−${a}x = ${-a * x}`, why: `x = ${-a * x} : (−${a}) = ${n(x)}` };
    },
    (r) => {
      const [a, b] = [r.int(3, 7), r.int(1, 4)];
      const c = a - r.pick([1, 2]);
      const v = (a * b) / (a - c);
      return { text: solve(`${a}(x − ${b}) = ${c === 1 ? "" : c}x`), answer: v, step: `${a - c === 1 ? "" : a - c}x = ${a * b}`, why: `x = ${n(v)}` };
    },
  ],
  stats: [
    (r) => {
      const xs = [r.int(20, 24), r.int(25, 28), r.int(29, 31), r.int(32, 35), r.int(36, 40)];
      const shown = [xs[3], xs[0], xs[4], xs[2], xs[1]];
      return { pisa: true, text: L(`Температура за 5 дней: ${shown.join(", ")} °C. Найди медиану (число в середине упорядоченного ряда).`, `5 күндегі температура: ${shown.join(", ")} °C. Медиананы тап (реттелген қатардың ортасындағы сан).`, `Temperatures over 5 days: ${shown.join(", ")} °C. Find the median (the middle number of the sorted list).`), answer: xs[2], step: xs.join(" < "), why: `${xs.join(", ")} → ${xs[2]}` };
    },
    (r) => {
      const [m, a, b] = [r.int(20, 60), r.int(1, 6), r.int(2, 9)];
      const xs = [m - a, m + b, m + a, m - b];
      return { pisa: true, text: L(`Собрано картофеля за 4 дня (мешков): ${xs.join(", ")}. Найди среднее за день.`, `4 күнде жиналған картоп (қап): ${xs.join(", ")}. Күндік орташа мәнін тап.`, `Bags of potatoes over 4 days: ${xs.join(", ")}. Find the daily mean.`), answer: m, step: `${xs.join(" + ")} = ${4 * m}`, why: `${4 * m} : 4 = ${m}` };
    },
    (r) => {
      const [m, a, b] = [r.int(60, 80), r.int(2, 9), r.int(3, 12)];
      const [x, y] = [m - a, m - b];
      const z = 3 * m - x - y;
      return { pisa: true, text: L(`За два теста ученик получил ${x} и ${pl(y, "балл", "балла", "баллов")}. Сколько баллов нужно за третий тест, чтобы среднее стало ${m}?`, `Оқушы екі тестте ${x} және ${y} балл алды. Орташасы ${m} болуы үшін үшінші тестте неше балл керек?`, `A student scored ${x} and ${y} in two tests. What third score makes the mean ${m}?`), answer: z, step: `3 · ${m} = ${3 * m}`, why: `${3 * m} − ${x} − ${y} = ${z}` };
    },
  ],
  sqrt: [
    (r) => {
      const a = r.int(4, 25);
      return { text: calc(`√${a * a}`), answer: a, step: `? · ? = ${a * a}`, why: `${a} · ${a} = ${a * a} → ${a}` };
    },
    (r) => {
      const [a, b] = [r.int(3, 9), r.int(2, 9)];
      return { text: calc(`√${a * a} · √${b * b}`), answer: a * b, step: `√${a * a} = ${a}`, why: `${a} · ${b} = ${a * b}` };
    },
    (r) => {
      const [m, k] = [r.pick([2, 3, 5]), r.int(2, 6)];
      return { text: calc(`√${m * k * k} · √${m}`), answer: m * k, step: `√(${m * k * k} · ${m})`, why: `√${m * m * k * k} = ${m * k}` };
    },
  ],
  "word-problems": [
    (r) => {
      const [p, q] = [r.int(2, 9) * 100, r.int(3, 8)];
      const paid = Math.ceil((p * q + 100) / 1000) * 1000;
      return { pisa: true, text: L(`Купили ${pl(q, "тетрадь", "тетради", "тетрадей")} по ${p} ₸ и дали кассиру ${paid} ₸. Сколько тенге сдачи?`, `${p} ₸-ден ${q} дәптер алып, кассирге ${paid} ₸ берді. Қайтарымы неше теңге?`, `You buy ${q} notebooks at ${p} ₸ each and pay with ${paid} ₸. How much change, in tenge?`), answer: paid - p * q, step: `${p} · ${q} = ${p * q}`, why: `${paid} − ${p * q} = ${paid - p * q}` };
    },
    (r) => {
      const [x, p, c] = [r.int(4, 12), r.int(3, 9) * 500, r.int(2, 6) * 500];
      return { pisa: true, text: L(`За доставку берут ${c} ₸, один мешок угля стоит ${p} ₸. Семья заплатила ${x * p + c} ₸. Сколько мешков купили?`, `Жеткізу — ${c} ₸, бір қап көмір — ${p} ₸. Отбасы ${x * p + c} ₸ төледі. Неше қап алды?`, `Delivery costs ${c} ₸ and one bag of coal ${p} ₸. A family paid ${x * p + c} ₸. How many bags did they buy?`), answer: x, step: `${x * p + c} − ${c} = ${x * p}`, why: `${x * p} : ${p} = ${x}` };
    },
    (r) => {
      const [x, k, a] = [r.int(4, 12), r.int(2, 3), r.int(2, 9)];
      const all = x + k * x + a;
      return { pisa: true, text: L(`Из двух классов на автобусе ездят ${pl(all, "ученик", "ученика", "учеников")}. Во втором на ${a} больше, чем ${k === 2 ? "удвоенное" : "утроенное"} число из первого. Сколько их в первом классе?`, `Екі сыныпта автобуспен жүретін ${all} оқушы бар. Екіншісінде біріншісінен ${k} есе көп және тағы ${a} оқушы. Бірінші сыныпта нешеу?`, `Two classes have ${all} students who take the bus. The second has ${a} more than ${k} times the first. How many are in the first class?`), answer: x, step: `x + ${k}x + ${a} = ${all}`, why: `${all - a} : ${k + 1} = ${x}` };
    },
  ],
  "linear-func": [
    (r) => {
      const [k, b, x] = [r.int(2, 6), r.int(-5, 9) || 1, r.int(2, 7)];
      return { text: L(`Функция y = ${k}x ${plus(b)}. Найди y при x = ${x}.`, `y = ${k}x ${plus(b)}. x = ${x} болғанда y-ті тап.`, `y = ${k}x ${plus(b)}. Find y when x = ${x}.`), answer: k * x + b, step: `${k} · ${x} = ${k * x}`, why: `${k * x} ${plus(b)} = ${k * x + b}` };
    },
    (r) => {
      const [k, b, d] = [r.int(5, 15) * 10, r.int(3, 8) * 100, r.int(3, 9)];
      return { pisa: true, text: L(`Цена такси: y = ${k}x + ${b}, где x — километры. На сколько тенге дороже поездка, если ехать на ${d} км дальше?`, `Такси бағасы: y = ${k}x + ${b}, мұнда x — километр. ${d} км артық жүрсе, баға неше теңгеге өседі?`, `Taxi price: y = ${k}x + ${b}, x in kilometres. How much more is a trip that is ${d} km longer, in tenge?`), answer: k * d, step: `1 км → ${k}`, why: `${k} · ${d} = ${k * d}` };
    },
    (r) => {
      const [k, x1, dx, y1] = [r.pick([-3, -2, 2, 3, 4]), r.int(0, 4), r.int(2, 5), r.int(1, 9)];
      const y2 = y1 + k * dx;
      return { text: L(`Прямая y = kx + b проходит через точки (${x1}; ${y1}) и (${x1 + dx}; ${n(y2)}). Найди k.`, `y = kx + b түзуі (${x1}; ${y1}) және (${x1 + dx}; ${n(y2)}) нүктелері арқылы өтеді. k-ны тап.`, `The line y = kx + b passes through (${x1}; ${y1}) and (${x1 + dx}; ${n(y2)}). Find k.`), answer: k, step: `(${n(y2)} − ${y1}) : (${x1 + dx} − ${x1})`, why: `${n(y2 - y1)} : ${dx} = ${n(k)}` };
    },
  ],
  "lin-ineq": [
    (r) => {
      const [v, a] = [r.int(2, 9), r.int(2, 9)];
      return { text: ineq(`x + ${a} > ${v + a}`), ...rays(r, ">", v), step: `x > ${v + a} − ${a}`, why: `x > ${v}` };
    },
    (r) => {
      const [a, v, b] = [r.int(2, 6), r.int(2, 8), r.int(1, 9)];
      const s = r.pick([">", "<"] as const);
      return { text: ineq(`${a}x − ${b} ${s} ${a * v - b}`), ...rays(r, s, v), step: `${a}x ${s} ${a * v}`, why: `x ${s} ${v}` };
    },
    (r) => {
      const [a, v] = [r.int(2, 7), r.int(2, 8)];
      const s = r.pick([">", "<"] as const);
      const flip = s === ">" ? "<" : ">";
      return { text: ineq(`−${a}x ${s} ${a * v}`), ...rays(r, flip, -v), step: `: (−${a}), ${s} → ${flip}`, why: `x ${flip} −${v}` };
    },
  ],
  "quadratic-eq": [
    (r) => {
      const [a, c] = [r.int(3, 12), r.int(1, 9)];
      const eq = `x² − ${c} = ${a * a - c}`;
      return { text: L(`Найди положительный корень уравнения ${eq}.`, `${eq} теңдеуінің оң түбірін тап.`, `Find the positive root of ${eq}.`), answer: a, step: `x² = ${a * a}`, why: `√${a * a} = ${a}` };
    },
    (r) => {
      const p = r.int(1, 6);
      const q = p + r.int(1, 5);
      return { text: L(`Найди больший корень уравнения x² − ${p + q}x + ${p * q} = 0.`, `x² − ${p + q}x + ${p * q} = 0 теңдеуінің үлкен түбірін тап.`, `Find the larger root of x² − ${p + q}x + ${p * q} = 0.`), answer: q, step: `x₁ + x₂ = ${p + q}, x₁ · x₂ = ${p * q}`, why: `${p} + ${q} = ${p + q}, ${p} · ${q} = ${p * q} → ${q}` };
    },
    (r) => {
      const [a, p] = [r.int(2, 3), r.int(1, 6)];
      const q = p + r.int(1, 4);
      const eq = `${a}x² + ${a * (q - p)}x − ${a * p * q} = 0`;
      return { text: L(`Найди положительный корень уравнения ${eq}.`, `${eq} теңдеуінің оң түбірін тап.`, `Find the positive root of ${eq}.`), answer: p, step: `x² + ${q - p}x − ${p * q} = 0`, why: `x₁ = −${q}, x₂ = ${p}` };
    },
  ],
  probability: [
    (r) => {
      const [k, all] = [r.int(1, 9), r.pick([10, 20, 25, 50])];
      return { text: asFraction(L(`Из ${all} билетов выигрышных ${k}. Какова вероятность вытянуть выигрышный?`, `${all} билеттің ${k}-і ұтады. Ұтатын билет шығу ықтималдығы қандай?`, `${k} of ${all} tickets win. What is the probability of drawing a winning one?`)), answer: k / all, step: `${k} / ${all}`, why: `${k}/${all} = ${n(k / all)}` };
    },
    (r) => {
      const all = r.pick([5, 8, 10, 20]);
      const k = r.int(2, all - 2);
      return { text: asFraction(L(`В мешке лежат шары: ${k} красных и ${all - k} синих. Какова вероятность вытащить красный?`, `Қапта ${k} қызыл және ${all - k} көк шар бар. Қызыл шар шығу ықтималдығы қандай?`, `A bag has ${k} red and ${all - k} blue balls. What is the probability of drawing a red one?`)), answer: k / all, step: `${k} + ${all - k} = ${all}`, why: `${k}/${all} = ${n(k / all)}` };
    },
    (r) => {
      const all = r.pick([10, 20, 25, 40]);
      const [a, b] = [r.int(2, 4), r.int(2, 5)];
      return { text: asFraction(L(`В мешке лежат шары: ${a} красных, ${b} синих и ${all - a - b} белых. Какова вероятность вытащить НЕ белый?`, `Қапта ${a} қызыл, ${b} көк және ${all - a - b} ақ шар бар. АҚ ЕМЕС шар шығу ықтималдығы қандай?`, `A bag has ${a} red, ${b} blue and ${all - a - b} white balls. What is the probability of drawing one that is NOT white?`)), answer: (a + b) / all, step: `${a} + ${b} = ${a + b}`, why: `${a + b}/${all} = ${n((a + b) / all)}` };
    },
  ],
  systems: [
    (r) => {
      const [y, d] = [r.int(1, 9), r.int(1, 8)];
      const x = y + d;
      const s = `x + y = ${x + y}, x − y = ${d}`;
      return { text: L(`Реши систему: ${s}. Найди x.`, `Жүйені шеш: ${s}. x-ті тап.`, `Solve the system: ${s}. Find x.`), answer: x, step: `2x = ${2 * x}`, why: `${2 * x} : 2 = ${x}` };
    },
    (r) => {
      const [x, y] = [r.int(2, 6) * 100, r.int(1, 5) * 50];
      return { pisa: true, text: L(`3 тетради и 1 ручка стоят ${3 * x + y} ₸, 1 тетрадь и 1 ручка — ${x + y} ₸. Сколько тенге стоит ручка?`, `3 дәптер мен 1 қалам — ${3 * x + y} ₸, 1 дәптер мен 1 қалам — ${x + y} ₸. Қалам неше теңге тұрады?`, `3 notebooks and 1 pen cost ${3 * x + y} ₸; 1 notebook and 1 pen cost ${x + y} ₸. How much is the pen, in tenge?`), answer: y, step: `2 · x = ${2 * x}`, why: `${x + y} − ${x} = ${y}` };
    },
    (r) => {
      const [x, y] = [r.int(1, 6), r.int(1, 6)];
      const s = `3x + 2y = ${3 * x + 2 * y}, 5x − 2y = ${n(5 * x - 2 * y)}`;
      return { text: L(`Реши систему: ${s}. Найди y.`, `Жүйені шеш: ${s}. y-ті тап.`, `Solve the system: ${s}. Find y.`), answer: y, step: `8x = ${8 * x}`, why: `(${3 * x + 2 * y} − ${3 * x}) : 2 = ${y}` };
    },
  ],
  progressions: [
    (r) => {
      const [a, d, k] = [r.int(1, 9), r.int(2, 6), r.int(5, 10)];
      return { text: L(`Арифметическая прогрессия: a₁ = ${a}, d = ${d}. Найди член с номером ${k}.`, `Арифметикалық прогрессия: a₁ = ${a}, d = ${d}. ${k}-мүшесін тап.`, `Arithmetic progression: a₁ = ${a}, d = ${d}. Find term number ${k}.`), answer: a + d * (k - 1), step: `${a} + ${d} · ${k - 1}`, why: `${a} + ${d * (k - 1)} = ${a + d * (k - 1)}` };
    },
    (r) => {
      const [a, d, k] = [r.int(3, 12), r.int(2, 5), r.pick([4, 6, 8])];
      const last = a + d * (k - 1);
      return { pisa: true, text: L(`В первый день ученик решил ${pl(a, "задачу", "задачи", "задач")}, каждый следующий день — на ${d} больше. Сколько задач он решил за ${pl(k, "день", "дня", "дней")}?`, `Оқушы бірінші күні ${a} есеп шығарды, әр келесі күні ${d}-ге көп. ${k} күнде барлығы неше есеп шығарды?`, `A student solved ${a} tasks on day one and ${d} more each next day. How many in ${k} days?`), answer: ((a + last) * k) / 2, step: `a = ${last}`, why: `(${a} + ${last}) · ${k} : 2 = ${((a + last) * k) / 2}` };
    },
    (r) => {
      const [d, i, g, a] = [r.int(2, 7), r.int(2, 4), r.int(3, 5), r.int(1, 9)];
      const ai = a + d * (i - 1);
      return { text: L(`В арифметической прогрессии член № ${i} равен ${ai}, член № ${i + g} равен ${ai + d * g}. Найди разность d.`, `Арифметикалық прогрессияда ${i}-мүшесі ${ai}-ге, ${i + g}-мүшесі ${ai + d * g}-ге тең. d айырмасын тап.`, `In an arithmetic progression term ${i} is ${ai} and term ${i + g} is ${ai + d * g}. Find the difference d.`), answer: d, step: `${ai + d * g} − ${ai} = ${d * g}`, why: `${d * g} : ${g} = ${d}` };
    },
  ],
  "quadratic-ineq": [
    (r) => {
      const [a, less] = [r.int(2, 12), r.int(0, 1) === 1];
      const [inside, outside] = [`(−${a}; ${a})`, `(−∞; −${a}) ∪ (${a}; +∞)`];
      return { text: ineq(`x² ${less ? "<" : ">"} ${a * a}`), ...choose(r, [less ? inside : outside, less ? outside : inside, `(−∞; ${a})`, `(${a}; +∞)`]), step: `x² = ${a * a} → x = ±${a}`, why: less ? inside : outside };
    },
    (r) => {
      const p = r.int(1, 5);
      const q = p + r.int(1, 5);
      return { text: ineq(`x² − ${p + q}x + ${p * q} < 0`), ...choose(r, [`(${p}; ${q})`, `(−∞; ${p}) ∪ (${q}; +∞)`, `(${q}; +∞)`, `(−∞; ${p})`]), step: `x₁ = ${p}, x₂ = ${q}`, why: `(${p}; ${q})` };
    },
    (r) => {
      const p = r.int(1, 5);
      const q = p + r.int(1, 5);
      return { text: ineq(`−x² + ${p + q}x − ${p * q} < 0`), ...choose(r, [`(−∞; ${p}) ∪ (${q}; +∞)`, `(${p}; ${q})`, `(${q}; +∞)`, `(−∞; ${p})`]), step: `x² − ${p + q}x + ${p * q} > 0`, why: `(−∞; ${p}) ∪ (${q}; +∞)` };
    },
  ],
};

/** Two general hints per topic; the third one is the first step of this very task. */
const HINTS: Record<string, [L10n, L10n]> = {
  "r-find": [L("Какие данные из текста нужны для ответа, а какие лишние?", "Жауапқа мәтіндегі қандай деректер керек, қайсысы артық?", "Which data in the text do you need, and which are extra?"), L("Выпиши нужные числа и подпиши, что они значат.", "Керек сандарды жазып, нені білдіретінін белгіле.", "Write down the numbers you need and what they mean.")],
  "r-interpret": [L("Прочитай условие ещё раз. Какое слово задаёт правило?", "Шартты қайта оқы. Ережені қай сөз береді?", "Read it again. Which word sets the rule?"), L("Проверь, подходит ли твой ответ к жизни, а не только к счёту.", "Жауабың тек есепке емес, өмірге де сай ма?", "Check that your answer makes sense in real life, not only in arithmetic.")],
  fractions: [L("Складывать можно дроби с общим знаменателем, а деление — это умножение на перевёрнутую.", "Қосу үшін ортақ бөлім керек, ал бөлу — аударылған бөлшекке көбейту.", "To add, use a common denominator; to divide, multiply by the flipped fraction."), L("Запиши одну дробь-ответ и сократи её.", "Жауапты бір бөлшекпен жазып, қысқарт.", "Write the answer as one fraction and simplify it.")],
  negatives: [L("Сначала реши, какой знак будет у ответа.", "Алдымен жауаптың таңбасын анықта.", "First decide the sign of the answer."), L("Минус на минус даёт плюс. Умножение делаем раньше сложения.", "Минусты минусқа көбейтсе — плюс. Көбейту қосудан бұрын орындалады.", "Minus times minus is plus. Multiply before you add.")],
  percent: [L("1% — это сотая часть числа. От какого числа считаем?", "1% — санның жүзден бірі. Қай саннан есептейміз?", "1% is one hundredth. One hundredth of which number?"), L("Процент изменения считают от старого значения.", "Өзгеріс пайызы ескі мәннен есептеледі.", "Percentage change is counted from the old value.")],
  ratio: [L("Найди, сколько приходится на одну часть.", "Бір бөлікке қанша келетінін тап.", "Find how much one part is."), L("Умножь одну часть на нужное количество частей.", "Бір бөлікті керек бөлік санына көбейт.", "Multiply one part by the number of parts.")],
  expressions: [L("Подставь число вместо буквы и следи за порядком действий.", "Әріптің орнына санды қойып, амалдар ретін сақта.", "Put the number in place of the letter and keep the order of operations."), L("При делении степеней с одним основанием показатели вычитаются.", "Негізі бірдей дәрежелерді бөлгенде көрсеткіштер азайтылады.", "When dividing powers of one base, subtract the exponents.")],
  "linear-eq": [L("Собери x слева, числа справа.", "x-ті сол жаққа, сандарды оң жаққа жина.", "Gather x on the left and numbers on the right."), L("При переносе через «=» знак меняется.", "«=» арқылы көшіргенде таңба өзгереді.", "The sign changes when a term crosses “=”.")],
  stats: [L("Среднее = сумма : количество.", "Орташа = қосынды : саны.", "Mean = sum : count."), L("Для медианы сначала поставь числа по порядку.", "Медиана үшін алдымен сандарды ретімен қой.", "For the median, sort the numbers first.")],
  sqrt: [L("Какое число, умноженное само на себя, даёт число под корнем?", "Қай санды өзіне көбейтсе, түбір астындағы сан шығады?", "Which number times itself gives the number under the root?"), L("√a · √b = √(a · b).", "√a · √b = √(a · b).", "√a · √b = √(a · b).")],
  "word-problems": [L("Обозначь неизвестное буквой x. Что именно ты ищешь?", "Белгісізді x деп белгіле. Нақты нені іздейсің?", "Call the unknown x. What exactly are you looking for?"), L("Запиши условие одним равенством.", "Шартты бір теңдікпен жаз.", "Write the story as one equation.")],
  "linear-func": [L("k показывает, на сколько меняется y, когда x растёт на 1.", "k — x 1-ге өскенде y қаншаға өзгеретінін көрсетеді.", "k tells how y changes when x grows by 1."), L("k = изменение y : изменение x.", "k = y өзгерісі : x өзгерісі.", "k = change in y : change in x.")],
  "lin-ineq": [L("Реши как уравнение, но следи за знаком.", "Теңдеу сияқты шеш, бірақ таңбаны қадағала.", "Solve it like an equation, but watch the sign."), L("При делении на отрицательное число знак неравенства переворачивается.", "Теріс санға бөлгенде теңсіздік таңбасы аударылады.", "Dividing by a negative number flips the inequality.")],
  "quadratic-eq": [L("Подбери два числа по сумме и произведению (теорема Виета).", "Қосындысы мен көбейтіндісі бойынша екі сан тап (Виет теоремасы).", "Find two numbers by their sum and product (Vieta)."), L("Если все коэффициенты делятся на одно число, сначала раздели.", "Барлық коэффициент бір санға бөлінсе, алдымен бөл.", "If all coefficients share a factor, divide by it first.")],
  probability: [L("Вероятность = подходящие исходы : все исходы.", "Ықтималдық = қолайлы нәтижелер : барлық нәтижелер.", "Probability = favourable outcomes : all outcomes."), L("Посчитай, сколько всего предметов.", "Барлығы неше зат екенін сана.", "Count how many items there are in total.")],
  systems: [L("Сложи или вычти уравнения так, чтобы одна буква исчезла.", "Бір әріп жойылатындай етіп теңдеулерді қос немесе азайт.", "Add or subtract the equations so that one letter disappears."), L("Подставь найденное число в одно из уравнений.", "Табылған санды теңдеулердің біріне қой.", "Put the number you found into one of the equations.")],
  progressions: [L("Каждый следующий член больше предыдущего на d.", "Әр келесі мүше алдыңғысынан d-ге артық.", "Each term is d more than the previous one."), L("Сумма = (первый + последний) · количество : 2.", "Қосынды = (бірінші + соңғы) · саны : 2.", "Sum = (first + last) · count : 2.")],
  "quadratic-ineq": [L("Сначала найди корни уравнения.", "Алдымен теңдеудің түбірлерін тап.", "Find the roots of the equation first."), L("Представь параболу: где она ниже оси x, а где выше?", "Параболаны елестет: x осінен қай жерде төмен, қай жерде жоғары?", "Picture the parabola: where is it below the x axis, and where above?")],
};

const PREFIX = "g.";

export function genTask(topicId: string, difficulty: Difficulty, seed: number): Task {
  const tpl = T[topicId][difficulty + 1];
  const o = tpl(rng(seed * 3 + difficulty + 1));
  const same = (s: string): L10n => ({ ru: s, kk: s, en: s });
  return {
    id: `${PREFIX}${topicId}.${difficulty + 1}.${seed}`,
    topicId,
    difficulty,
    kind: o.choices ? "choice" : "num",
    answer: o.answer,
    choices: o.choices,
    pisa: o.pisa,
    text: o.text,
    hints: [...HINTS[topicId], same(o.step)],
    explanation: same(o.why),
  };
}

/** Rebuilds any built-in or generated task from its id. */
export function taskById(id: string): Task | undefined {
  if (!id.startsWith(PREFIX)) return TASKS.find((t) => t.id === id);
  const [, topicId, d, seed] = id.split(".");
  if (!T[topicId] || !/^[012]$/.test(d ?? "") || !/^\d{1,9}$/.test(seed ?? "")) return undefined;
  return genTask(topicId, (Number(d) - 1) as Difficulty, Number(seed));
}

/** Same numbers can come up under different seeds: compare tasks by text, not by id. */
export const taskKey = (t: Task) => t.text.ru;

/** A task the student has not seen: the hand-written ones first, then generated. */
export function freshTask(topicId: string, difficulty: Difficulty, seen: Set<string>, seed: number, onlyGenerated = false): Task {
  if (!onlyGenerated) {
    const own = TASKS.find((t) => t.topicId === topicId && t.difficulty === difficulty && !seen.has(taskKey(t)));
    if (own) return own;
  }
  let t = genTask(topicId, difficulty, seed % 1_000_000);
  for (let i = 1; i < 60 && seen.has(taskKey(t)); i++) t = genTask(topicId, difficulty, (seed + i * 7919) % 1_000_000);
  return t;
}

/** Texts of the tasks behind these answers. */
export const seenKeys = (taskIds: string[]) => new Set(taskIds.map((id) => taskById(id)).filter((t): t is Task => !!t).map(taskKey));
