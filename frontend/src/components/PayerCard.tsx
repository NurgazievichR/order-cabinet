import type { Payer } from '../lib/types'
import { Card } from './Badge'

export function PayerCard({ payer }: { payer: Payer }) {
  const rows: [string, string][] = [
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Email', payer.email],
  ]
  return (
    <Card className="p-5 sm:p-6">
      <p className="text-sm font-medium text-slate-500">Покупатель и плательщик</p>
      <p className="mt-1 font-semibold text-slate-900">{payer.name}</p>
      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm lg:grid-cols-[auto_auto_auto_auto_auto_auto_auto_minmax(0,1fr)] lg:gap-x-3">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-slate-500">{label}</dt>
            <dd className="break-words text-slate-900 tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {payer.isFictional && <p className="mt-4 text-xs text-slate-500">{payer.note}</p>}
    </Card>
  )
}
