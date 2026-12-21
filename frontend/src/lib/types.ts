// Типы ответа API (см. backend/app/models.py). Суммы — целые копейки.

export type ProcessingStage = 'received' | 'sourcing' | 'offer_ready' | 'assembling' | 'shipped'
export type PaymentStatus = 'not_invoiced' | 'awaiting_payment' | 'paid'
export type ItemStatus = 'matched' | 'pending' | 'unavailable'
export type StepState = 'done' | 'current' | 'upcoming'

export interface Step {
  code: ProcessingStage
  label: string
  description: string
  state: StepState
}

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
  isFictional: boolean
  note: string
}

export interface Invoice {
  number: string
  filename: string
  downloadUrl: string
  isTraining: boolean
  note: string
  itemsCount: number
}

export interface OrderItem {
  id: number
  status: ItemStatus
  clientName: string
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  note: string | null
}

export interface Summary {
  totalCount: number
  matchedCount: number
  pendingCount: number
  unavailableCount: number
  totalKopecks: number
  isFinal: boolean
  note: string
}

export interface Order {
  number: string
  currency: string
  scenario: string
  processing: { stage: ProcessingStage; label: string; description: string; steps: Step[] }
  payment: { status: PaymentStatus; label: string; description: string }
  nextAction: { required: boolean; title: string; description: string }
  payer: Payer
  invoice: Invoice | null
  items: OrderItem[]
  summary: Summary
}

export interface Scenario {
  code: string
  title: string
  description: string
  isDefault: boolean
}
