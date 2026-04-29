import { useMemo, useRef } from 'react'

export function PickerProvider({ keys = [], children }) {
  const mapRef = useRef(new Map())

  // init slot đúng theo keys
  useMemo(() => {
    mapRef.current.clear()
    keys.forEach(k => mapRef.current.set(k, null))
  }, [keys])

  const pickers = useMemo(() => {
    return {
      bind(key, openFn) {
        if (!mapRef.current.has(key)) return
        // ✅ chỉ set khi khác (tránh rebind mỗi render)
        if (mapRef.current.get(key) !== openFn) {
          mapRef.current.set(key, openFn)
        }
      },
      open(key, value) {
        const fn = mapRef.current.get(key)
        if (typeof fn === 'function') fn(value)
      }
    }
  }, [])

  return children(pickers)
}
