// Encode only the screenshots captured by the synthetic student and school tests.
// No access to a personal browser, runtime uploads, or the application's database.
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'
import { library, heroes, worlds } from '../../content/lessons/library.ts'
const dest = 'docs/pilot/'
const image = async (src, file, width = 1080) => {
  const input = sharp('test-results/' + src + '.png')
  const { width: w, height: h } = await input.metadata()
  if (!w || !h) throw Error(src)
  return input
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 88, effort: 5 })
    .toFile(dest + file + '.webp')
}
mkdirSync(dest + 'scenes', { recursive: true })
for (const item of library) await image('atlas1366/' + item.id, 'scenes/' + item.id, 1060)
const screens = {
  teacher: 'Кабинет учителя',
  parent: 'Семейный дневник',
  director: 'Управление школой',
  admin: 'Управление платформой',
  expert: 'Дефектолог',
  speech: 'Логопед',
  psychologist: 'Психолог',
  tutor: 'Тьютор',
}
for (const id of Object.keys(screens)) await image('desks/' + id + '-1366', id, 1320)
const features = {
  'pilot-builder': 'Конструктор',
  'pilot-preview': 'Предпросмотр постановки',
  'aac-library': 'Словарь',
  'aac-sets': 'Личные наборы',
  'aac-help': 'Просьба о помощи',
  'support-review': 'Допуск упражнения',
  'support-report': 'Отчёт специалиста',
  'support-assigned': 'Назначение',
  'voice-fox': 'Реплика Лучика',
  'voice-tractor': 'Реплика Тоши',
  'webkit-390': 'Вертикальный вид',
  'webkit-844': 'Горизонтальный вид',
}
for (const id of Object.keys(features)) await image(id, id, 1220)
const sections = [
  '# Кадры технического пилота',
  '',
  'Кадры сняты в чистых профилях Chrome и WebKit с вымышленными школами и записями. В таблице можно открыть первый кадр каждого урока. В новых занятиях видна отметка «Черновик». Содержание ещё требует педагогической экспертизы.',
  '',
  '[Сравнение с 0.15.1](comparison.jpg) · [Blender и браузер](characters.webp) · [Сценарии проверки](../../VISUAL_QA.md) · [Результаты измерений](measurements.json)',
  '',
  '## Кабинеты и инструменты',
  '',
  Object.entries({ ...screens, ...features })
    .map(([id, label]) => '[' + label + '](' + id + '.webp)')
    .join(' · '),
]
for (const [key, label] of Object.entries(worlds)) {
  const items = library.filter((l) => l.worldId === key)
  sections.push(
    '',
    '## ' + label,
    '',
    '![Кадр занятия «' + items[0].title + '»](scenes/' + items[0].id + '.webp)',
    '',
    '| Открыть кадр | Направление | Ведущий по каталогу | Материал |',
    '|---|---|---|---|',
  )
  for (const l of items)
    sections.push(
      '| [' +
        l.title +
        '](scenes/' +
        l.id +
        '.webp) | ' +
        l.subject +
        ' | ' +
        heroes[l.hero] +
        ' | ' +
        (l.draft ? 'Черновик' : 'Исходный курс') +
        ' |',
    )
}
writeFileSync(dest + 'README.md', sections.join('\n') + '\n')
console.log(
  'Published image set',
  library.length,
  Object.keys(screens).length,
  Object.keys(features).length,
)
