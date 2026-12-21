import { apiUrl } from '../lib/api'
import { formatMoney, plural } from '../lib/format'
import type { Order } from '../lib/types'
import { Badge, Card, type Tone } from './Badge'
import { DownloadIcon } from './Icons'

const paymentTone: Record<Order['payment']['status'], Tone> = {
  not_invoiced: 'muted',
  awaiting_payment: 'warning',
  paid: 'success',
}

export function SummaryCard({ order }: { order: Order }) {
  const { summary, payment, invoice } = order
  const hasPrices = summary.matchedCount > 0
  const itemsWord = (n: number) => plural(n, ['позиция', 'позиции', 'позиций'])

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{summary.isFinal ? 'Сумма заказа' : 'Предварительная сумма'}</p>
        {!summary.isFinal && hasPrices && <Badge tone="warning">Может измениться</Badge>}
      </div>

      {hasPrices ? (
        <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-slate-900 sm:text-4xl">
          {formatMoney(summary.totalKopecks)}
        </p>
      ) : (
        <p className="mt-1 text-2xl font-semibold text-slate-300">Рассчитываем</p>
      )}

      <p className="mt-2 text-sm text-slate-600">{summary.note}</p>

      {summary.pendingCount > 0 && hasPrices && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          + {summary.pendingCount} {itemsWord(summary.pendingCount)} в подборе — цена появится позже и будет добавлена
          отдельно.
        </p>
      )}

      <hr className="my-5 border-slate-100" />

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">Оплата</p>
        <Badge tone={paymentTone[payment.status]}>{payment.label}</Badge>
      </div>
      <p className="mt-1.5 text-sm text-slate-600">{payment.description}</p>

      {invoice ? (
        <div className="mt-4">
          <a
            href={apiUrl(invoice.downloadUrl)}
            download={`invoice-${invoice.number}.pdf`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 active:bg-blue-800"
          >
            <DownloadIcon className="size-5" />
            Скачать счёт (PDF)
          </a>
          <p className="mt-2 text-center text-xs text-slate-500">
            Счёт {invoice.number} · {invoice.itemsCount} {itemsWord(invoice.itemsCount)}
          </p>
          {invoice.isTraining && <p className="mt-1 text-center text-xs text-amber-700">{invoice.note}</p>}
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-center text-sm text-slate-500">
          Счёт будет доступен после подбора товаров
        </p>
      )}
    </Card>
  )
}
