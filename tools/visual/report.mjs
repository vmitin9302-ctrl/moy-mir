// Build a self-contained gallery from the checked-in visual evidence. The film
// and distributable bundles live alongside the report in the handoff folder.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const out = process.argv[2] || 'test-results'
const preview = process.argv.includes('--preview')
const root = 'docs/pilot/'
const read = (path) => readFileSync(path, 'utf8')
const load = (name) => JSON.parse(read(root + name + '.json'))
const sha =
  process.env.MM_RELEASE_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
assert.match(sha, /^[0-9a-f]{40}$/)
const version = JSON.parse(read('package.json')).version
const git = 'https://github.com/vmitin9302-ctrl/moy-mir'
const tree = git + '/blob/' + sha + '/'
const data = load('measurements')
const h = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const num = (value, digits = 1) => value.toFixed(digits).replace('.', ',')
const base64 = (file) => readFileSync(file).toString('base64')
const image = (name) =>
  'data:image/webp;base64,' +
  base64(name === 'cover' ? 'art/posters/welcome.webp' : root + name + '.webp')
const font = 'node_modules/@fontsource-variable/nunito/'
const fonts = ['cyrillic', 'latin']
  .map(
    (set, i) =>
      `@font-face{font-family:Nunito;font-weight:200 1000;font-display:swap;src:url(data:font/woff2;base64,${base64(font + 'files/nunito-' + set + '-wght-normal.woff2')}) format('woff2');unicode-range:${i ? 'U+0000-024F,U+2000-206F,U+20AC' : 'U+0400-052F,U+2116'}}`,
  )
  .join('')
let endurance = 'Идёт длительное испытание.'
if (!preview) {
  const { hours, layouts, rapid } = load('stability')
  assert(layouts.live.views + layouts.still.views === 1200)
  endurance = Object.entries(hours)
    .map(([name, run]) => {
      const last = run.samples.at(-1)
      assert(last.elapsed >= 3600000 && last.created === last.lost && !last.errors && !last.canvases)
      return `<p><b>${name === 'hour' ? 'Версия 0.15.1' : 'Промежуточная сборка со 100 уроками'}</b> · ${num(last.elapsed / 60000, 2)} мин. За ${last.rounds} циклов созданы и освобождены ${last.created} контекстов WebGL. Осталось ${last.canvases} холстов, ошибок ${last.errors}. Память JS после сборки мусора в конце прогона составила ${num(last.usedSize / 1048576, 2)} МиБ.</p>`
    })
    .join('')
  const sprint = rapid.samples.at(-1)
  assert(
    sprint.elapsed >= 360000 && sprint.created === sprint.lost && !sprint.errors && !sprint.canvases,
  )
  endurance += `<p><b>Финальный клиент · быстрые переходы</b> · ${num(sprint.elapsed / 60000, 2)} мин. Циклов ${sprint.rounds}, освобождено ${sprint.lost} контекстов из ${sprint.created}, ошибок ${sprint.errors}.</p>`
}
const screenshot = (file, title, description = '', extra = '') =>
  `<button class="shot" type="button" ${extra}><img loading="lazy" alt="" src="${image(file)}"><span><b>${h(title)}</b>${description ? ' <small>' + h(description) + '</small>' : ''}</span></button>`
const worlds = [],
  lessons = []
