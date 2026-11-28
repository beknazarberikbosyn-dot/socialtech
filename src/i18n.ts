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
  heroTitle: { ru: "Находим не слабую тему, а её корень", kk: "Әлсіз тақырыпты емес, оның түбірін табамыз", en: "We find the root of a weak topic, not the topic" },
  heroText: {
    ru: "Не решаешь квадратные неравенства? Kópir пройдёт по цепочке назад до пробела за 7 класс и построит план до ЕНТ, который учитывает твои силы. Работает без интернета.",
    kk: "Квадрат теңсіздіктер шықпай ма? Kópir тізбек бойымен 7-сыныптағы олқылыққа дейін түседі де, ҰБТ-ға дейін күшіңе сай жоспар құрады. Интернетсіз де жұмыс істейді.",
    en: "Stuck on quadratic inequalities? Kópir walks back down the chain to the grade-7 gap and builds a plan to the UNT that respects your energy. Works offline.",
  },
  heroTrust: { ru: "Бесплатно · офлайн · ҚАЗ / RU / EN", kk: "Тегін · офлайн · ҚАЗ / RU / EN", en: "Free · offline · ҚАЗ / RU / EN" },
  finalTitle: { ru: "Найди свой корень за 15 минут", kk: "Өз түбіріңді 15 минутта тап", en: "Find your root in 15 minutes" },
  finalText: { ru: "Без регистрации, без интернета, на твоём языке.", kk: "Тіркеусіз, интернетсіз, өз тіліңде.", en: "No sign-up, no internet, in your language." },
  ctaDiag: { ru: "Пройти диагностику", kk: "Диагностикадан өту", en: "Take the diagnostic" },
  ctaStart: { ru: "Начать обучение", kk: "Оқуды бастау", en: "Start learning" },
  ctaTeacher: { ru: "Я учитель", kk: "Мен мұғаліммін", en: "I'm a teacher" },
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
  correct: { ru: "Верно", kk: "Дұрыс", en: "Correct" },
  wrong: { ru: "Пока неверно", kk: "Әзірге дұрыс емес", en: "Not yet" },
  diagDone: { ru: "Корень найден", kk: "Түбір табылды", en: "Root found" },
  diagNoGaps: { ru: "Пробелов в проверенных темах нет", kk: "Тексерілген тақырыптарда олқылық жоқ", en: "No gaps in the topics we checked" },
  diagNoGapsText: { ru: "База держится. План поведёт дальше, к новым темам.", kk: "Негіз берік. Жоспар әрі қарай, жаңа тақырыптарға апарады.", en: "The base holds. The plan will move you on to new topics." },
  rootGap: { ru: "Корневой пробел", kk: "Түбірлік олқылық", en: "Root gap" },
  chain: { ru: "Цепочка", kk: "Тізбек", en: "Chain" },
  seeBridge: { ru: "Посмотреть мост", kk: "Көпірді көру", en: "See the bridge" },
  seePlan: { ru: "Мой план", kk: "Менің жоспарым", en: "My plan" },
  restart: { ru: "Пройти заново", kk: "Қайта өту", en: "Retake" },

  // map
  mapTitle: { ru: "Мост знаний", kk: "Білім көпірі", en: "Knowledge bridge" },
  mapText: { ru: "Внизу — основа, вверху — темы ЕНТ. Стрелка: эта деталь держит ту. Нажми на тему, чтобы потренироваться.", kk: "Төменде — негіз, жоғарыда — ҰБТ тақырыптары. Нұсқар: бұл бөлшек анау бөлшекті ұстап тұр. Жаттығу үшін тақырыпты бас.", en: "Foundations at the bottom, exam topics at the top. An arrow means: this part holds that one. Tap a topic to practise." },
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

  // kit-sheet design (2026-11): new keys
  closed: { ru: "корневых пробелов закрыто", kk: "түбірлік олқылық жабылды", en: "root gaps closed" },
  qcount: { ru: "Вопрос {n} · до {max}", kk: "{n}-сұрақ · {max}-ге дейін", en: "Question {n} · up to {max}" },
  diagIntroShort: { ru: "Ответь как умеешь. Ошибка не страшна: она показывает, куда спускаться.", kk: "Білгеніңше жауап бер. Қате қорқынышты емес: ол қайда түсу керегін көрсетеді.", en: "Answer as best you can. A mistake is fine: it shows us where to go down." },
  nextSock: { ru: "Здесь появится следующая деталь, если ответ будет неверным", kk: "Жауап дұрыс болмаса, келесі бөлшек осында пайда болады", en: "If the answer is wrong, the next part appears here" },
  rootFound: { ru: "Корень найден:", kk: "Түбір табылды:", en: "Root found:" },
  rootFoundText: { ru: "Детали {l} нет на месте, поэтому всё, что выше, шатается. Возьми её первой — она уже в твоём плане.", kk: "{l} бөлшегі орнында жоқ, сондықтан жоғарыдағының бәрі шайқалады. Алдымен соны ал — ол жоспарыңда бар.", en: "Part {l} isn't in place, so everything above it wobbles. Take it first — it's already in your plan." },
  holdsAbove: { ru: "Верно. Эта деталь держится — значит, пробел выше: {t}.", kk: "Дұрыс. Бұл бөлшек берік — демек, олқылық жоғарыда: {t}.", en: "Correct. This part holds, so the gap is above it: {t}." },
  empty: { ru: "пусто", kk: "бос", en: "empty" },
  taskOf: { ru: "задание {n} из {m}", kk: "{m}-тен {n}-тапсырма", en: "task {n} of {m}" },
  hintTitle: { ru: "Подсказка · открыто {n} из 3", kk: "Кеңес · 3-тен {n} ашық", en: "Hint · {n} of 3 open" },
  openRung: { ru: "Открыть ступеньку {n}", kk: "{n}-сатыны ашу", en: "Open step {n}" },
  hintShut: { ru: "Откроется, когда попросишь", kk: "Сұрағанда ашылады", en: "Opens when you ask" },
  tutorStep: { ru: "Спроси репетитора", kk: "Репетитордан сұра", en: "Ask the tutor" },
  tutorNote: { ru: "Он не скажет ответ. Он задаст один вопрос, который подводит к нему.", kk: "Ол жауапты айтпайды. Жауапқа жетелейтін бір сұрақ қояды.", en: "It won't tell you the answer. It asks one question that leads you to it." },
  tutorQ: { ru: "Репетитор спрашивает", kk: "Репетитор сұрайды", en: "The tutor asks" },
  wrongFb: { ru: "Твой ответ — {a}. Открой следующую ступеньку подсказки и попробуй ещё раз.", kk: "Сенің жауабың — {a}. Кеңестің келесі сатысын ашып, тағы байқап көр.", en: "Your answer is {a}. Open the next hint step and try again." },
  rightFb: { ru: "Деталь {l} держится крепче.", kk: "{l} бөлшегі берік бола түсті.", en: "Part {l} holds better now." },
  toPlan: { ru: "Дальше: к плану", kk: "Әрі қарай: жоспарға", en: "Next: the plan" },
  mBefore: { ru: "до «крепко» — {n}%", kk: "«берік» деңгейіне дейін — {n}%", en: "{n}% to solid" },
  mAfter: { ru: "держится · повтор через 1 день", kk: "берік · қайталау 1 күннен кейін", en: "holds · review in 1 day" },
  stamp: { ru: "закрыто", kk: "жабылды", en: "closed" },
  lvl_root: { ru: "корень пробела", kk: "түбірлік олқылық", en: "root gap" },
  lvl_closed: { ru: "закрыто", kk: "жабылды", en: "closed" },
  todayDate: { ru: "Сегодня · {d}", kk: "Бүгін · {d}", en: "Today · {d}" },
  daysLeft2: { ru: "дней до экзамена · {d}", kk: "емтиханға дейін күн · {d}", en: "days to the exam · {d}" },
  energy: { ru: "силы: {n} из 5", kk: "күш: 5-тен {n}", en: "energy: {n} of 5" },
  rootLineOpen: { ru: "Корневой пробел: {t}. Закрой его первым — темы выше поднимутся.", kk: "Түбірлік олқылық: {t}. Алдымен соны жап — жоғарыдағы тақырыптар көтеріледі.", en: "Root gap: {t}. Close it first — the topics above will rise." },
  rootLineClosed: { ru: "Корневой пробел {t} закрыт. Темы выше поднимутся по плану.", kk: "{t} түбірлік олқылығы жабылды. Жоғарыдағы тақырыптар жоспар бойынша көтеріледі.", en: "Root gap {t} is closed. The topics above will rise with the plan." },
  nextReview: { ru: "следующий повтор — {t}", kk: "келесі қайталау — {t}", en: "next review — {t}" },
  gapsNote: { ru: "Пробелы выше корня закрываются после него — план идёт снизу вверх.", kk: "Түбірден жоғары олқылықтар одан кейін жабылады — жоспар төменнен жоғары жүреді.", en: "Gaps above the root close after it — the plan goes bottom-up." },
  totGap: { ru: "пробел", kk: "олқылық", en: "gaps" },
  totRoot: { ru: "корень", kk: "түбір", en: "roots" },
  spAgo: { ru: "−14 дн.", kk: "−14 күн", en: "−14 d" },
  spNow: { ru: "сегодня · {v}", kk: "бүгін · {v}", en: "today · {v}" },
  spMock: { ru: "перед пробником", kk: "сынақ тест алдында", en: "before the mock test" },
  faceOf: { ru: "{n} из 5", kk: "5-тен {n}", en: "{n} of 5" },
  sheet: { ru: "Лист {n}", kk: "{n}-парақ", en: "Sheet {n}" },
  fig: { ru: "Рис. {n}.", kk: "{n}-сурет.", en: "Fig. {n}." },

  // kit-sheet design: supporting copy
  navLabel: { ru: "Листы", kk: "Парақтар", en: "Sheets" },
  langLabel: { ru: "Язык", kk: "Тіл", en: "Language" },
  support: { ru: "Поддержка", kk: "Қолдау", en: "Support" },
  finalShort: { ru: "15 минут, без регистрации", kk: "15 минут, тіркеусіз", en: "15 minutes, no sign-up" },
  fig1: { ru: "Неравенства не держатся, потому что внизу нет детали B — дробей.", kk: "Теңсіздіктер тұрмайды, себебі астында B бөлшегі — бөлшектер жоқ.", en: "The inequalities don't hold because part B — fractions — is missing underneath." },
  fig1alt: { ru: "Деталь A «Квадратные неравенства» не держится: под ней не хватает детали B «Дроби». Ученица подносит деталь B.", kk: "A бөлшегі «Квадрат теңсіздіктер» тұрмайды: астында B бөлшегі «Бөлшектер» жетіспейді. Оқушы қыз B бөлшегін әкеле жатыр.", en: "Part A, quadratic inequalities, doesn't hold: part B, fractions, is missing underneath. The student brings part B." },
  h_a1: { ru: "Квадратные", kk: "Квадрат", en: "Quadratic" },
  h_a2: { ru: "неравенства · 9 кл", kk: "теңсіздіктер · 9-сынып", en: "inequalities · grade 9" },
  h_c: { ru: "Лин. уравнения · 7 кл", kk: "Сыз. теңдеулер · 7-сынып", en: "Linear equations · gr 7" },
  h_b: { ru: "Дроби", kk: "Бөлшектер", en: "Fractions" },
  h_g6: { ru: "6 класс", kk: "6-сынып", en: "grade 6" },
  noPhoto: { ru: "Фото нет: всё нарисовано линией.", kk: "Фото жоқ: бәрі сызықпен салынған.", en: "No photos: everything is drawn in line." },
  fig2: { ru: "Каждая ошибка добавляет деталь снизу. Так видно, где оборвалось.", kk: "Әр қате астынан бір бөлшек қосады. Қай жерде үзілгені осылай көрінеді.", en: "Each mistake adds a part underneath. That's how you see where it broke." },
  fig3: { ru: "Мост знаний. Стрелка показывает: эта деталь держит ту.", kk: "Білім көпірі. Нұсқар: бұл бөлшек анау бөлшекті ұстап тұр.", en: "The knowledge bridge. An arrow means: this part holds that one." },
  fig4: { ru: "Деталь на мосту. Верный ответ ставит на неё штамп.", kk: "Көпірдегі бөлшек. Дұрыс жауап оған мөр басады.", en: "The part on the bridge. A correct answer stamps it." },
  sideTop: { ru: "↑ темы ЕНТ", kk: "↑ ҰБТ тақырыптары", en: "↑ UNT topics" },
  sideBottom: { ru: "↓ основа, 6–7 класс", kk: "↓ негіз, 6–7-сынып", en: "↓ foundations, grades 6–7" },
  qn: { ru: "вопрос {n}", kk: "{n}-сұрақ", en: "question {n}" },
  now: { ru: "сейчас", kk: "қазір", en: "now" },
  notyet: { ru: "пока неверно", kk: "әзірге дұрыс емес", en: "not yet" },
  holds: { ru: "держится", kk: "берік", en: "holds" },
  wrongOk: { ru: "Это нормально — так мы находим, откуда начинается пробел.", kk: "Бұл қалыпты — олқылықтың басын осылай табамыз.", en: "That's fine — this is how we find where the gap starts." },
  pick: { ru: "Выбери ответ", kk: "Жауапты таңда", en: "Pick an answer" },
  fixFirst: { ru: "Закрой одну деталь — поднимутся темы выше", kk: "Бір бөлшекті жап — жоғарыдағы тақырыптар көтеріледі", en: "Close one part — the topics above rise" },
  startFix: { ru: "Начать с корня", kk: "Түбірден бастау", en: "Start with the root" },
  tutorWho: { ru: "Репетитор спрашивает", kk: "Репетитор сұрайды", en: "The tutor asks" },
  aiOffline2: { ru: "Без сети вместо вопроса откроется следующая ступенька — она уже скачана.", kk: "Желі жоқта сұрақтың орнына келесі саты ашылады — ол жүктеліп қойған.", en: "Offline, the next ladder step opens instead — it's already downloaded." },
  kit: { ru: "В наборе на эту неделю", kk: "Осы аптаның жиынтығында", en: "In this week's kit" },
  restShort: { ru: "отдых", kk: "демалыс", en: "rest" },
  tired: { ru: "Сегодня мало сил", kk: "Бүгін күш аз", en: "Low energy today" },
  noRank: { ru: "без имён и без рейтинга", kk: "атсыз және рейтингсіз", en: "no names, no ranking" },
  tipHow: { ru: "Задания по этой теме уже есть в тренировке. Ниже можно добавить своё.", kk: "Бұл тақырып бойынша тапсырмалар жаттығуда бар. Төменде өз тапсырмаңызды қосуға болады.", en: "Tasks on this topic are already in practice. You can add your own below." },
  supportNote: { ru: "Kópir не видит, звонила ли ты. Учитель видит только среднее по классу.", kk: "Kópir сенің қоңырау шалғаныңды көрмейді. Мұғалім тек сынып бойынша орташаны көреді.", en: "Kópir can't see whether you called. The teacher only sees the class average." },
  retry: { ru: "Ещё раз", kk: "Тағы бір рет", en: "Try again" },
  diagStart: { ru: "Начать диагностику", kk: "Диагностиканы бастау", en: "Start the diagnostic" },
  noneYet: { ru: "Пока нет", kk: "Әзірге жоқ", en: "None yet" },
} satisfies Dict;

export type Key = keyof typeof D;

export function useT() {
  const lang = useStore((s) => s.lang);
  const t = (k: Key) => D[k][lang];
  /** Translate and fill {placeholders}. */
  const f = (k: Key, v: Record<string, string | number>) => D[k][lang].replace(/\{(\w+)\}/g, (_, n: string) => (v[n] !== undefined ? String(v[n]) : ""));
  return { t, f, lang };
}

/** Grade label in the active language: «6 кл», «6-сынып», «grade 6». */
export const gradeLabel = (n: number, lang: Lang) => (lang === "kk" ? `${n}-сынып` : lang === "en" ? `grade\u00A0${n}` : `${n}\u00A0кл`);

export const setLang = (lang: Lang) => {
  setState({ lang });
  document.documentElement.lang = lang;
};
