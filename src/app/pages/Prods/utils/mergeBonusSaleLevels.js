export function mergeBonusSaleLevels(saved, levels) {
  const result = Array.isArray(saved) ? [...saved] : []
  const existing = new Set(result.map(item => item.Level))
  for (const item of Array.isArray(levels) ? levels : []) {
    if (!item?.Level || existing.has(item.Level)) continue
    result.push({ ...item })
    existing.add(item.Level)
  }
  return result
}