let world
for (const row of read(root + 'README.md').split(/\r?\n/)) {
  if (row.startsWith('## ')) world = row.slice(3)
  const found = row.match(/^\| \[(.*?)\]\(scenes\/([a-z0-9-]+)\.webp\) \| (.*?) \| (.*?) \| (.*?) \|$/)
  if (!found) continue
  const [, name, id, skill, hero, status] = found
  if (!worlds.includes(world)) worlds.push(world)
  const fps = ['auto', 'low'].map((mode) =>
    num(data.results.find((m) => m.id === id && m.mode === mode).fps),
  )
  lessons.push(
    screenshot(
      'scenes/' + id,
      name,
      `${skill} · ${hero} · ${status}   /   ${fps.join(' и ')} кадр/с`,
      `data-world="${h(world)}"`,
    ),
  )
}
assert.equal(lessons.length, 100)
assert.equal(worlds.length, 12)
const pairs = [
  ['welcome', 'Заставка'],
  ['island', 'Карта'],
  ['farm', 'Ферма'],
  ['space', 'Ракета'],
]
const extra = Object.entries({
  teacher: 'Учитель',
  parent: 'Родитель',
  admin: 'Администратор',
  director: 'Директор',
  expert: 'Дефектолог',
  speech: 'Логопед',
  psychologist: 'Психолог',
  tutor: 'Тьютор',
  'pilot-builder': 'Конструктор',
  'pilot-preview': 'Предпросмотр занятия',
  'support-review': 'Регистрация допуска',
  'support-report': 'Отчёт по маршруту',
  'aac-library': 'Карточки общения',
  'aac-sets': 'Личный набор',
  'aac-help': 'Быстрая просьба о помощи',
  'webkit-390': 'WebKit · вертикально',
  'webkit-844': 'WebKit · горизонтально',
  'voice-fox': 'Реплика Лучика',
})
const files = {
  'moy-mir-web.zip': 'Веб-версия',
  'moy-mir-android.apk': 'Тестовый APK',
  'moy-mir-1.0-sources.zip': 'Исходники и Blender',
  'moy-mir-screens.zip': 'Все 332 снимка',
  'moy-mir-pilot-comparison.jpg': 'Сравнение в JPEG',
  'moy-mir-pilot.mp4': 'Видео в MP4',
  'SHA256SUMS.txt': 'Контрольные суммы',
}
const verification =
  read('RELEASE_CHECKLIST.md')
    .split('## Сверка 24')[1]
    ?.split('## Инфраструктура')[0]
    .split(/\r?\n/)
    .filter((l) => /^\| \d+ \|/.test(l))
    .map((line) => {
      const [, , label, status, detail] = line.split('|').map((part) => part.trim())
      assert.equal(status, 'VERIFIED')
      return `<li><b>${h(label)}</b> · ${h(detail.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'))}</li>`
    }) ?? []
