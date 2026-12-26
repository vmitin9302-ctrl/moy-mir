import { BookOpen, Home, Lightbulb } from 'lucide-react'
import { coaching } from '../../content/lessons/coaching'

// The example is a separate worked case. It is never selectable, graded or
// shown while a memory cue is hidden. The closing idea is always optional.
export function LessonModel({
  id,
  closing,
  home,
}: {
  id: string
  closing?: boolean
  home?: boolean
}) {
  const { rule, example, recap, home: transfer } = coaching[id]
  if (closing)
    return (
      <div className="mm-model mm-review" data-review={home ? 'home' : 'school'}>
        {home ? <Home aria-hidden /> : <Lightbulb aria-hidden />}
        <span>{home ? transfer : recap}</span>
      </div>
    )
  return (
    <div className="mm-model" data-example-for={id}>
      <BookOpen aria-hidden />
      <span>
        <strong>{rule}</strong> <span className="mm-example-label">Пример</span> {example}
      </span>
    </div>
  )
}
