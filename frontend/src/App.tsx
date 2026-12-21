import { useCallback, useEffect, useState } from 'react'
import { DemoBar } from './components/DemoBar'
import { ItemsSection } from './components/ItemsSection'
import { PayerCard } from './components/PayerCard'
import { StatusCard } from './components/StatusCard'
import { SummaryCard } from './components/SummaryCard'
import { Badge, type Tone } from './components/Badge'
import { fetchOrder, fetchScenarios } from './lib/api'
import type { Order, Scenario } from './lib/types'

const ORDER_NUMBER = '853933'

const readScenarioFromUrl = () => new URLSearchParams(window.location.search).get('scenario')

const stageTone: Record<Order['processing']['stage'], Tone> = {
  received: 'neutral',
  sourcing: 'info',
  offer_ready: 'info',
  assembling: 'info',
  shipped: 'success',
}

export default function App() {
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [scenario, setScenario] = useState<string | null>(readScenarioFromUrl)
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  // Список сценариев; если в URL ничего нет — берём сценарий по умолчанию.
  useEffect(() => {
    const ctrl = new AbortController()
    fetchScenarios(ctrl.signal)
      .then((list) => {
        setScenarios(list)
        setScenario((cur) =>
          cur && list.some((s) => s.code === cur) ? cur : (list.find((s) => s.isDefault) ?? list[0]).code,
        )
      })
      .catch((e: Error) => e.name !== 'AbortError' && setError(e.message))
    return () => ctrl.abort()
  }, [reloadKey])

  useEffect(() => {
    if (!scenario) return
    const ctrl = new AbortController()
    setLoading(true)
    fetchOrder(ORDER_NUMBER, scenario, ctrl.signal)
      .then((o) => {
        setOrder(o)
        setError(null)
      })
      .catch((e: Error) => e.name !== 'AbortError' && setError(e.message))
      .finally(() => !ctrl.signal.aborted && setLoading(false))
    return () => ctrl.abort()
  }, [scenario, reloadKey])

  const changeScenario = useCallback((code: string) => {
    setScenario(code)
    const url = new URL(window.location.href)
    url.searchParams.set('scenario', code)
    window.history.replaceState(null, '', url)
  }, [])

  return (
    <div className="min-h-screen">
      {scenarios.length > 0 && scenario && (
        <DemoBar scenarios={scenarios} current={scenario} onChange={changeScenario} />
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        {error && !order ? (
          <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        ) : !order ? (
          <LoadingState />
        ) : (
          <div className={`transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
            <header className="mb-6 sm:mb-8">
              <p className="text-sm text-slate-500">Кабинет покупателя</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  Заявка № {order.number}
                </h1>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone={stageTone[order.processing.stage]}>{order.processing.label}</Badge>
                  <Badge tone={order.payment.status === 'paid' ? 'success' : order.payment.status === 'awaiting_payment' ? 'warning' : 'muted'}>
                    {order.payment.label}
                  </Badge>
                </div>
              </div>
              {error && <p className="mt-2 text-sm text-red-600">Не удалось обновить данные: {error}</p>}
            </header>

            {/*
              Телефон: статус → сумма и счёт → позиции → реквизиты.
              Десктоп: статус | сумма и счёт; ниже позиции на всю ширину (длинным названиям нужно место), затем реквизиты.
            */}
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 [grid-template-areas:'status'_'summary'_'items'_'payer'] sm:gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:[grid-template-areas:'status_summary'_'items_items'_'payer_payer']">
              <div className="[grid-area:status] [&>section]:h-full">
                <StatusCard order={order} />
              </div>
              <div className="[grid-area:summary] [&>section]:h-full">
                <SummaryCard order={order} />
              </div>
              <div className="[grid-area:items]">
                <ItemsSection items={order.items} summary={order.summary} />
              </div>
              <div className="[grid-area:payer]">
                <PayerCard payer={order.payer} />
              </div>
            </div>

            <p className="mt-10 text-center text-xs text-slate-400">
              Учебный прототип. Все реквизиты и документы вымышленные, счёт не предназначен для оплаты.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="animate-pulse space-y-4" aria-label="Загрузка заявки">
      <div className="h-8 w-64 rounded bg-slate-200" />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="h-72 rounded-2xl bg-slate-200" />
        <div className="h-72 rounded-2xl bg-slate-200" />
      </div>
      <div className="h-96 rounded-2xl bg-slate-200" />
    </div>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
      <p className="font-semibold text-slate-900">Не удалось загрузить заявку</p>
      <p className="mt-1 text-sm text-slate-500">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
      >
        Попробовать снова
      </button>
    </div>
  )
}
