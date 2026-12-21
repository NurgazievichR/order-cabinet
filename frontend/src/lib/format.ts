const rubWhole = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 })
const rubFraction = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 2 })

/** 13178600 → «131 786 ₽», 12345 → «123,45 ₽». Копейки показываем, только если они есть. */
export function formatMoney(kopecks: number): string {
  return (kopecks % 100 === 0 ? rubWhole : rubFraction).format(kopecks / 100)
}

/** Русское склонение: plural(3, ['позиция', 'позиции', 'позиций']) → «позиции». */
export function plural(n: number, forms: [string, string, string]): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}
