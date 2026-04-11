import clsx from 'clsx'
import Tooltip from 'rc-tooltip'
import { useEffect, useRef, useState } from 'react'

const TextClamp = ({
  text,
  lines = 1,
  className = '',
  tooltipMaxWidth = 300,
  placement = 'top',
  trigger = ['hover']
}) => {
  const ref = useRef(null)
  const [isTruncated, setIsTruncated] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // detect overflow (multi-line)
    const isOverflow =
      el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth

    setIsTruncated(isOverflow)
  }, [text, lines])

  return (
    <Tooltip
      overlayClassName={clsx(
        'rc-tooltip-dark',
        isTruncated ? 'rc-tooltip-show' : 'rc-tooltip-hidden'
      )}
      placement={placement}
      overlay={
        isTruncated ? (
          <div className="border-[#e5e5e5] bg-[#222] text-white text-sm shadow-lg rounded-lg p-2.5 font-medium font-number">
            {text}
          </div>
        ) : null
      }
      overlayStyle={{ maxWidth: tooltipMaxWidth }}
      mouseEnterDelay={0.2}
      trigger={trigger}
    >
      <div
        ref={ref}
        className={`overflow-hidden ${className}`}
        style={{
          display: '-webkit-box',
          WebkitLineClamp: lines,
          WebkitBoxOrient: 'vertical'
        }}
      >
        {text}
      </div>
    </Tooltip>
  )
}
export default TextClamp
