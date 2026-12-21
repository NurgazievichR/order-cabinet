import { formatMoney, plural } from '../lib/format'
import type { OrderItem, Summary } from '../lib/types'
import { Badge, Card } from './Badge'
import { ArrowDownRightIcon, ClockIcon, MinusCircleIcon, TruckIcon } from './Icons'

// Одна сетка для заголовка и строк на десктопе: №, наименования, кол-во, цена, сумма.
const ROW_GRID = 'md:grid md:grid-cols-[1.5rem_minmax(0,1fr)_4.5rem_6rem_7rem] md:gap-x-4'

export function ItemsSection({ items, summary }: { items: OrderItem[]; summary: Summary }) {
  const itemsWord = (n: number) => plural(n, ['позиция', 'позиции', 'позиций'])
  const hasPrices = summary.matchedCount > 0

  return (
    <Card className="overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pt-5 pb-4 sm:px-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Состав заявки</h2>
          <p className="text-sm text-slate-500">
            {summary.totalCount} {itemsWord(summary.totalCount)}: сверху — что вы запросили, под стрелкой — что мы предлагаем
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {summary.matchedCount > 0 && <Badge tone="success">Подобрано: {summary.matchedCount}</Badge>}
          {summary.pendingCount > 0 && <Badge tone="warning">В подборе: {summary.pendingCount}</Badge>}
          {summary.unavailableCount > 0 && <Badge tone="muted">Исключено: {summary.unavailableCount}</Badge>}
        </div>
      </header>

      <div
        className={`hidden border-y border-slate-100 bg-slate-50 px-6 py-2 text-xs font-medium tracking-wide text-slate-500 uppercase ${ROW_GRID}`}
        aria-hidden
      >
        <span>№</span>
        <span>Позиция заявки → товар поставщика</span>
        <span className="text-right">Кол-во</span>
        <span className="text-right">Цена</span>
        <span className="text-right">Сумма</span>
      </div>

      <ul className="divide-y divide-slate-100 border-t border-slate-100 md:border-t-0">
        {items.map((item) => (
          <ItemRow key={item.id} item={item} quiet={!hasPrices} />
        ))}
      </ul>

      {hasPrices && (
        <footer className="flex flex-col gap-1 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:px-6">
          <p className="text-sm text-slate-600">
            Итого по {summary.matchedCount} {plural(summary.matchedCount, ['подобранной', 'подобранным', 'подобранным'])}{' '}
            {itemsWord(summary.matchedCount)}
            {summary.pendingCount > 0 && (
              <span className="text-amber-700">
                {' '}
                · без учёта {summary.pendingCount} в подборе
              </span>
            )}
          </p>
          <p className="text-xl font-semibold tabular-nums text-slate-900">{formatMoney(summary.totalKopecks)}</p>
        </footer>
      )}
    </Card>
  )
}

/** quiet — подбор ещё не начат: все строки в одном состоянии, не выделяем каждую. */
function ItemRow({ item, quiet }: { item: OrderItem; quiet: boolean }) {
  const isMatched = item.status === 'matched'
  const isPending = item.status === 'pending'
  const highlight = isPending && !quiet

  return (
    <li
      className={`relative px-5 py-4 sm:px-6 ${ROW_GRID} ${
        highlight ? 'bg-amber-50/50' : item.status === 'unavailable' ? 'bg-slate-50/70' : ''
      }`}
    >
      {highlight && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-amber-400" />}

      {/* № */}
      <span className="hidden pt-0.5 text-sm tabular-nums text-slate-400 md:block">{item.id}</span>

      {/* Наименования: запрос клиента → предложение */}
      <div className="min-w-0">
        <p className="text-xs text-slate-500">
          <span className="md:hidden">№ {item.id} · </span>Вы запросили
        </p>
        <p className={`break-words ${isMatched ? 'text-slate-600' : 'font-medium text-slate-900'}`}>{item.clientName}</p>

        {isMatched ? (
          <div className="mt-2 flex gap-2">
            <ArrowDownRightIcon className="mt-0.5 size-4 shrink-0 text-blue-500" />
            <div className="min-w-0">
              <p className="font-medium break-words text-slate-900">{item.supplierName}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span>Арт. {item.supplierSku}</span>
                {item.shippingEta && (
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <TruckIcon className="size-3.5" />
                    Отгрузка: {item.shippingEta}
                  </span>
                )}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-2 flex flex-col items-start gap-1.5">
            {isPending ? (
              <Badge tone="warning">
                <ClockIcon className="size-3.5" />
                Ожидает подбора
              </Badge>
            ) : (
              <Badge tone="muted">
                <MinusCircleIcon className="size-3.5" />
                Исключена из заказа
              </Badge>
            )}
            {item.note && !quiet && <p className="text-sm text-slate-600">{item.note}</p>}
          </div>
        )}
      </div>

      {/* Кол-во / цена / сумма */}
      {isMatched ? (
        <>
          {/* Телефон: компактная строка */}
          <div className="mt-3 flex items-baseline justify-between gap-3 md:hidden">
            <span className="text-sm text-slate-600 tabular-nums">
              {item.quantity} {item.unit} × {formatMoney(item.unitPriceKopecks!)}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">{formatMoney(item.lineTotalKopecks!)}</span>
          </div>
          {/* Десктоп: колонки */}
          <span className="hidden pt-0.5 text-right text-slate-700 tabular-nums md:block">
            {item.quantity} {item.unit}
          </span>
          <span className="hidden pt-0.5 text-right text-slate-700 tabular-nums md:block">
            {formatMoney(item.unitPriceKopecks!)}
          </span>
          <span className="hidden pt-0.5 text-right font-semibold text-slate-900 tabular-nums md:block">
            {formatMoney(item.lineTotalKopecks!)}
          </span>
        </>
      ) : (
        <>
          <div className="mt-3 flex items-baseline justify-between gap-3 md:hidden">
            <span className="text-sm text-slate-600 tabular-nums">
              {item.quantity} {item.unit}
            </span>
            <span className="text-sm text-slate-400 italic">{isPending ? 'цена уточняется' : 'не входит в счёт'}</span>
          </div>
          <span className="hidden pt-0.5 text-right text-slate-700 tabular-nums md:block">
            {item.quantity} {item.unit}
          </span>
          <span className="hidden pt-0.5 text-right text-sm text-slate-400 italic md:col-span-2 md:block">
            {isPending ? 'цена уточняется' : 'не входит в счёт'}
          </span>
        </>
      )}
    </li>
  )
}
