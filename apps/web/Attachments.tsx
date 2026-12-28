import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Download, Paperclip } from 'lucide-react'
import type { DiaryFile, DiaryUpload } from '../../packages/contracts'
import './attachments.css'

const formats = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', txt: 'text/plain' } as const
function format(file: File) {
  const match = /^[\p{L}\p{N}_ ()-]{1,95}\.(png|jpe?g|txt)$/iu.exec(file.name)
  if (!match) return
  const mime = formats[match[1].toLowerCase() as keyof typeof formats]
  if (mime === file.type || !file.type) return mime
}

function validate(input: HTMLInputElement) {
  const files = Array.from(input.files ?? [])
  const error =
    files.length > 2
      ? 'Можно выбрать до двух файлов.'
      : files.some((f) => !f.size || f.size > 524288)
        ? 'Выберите непустые файлы до 512 КБ каждый.'
        : files.some((f) => !format(f))
          ? 'Нужен PNG, JPG или TXT. В имени допустимы буквы, цифры, пробелы, скобки, дефис и подчёркивание, до 95 знаков.'
          : ''
  input.setCustomValidity(error)
  return input.reportValidity()
}

export function AttachmentPicker({
  disabled,
  compact = false,
}: {
  disabled: boolean
  compact?: boolean
}) {
  const [selected, setSelected] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const input = inputRef.current
    const form = input?.form
    const reset = () => {
      input?.setCustomValidity('')
      setSelected(false)
    }
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [])
  return (
    <div className={compact ? 'mm-files compact-files' : 'mm-files'} data-selected={selected}>
      <label>
        <span>
          <Paperclip size={17} /> Прикрепить материалы
        </span>
        {compact && !selected ? (
          <small>PNG, JPG или TXT · до 2 файлов по 512 КБ</small>
        ) : (
          <small>
            До двух файлов по 512 КБ. TXT в UTF-8 или PNG и JPG до 8 Мп. Изображения уменьшаются до 1800
            пикселей по длинной стороне.
          </small>
        )}
        <input
          ref={inputRef}
          type="file"
          name="materials"
          multiple
          accept=".png,.jpg,.jpeg,.txt"
          disabled={disabled}
          onChange={(event) => {
            setSelected(!!event.currentTarget.files?.length)
            validate(event.currentTarget)
          }}
        />
      </label>
      {selected && (
        <button
          type="button"
          disabled={disabled}
          className="back"
          onClick={(event) => {
            const input = event.currentTarget.form?.elements.namedItem('materials')
            if (input instanceof HTMLInputElement) {
              input.value = ''
              input.setCustomValidity('')
              setSelected(false)
            }
          }}
        >
          Убрать файлы
        </button>
      )}
    </div>
  )
}

export async function readAttachments(form: HTMLFormElement): Promise<DiaryUpload[] | undefined> {
  const input = form.elements.namedItem('materials')
  if (!(input instanceof HTMLInputElement)) return []
  if (!validate(input)) return
  try {
    const uploads: DiaryUpload[] = []
    for (const file of Array.from(input.files ?? [])) {
      const mime = format(file)!
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (mime === 'text/plain') new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      let raw = ''
      for (let i = 0; i < bytes.length; i += 8192)
        raw += String.fromCharCode(...bytes.subarray(i, i + 8192))
      uploads.push({ name: file.name, mime, base64: btoa(raw) })
    }
    return uploads
  } catch {
    input.setCustomValidity('Не удалось прочитать файл. Проверьте формат и кодировку UTF-8.')
    input.reportValidity()
  }
}

export function DownloadFile({
  file,
  context,
  schoolId,
}: {
  file: DiaryFile
  context: string
  schoolId?: number
}) {
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const pending = useRef<AbortController | null>(null)
  useLayoutEffect(() => {
    setLoading(false)
    setFailed(false)
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [context, schoolId, file.id])
  async function download() {
    if (pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setLoading(true)
    setFailed(false)
    try {
      const response = await fetch('/api/attachment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Context': context,
          ...(schoolId ? { 'X-School': String(schoolId) } : {}),
        },
        body: JSON.stringify({ id: file.id }),
        signal: controller.signal,
      })
      if (!response.ok) throw Error()
      const upload: DiaryUpload = await response.json()
      if (controller.signal.aborted) return
      const bytes = Uint8Array.from(atob(upload.base64), (ch) => ch.charCodeAt(0))
      if (upload.name !== file.name || upload.mime !== file.mime || bytes.length !== file.size)
        throw Error()
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }))
      link.download = 'Материал-' + file.id + '-' + file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      if (pending.current === controller) {
        pending.current = null
        setLoading(false)
      }
    }
  }
  return (
    <div className="mm-download">
      <button type="button" className="back" disabled={loading} onClick={download}>
        <Download size={18} />
        <span>
          {loading
            ? 'Скачивание…'
            : 'Скачать ' + file.name + ' · ' + Math.ceil(file.size / 1024) + ' КБ'}
        </span>
      </button>
      {failed && (
        <small role="alert">Не удалось скачать файл. Обновите дневник и проверьте доступ.</small>
      )}
    </div>
  )
}
