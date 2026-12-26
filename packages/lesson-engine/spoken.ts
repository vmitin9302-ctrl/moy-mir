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
export function spokenLine(line: string) {
  return line
    .trim()
    .replace(/([?!.])\./gu, '$1')
    .replace(
      /(букв[ауые]|буквой)\s+[«“"]?([а-яё])[»”"]?(?=$|[\s!?,.])/giu,
      (_, intro: string, ch: string) => intro + ' ' + names[alphabet.indexOf(ch.toUpperCase())],
    )
    .replace(
      /(^|(?:цифр[ауы]|полка|номер|число|ответ)\s+)(10|\d)(?=$|[!?.](?:\s|$))/giu,
      (_, intro: string, n: string) => intro + numbers[Number(n)],
    )
}
