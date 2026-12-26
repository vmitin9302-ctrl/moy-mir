import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Mic, Square, Trash2 } from 'lucide-react'
import { photoUrl, wave } from '../../packages/lesson-engine/personal'
import { photograph, samples } from './cardMedia'
import './scene-media.css'

type Media = Partial<{ photo: string; alt: string; pcm: string }>
type Props = {
  scene: Media
  change: (patch: Media) => void
  suspended?: boolean
  onBusy?: (busy: boolean) => void
}
type Phase = 'idle' | 'asking' | 'recording' | 'processing'

export default function SceneMedia({ scene, change, suspended = false, onBusy }: Props) {
  const [phase, status] = useState<Phase>('idle')
  const [seconds, count] = useState(0)
  const [error, report] = useState('')
  const operation = useRef(0)
  const recorder = useRef<MediaRecorder | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const preview = useRef<HTMLAudioElement>(null)
  const current = useRef({ change, onBusy })
  const voice = useMemo(() => (scene.pcm ? wave(scene.pcm) : undefined), [scene.pcm])
  const busy = phase !== 'idle'
  useLayoutEffect(() => {
    current.current = { change, onBusy }
  })
  function release() {
    window.clearInterval(timer.current)
    const rec = recorder.current
    recorder.current = null
    if (!rec) return
    if (rec.state !== 'inactive') rec.stop()
    rec.stream.getTracks().forEach((track) => track.stop())
  }
  function reset() {
    operation.current++
    release()
    preview.current?.pause()
    current.current.onBusy?.(false)
  }
  function cancel() {
    reset()
    status('idle')
  }
  useLayoutEffect(() => {
    if (suspended) status('idle')
    const hide = () => {
      if (document.hidden) cancel()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      reset()
    }
  }, [suspended])
  function start(next: Phase) {
    preview.current?.pause()
    report('')
    current.current.onBusy?.(true)
    status(next)
    return ++operation.current
  }
  async function convert(blob: Blob, image: boolean, id = start('processing')) {
    status('processing')
    try {
      const patch: Media = image
        ? { photo: await photograph(blob as File), alt: '' }
        : { pcm: await samples(blob) }
      if (patch.photo && patch.photo.length > 400000) throw Error()
      if (id === operation.current) current.current.change(patch)
    } catch {
      if (id === operation.current)
        report(
          image
            ? 'Выберите фото JPEG, PNG или WebP до 8 МБ. Если фото слишком большое, уменьшите его.'
            : 'Не удалось прочитать запись. Выберите аудиофайл до 5 МБ и 15 секунд, например WAV или MP3.',
        )
    } finally {
      if (id === operation.current) cancel()
    }
  }
  async function record() {
    const id = start('asking')
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (id !== operation.current || document.hidden) {
        stream.getTracks().forEach((track) => track.stop())
        if (id === operation.current) cancel()
        return
      }
      const rec = new MediaRecorder(stream)
      recorder.current = rec
      const chunks: Blob[] = []
      rec.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data)
      }
      rec.onstop = () => {
        if (id !== operation.current) return
        release()
        void convert(new Blob(chunks, { type: rec.mimeType }), false, id)
      }
      rec.onerror = () => {
        if (id !== operation.current) return
        cancel()
        report('Запись прервалась. Попробуйте ещё раз или выберите файл.')
      }
      rec.start()
      const began = performance.now()
      count(0)
      status('recording')
      timer.current = window.setInterval(() => {
        const elapsed = (performance.now() - began) / 1000
        count(Math.floor(elapsed))
        if (elapsed >= 14.8) release()
      }, 100)
    } catch {
      stream?.getTracks().forEach((track) => track.stop())
      if (id !== operation.current) return
      cancel()
      report('Нет доступа к микрофону. Проверьте разрешение браузера или выберите аудиофайл.')
    }
  }
  function upload(image: boolean) {
    return (
      <input
        type="file"
        disabled={busy || suspended}
        aria-label={image ? 'Фотография сцены' : 'Аудиофайл сцены'}
        accept={image ? 'image/jpeg,image/png,image/webp' : 'audio/*'}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) void convert(file, image)
        }}
      />
    )
  }
  return (
    <section className="scene-media" aria-label="Материалы сцены">
      <strong>Фото и голос педагога</strong>
      <small>
        Необязательно. Используйте материалы, которые можно показать на общей доске и передать семье.
      </small>
      <div className="scene-media-grid">
        <div>
          <strong>
            <ImagePlus size={20} />
            Фотография
          </strong>
          <small>JPEG, PNG или WebP до 8 МБ</small>
          {upload(true)}
          {scene.photo && (
            <>
              <img alt={scene.alt || 'Предпросмотр фото сцены'} src={photoUrl(scene.photo)} />
              <label>
                Описание фотографии
                <input
                  required
                  maxLength={100}
                  placeholder="Что изображено на фото?"
                  value={scene.alt ?? ''}
                  onChange={(e) => change({ alt: e.target.value })}
                />
              </label>
              {!scene.alt?.trim() && <small>Добавьте описание для тех, кто не видит фото.</small>}
              <div className="build-tools">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    report('')
                    change({ photo: undefined, alt: undefined })
                  }}
                >
                  <Trash2 size={16} />
                  Убрать фото сцены
                </button>
              </div>
            </>
          )}
        </div>
        <div>
          <strong>
            <Mic size={20} />
            Голос
          </strong>
          <small>До 15 секунд, файл до 5 МБ</small>
          {upload(false)}
          <div className="build-tools">
            {phase === 'recording' ? (
              <button type="button" onClick={release} className="scene-recording">
                <Square size={16} />
                Остановить запись · {seconds} с
              </button>
            ) : (
              typeof MediaRecorder !== 'undefined' &&
              typeof navigator.mediaDevices?.getUserMedia === 'function' && (
                <button type="button" disabled={busy || suspended} onClick={record}>
                  <Mic size={18} />
                  Записать голос
                </button>
              )
            )}
            {(phase === 'asking' || phase === 'recording') && (
              <button type="button" onClick={cancel}>
                Отменить запись
              </button>
            )}
          </div>
          {voice && !busy && (
            <>
              <audio
                ref={preview}
                controls
                preload="metadata"
                aria-label="Прослушать голос педагога"
                src={voice}
              />
              <div className="build-tools">
                <button
                  type="button"
                  onClick={() => {
                    preview.current?.pause()
                    report('')
                    change({ pcm: undefined })
                  }}
                >
                  <Trash2 size={16} />
                  Убрать запись сцены
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {busy && (
        <small role="status">
          {phase === 'asking'
            ? 'Ожидаем разрешения на микрофон…'
            : phase === 'recording'
              ? 'Идёт запись. Остановите её, чтобы прослушать результат.'
              : 'Подготовка файла…'}
        </small>
      )}
      {error && <small role="alert">{error}</small>}
    </section>
  )
}
