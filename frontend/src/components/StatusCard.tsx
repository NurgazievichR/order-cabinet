import type { Order, Step } from '../lib/types'
import { plural } from '../lib/format'
import { Card } from './Badge'
import { AlertIcon, CheckIcon, InfoIcon } from './Icons'

export function StatusCard({ order }: { order: Order }) {
  const { processing, nextAction, summary } = order
  const showProgress = processing.stage === 'sourcing'
  const progress = Math.round((summary.matchedCount / summary.totalCount) * 100)

  return (
    <Card className="p-5 sm:p-6">
      <p className="text-sm font-medium text-slate-500">Что происходит с заявкой</p>
      <h2 className="mt-1 text-xl font-semibold text-slate-900 sm:text-2xl">{processing.label}</h2>
      <p className="mt-1 text-slate-600">{processing.description}</p>

      {showProgress && (
        <div className="mt-4">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-slate-600">
              Подобрано <strong className="text-slate-900">{summary.matchedCount}</strong> из {summary.totalCount}{' '}
              {plural(summary.totalCount, ['позиции', 'позиций', 'позиций'])}
            </span>
            <span className="tabular-nums text-slate-500">{progress}%</span>
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={summary.matchedCount}
            aria-valuemin={0}
            aria-valuemax={summary.totalCount}
            aria-label="Прогресс подбора"
          >
            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <NextAction {...nextAction} />

      <Stepper steps={processing.steps} />
    </Card>
  )
}

function NextAction({ required, title, description }: Order['nextAction']) {
  return (
    <div
      className={`mt-5 flex gap-3 rounded-xl p-4 ${
        required ? 'bg-amber-50 ring-1 ring-amber-300 ring-inset' : 'bg-slate-50 ring-1 ring-slate-200 ring-inset'
      }`}
    >
      {required ? (
        <AlertIcon className="mt-0.5 size-5 shrink-0 text-amber-600" />
      ) : (
        <InfoIcon className="mt-0.5 size-5 shrink-0 text-slate-400" />
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {required ? 'Нужно ваше действие' : 'От вас ничего не требуется'}
        </p>
        <p className={`mt-0.5 font-semibold ${required ? 'text-amber-900' : 'text-slate-900'}`}>{title}</p>
        <p className="mt-0.5 text-sm text-slate-600">{description}</p>
      </div>
    </div>
  )
}

/** Этапы: вертикально на телефоне, горизонтально с md. */
function Stepper({ steps }: { steps: Step[] }) {
  return (
    <ol className="mt-6 grid gap-0 md:grid-cols-5 md:gap-2" aria-label="Этапы обработки заявки">
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1
        return (
          <li
            key={step.code}
            className="relative flex gap-3 pb-5 last:pb-0 md:flex-col md:gap-2 md:pb-0"
            aria-current={step.state === 'current' ? 'step' : undefined}
          >
            {/* Соединительная линия */}
            {!isLast && (
              <span
                aria-hidden
                className={`absolute top-7 left-[13px] h-[calc(100%-1.75rem)] w-0.5 md:top-[13px] md:left-8 md:h-0.5 md:w-[calc(100%-1.5rem)] ${
                  step.state === 'done' ? 'bg-emerald-500' : 'bg-slate-200'
                }`}
              />
            )}
            <StepDot state={step.state} index={idx + 1} />
            <div className="min-w-0 pt-0.5 md:pt-0">
              <p
                className={`text-sm leading-snug ${
                  step.state === 'current'
                    ? 'font-semibold text-blue-700'
                    : step.state === 'done'
                      ? 'font-medium text-slate-900'
                      : 'text-slate-400'
                }`}
              >
                {step.label}
              </p>
              <p className={`mt-0.5 text-xs ${step.state === 'upcoming' ? 'text-slate-400' : 'text-slate-500'}`}>
                {step.state === 'done' ? 'Пройдено' : step.state === 'current' ? 'Сейчас' : 'Впереди'}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function StepDot({ state, index }: { state: Step['state']; index: number }) {
  if (state === 'done') {
    return (
      <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
        <CheckIcon className="size-4" />
      </span>
    )
  }
  if (state === 'current') {
    return (
      <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white ring-4 ring-blue-100">
        {index}
      </span>
    )
  }
  return (
    <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-sm text-slate-400 ring-2 ring-slate-200 ring-inset">
      {index}
    </span>
  )
}
