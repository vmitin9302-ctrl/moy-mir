import { useState } from 'react'
import { ArrowLeft, Printer } from 'lucide-react'
import { roles, type Pupil } from '../../packages/contracts'
import type { RouteGoal } from '../../packages/contracts/routes'
import { calendarDay, progressReport } from '../../packages/report/progress'
import './route-report.css'

const format = (day: string) => day.split('-').reverse().join('.')
function recentDay(offset: number) {
  const now = new Date()
  return calendarDay(now.setDate(now.getDate() + offset))
}

type Props = {
  goals: RouteGoal[]
  school: string
  pupil: Pupil
  close: () => void
}

export default function RouteReport({ goals, school, pupil, close }: Props) {
  const [start, from] = useState(() => recentDay(-29))
  const [end, to] = useState(() => recentDay(0))
  const result = progressReport(goals, pupil.child, start, end)
  return (
    <section className="route-report" aria-labelledby="report-heading">
      <div className="report-controls">
        <button className="back" autoFocus onClick={close}>
          <ArrowLeft />К маршруту
        </button>
        <label>
          Дата начала
          <input type="date" value={start} onChange={(e) => from(e.target.value)} />
        </label>
        <label>
          Дата окончания
          <input type="date" value={end} onChange={(e) => to(e.target.value)} />
        </label>
        <button className="primary" disabled={!result?.items.length} onClick={() => window.print()}>
          <Printer />
          Печать или PDF
        </button>
      </div>
      <div className="report-sheet">
        <div className="over">Мой мир · {school}</div>
        <h2 id="report-heading">Отчёт о прогрессе</h2>
        <div className="report-id">
          {pupil.name} · {pupil.className}
        </div>
        {!result ? (
          <p role="alert">Укажите обе даты. Начало должно быть не позже окончания.</p>
        ) : (
          <>
            <div>
              {format(start)} — {format(end)}
            </div>
            {!result.items.length ? (
              <p role="status">За этот период нет целей или записей.</p>
            ) : (
              <>
                <div className="report-summary" role="status">
                  <div>
                    <strong>
                      {result.assessed
                        ? 'Освоено ' + result.completed + ' из ' + result.steps + ' шагов'
                        : 'Пока нет оценок для текущих шагов'}
                    </strong>
                    {result.assessed > 0 && (
                      <progress
                        aria-label="Освоенные шаги"
                        value={result.completed}
                        max={result.steps}
                      />
                    )}
                    <span>
                      Целей с оценкой · {result.assessed} из {result.items.length}
                    </span>
                  </div>
                  <div>
                    Оценок · {result.reviews}
                    <br />
                    Наблюдений семьи · {result.observations}
                  </div>
                </div>
                <p>
                  В расчёт входит последняя оценка за период по шагам на дату окончания отчёта. Оценки по
                  прежним шагам остаются в истории.
                </p>
                {result.items.map((item) => (
                  <section key={item.id} className="report-goal">
                    <div className="report-title">
                      <h3>{item.title}</h3>
                      <b>
                        {item.completed === null ? 'Без оценки' : item.completed + ' из ' + item.total}
                      </b>
                    </div>
                    <small>
                      Срок работы · {format(item.start)} — {format(item.end)}
                    </small>
                    {!item.history.length && <p>Записей за период нет.</p>}
                    {item.history.map((entry) => (
                      <div key={entry.id} className="report-update">
                        <div>
                          <b>
                            {entry.kind === 'review'
                              ? 'Освоено ' + entry.completed + ' из ' + (entry.total ?? item.total)
                              : 'Наблюдение дома'}
                          </b>
                          <small>
                            {roles[entry.role]} ·{' '}
                            {(entry.version ?? 1) !== item.version && 'Версия ' + entry.version + ' · '}
                            {new Date(entry.created).toLocaleString('ru-RU', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </small>
                        </div>
                        <p>{entry.body}</p>
                        {entry.kind === 'review' && (
                          <p className="report-advice">
                            <b>Рекомендация</b> · {entry.recommendation}
                          </p>
                        )}
                      </div>
                    ))}
                  </section>
                ))}
              </>
            )}
          </>
        )}
      </div>
      <p className="report-help">
        Чтобы сохранить PDF, откройте окно печати и выберите «Сохранить как PDF». Отчёт содержит сведения
        об ученике. Храните файл в защищённом месте.
      </p>
    </section>
  )
}