if (!preview) assert.equal(verification.length, 24)
const doc = `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Мой мир · Технический пилот ${version}</title>
<style>${fonts}
*{box-sizing:border-box}body{margin:0;color:#173e3c;background:#fafbf5;font:17px/1.55 Nunito,Arial,sans-serif}
main,nav,footer{max-width:1250px;margin:auto;padding:0 3%}
nav,.line,.filters,.actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
nav{min-height:84px;gap:24px;padding-block:18px}nav b{margin-right:auto;font-size:24px}nav a{font-size:16px}
a{color:#006559;text-underline-offset:4px;font-weight:800;overflow-wrap:anywhere}
a:hover{text-decoration-thickness:3px}button,input,select{font:inherit;color:inherit;border:1px solid #b5cdc6;border-radius:14px;background:white;padding:10px 15px;max-width:100%}
button,select{cursor:pointer}button:hover{border-color:#007a68}button[aria-pressed=true],a.cta{background:#116557;color:white;border-color:#116557}
:focus-visible{outline:4px solid #ba5a17;outline-offset:3px}h1,h2,h3,p{margin:0 0 .65em}h1,h2{line-height:1.1;font-weight:950;letter-spacing:-.035em;text-wrap:balance}
h1{font-size:clamp(52px,6vw,88px);margin:.16em 0}h2{font-size:clamp(32px,4vw,46px);margin:.25em 0 .55em}
h3{font-size:23px;line-height:1.22}section{margin:66px 0;scroll-margin-top:24px}header{display:grid;grid-template-columns:42% 58%;background:#e0f3e6;border-radius:36px;overflow:hidden;position:relative}
header>div{padding:clamp(22px,3.5vw,52px);padding-right:0;z-index:1}header img{width:100%;height:100%;object-fit:cover;mask-image:linear-gradient(90deg,transparent,#000 17%)}
.tag{font-size:14px;font-weight:900;letter-spacing:.09em;text-transform:uppercase;color:#176551}
a.cta,.links a{display:inline-flex;padding:12px 18px;border-radius:15px;text-decoration:none}
a.cta:hover,.links a:hover{background:#14433f;color:white}.actions{margin-top:20px}
.stats,.grid,.duo{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:17px}
.stats{margin-top:22px}.duo{grid-template-columns:repeat(2,minmax(0,1fr))}.grid{grid-template-columns:repeat(3,minmax(0,1fr))}
article,.shot{background:#fff;border:1px solid #dce6da;border-radius:22px;min-width:0;overflow:hidden;text-align:left}
article{padding:23px}.stats b{display:block;font-size:36px;line-height:1.15;letter-spacing:-1px;font-weight:950;color:#006e58}
.shot{display:flex;flex-direction:column;width:100%;padding:0;cursor:zoom-in}.shot span{padding:14px 17px}.shot img{width:100%;aspect-ratio:1366/768;object-fit:contain;background:#ebf3ed}.shot[hidden],[hidden]{display:none!important}
small{display:block;font-size:14px;color:#405c5a}.line,.filters{margin:16px 0}.line button{font-weight:800;padding:8px 15px}.filters input{flex:1 1 235px}
video{width:100%;border-radius:24px;display:block;aspect-ratio:16/9;background:#153e39;margin:19px 0}
.gold{padding:clamp(20px,4vw,40px);background:#fff0ce;color:#583917;border-radius:28px}.links a{background:#e1f3e9}
code,pre{font:15px/1.6 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;background:#eaf4ef;padding:2px 4px;border-radius:7px}pre{padding:14px}
dialog{border:0;border-radius:18px;background:#fff;max-width:min(94vw,1500px);max-height:95vh;color:inherit;padding:12px}dialog .line{margin:0 4px 12px}dialog b{flex:1}dialog img{display:block;width:100%;max-height:75vh;min-width:60vw;object-fit:contain}dialog::backdrop{background:#102e2bda}
li{padding:.4em .2em}li::marker{color:#176551;font-weight:900}footer{padding-bottom:58px}summary{font-weight:800;cursor:pointer;margin:22px 0}
@media(max-width:950px){header{grid-template-columns:1fr}header>div{padding:29px}header img{mask-image:linear-gradient(180deg,transparent,#000 18%);margin-top:-16px;height:auto}.grid,.stats{grid-template-columns:repeat(2,minmax(0,1fr))}nav{gap:12px}}
@media(max-width:680px){main,nav,footer{padding-inline:16px}nav b{width:100%}.duo,.grid{grid-template-columns:1fr}.stats{gap:10px}.stats article{padding:15px;font-size:15px}.stats b{font-size:29px}section{margin:44px 0}.filters select{width:100%}.filters input{min-width:0}.shot span{padding:10px 14px}}
@media print{nav,video,.filters,.actions,.line,#gallery,#roles,dialog{display:none}section{margin:20px 0}article,header,.duo{break-inside:avoid}body{font-size:11pt}}
</style>
<body><nav aria-label="Разделы отчёта"><b>Мой мир</b><a href="#tour">Видео</a><a href="#before">Сравнение</a><a href="#tests">Проверки</a><a href="#install">Сборки</a><a href="#gallery">100 уроков</a></nav>
<main><header><div><div class="tag">Технический пилот · ${version}</div><h1>Мой мир</h1>
<p>От выбора занятия на острове до результата в семейном дневнике. Обзор версии от 26 декабря 2026 года на вымышленных данных.</p>
<div class="actions"><a class="cta" href="#install">Запустить</a><a href="${git}/tree/${sha}">GitHub · ${sha.slice(0, 7)}</a></div></div>
<img src="${image('cover')}" alt="Совушка Соня, лисёнок Лучик и медвежонок Плюша у раскрытой книги"></header>
<div class="stats"><article><b>12</b>трёхмерных миров</article><article><b>100</b>интерактивных уроков</article><article><b>250</b>упражнений</article><article><b>200</b>карточек общения</article></div>
<section id="tour"><div class="tag">01 · В приложении</div><h2>Занятие глазами ребёнка</h2>
<p>Урожай на ферме, сборка ракеты, чтение, память, общение и театр. Запись Chrome без звука, 1600 × 900, 25 кадров/с. Сохраните <a href="moy-mir-pilot.mp4">видеофайл</a> рядом с отчётом.</p>
<video controls playsinline preload="none" src="moy-mir-pilot.mp4" poster="${image('after-farm')}" aria-label="Запись занятий, 2 минуты 11 секунд"></video>
<div class="duo">
<article><h3>В классе и дома</h3>Сохранены 13 исходных уроков. В 87 новых есть 348 заданий, включая сопоставление, последовательности, свободные ответы и маршруты. Доступны подсказки, перерыв, повтор, изменение уровня, размера и скорости чтения. Быстрая просьба о помощи доступна независимо от успехов.</article>
<article><h3>С педагогом</h3>В конструкторе педагог выбирает мир и героя, ставит предмет, задаёт жест, реплику, ответ и переход. Есть предпросмотр, отмена, версии, проверка, выдача ученику или классу. Для упражнений специалиста предусмотрены допуск, домашний вариант и отчёт о достижении цели.</article>
</div></section>
<section id="before"><div class="tag">02 · Графика</div><h2>От версии 0.15.1 к пилоту</h2>
<p>Одинаковое окно Chrome 1366 × 768. Нажмите любой кадр, чтобы увеличить его. Проверьте шерсть Лучика, шины Тоши, силуэты и тени.</p>
<div id="tabs" class="line">${pairs.map(([v, name]) => `<button aria-pressed="${v === 'farm'}" data-tab="${v}">${name}</button>`).join('')}</div>
${pairs.map(([v, name]) => `<div class="duo" data-pair="${v}" ${v === 'farm' ? '' : 'hidden'}>${screenshot('before-' + v, name + ' · 0.15.1')}${screenshot('after-' + v, name + ' · ' + version)}</div>`).join('')}
<p class="actions">Сцены собраны в Three.js из собственных моделей Blender. По материалам NVIDIA Nanolize изучены постановка камеры, освещение и контроль кадров. Во время занятия работает WebGL2. На испытательном компьютере использовалась графика AMD.</p>
<p>У десяти героев 252 кости и 169 анимаций. Для реплик с метками поддержаны виземы. У системного синтеза движения рта приближённые, с уточнением по границам слов. Для записи голоса используется уровень аудиосигнала.</p>
${screenshot('characters', 'Десять героев', 'У каждого героя верхний кадр из Blender Cycles, нижний из приложения.')}
</section><section id="tests"><div class="tag">03 · Протокол</div><h2>Что проверено</h2>
<div class="duo"><article><h3>${preview ? 'Повторная проверка' : '604 успешных теста'}</h3><p>Сборка TypeScript и Vite. В четырёх наборах 407 тестов Vitest, 29 проверок PostgreSQL и вложений, 136 сценариев Chrome и 32 школьных сценария. Для каждого урока проверено прохождение в классе и дома, включая подсказку, ошибку, повтор, завершение и чтение сохранённого результата.</p><a href="${tree}TEST_REPORT.md">Протокол тестов</a></article>
<article><h3>1 200 сочетаний</h3><p>Первые задания всех 100 уроков проверены с графикой и без анимации на шести размерах окна от 360 × 800 до 3840 × 2160. Выполнено 11 487 проверок зоны нажатия. Исправлены переполнение, обрезка сцен и доступ клавиатурой к скрытому герою.</p><a href="${tree}VISUAL_QA.md">Визуальная проверка</a></article>
<article><h3>Сервер школы</h3><p>Проверены приглашения, второй фактор, разделение школ, родитель с детьми из разных школ, журнал и его история, календарь, расписание, сообщения, файлы, очередь уведомлений и контроль доступа. В чистой базе применены миграции и проверен повторный запуск. Из резервной копии восстановлены 30 таблиц. Веб-сервер проверил защиту строк на 21 таблице. Повреждённая копия отклонена. Вложение совпало побайтово, старые сеансы в восстановленной базе удалены.</p><a href="${tree}DEPLOYMENT.md">Запуск, резервирование и откат</a></article>
<article><h3>Потеря связи</h3><p>Открывается сохранённая оболочка PWA. Занятия для автономной тренировки можно загрузить заранее. Результат начатого с сетью домашнего задания поступил в PostgreSQL один раз после восстановления связи и повторного входа. Личные файлы школы не хранятся в кеше PWA.</p><a href="${tree}docs/MOBILE_PILOT.md">Мобильные сценарии</a></article></div>
<h3 style="margin-top:32px">Скорость отрисовки на Radeon 780M</h3>
<p>Chrome 160 на Windows, окно 1366 × 768, по 100 замеров для каждого режима. Считались кадры основного буфера WebGL после прогрева. Частота обновления дисплея и скорость телефона отдельно не измерялись.</p>
<div class="duo">${['auto', 'low']
  .map((mode) => {
    const info = data.summary[mode]
    return `<article><div class="tag">${mode === 'auto' ? 'Автоматический режим' : 'Облегчённый режим'}</div><h2>${num(info.fps.mean, 2)} кадр/с</h2>Диапазон от ${num(info.fps.min)} до ${num(info.fps.max)}. Медиана запуска ${info.startup.median} мс, 95-й процентиль ${info.startup.p95} мс, максимум ${info.startup.max} мс.</article>`
  })
  .join('')}</div>
<p style="margin-top:18px">В «Хвостах слов» отмечен единичный интервал 257,9 мс. В первом коротком замере получилось 28,1 кадра/с, в повторном за 9 секунд — 30,0. Общие цифры учитывают первый проход. После каждого обхода освободился 201 контекст из 201.</p>
<article><h3>По часу с переключением экранов</h3>${endurance}<small>На каждой итерации открывались карта, урок и взрослый кабинет. Счётчики фиксируют поведение конкретной сборки на одном стенде. В течение часового прогона проверялась отдельная копия клиента, до последних правок интерфейса и PWA. Отсутствие всех утечек и устойчивость под нагрузкой школы требуют отдельного исследования.</small></article>
<div class="line"><a href="${tree}PERFORMANCE.md">Методика и память</a> · <a href="${tree}RELEASE_CHECKLIST.md">Реестр 18 разделов</a> · <a href="${tree}docs/pilot/measurements.json">Замеры по урокам</a></div>
<details id="criteria"><summary>Показать 24 критерия технической приёмки</summary><ol>${verification.join('')}</ol></details>
</section>
<section id="install"><div class="tag">04 · Комплект</div><h2>Как запустить «Мой мир»</h2>
<div class="line links">${Object.entries(files)
  .map(([file, label]) => `<a href="${file}">${label}</a>`)
  .join('')}</div>
<p>Ссылки на сборки и видео работают, если файлы лежат в одной папке с отчётом. Все изображения встроены.</p>
<div class="duo"><article><h3>Быстрая тренировка</h3><p>Распакуйте веб-версию. В её каталоге запустите команду в терминале с Node.js 26.15.</p><pre>node start.mjs</pre><p>Откройте <a href="http://127.0.0.1:4180/">приложение на порту 4180</a>. Нажмите «Остров приключений», затем «Весёлая ферма». Тренировочный дневник остаётся в браузере.</p>
<p>Для Android 8 и новее подготовлен тестовый APK с локальной библиотекой. Для входа в школу потребуется отдельно настроенный адрес HTTPS. Кабинет открывается в системном браузере.</p></article>
<article><h3>Из исходников</h3><p>В каталоге проекта с Node.js 26.15 и pnpm 11.25 выполните</p><pre>pnpm install --frozen-lockfile
pnpm build
pnpm start</pre><p>Тренировка с SQLite доступна на <a href="http://127.0.0.1:4173/">порту 4173</a>. Для школьного стенда создайте отдельную базу PostgreSQL 18, настройте закрытый URL оператора по <a href="${tree}DEPLOYMENT.md">инструкции</a>. Для новой пустой установки в PowerShell выполните</p><pre>$env:MM_SEED='blank'
pnpm db:setup
pnpm school</pre><a href="http://127.0.0.1:4174/school">Школьный вход на порту 4174</a></article></div></section>
<section class="gold"><h2>До занятий с реальными детьми</h2>
<p><b>Только вымышленные профили.</b> Новые уроки помечены как черновики. Педагогическая экспертиза, апробация, независимый аудит безопасности и согласования со школами остаются внешними процедурами.</p>
<p>Подпись и файлы Android проверены. Установка на физические телефоны, системные голоса, микрофон, уведомления ОС, экранные дикторы и интерактивная доска требуют очной проверки. На Windows проверялся WebKit. Нативной сборки iOS нет.</p>
<p>Сервер работал локально. Проверка Compose ограничена конфигурацией из-за отсутствия Docker Engine. Внешний том, HTTPS-шлюз и доставка push через реального провайдера требуют закрытого стенда. Публичного сервера и платных ресурсов нет.</p><a href="${tree}KNOWN_ISSUES.md">Ограничения и условия приёмки</a></section>
<section id="roles"><div class="tag">05 · Экраны</div><h2>Кабинеты и инструменты</h2>
<p>Школа и семья ведут электронный дневник, а специалисты отслеживают индивидуальные маршруты. В общении доступны фразы, личные наборы, фотографии и запись знакомого голоса.</p>
<div class="grid">${extra.map(([file, label]) => screenshot(file, label)).join('')}</div></section>
<section id="gallery"><div class="tag">06 · Галерея</div><h2>Все 100 занятий</h2>
<p>В карточке два замера в порядке «Авто» и «Облегчённый». Выберите мир или найдите название, навык или героя. Нажмите на снимок для просмотра.</p>
<div class="filters"><select id="world" aria-label="Выбрать мир"><option value="">Все миры</option>${worlds.map((w) => '<option>' + h(w) + '</option>').join('')}</select>
<input aria-label="Искать урок" placeholder="Название, предмет или герой" type="search" id="query"><button type="button" id="clear">Сбросить</button><b aria-live="polite" id="count">100 из 100</b></div>
<div class="grid" id="tiles">${lessons.join('')}</div><p id="empty" hidden>Подходящих уроков нет. Попробуйте другой запрос.</p></section>
</main><footer><a href="${git}/commit/${sha}">Версия ${version} · ${sha.slice(0, 12)}</a> · <a href="#">В начало</a><details><summary>Лицензия шрифта Nunito</summary><pre lang="en">${h(read(font + 'LICENSE'))}</pre></details></footer>
<dialog aria-labelledby="caption"><div class="line"><b id="caption"></b><button type="button" id="close" autofocus>Закрыть</button></div><img alt=""></dialog>
<script>
const el=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q))
const tiles=all('[data-world]'),world=el('#world'),query=el('#query'),dlg=el('dialog')
const norm=s=>s.toLowerCase().replaceAll('ё','е')
const filter=()=>{
 let n=0
 const terms=norm(query.value.trim()).split(/\\s+/)
 for(const tile of tiles){
 const text=norm(tile.textContent+' '+tile.dataset.world)
 tile.hidden=!!(world.value&&world.value!==tile.dataset.world)||!terms.every(s=>text.includes(s))
 if(!tile.hidden)n++
 }
 el('#count').textContent=n+' из '+tiles.length
 el('#empty').hidden=!!n
}
world.onchange=filter
query.oninput=filter
el('#clear').onclick=()=>{query.value='';world.value='';filter();query.focus()}
for(const t of all('[data-tab]'))t.onclick=()=>{
 for(const item of all('[data-tab]'))item.setAttribute('aria-pressed',String(item===t))
 for(const item of all('[data-pair]'))item.hidden=item.dataset.pair!==t.dataset.tab
}
for(const button of all('.shot'))button.onclick=()=>{
 el('#caption').textContent=button.textContent.trim()
 el('dialog img').src=button.querySelector('img').src
 el('dialog img').alt=button.querySelector('b').textContent
 dlg.showModal()
}
el('#close').onclick=()=>dlg.close()
</script></body></html>`
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'moy-mir-report.html'), doc)
console.log(version, sha, lessons.length, worlds.length)
