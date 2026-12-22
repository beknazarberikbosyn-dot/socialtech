// Knowledge graph: math topics for grades 6–11 plus PISA-style reading skills.
// Edges point from a topic to its prerequisites. The diagnostic walks DOWN these
// edges from a failed topic until it finds the root gap.
//
// All tasks are hand-written demo data (synthetic). Kazakh text is provided
// where available; the UI falls back to Russian otherwise.

export type Lang = "kk" | "ru" | "en";
export type L10n = { ru: string; kk?: string; en?: string };

export type Task = {
  id: string;
  topicId: string;
  /** -1 easy, 0 medium, 1 hard — used by the Elo mastery model. */
  difficulty: -1 | 0 | 1;
  /** PISA-style task: a life situation, not a bare equation. */
  pisa?: boolean;
  text: L10n;
  kind: "num" | "choice";
  answer: number;
  choices?: string[];
  /** Three-step hint ladder, pre-generated so it works offline. */
  hints: [L10n, L10n, L10n];
  explanation: L10n;
};

export type Topic = {
  id: string;
  title: L10n;
  grade: number;
  prereqs: string[];
  kind: "math" | "reading";
  /** Position in the bridge map (column = depth, row = lane). */
  col: number;
  row: number;
  /** Global part letter, the same on every screen (A = quadratic inequalities, B = fractions, …). */
  letter: string;
  /** How much the topic matters for the exam, 1–3. Our own estimate, NOT the official ЕНТ specification. */
  weight: 1 | 2 | 3;
  /** Bridge grid cell, 2-column layout (phones/tablets). Row 1 = ЕНТ topics at the top. */
  r2: number;
  c2: number;
  /** Bridge grid cell, 3-column layout (≥960px). */
  r3: number;
  c3: number;
};

