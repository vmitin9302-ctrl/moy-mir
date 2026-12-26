// Match labels in learning prompts. Leave embedded digits, dates and inflected phrases to the voice.
const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
const names = [
  'а',
  'бэ',
  'вэ',
  'гэ',
  'дэ',
  'е',
  'ё',
  'жэ',
  'зэ',
  'и',
  'и краткое',
  'ка',
  'эль',
  'эм',
  'эн',
  'о',
  'пэ',
  'эр',
  'эс',
  'тэ',
  'у',
  'эф',
  'ха',
  'цэ',
  'че',
  'ша',
  'ща',
  'твёрдый знак',
  'ы',
  'мягкий знак',
  'э',
  'ю',
  'я',
]
const numbers = [
  'ноль',
  'один',
  'два',
  'три',
  'четыре',
  'пять',
  'шесть',
  'семь',
  'восемь',
  'девять',
  'десять',
]
// Keep decimal numbers and calendar dates intact.
export function sentences(line: string) {
  return line.split(/(?<=[.!?…]»?)\s+/u).filter(Boolean)
}
export function spokenLine(line: string) {
  return line
    .trim()
    .replace(/([?!.])\./gu, '$1')
    .replace(
      /(звук[аиу]? )[[«“"]?([мсшфжзрнлв])[»”"\]]?(?=$|[\s!?,.])/giu,
      (source, head: string, sound: string, at: number, full: string) =>
        /[вс]/u.test(sound) &&
        !/[«“"\[]/u.test(source) &&
        /^\s+\p{L}/u.test(full.slice(at + source.length))
          ? source
          : head + sound.toLowerCase().repeat(3),
    )
    .replace(
      /([вВ]ыбери |[бБ]укв[ауые] — )([МСД])(?=[.!?]|$)/gu,
      (_, intro: string, ch: string) => intro + names[alphabet.indexOf(ch)],
    )
    .replace(
      /(букв[ауые]|буквой)\s+[«“"]?([а-яё])[»”"]?(?=$|[\s!?,.])/giu,
      (source, intro: string, ch: string, at: number, full: string) =>
        /[вксоуиая]/u.test(ch) &&
        !/[«“"]/u.test(source) &&
        /^\s+\p{L}/u.test(full.slice(at + source.length))
          ? source
          : intro + ' ' + names[alphabet.indexOf(ch.toUpperCase())],
    )
    .replace(/от 1 до 3/gu, 'от одного до трёх')
    .replace(/из 4(?=\.|$)/gu, 'из четырёх')
    .replace(/из 5 досок/gu, 'из пяти досок')
    .replace(/(?<!\d)1 (?=доска|мерка)/gu, 'одна ')
    .replace(/(?<!\d)2 (?=ложки|мерки)/gu, 'две ')
    .replace(
      /(?<!\d)(10|\d)(?= (?:доск|мер|чаш|лож|ут|печенья|гостя|морков|жетона|из |[Мм]инус |—))/gu,
      (_, n: string) => numbers[+n],
    )
    .replace(
      /(^|(?<=[.!?,]\s)|(?:цифр[ауы]|полка|номер|число|ответ|строка|столбец|затем|минус|—|этаж|начало|конец|,)\s+)(10|\d)(?=$|[!?,.](?:\s|$))/giu,
      (_, intro: string, n: string) => intro + numbers[Number(n)],
    )
}
