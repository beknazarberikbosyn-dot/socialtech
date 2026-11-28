import type { Lang } from "./data/graph";
import { useStore, setState } from "./lib/store";

type Dict = Record<string, { ru: string; kk: string; en: string }>;

const D = {
  // nav
  navHome: { ru: "Главная", kk: "Басты бет", en: "Home" },
  navDiag: { ru: "Диагностика", kk: "Диагностика", en: "Diagnostic" },
  navMap: { ru: "Мост", kk: "Көпір", en: "Bridge" },
  navPlan: { ru: "План", kk: "Жоспар", en: "Plan" },
  navMe: { ru: "Кабинет", kk: "Кабинет", en: "My page" },
  navTeacher: { ru: "Учителю", kk: "Мұғалімге", en: "Teacher" },
  online: { ru: "онлайн", kk: "онлайн", en: "online" },
  offline: { ru: "офлайн — всё работает", kk: "офлайн — бәрі жұмыс істейді", en: "offline — still works" },
  pending: { ru: "ждут отправки", kk: "жіберуді күтуде", en: "waiting to sync" },

  // landing
  heroKicker: { ru: "Социальный эффект · EdTech для села", kk: "Әлеуметтік әсер · Ауылға арналған EdTech", en: "Social impact · EdTech for rural schools" },
  heroTitle: { ru: "Находим не слабую тему, а её корень", kk: "Әлсіз тақырыпты емес, оның түбірін табамыз", en: "We find the root of a weak topic, not the topic" },
  heroText: {
    ru: "Не решаешь квадратные неравенства? Kópir пройдёт по цепочке назад до пробела за 7 класс и построит план до ЕНТ, который учитывает твои силы. Работает без интернета.",
    kk: "Квадрат теңсіздіктер шықпай ма? Kópir тізбек бойымен 7-сыныптағы олқылыққа дейін түседі де, ҰБТ-ға дейін күшіңе сай жоспар құрады. Интернетсіз де жұмыс істейді.",
    en: "Stuck on quadratic inequalities? Kópir walks back down the chain to the grade-7 gap and builds a plan to the UNT that respects your energy. Works offline.",
  },
  heroTrust: { ru: "Бесплатно · офлайн · ҚАЗ / RU / EN", kk: "Тегін · офлайн · ҚАЗ / RU / EN", en: "Free · offline · ҚАЗ / RU / EN" },
  marqueeTitle: { ru: "Математика из жизни, а не из учебника", kk: "Оқулықтан емес, өмірден алынған математика", en: "Math from real life, not from a textbook" },
  finalTitle: { ru: "Найди свой корень за 15 минут", kk: "Өз түбіріңді 15 минутта тап", en: "Find your root in 15 minutes" },
  finalText: { ru: "Без регистрации, без интернета, на твоём языке.", kk: "Тіркеусіз, интернетсіз, өз тіліңде.", en: "No sign-up, no internet, in your language." },
  artRoot: { ru: "корень: дроби", kk: "түбір: бөлшектер", en: "root: fractions" },
  artScore: { ru: "ЕНТ 34 / 50", kk: "ҰБТ 34 / 50", en: "UNT 34 / 50" },
  ctaDiag: { ru: "Пройти диагностику", kk: "Диагностикадан өту", en: "Take the diagnostic" },
  ctaStart: { ru: "Начать обучение", kk: "Оқуды бастау", en: "Start learning" },
  ctaTeacher: { ru: "Я учитель", kk: "Мен мұғаліммін", en: "I'm a teacher" },
  stat1: { ru: "15-летних достигли базового уровня по чтению (PISA-2025)", kk: "15 жастағылар оқу бойынша базалық деңгейге жетті (PISA-2025)", en: "of 15-year-olds reached baseline reading (PISA-2025)" },
  stat2: { ru: "сельских выпускников не набрали порог ЕНТ (против 18,7% городских)", kk: "ауыл түлектері ҰБТ шегінен өтпеді (қалада 18,7%)", en: "of rural graduates missed the UNT threshold (18.7% urban)" },
  stat3: { ru: "баллов PISA — разрыв город/село, почти учебный год", kk: "PISA балы — қала/ауыл алшақтығы, шамамен бір оқу жылы", en: "PISA points urban/rural gap — about a school year" },
  howTitle: { ru: "Как это работает", kk: "Қалай жұмыс істейді", en: "How it works" },
  how1t: { ru: "Диагностика по графу", kk: "Граф бойынша диагностика", en: "Graph diagnostic" },
  how1: { ru: "15 минут. Ошибся — спускаемся к предпосылкам, пока не найдём корень.", kk: "15 минут. Қателессең — түбірін тапқанша алғышарттарға түсеміз.", en: "15 minutes. A mistake sends us down to prerequisites until we hit the root." },
  how2t: { ru: "План до даты ЕНТ", kk: "ҰБТ күніне дейінгі жоспар", en: "Plan to exam day" },
  how2: { ru: "Интервальное повторение. Устал — день станет легче, а не страшнее.", kk: "Аралықты қайталау. Шаршасаң — күн жеңілдейді.", en: "Spaced repetition. Tired? The day gets lighter, not scarier." },
  how3t: { ru: "ИИ-репетитор вопросами", kk: "Сұрақпен көмектесетін ЖИ", en: "Socratic AI tutor" },
  how3: { ru: "Не даёт ответ, а задаёт наводящий вопрос. Без сети — лесенка из 3 подсказок.", kk: "Жауап бермейді, бағыттаушы сұрақ қояды. Желісіз — 3 кеңес сатысы.", en: "Never gives the answer, asks a guiding question. Offline — a 3-step hint ladder." },
  how4t: { ru: "Карта класса для учителя", kk: "Мұғалімге сынып картасы", en: "Class map for teachers" },
  how4: { ru: "Тепловая карта пробелов и совет: один урок закроет полкласса.", kk: "Олқылықтардың жылу картасы және кеңес: бір сабақ жарты сыныпты жабады.", en: "A heatmap of gaps and a tip: one lesson closes half the class." },
  offlineTitle: { ru: "Сделано для школы со слабым интернетом", kk: "Интернеті әлсіз мектепке арналған", en: "Built for schools with weak internet" },
  offlineText: {
    ru: "Граф, задания и подсказки скачиваются один раз. Диагностика и план считаются прямо в браузере. Ответы копятся на устройстве и уходят учителю, когда появится сеть.",
    kk: "Граф, тапсырмалар мен кеңестер бір рет жүктеледі. Диагностика мен жоспар браузерде есептеледі. Жауаптар құрылғыда сақталып, желі пайда болғанда мұғалімге жіберіледі.",
    en: "The graph, tasks and hints download once. Diagnostic and plan run in the browser. Answers queue on the device and reach the teacher when the network is back.",
  },

  // start
  startTitle: { ru: "Расскажи о себе", kk: "Өзің туралы айт", en: "Tell us about you" },
  name: { ru: "Имя", kk: "Аты", en: "Name" },
  grade: { ru: "Класс", kk: "Сынып", en: "Grade" },
  school: { ru: "Школа / село", kk: "Мектеп / ауыл", en: "School / village" },
  goal: { ru: "Цель", kk: "Мақсат", en: "Goal" },
  goalEnt: { ru: "Подготовка к ЕНТ", kk: "ҰБТ-ға дайындық", en: "UNT prep" },
  goalLit: { ru: "Функциональная грамотность", kk: "Функционалдық сауаттылық", en: "Functional literacy" },
  goalReview: { ru: "Повторить темы", kk: "Тақырыптарды қайталау", en: "Review topics" },
  targetScore: { ru: "Целевой балл ЕНТ (математика)", kk: "ҰБТ мақсатты балы (математика)", en: "Target UNT math score" },
  examDate: { ru: "Дата экзамена", kk: "Емтихан күні", en: "Exam date" },
  continue: { ru: "Дальше", kk: "Әрі қарай", en: "Continue" },

  // wellbeing
  wbTitle: { ru: "Как силы сегодня?", kk: "Бүгін күшің қалай?", en: "How is your energy today?" },
  wbNote: { ru: "Ответ анонимный. Если сил мало, план станет легче.", kk: "Жауап анонимді. Күш аз болса, жоспар жеңілдейді.", en: "Anonymous. Low energy makes the plan lighter." },
  wbLow: { ru: "Сегодня облегчённый день: меньше нового, больше повторения.", kk: "Бүгін жеңіл күн: жаңасы аз, қайталау көп.", en: "Light day today: less new material, more review." },

  // diagnostic
  diagTitle: { ru: "Диагностика", kk: "Диагностика", en: "Diagnostic" },
  diagIntro: { ru: "До 12 вопросов. Если ошибёшься — это нормально: так мы найдём, откуда начинается пробел.", kk: "12 сұраққа дейін. Қателессең — қалыпты: олқылықтың басын осылай табамыз.", en: "Up to 12 questions. Mistakes are fine — that's how we find where the gap starts." },
  diagGoingDown: { ru: "Спускаемся к основе:", kk: "Негізге түсеміз:", en: "Going down to the basics:" },
  question: { ru: "Вопрос", kk: "Сұрақ", en: "Question" },
  check: { ru: "Проверить", kk: "Тексеру", en: "Check" },
  next: { ru: "Дальше", kk: "Келесі", en: "Next" },
  dontKnow: { ru: "Не знаю", kk: "Білмеймін", en: "I don't know" },
  correct: { ru: "Верно!", kk: "Дұрыс!", en: "Correct!" },
  wrong: { ru: "Пока неверно", kk: "Әзірге дұрыс емес", en: "Not yet" },
  diagDone: { ru: "Корень найден", kk: "Түбір табылды", en: "Root found" },
  diagNoGaps: { ru: "Пробелов в проверенных темах нет — отличная база!", kk: "Тексерілген тақырыптарда олқылық жоқ — керемет база!", en: "No gaps in tested topics — great foundation!" },
  rootGap: { ru: "Корневой пробел", kk: "Түбірлік олқылық", en: "Root gap" },
  chain: { ru: "Цепочка", kk: "Тізбек", en: "Chain" },
  seeBridge: { ru: "Посмотреть мост", kk: "Көпірді көру", en: "See the bridge" },
  seePlan: { ru: "Мой план", kk: "Менің жоспарым", en: "My plan" },
  restart: { ru: "Пройти заново", kk: "Қайта өту", en: "Retake" },

  // map
  mapTitle: { ru: "Мост знаний", kk: "Білім көпірі", en: "Knowledge bridge" },
  mapText: { ru: "Слева — основа, справа — темы ЕНТ. Красный — пробел, жёлтый — шатко, зелёный — крепко. Нажми на тему, чтобы потренироваться.", kk: "Сол жақта — негіз, оң жақта — ҰБТ тақырыптары. Қызыл — олқылық, сары — тұрақсыз, жасыл — берік. Жаттығу үшін тақырыпты бас.", en: "Left — foundations, right — exam topics. Red — gap, amber — shaky, green — solid. Tap a topic to practise." },
  lvl_unknown: { ru: "не проверено", kk: "тексерілмеген", en: "untested" },
  lvl_gap: { ru: "пробел", kk: "олқылық", en: "gap" },
  lvl_shaky: { ru: "шатко", kk: "тұрақсыз", en: "shaky" },
  lvl_solid: { ru: "крепко", kk: "берік", en: "solid" },
  rootMark: { ru: "корень", kk: "түбір", en: "root" },

  // plan
  planTitle: { ru: "План до экзамена", kk: "Емтиханға дейінгі жоспар", en: "Plan to the exam" },
  planText: { ru: "Сначала чиним основу, потом поднимаемся. Повторы — через 1, 3 и 7 дней.", kk: "Алдымен негізді түзейміз, сосын көтерілеміз. Қайталау — 1, 3 және 7 күннен кейін.", en: "Fix the foundation first, then climb. Reviews after 1, 3 and 7 days." },
  learn: { ru: "новое", kk: "жаңа", en: "new" },
  review: { ru: "повтор", kk: "қайталау", en: "review" },
  rest: { ru: "Отдых или лёгкое повторение", kk: "Демалыс немесе жеңіл қайталау", en: "Rest or light review" },
  lightDay: { ru: "лёгкий день", kk: "жеңіл күн", en: "light day" },
  daysLeft: { ru: "дней до экзамена", kk: "емтиханға дейін күн", en: "days to the exam" },
  today: { ru: "Сегодня", kk: "Бүгін", en: "Today" },
  start: { ru: "Начать", kk: "Бастау", en: "Start" },
  needDiag: { ru: "Сначала пройди диагностику — план строится по её результатам.", kk: "Алдымен диагностикадан өт — жоспар соның нәтижесімен құрылады.", en: "Take the diagnostic first — the plan is built from it." },

  // practice
  practice: { ru: "Тренировка", kk: "Жаттығу", en: "Practice" },
  yourAnswer: { ru: "Твой ответ", kk: "Сенің жауабың", en: "Your answer" },
  hint: { ru: "Подсказка", kk: "Кеңес", en: "Hint" },
  askAi: { ru: "Спросить репетитора", kk: "Репетитордан сұрау", en: "Ask the tutor" },
  aiThinking: { ru: "Репетитор думает…", kk: "Репетитор ойлануда…", en: "Tutor is thinking…" },
  aiOffline: { ru: "без сети — заготовленная подсказка", kk: "желісіз — дайын кеңес", en: "offline — prepared hint" },
  listen: { ru: "Прочитать вслух", kk: "Дауыстап оқу", en: "Read aloud" },
  explanation: { ru: "Разбор", kk: "Талдау", en: "Explanation" },
  mastery: { ru: "Владение темой", kk: "Тақырыпты меңгеру", en: "Topic mastery" },
  noTasks: { ru: "Заданий по этой теме пока нет.", kk: "Бұл тақырып бойынша тапсырма әлі жоқ.", en: "No tasks for this topic yet." },
  pisaTag: { ru: "жизненная ситуация", kk: "өмірлік жағдай", en: "real-life task" },
  backToMap: { ru: "К мосту", kk: "Көпірге", en: "Back to bridge" },

  // dashboard
  meTitle: { ru: "Мой кабинет", kk: "Менің кабинетім", en: "My page" },
  progress: { ru: "Прогресс по темам", kk: "Тақырыптар бойынша прогресс", en: "Progress by topic" },
  weakSpots: { ru: "Слабые места", kk: "Әлсіз жерлер", en: "Weak spots" },
  streak: { ru: "дней подряд", kk: "күн қатарынан", en: "day streak" },
  solved: { ru: "задач решено", kk: "есеп шығарылды", en: "tasks solved" },
  classGoal: { ru: "Цель класса: закрыть 50 пробелов за месяц", kk: "Сынып мақсаты: бір айда 50 олқылықты жабу", en: "Class goal: close 50 gaps this month" },
  noProfile: { ru: "Профиль ещё не создан.", kk: "Профиль әлі жасалмаған.", en: "No profile yet." },
  resetData: { ru: "Сбросить данные на устройстве", kk: "Құрылғыдағы деректерді өшіру", en: "Reset data on this device" },

  // teacher
  teacherTitle: { ru: "Панель учителя", kk: "Мұғалім панелі", en: "Teacher panel" },
  teacherText: { ru: "Класс 9А, демо-данные: 20 учеников. Строка «Вы» — данные с этого устройства.", kk: "9А сыныбы, демо-деректер: 20 оқушы. «Сіз» жолы — осы құрылғының деректері.", en: "Class 9A, demo data: 20 students. The “You” row is data from this device." },
  heatmap: { ru: "Тепловая карта: ученики × темы", kk: "Жылу картасы: оқушылар × тақырыптар", en: "Heatmap: students × topics" },
  rootFreq: { ru: "Корневые пробелы по частоте", kk: "Түбірлік олқылықтар жиілігі", en: "Root gaps by frequency" },
  weekTip: { ru: "Совет на неделю", kk: "Аптаға кеңес", en: "Tip of the week" },
  wbTrend: { ru: "Самочувствие класса (анонимно)", kk: "Сыныптың көңіл-күйі (анонимді)", en: "Class wellbeing (anonymous)" },
  wbTrendNote: { ru: "Только средний тренд по классу, без имён. Kópir не ставит диагнозов.", kk: "Тек сынып бойынша орташа тренд, атсыз. Kópir диагноз қоймайды.", en: "Class average only, no names. Kópir does not diagnose." },
  addTask: { ru: "Добавить задание", kk: "Тапсырма қосу", en: "Add a task" },
  topic: { ru: "Тема", kk: "Тақырып", en: "Topic" },
  taskText: { ru: "Условие", kk: "Шарты", en: "Task text" },
  answer: { ru: "Ответ (число)", kk: "Жауап (сан)", en: "Answer (number)" },
  save: { ru: "Сохранить", kk: "Сақтау", en: "Save" },
  saved: { ru: "Сохранено. Задание появится в тренировке.", kk: "Сақталды. Тапсырма жаттығуда шығады.", en: "Saved. The task now appears in practice." },
  students: { ru: "учеников", kk: "оқушы", en: "students" },
  you: { ru: "Вы", kk: "Сіз", en: "You" },

  // support
  supportBtn: { ru: "Поговорить с психологом", kk: "Психологпен сөйлесу", en: "Talk to a counsellor" },
  supportText: {
    ru: "Если тяжело — это не слабость. Бесплатная анонимная линия для детей и подростков: 111. Kópir снижает нагрузку, но не заменяет специалиста.",
    kk: "Қиын болса — бұл әлсіздік емес. Балалар мен жасөспірімдерге тегін анонимді желі: 111. Kópir жүктемені азайтады, бірақ маманды алмастырмайды.",
    en: "If it's hard, that's not weakness. Free anonymous line for children and teens: 111. Kópir lowers the load but does not replace a specialist.",
  },
  call: { ru: "Позвонить 111", kk: "111-ге қоңырау", en: "Call 111" },
  close: { ru: "Закрыть", kk: "Жабу", en: "Close" },
  footer: { ru: "Kópir — MVP для хакатона. Данные класса синтетические.", kk: "Kópir — хакатонға арналған MVP. Сынып деректері синтетикалық.", en: "Kópir — hackathon MVP. Class data is synthetic." },
} satisfies Dict;

export type Key = keyof typeof D;

export function useT() {
  const lang = useStore((s) => s.lang);
  const t = (k: Key) => D[k][lang];
  return { t, lang };
}

export const setLang = (lang: Lang) => {
  setState({ lang });
  document.documentElement.lang = lang;
};