export const TOPICS: Topic[] = [
  { id: "r-find", title: { ru: "Найти данные в тексте", kk: "Мәтіннен дерек табу", en: "Locate information" }, grade: 7, prereqs: [], kind: "reading", col: 0, row: 0, letter: "L", weight: 2, r2: 9, c2: 2, r3: 6, c3: 3 },
  { id: "fractions", title: { ru: "Дроби", kk: "Бөлшектер", en: "Fractions" }, grade: 6, prereqs: [], kind: "math", col: 0, row: 2, letter: "B", weight: 3, r2: 9, c2: 1, r3: 6, c3: 2 },
  { id: "negatives", title: { ru: "Отрицательные числа", kk: "Теріс сандар", en: "Negative numbers" }, grade: 6, prereqs: [], kind: "math", col: 0, row: 4, letter: "H", weight: 2, r2: 7, c2: 1, r3: 6, c3: 1 },

  { id: "r-interpret", title: { ru: "Интерпретировать условие", kk: "Шартты түсіндіру", en: "Interpret the task" }, grade: 7, prereqs: ["r-find"], kind: "reading", col: 1, row: 0, letter: "K", weight: 2, r2: 8, c2: 2, r3: 5, c3: 2 },
  { id: "percent", title: { ru: "Проценты", kk: "Пайыздар", en: "Percentages" }, grade: 6, prereqs: ["fractions"], kind: "math", col: 1, row: 1, letter: "I", weight: 3, r2: 7, c2: 2, r3: 5, c3: 3 },
  { id: "ratio", title: { ru: "Пропорции", kk: "Пропорциялар", en: "Ratios" }, grade: 6, prereqs: ["fractions"], kind: "math", col: 1, row: 2.6, letter: "J", weight: 2, r2: 8, c2: 1, r3: 3, c3: 1 },
  { id: "expressions", title: { ru: "Выражения и степени", kk: "Өрнектер мен дәрежелер", en: "Expressions & powers" }, grade: 7, prereqs: ["negatives"], kind: "math", col: 1, row: 4, letter: "G", weight: 3, r2: 6, c2: 1, r3: 5, c3: 1 },

  { id: "linear-eq", title: { ru: "Линейные уравнения", kk: "Сызықтық теңдеулер", en: "Linear equations" }, grade: 7, prereqs: ["expressions", "fractions"], kind: "math", col: 2, row: 3, letter: "C", weight: 3, r2: 5, c2: 1, r3: 4, c3: 2 },
  { id: "stats", title: { ru: "Статистика и диаграммы", kk: "Статистика және диаграммалар", en: "Statistics & charts" }, grade: 9, prereqs: ["percent", "r-interpret"], kind: "math", col: 2, row: 0.5, letter: "M", weight: 2, r2: 6, c2: 2, r3: 4, c3: 3 },
  { id: "sqrt", title: { ru: "Квадратные корни", kk: "Квадрат түбірлер", en: "Square roots" }, grade: 8, prereqs: ["expressions"], kind: "math", col: 2, row: 4.8, letter: "F", weight: 2, r2: 4, c2: 1, r3: 4, c3: 1 },

  { id: "word-problems", title: { ru: "Текстовые задачи", kk: "Мәтінді есептер", en: "Word problems" }, grade: 7, prereqs: ["linear-eq", "r-interpret"], kind: "math", col: 3, row: 1.5, letter: "N", weight: 3, r2: 4, c2: 2, r3: 3, c3: 2 },
  { id: "linear-func", title: { ru: "Линейная функция", kk: "Сызықтық функция", en: "Linear functions" }, grade: 7, prereqs: ["linear-eq"], kind: "math", col: 3, row: 2.7, letter: "O", weight: 2, r2: 3, c2: 2, r3: 2, c3: 3 },
  { id: "lin-ineq", title: { ru: "Линейные неравенства", kk: "Сызықтық теңсіздіктер", en: "Linear inequalities" }, grade: 8, prereqs: ["linear-eq"], kind: "math", col: 3, row: 3.7, letter: "E", weight: 2, r2: 3, c2: 1, r3: 2, c3: 2 },
  { id: "quadratic-eq", title: { ru: "Квадратные уравнения", kk: "Квадрат теңдеулер", en: "Quadratic equations" }, grade: 8, prereqs: ["sqrt", "linear-eq"], kind: "math", col: 3, row: 4.8, letter: "D", weight: 3, r2: 2, c2: 1, r3: 2, c3: 1 },
  { id: "probability", title: { ru: "Вероятность", kk: "Ықтималдық", en: "Probability" }, grade: 9, prereqs: ["fractions", "stats"], kind: "math", col: 3, row: 0.3, letter: "P", weight: 2, r2: 5, c2: 2, r3: 3, c3: 3 },

  { id: "systems", title: { ru: "Системы уравнений", kk: "Теңдеулер жүйесі", en: "Systems of equations" }, grade: 8, prereqs: ["linear-func"], kind: "math", col: 4, row: 2.2, letter: "Q", weight: 2, r2: 1, c2: 2, r3: 1, c3: 2 },
  { id: "progressions", title: { ru: "Прогрессии", kk: "Прогрессиялар", en: "Progressions" }, grade: 9, prereqs: ["linear-func"], kind: "math", col: 4, row: 3.3, letter: "R", weight: 2, r2: 2, c2: 2, r3: 1, c3: 3 },
  { id: "quadratic-ineq", title: { ru: "Квадратные неравенства", kk: "Квадрат теңсіздіктер", en: "Quadratic inequalities" }, grade: 9, prereqs: ["quadratic-eq", "lin-ineq"], kind: "math", col: 4, row: 4.4, letter: "A", weight: 3, r2: 1, c2: 1, r3: 1, c3: 1 },
];

const h = (ru: string, kk?: string): L10n => ({ ru, kk });

