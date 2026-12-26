import { useRef, useState } from 'react'
import { ArrowRightLeft, MoveVertical, Scaling } from 'lucide-react'
import { type Draft } from '../../packages/contracts/builder'
import {
  actors,
  actorId,
  toys,
  position,
  type Placement,
  type Toy,
} from '../../packages/contracts/scenery'
import { guidePics } from '../../packages/character-system/guideData'
import { worldPics, toyPic } from '../../packages/character-system/worlds'
import './set-editor.css'
type Scene = Draft['scenes'][number]
const sorted = Object.entries(toys).sort((a, b) => a[1].localeCompare(b[1], 'ru'))
export default function SetEditor({
  scene,
  hero,
  world,
  change,
}: {
  scene: Scene
  hero: Draft['hero']
  world: Draft['world']
  change: (s: Partial<Scene>) => void
}) {
  const [draft, set] = useState<Placement>()
  const active = useRef<number | undefined>(undefined)
  const p = draft ?? scene.prop
  const actor = actorId(hero)
  function point(e: React.PointerEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    return position(
      p!.toy,
      ((e.clientX - r.x) * 100) / r.width,
      ((e.clientY - r.y) * 100) / r.height,
      p!.size,
    )
  }
  function place(prop?: Placement) {
    set(undefined)
    change({ prop })
  }
  return (
    <div className="set-editor">
      <div>
        <label>
          Реплика героя
          <input
            maxLength={150}
            placeholder="Давай рассмотрим предмет вместе"
            value={scene.line ?? ''}
            onChange={(e) => change({ line: e.target.value || undefined })}
          />
        </label>
        <label>
          Учебный предмет
          <select
            value={p?.toy ?? ''}
            onChange={(e) =>
              place(e.target.value ? position(e.target.value as Toy, p?.x, p?.y, p?.size) : undefined)
            }
          >
            <option value="">Без предмета</option>
            {sorted.map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {p && (
          <p>
            Коснитесь сцены, перетащите предмет или задайте положение ползунками. Герой встанет с другой
            стороны.
          </p>
        )}
      </div>
      <div>
        <button
          type="button"
          className="set-map"
          aria-label={p ? 'Положение предмета · ' + toys[p.toy] : 'Вид сцены'}
          disabled={!p}
          onPointerDown={(e) => {
            if (p && e.isPrimary && e.button === 0) {
              active.current = e.pointerId
              e.currentTarget.setPointerCapture(e.pointerId)
              set(point(e))
            }
          }}
          onPointerMove={(e) => {
            if (active.current === e.pointerId && p) set(point(e))
          }}
          onPointerUp={(e) => {
            if (active.current === e.pointerId && p) {
              active.current = undefined
              place(point(e))
            }
          }}
          onLostPointerCapture={() => {
            active.current = undefined
            set(undefined)
          }}
          onKeyDown={(e) => {
            if (!p) return
            const step = e.shiftKey ? 5 : 1,
              x = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
              y = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
            if (x || y) {
              e.preventDefault()
              place(position(p.toy, p.x + x * step, p.y + y * step, p.size))
            }
          }}
          onClick={(e) => {
            if (!e.detail && p) place(position(p.toy))
          }}
        >
          <img alt="" src={worldPics[world ?? 'forest']} />
          {actor !== 'none' && (
            <img
              alt={actors[hero!]}
              src={guidePics[actor]}
              style={{
                left: (p ? (p.x < 50 ? 68 : 32) : 50) + '%',
                top: '52%',
                height: '84%',
                width: '44%',
              }}
            />
          )}
          {p && (
            <img
              alt=""
              src={toyPic(p.toy)}
              style={{
                left: p.x + '%',
                top: p.y + '%',
                height: p.size * 0.5 + '%',
                width: p.size * 0.27 + '%',
              }}
            />
          )}
        </button>
        {p && (
          <div className="set-tools">
            {(['x', 'y', 'size'] as const).map((k) => {
              const Icon = k === 'x' ? ArrowRightLeft : k === 'y' ? MoveVertical : Scaling
              const margin = k === 'x' ? Math.ceil(p.size * 0.15) : Math.ceil(p.size * 0.26) + 2
              const title = k === 'x' ? 'По горизонтали' : k === 'y' ? 'По вертикали' : 'Размер'
              return (
                <label key={k}>
                  <span>
                    <Icon size={16} aria-hidden />
                    {title} · {p[k]}%
                  </span>
                  <input
                    type="range"
                    aria-label={title}
                    min={k === 'size' ? 40 : margin}
                    max={k === 'size' ? 120 : 100 - margin}
                    value={p[k]}
                    onChange={(e) => {
                      const next = { ...p, [k]: Number(e.target.value) }
                      place(position(next.toy, next.x, next.y, next.size))
                    }}
                  />
                </label>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
