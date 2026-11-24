import { formatString } from 'src/_ezs/utils/formatString'

export function getDiscountedPrice(origin, discount) {
  const value = Number(discount ?? 0)
  return value > 100 ? origin - value : origin - (origin * value) / 100
}

export function getDiscountFromPrice(origin, price) {
  if (!(origin > 0) || price === '' || price == null) return ''

  const difference = Math.max(0, origin - price)
  // The warehouse API interprets values up to 100 as percentages.
  return difference > 100
    ? difference
    : formatString.roundNumber((difference / origin) * 100, 6)
}