export const TASKS: Task[] = [
  // ── Reading skills ────────────────────────────────────────────────
  {
    id: "rf1", topicId: "r-find", difficulty: -1, pisa: true, kind: "num", answer: 15,
    text: h("Расписание автобуса Талдыкорган → Текели: 07:10, 09:40, 12:15, 15:30, 18:00. Время в пути — 1 ч 20 мин. Айгерим нужно быть в Текели до 17:00. В котором часу отправляется последний подходящий автобус? (запиши только часы)",
      "Талдықорған → Текелі автобус кестесі: 07:10, 09:40, 12:15, 15:30, 18:00. Жол — 1 сағ 20 мин. Айгерім Текеліге 17:00-ге дейін жетуі керек. Соңғы қолайлы автобус сағат нешеде жүреді? (тек сағатты жаз)"),
    hints: [h("Какое условие важно: время отправления или время прибытия?"), h("Прибавь 1 ч 20 мин к каждому рейсу."), h("15:30 → 16:50 успевает, 18:00 → 19:20 нет.")],
    explanation: h("Рейс 15:30 прибывает в 16:50 — до 17:00. Рейс 18:00 опаздывает. Ответ: 15."),
  },
  {
    id: "rf2", topicId: "r-find", difficulty: 0, pisa: true, kind: "num", answer: 640,
    text: h("Тариф на свет в посёлке: до 100 кВт·ч — 20 ₸ за кВт·ч, всё сверх 100 кВт·ч — 24 ₸. В таблице показаний за март: начало 1240, конец 1272. Сколько тенге заплатит семья за март?",
      "Ауылдағы жарық тарифі: 100 кВт·сағ дейін — 20 ₸. Наурыз көрсеткіші: басы 1240, соңы 1272. Отбасы наурызда қанша теңге төлейді?"),
    hints: [h("Сначала найди, сколько кВт·ч израсходовано: конец минус начало."), h("1272 − 1240 = 32 кВт·ч. Это больше 100?"), h("32 < 100, значит весь объём по 20 ₸.")],
    explanation: h("Расход 32 кВт·ч, это меньше порога, поэтому 32 × 20 = 640 ₸."),
  },
  {
    id: "ri1", topicId: "r-interpret", difficulty: 0, pisa: true, kind: "choice", answer: 1,
    choices: ["Удобрения нужно больше на 1 гектар", "На 1 гектар нужно 2 мешка, на 3 га — 6", "Мешков нужно столько же, сколько гектаров", "Инструкцию нельзя применить"],
    text: h("Инструкция к удобрению: «Норма — 2 мешка на 1 га. Не превышать норму». У фермера 3 га. Какой вывод верный?",
      "Тыңайтқыш нұсқаулығы: «1 га-ға 2 қап». Фермерде 3 га бар. Қай тұжырым дұрыс?"),
    hints: [h("Что означает слово «норма» в инструкции?"), h("Норма задаёт количество на 1 гектар."), h("Умножь норму на число гектаров.")],
    explanation: h("Норма — 2 мешка на 1 га, значит на 3 га нужно 6 мешков. Это вывод из текста, а не вычисление ради вычисления."),
  },
  {
    id: "ri2", topicId: "r-interpret", difficulty: 1, pisa: true, kind: "choice", answer: 2,
    choices: ["Цена выросла на 10%", "Цена не изменилась", "Цена снизилась на 1%", "Цена снизилась на 10%"],
    text: h("Новость: «Цену на муку подняли на 10%, а через месяц снизили на 10%». Что произошло с ценой в итоге?",
      "Жаңалық: «Ұн бағасы 10%-ға өсті, бір айдан соң 10%-ға төмендеді». Баға қалай өзгерді?"),
    hints: [h("Проценты считаются от разных величин. От каких?"), h("Возьми цену 100 ₸ и пройди оба шага."), h("100 → 110 → 110 − 11 = 99.")],
    explanation: h("100 × 1,1 × 0,9 = 99, то есть цена снизилась на 1%. Ловушка — в тексте, а не в арифметике."),
  },

  // ── Fractions (core topic, more tasks) ───────────────────────────
  {
    id: "fr1", topicId: "fractions", difficulty: -1, kind: "num", answer: 0.75,
    text: h("Вычисли 1/2 + 1/4. Ответ запиши десятичной дробью.", "1/2 + 1/4 есепте. Жауапты ондық бөлшекпен жаз."),
    hints: [h("Чтобы сложить дроби, нужен общий знаменатель."), h("1/2 = 2/4."), h("2/4 + 1/4 = 3/4. Сколько это в десятичной записи?")],
    explanation: h("1/2 = 2/4, 2/4 + 1/4 = 3/4 = 0,75."),
  },
  {
    id: "fr2", topicId: "fractions", difficulty: 0, pisa: true, kind: "num", answer: 12,
    text: h("На базаре 3/4 кг сыра стоят 1800 ₸. Сколько сотен тенге стоит 1/2 кг? (ответ: число сотен)", "Базарда 3/4 кг сыр 1800 ₸. 1/2 кг неше жүз теңге тұрады? (жауап: жүздер саны)"),
    hints: [h("Сначала найди цену 1/4 кг.", "Алдымен 1/4 кг-ның бағасын тап."), h("1800 : 3 = 600 ₸ за 1/4 кг.", "1800 : 3 = 600 ₸ — 1/4 кг-ның бағасы."), h("1/2 кг — это две четверти.", "1/2 кг — бұл екі ширек.")],
    explanation: h("1/4 кг = 600 ₸, 1/2 кг = 1200 ₸ = 12 сотен."),
  },
  {
    id: "fr3", topicId: "fractions", difficulty: 0, kind: "num", answer: 0.4,
    text: h("Вычисли (2/3) · (3/5). Ответ — десятичной дробью.", "(2/3) · (3/5) есепте."),
    hints: [h("Числители умножаются на числители, знаменатели — на знаменатели."), h("Получится 6/15."), h("Сократи 6/15 на 3.")],
    explanation: h("6/15 = 2/5 = 0,4."),
  },
  {
    id: "fr4", topicId: "fractions", difficulty: 1, kind: "num", answer: 2.5,
    text: h("Вычисли (3/4) : (3/10).", "(3/4) : (3/10) есепте."),
    hints: [h("Деление на дробь — это умножение на перевёрнутую дробь."), h("3/4 · 10/3."), h("Сократи тройки: 10/4.")],
    explanation: h("3/4 · 10/3 = 10/4 = 2,5."),
  },

  // ── Negatives ─────────────────────────────────────────────────────
  {
    id: "ng1", topicId: "negatives", difficulty: -1, kind: "num", answer: -3,
    text: h("Утром было −8 °C, к обеду потеплело на 5 °C. Какая температура в обед?", "Таңертең −8 °C, түске қарай 5 °C жылынды. Түстегі температура?"),
    hints: [h("Потеплело — значит прибавляем."), h("−8 + 5."), h("Двигайся по числовой прямой вправо на 5 от −8.")],
    explanation: h("−8 + 5 = −3 °C."),
  },
  {
    id: "ng2", topicId: "negatives", difficulty: 0, kind: "num", answer: 12,
    text: h("Вычисли (−3) · (−4).", "(−3) · (−4) есепте."),
    hints: [h("Какой знак у произведения двух отрицательных чисел?"), h("Минус на минус даёт плюс."), h("3 · 4 = 12.")],
    explanation: h("(−3)·(−4) = 12."),
  },

  // ── Percent ───────────────────────────────────────────────────────
  {
    id: "pc1", topicId: "percent", difficulty: -1, kind: "num", answer: 30,
    text: h("Найди 15% от 200.", "200-дің 15%-ын тап."),
    hints: [h("1% — это сотая часть числа."), h("1% от 200 = 2."), h("15 · 2.")],
    explanation: h("200 · 0,15 = 30."),
  },
  {
    id: "pc2", topicId: "percent", difficulty: 0, pisa: true, kind: "num", answer: 4500,
    text: h("Куртка стоила 18 000 ₸, по акции скидка 25%. На сколько тенге дешевле стала куртка?", "Күрте 18 000 ₸, жеңілдік 25%. Неше теңгеге арзандады?"),
    hints: [h("25% — это какая часть числа?"), h("25% = 1/4."), h("18 000 : 4.")],
    explanation: h("25% от 18 000 = 4 500 ₸."),
  },
  {
    id: "pc3", topicId: "percent", difficulty: 1, pisa: true, kind: "num", answer: 20,
    text: h("Урожай пшеницы вырос с 25 ц/га до 30 ц/га. На сколько процентов он вырос?", "Бидай өнімі 25-тен 30 ц/га-ға өсті. Неше пайызға өсті?"),
    hints: [h("Процент изменения считают от старого значения."), h("Изменение: 30 − 25 = 5."), h("5 от 25 — какая доля?")],
    explanation: h("5 / 25 = 0,2 = 20%."),
  },

  // ── Ratio ─────────────────────────────────────────────────────────
  {
    id: "rt1", topicId: "ratio", difficulty: -1, kind: "num", answer: 9,
    text: h("На 2 л компота нужно 6 яблок. Сколько яблок нужно на 3 л?", "2 л компотқа 6 алма керек. 3 л-ге неше алма керек?"),
    hints: [h("Сколько яблок на 1 литр?"), h("6 : 2 = 3."), h("3 · 3.")],
    explanation: h("3 яблока на литр, 3 л → 9 яблок."),
  },
  {
    id: "rt2", topicId: "ratio", difficulty: 0, pisa: true, kind: "num", answer: 12,
    text: h("На карте масштаб 1 : 200 000. Расстояние между сёлами — 6 см. Сколько это километров?", "Карта масштабы 1 : 200 000. Ауылдар арасы 6 см. Неше километр?"),
    hints: [h("1 см на карте — это 200 000 см на местности."), h("200 000 см = 2 км."), h("6 · 2.")],
    explanation: h("1 см = 2 км, 6 см = 12 км."),
  },

  // ── Expressions ───────────────────────────────────────────────────
  {
    id: "ex1", topicId: "expressions", difficulty: -1, kind: "num", answer: 11,
    text: h("Найди значение 3x − 1 при x = 4.", "x = 4 болғанда 3x − 1 мәнін тап."),
    hints: [h("Подставь 4 вместо x."), h("3 · 4 = 12."), h("12 − 1.")],
    explanation: h("3·4 − 1 = 11."),
  },
  {
    id: "ex2", topicId: "expressions", difficulty: 0, kind: "num", answer: 32,
    text: h("Вычисли 2³ · 2².", "2³ · 2² есепте."),
    hints: [h("При умножении степеней с одинаковым основанием показатели…"), h("…складываются: 2⁵."), h("2⁵ = 2·2·2·2·2.")],
    explanation: h("2³·2² = 2⁵ = 32."),
  },

  // ── Linear equations (core) ──────────────────────────────────────
  {
    id: "le1", topicId: "linear-eq", difficulty: -1, kind: "num", answer: 4,
    text: h("Реши уравнение 2x + 3 = 11.", "2x + 3 = 11 теңдеуін шеш."),
    hints: [h("Что нужно сделать, чтобы слева остался только 2x?"), h("Вычти 3 из обеих частей: 2x = 8."), h("Раздели обе части на 2.")],
    explanation: h("2x = 8, x = 4."),
  },
  {
    id: "le2", topicId: "linear-eq", difficulty: 0, kind: "num", answer: -2,
    text: h("Реши уравнение 5 − 3x = 11.", "5 − 3x = 11 теңдеуін шеш."),
    hints: [h("Перенеси 5 в правую часть."), h("−3x = 6."), h("Раздели на −3 — следи за знаком.")],
    explanation: h("−3x = 6, x = −2."),
  },
  {
    id: "le3", topicId: "linear-eq", difficulty: 0, kind: "num", answer: 6,
    text: h("Реши уравнение x/3 + 1 = 3.", "x/3 + 1 = 3 теңдеуін шеш."),
    hints: [h("Сначала избавься от +1."), h("x/3 = 2."), h("Умножь обе части на 3.")],
    explanation: h("x/3 = 2, x = 6."),
  },
  {
    id: "le4", topicId: "linear-eq", difficulty: 1, kind: "num", answer: 1.5,
    text: h("Реши уравнение 3(x − 1) = x.", "3(x − 1) = x теңдеуін шеш."),
    hints: [h("Раскрой скобки."), h("3x − 3 = x → 2x = 3."), h("Раздели на 2.")],
    explanation: h("3x − 3 = x, 2x = 3, x = 1,5."),
  },

  // ── Statistics ────────────────────────────────────────────────────
  {
    id: "st1", topicId: "stats", difficulty: -1, pisa: true, kind: "num", answer: 5,
    text: h("Оценки Дании за неделю: 4, 5, 5, 3, 5, 4. Какая оценка встречается чаще всего (мода)?", "Данияның бағалары: 4, 5, 5, 3, 5, 4. Ең жиі кездесетін баға (мода)?"),
    hints: [h("Посчитай, сколько раз встречается каждая оценка."), h("5 встречается 3 раза."), h("Мода — самое частое значение.")],
    explanation: h("5 — три раза, это мода."),
  },
  {
    id: "st2", topicId: "stats", difficulty: 0, pisa: true, kind: "num", answer: 35,
    text: h("Надой молока за 4 дня (л): 32, 36, 34, 38. Найди средний надой.", "4 күндегі сүт (л): 32, 36, 34, 38. Орташа мәнін тап."),
    hints: [h("Среднее = сумма / количество."), h("Сумма 140."), h("140 : 4.")],
    explanation: h("140 / 4 = 35 л."),
  },

  // ── Square roots ──────────────────────────────────────────────────
  {
    id: "sq1", topicId: "sqrt", difficulty: -1, kind: "num", answer: 9,
    text: h("Вычисли √81.", "√81 есепте."),
    hints: [h("Какое число в квадрате даёт 81?"), h("Проверь 8 и 9."), h("9 · 9 = 81.")],
    explanation: h("√81 = 9."),
  },
  {
    id: "sq2", topicId: "sqrt", difficulty: 0, kind: "num", answer: 20,
    text: h("Вычисли √16 · √25.", "√16 · √25 есепте."),
    hints: [h("Посчитай каждый корень отдельно."), h("√16 = 4, √25 = 5."), h("4 · 5.")],
    explanation: h("4 · 5 = 20."),
  },

  // ── Word problems ─────────────────────────────────────────────────
  {
    id: "wp1", topicId: "word-problems", difficulty: 0, pisa: true, kind: "num", answer: 7,
    text: h("Тренер купил мячи по 2 500 ₸ и насос за 1 500 ₸, всего потратил 19 000 ₸. Сколько мячей он купил?", "Жаттықтырушы 2 500 ₸-ден доп және 1 500 ₸-ге сорғы алып, 19 000 ₸ жұмсады. Неше доп алды?"),
    hints: [h("Обозначь число мячей буквой x и составь уравнение."), h("2500x + 1500 = 19000."), h("2500x = 17500.")],
    explanation: h("2500x = 17 500, x = 7 мячей."),
  },
  {
    id: "wp2", topicId: "word-problems", difficulty: 1, pisa: true, kind: "num", answer: 60,
    text: h("Из Шымкента в Туркестан (160 км) выехал автобус. Через 1 час он остановился, оставшиеся 100 км проехал за 2 часа. Какой была скорость в первый час (км/ч)?", "Шымкенттен Түркістанға (160 км) автобус шықты. 1 сағаттан соң қалған 100 км-ді 2 сағатта жүрді. Бірінші сағаттағы жылдамдық (км/сағ)?"),
    hints: [h("Какой путь проехал автобус в первый час?"), h("160 − 100 = 60 км."), h("За 1 час — значит скорость равна пути.")],
    explanation: h("За первый час 60 км, скорость 60 км/ч. Лишние данные (2 часа) — ловушка чтения."),
  },

  // ── Linear function ───────────────────────────────────────────────
  {
    id: "lf1", topicId: "linear-func", difficulty: -1, kind: "num", answer: 7,
    text: h("Функция y = 2x + 1. Найди y при x = 3.", "y = 2x + 1. x = 3 болғанда y-ті тап."),
    hints: [h("Подставь x = 3."), h("2 · 3 = 6."), h("6 + 1.")],
    explanation: h("y = 7."),
  },
  {
    id: "lf2", topicId: "linear-func", difficulty: 0, pisa: true, kind: "num", answer: 500,
    text: h("Такси: посадка 400 ₸ + 100 ₸ за каждый км. Это y = 100x + 400. На сколько тенге растёт цена за каждые 5 км?", "Такси: 400 ₸ + әр км үшін 100 ₸. Әр 5 км үшін баға қаншаға өседі?"),
    hints: [h("Какой коэффициент стоит при x?"), h("Каждый км добавляет 100 ₸."), h("5 · 100.")],
    explanation: h("Угловой коэффициент 100 ₸/км, за 5 км +500 ₸."),
  },

  // ── Linear inequalities ──────────────────────────────────────────
  {
    id: "li1", topicId: "lin-ineq", difficulty: 0, kind: "choice", answer: 0,
    choices: ["x > 3", "x < 3", "x > −3", "x < −3"],
    text: h("Реши неравенство 2x − 1 > 5.", "2x − 1 > 5 теңсіздігін шеш."),
    hints: [h("Решай как уравнение, но следи за знаком."), h("2x > 6."), h("Делим на положительное 2 — знак не меняется.")],
    explanation: h("2x > 6, x > 3."),
  },
  {
    id: "li2", topicId: "lin-ineq", difficulty: 1, kind: "choice", answer: 3,
    choices: ["x > 2", "x > −2", "x < 2", "x < −2"],
    text: h("Реши неравенство −3x > 6.", "−3x > 6 теңсіздігін шеш."),
    hints: [h("На что нужно разделить обе части?"), h("Деление на отрицательное число…"), h("…меняет знак неравенства.")],
    explanation: h("Делим на −3 и меняем знак: x < −2."),
  },

  // ── Quadratic equations ──────────────────────────────────────────
  {
    id: "qe1", topicId: "quadratic-eq", difficulty: 0, kind: "num", answer: 5,
    text: h("Найди больший корень уравнения x² − 7x + 10 = 0.", "x² − 7x + 10 = 0 теңдеуінің үлкен түбірін тап."),
    hints: [h("Подойдёт теорема Виета: сумма корней 7, произведение 10."), h("Какие два числа дают в сумме 7 и в произведении 10?"), h("2 и 5.")],
    explanation: h("Корни 2 и 5, больший — 5."),
  },
  {
    id: "qe2", topicId: "quadratic-eq", difficulty: 1, kind: "num", answer: 3,
    text: h("Найди положительный корень уравнения 2x² − 18 = 0.", "2x² − 18 = 0 теңдеуінің оң түбірін тап."),
    hints: [h("Перенеси 18 и раздели на 2."), h("x² = 9."), h("Какой положительный x даёт 9 в квадрате?")],
    explanation: h("x² = 9, x = ±3, положительный — 3."),
  },

  // ── Probability ──────────────────────────────────────────────────
  {
    id: "pr1", topicId: "probability", difficulty: 0, kind: "num", answer: 0.25,
    text: h("В мешке 3 красных и 9 синих шаров. Какова вероятность вытащить красный?", "Қапта 3 қызыл, 9 көк шар. Қызыл шар шығу ықтималдығы?"),
    hints: [h("Вероятность = благоприятные / все исходы."), h("Всего 12 шаров."), h("3/12 сократи.")],
    explanation: h("3/12 = 1/4 = 0,25."),
  },

  // ── Systems ───────────────────────────────────────────────────────
  {
    id: "sy1", topicId: "systems", difficulty: 0, pisa: true, kind: "num", answer: 300,
    text: h("2 тетради и 1 ручка стоят 700 ₸, 1 тетрадь и 1 ручка — 500 ₸. Сколько стоит ручка?", "2 дәптер мен 1 қалам 700 ₸, 1 дәптер мен 1 қалам 500 ₸. Қалам қанша тұрады?"),
    hints: [h("Вычти второе уравнение из первого."), h("Разница — это цена одной тетради: 200 ₸."), h("Подставь во второе уравнение.")],
    explanation: h("Тетрадь 200 ₸, ручка 500 − 200 = 300 ₸."),
  },

  // ── Progressions ──────────────────────────────────────────────────
  {
    id: "pg1", topicId: "progressions", difficulty: 0, pisa: true, kind: "num", answer: 70,
    text: h("Асель решает задачи к ЕНТ: в 1-й день 10, каждый день на 2 больше. Сколько задач она решит за первые 5 дней?", "Әсел ҰБТ-ға есеп шығарады: 1-күні 10, күн сайын 2-ге көп. 5 күнде неше есеп?"),
    hints: [h("Это арифметическая прогрессия: a₁ = 10, d = 2."), h("Пятый день: 10 + 4·2 = 18."), h("Сумма = (a₁ + a₅)/2 · 5.")],
    explanation: h("(10 + 18)/2 · 5 = 70."),
  },

  // ── Quadratic inequalities (target ЕНТ topic) ────────────────────
  {
    id: "qi1", topicId: "quadratic-ineq", difficulty: 0, kind: "choice", answer: 1,
    choices: ["x < 2 или x > 3", "2 < x < 3", "x > 3", "x < 2"],
    text: h("Реши неравенство x² − 5x + 6 < 0.", "x² − 5x + 6 < 0 теңсіздігін шеш."),
    hints: [h("Сначала найди корни x² − 5x + 6 = 0."), h("Корни 2 и 3; ветви параболы вверх."), h("Где парабола ниже оси Ox?")],
    explanation: h("Корни 2 и 3, парабола вверх, отрицательна между корнями: 2 < x < 3."),
  },
  {
    id: "qi2", topicId: "quadratic-ineq", difficulty: 1, kind: "choice", answer: 0,
    choices: ["x ≤ −3 или x ≥ 3", "−3 ≤ x ≤ 3", "x ≥ 3", "нет решений"],
    text: h("Реши неравенство x² ≥ 9.", "x² ≥ 9 теңсіздігін шеш."),
    hints: [h("Перепиши как x² − 9 ≥ 0."), h("Корни ±3."), h("Парабола вверх — неотрицательна снаружи корней.")],
    explanation: h("x ≤ −3 или x ≥ 3."),
  },
];

export const topicById = (id: string) => TOPICS.find((t) => t.id === id)!;

/** Targets the diagnostic starts from, by student goal. */
export const GOAL_TARGETS: Record<string, string[]> = {
  ent: ["quadratic-ineq", "word-problems", "probability", "systems"],
  literacy: ["word-problems", "stats", "r-interpret", "percent"],
  review: ["linear-eq", "percent", "lin-ineq"],
};

export const tr = (text: L10n, lang: Lang) => text[lang] ?? text.ru;
