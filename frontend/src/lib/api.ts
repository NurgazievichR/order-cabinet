import type { Order, Scenario } from './types'

// Пусто — тот же origin (dev-прокси Vite или общий хостинг). Иначе, например, https://api.example.com
export const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export const apiUrl = (path: string) => `${API_BASE}${path}`

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(apiUrl(path), { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.detail ?? `Ошибка ${res.status}`)
  }
  return res.json() as Promise<T>
}

export const fetchScenarios = (signal?: AbortSignal) => getJson<Scenario[]>('/api/scenarios', signal)

export const fetchOrder = (number: string, scenario: string, signal?: AbortSignal) =>
  getJson<Order>(`/api/orders/${encodeURIComponent(number)}?scenario=${encodeURIComponent(scenario)}`, signal)
