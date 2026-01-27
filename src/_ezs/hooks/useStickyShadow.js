import { useCallback, useRef, useState } from 'react'

function useStickyShadow() {
  const [isScrolled, setIsScrolled] = useState(false)
  const bodyRef = useRef(null)
  const contentRef = useRef(null)
  const headerRef = useRef(null)

  const onScroll = useCallback(() => {
    const bodyEl = bodyRef.current
    const contentEl = contentRef.current
    if (!bodyEl) return

    if (!contentEl) {
      const next = bodyEl.scrollTop > 0
      setIsScrolled(prev => (prev !== next ? next : prev))
      return
    }

    const bodyRect = bodyEl.getBoundingClientRect()
    const contentRect = contentEl.getBoundingClientRect()
    const threshold = bodyRect.top
    const next = bodyEl.scrollTop > 0 && contentRect.top <= threshold
    setIsScrolled(prev => (prev !== next ? next : prev))
  }, [])

  return {
    bodyRef,
    contentRef,
    headerRef,
    isScrolled,
    onScroll
  }
}

export default useStickyShadow
