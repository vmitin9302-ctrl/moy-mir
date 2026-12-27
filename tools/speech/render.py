"""Render the public teaching script offline. No accounts, network or private inputs."""
from pathlib import Path
import argparse
from collections import defaultdict, Counter
import hashlib
import json
import re
import subprocess

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

SAMPLE_RATE = 22050
# Same order as packages/lesson-engine/voiceLibrary.ts.
GROUPS = (" ^$.,!?;:–—…\"«»()-", "mbp", "vf", "ʃʒʂʐɕʑʧʤʨ", "szts̪",
          "tdnɭɫlrɾ", "jkɡghxɣ", "ɑaɐʌæə", "oɵɔ", "uʊ", "ɪiɨy", "eɛ")
POSE = {c: i for i, group in enumerate(GROUPS) for c in group}


# Local pronunciation overrides, keyed by the unchanged card caption.
DICTIONARY = {
    'Я хочу собирать пазл': ('denis', 'Я хочу собирать пазл.'),
    'Я хочу строить башню': ('denis', 'Я хочу строить башню.'),
    'Давай попишем в тетради': ('denis', 'Давай попишем в тетради.'),
    'Давай вырежем фигуру': ('denis', 'Давай вырежем фигуру.'),
    'Давай соберём пазл': ('denis', 'Давай соберём пазл.'),
    'Давай построим башню': ('denis', 'Давай построим башню.'),
    'Помоги мне написать в тетради': ('denis', 'Помоги мне написать в тетради.'),
    'Помоги мне вырезать': ('denis', 'Помоги мне вырезать.'),
    'Помоги мне рисовать': ('denis', 'Помоги мне рисовать.'),
    'Помоги мне собрать пазл': ('denis', 'Помоги мне собрать пазл.'),
    'Помоги мне построить башню': ('denis', 'Помоги мне построить башню.'),
    'Я не хочу вырезать': ('denis', 'Я не хочу вырезать.'),
    'Я не хочу собирать пазл': ('denis', 'Я не хочу собирать пазл.'),
    'Я не хочу строить башню': ('denis', 'Я не хочу строить башню.'),
    'Мне нужна куртка': ('dmitri', 'Мне нужна куррртка.'),
    'Мне нужен шарф': ('dmitri', 'Мне нужен шаррф.'),
    'Дай мне тетрадь': ('denis', 'Дай мне тетрадь.'),
    'Где моя книга?': ('denis', 'Где [[majˈɑ ]]книга?'),
    'Мне страшно': ('dmitri', 'Мне стррашно.'),
    'Позвони моим близким': ('denis', '[[pʌzvʌnʲˈi mʌˈim bɭʲˈiskʲim.]]'),
    'Позови взрослого': ('denis', 'Позови [[vzrˈosɭʌvʌ.]]'),
}


def phonetic(text):
    # Spell the name of a letter in spoken.ts, sustain the consonant in a sound exercise.
    text = text.replace("ммм,", "[[mmm, ]]").replace("с-с-сом", "[[sssˈom]]")
    text = text.replace("А-а-а", "Слышу звук а").replace("О-о-о", "Слышу звук о")
    text = text.replace("сначала слышу «у»", "сначала слышу звук у")
    text = text.replace("Буква эс и буква а", "Буква эс. И буква а")
    text = text.replace("букву эм и букву у", "букву эм, и букву, у")
    text = text.replace("Выбираю букву у", "Выбираю букву, у")
    text = re.sub(r"^(Лучик|Тоша): ", "", text)
    text = text.replace('Тоша. ', '') if text.startswith('Тоша. ') else text
    text = text.replace("Слог МА", "Слог ма").replace(' ИЛИ ', ' или ')
    return text if text.endswith(('!', '?', '.', '…')) else text + '.'


