import type { Scenario } from '../lib/types'

interface Props {
  scenarios: Scenario[]
  current: string
  onChange: (code: string) => void
}

/** Панель демо-режима: не часть интерфейса покупателя, а способ показать разные состояния заявки. */
export function DemoBar({ scenarios, current, onChange }: Props) {
  const active = scenarios.find((s) => s.code === current)
  return (
    <div className="border-b border-slate-800 bg-slate-900 text-slate-200">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5 sm:px-6 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-4 lg:gap-y-1">
        <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Демо · состояние заявки
        </span>
        <div
          role="radiogroup"
          aria-label="Состояние заявки для демонстрации"
          className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0"
        >
          {scenarios.map((s, idx) => {
            const isActive = s.code === current
            return (
              <button
                key={s.code}
                type="button"
                role="radio"
                aria-checked={isActive}
                title={s.description}
                onClick={() => onChange(s.code)}
                className={`shrink-0 rounded-full px-3 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
                  isActive ? 'bg-white font-medium text-slate-900' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="mr-1 text-slate-400">{idx + 1}.</span>
                {s.title}
              </button>
            )
          })}
        </div>
        {active && <p className="text-xs text-slate-400 lg:basis-full">{active.description}</p>}
      </div>
    </div>
  )
}