def align(marks):
    elapsed = 0
    codes = []
    accent = False
    previous = 0
    missing = set()
    for m in marks:
        c = m.phoneme
        if c == "ˈ":
            accent = True
            elapsed += int(m.num_samples)
            continue
        if c in "ˌːʲ̪_":
            pose = previous
        else:
            if c not in POSE:
                missing.add(c)
            pose = POSE.get(c, 5)
        elapsed += int(m.num_samples)
        timestamp = round(elapsed * 1000 / SAMPLE_RATE)
        if accent and pose >= 7:
            pose |= 16
            accent = False
        if codes and (codes[-1] & 31 == pose or codes[-1] >> 5 == timestamp):
            codes.pop()
        if timestamp:
            codes.append(timestamp * 32 + pose)
        previous = pose
    return codes, elapsed, missing


def render(voice, text, dest, ffmpeg, override=None):
    speed = 1.17 if len(text) <= 10 else 1.085
    if re.search(r"букв[уаы] |Слышу звук|Сначала звук", text, re.I):
        speed = 1.16
    noise, width = 0.405, 0.24
    if override:
        speed, noise, width = (1.20, 0.32, 0.17) if override == 'dmitri' else (1.17, 0.39, 0.24)
    config = SynthesisConfig(length_scale=speed, noise_scale=noise, noise_w_scale=width,
                             sentence_silence=0.07, volume=0.82)
    import wave
    with wave.open(str(dest.with_suffix('.wav')), 'wb') as f:
        marks = voice.synthesize_wav(text, f, config, include_alignments=True)
        size = f.getnframes()
    codes, samples, missing = align(marks)
    if samples != size or not codes or not any(c & 15 for c in codes):
        raise ValueError((text, size, samples, missing))
    with wave.open(str(dest.with_suffix('.wav')), 'rb') as f:
        data = np.frombuffer(f.readframes(size), dtype='<i2').astype('float32')
    if np.std(data) < 50:
        raise ValueError('Тихая запись ' + text)
    # Seekable output with an encoder delay/padding header for gapless decoding.
    subprocess.run([ffmpeg, '-loglevel', 'error', '-y', '-i', str(dest.with_suffix('.wav')),
                    '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', '40k', '-write_xing',
                    '1', '-id3v2_version', '0', str(dest.with_suffix('.mp3'))], check=True)
    dest.with_suffix('.wav').unlink()
    dest.write_text(json.dumps(dict(codes=codes, phonemes=''.join(m.phoneme for m in marks),
                                    missing=sorted(missing))), encoding='utf8')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('lines', type=Path, help='JSON from lines.mjs')
    parser.add_argument('models', type=Path, help='ru_RU-<name>-medium.onnx and adjacent .json')
    parser.add_argument('out', type=Path)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--ffmpeg', default='ffmpeg')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    args.cache.mkdir(parents=True, exist_ok=True)
    rows = json.loads(args.lines.read_text(encoding='utf8'))
    voices = {}
    packs = defaultdict(bytearray)
    index = {}
    missing = Counter()
    for i, row in enumerate(rows, 1):
        key, name = row['text'], row['voice']
        name, text = DICTIONARY.get(key, (name, phonetic(key)))
        model = args.models / f'ru_RU-{name}-medium.onnx'
        if not model.is_file():
            model = args.models / f'{name}-{model.name}'
        revision = '2' if re.search(r"букв[уаы] |Слышу звук|Сначала звук", text, re.I) else '1'
        if key in DICTIONARY:
            revision = '3'
        digest = hashlib.sha256((name + ':' + revision + ':' + text).encode()).hexdigest()
        path = args.cache / (digest + '.json')
        if not path.exists():
            if name not in voices:
                voices[name] = PiperVoice.load(model, include_alignments=True)
            render(voices[name], text, path, args.ffmpeg, name if key in DICTIONARY else None)
        encoded = path.with_suffix('.mp3').read_bytes()
        data = json.loads(path.read_text(encoding='utf8'))
        missing.update(data['missing'])
        pack = 'voice-' + row['group']
        index[key] = [pack, len(packs[pack]), len(encoded), data['codes']]
        packs[pack].extend(encoded)
        if i % 100 == 0:
            print(i, len(rows), missing, flush=True)
    for name, data in packs.items():
        (args.out / (name + '.bin')).write_bytes(data)
    (args.out / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=None,
                                                   separators=(',', ':'))+'\n',encoding='utf8')
    print(len(index), len(packs), sum(map(len, packs.values())), missing, flush=True)


if __name__ == '__main__':
    main()
