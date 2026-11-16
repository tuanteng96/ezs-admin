import React, { useEffect, useRef, useState } from 'react'
import Tooltip from 'rc-tooltip'

const TextClamp = ({ text = '', lines = 2, className = '' }) => {
  const textRef = useRef(null)
  const [visible, setVisible] = useState(false)
  const lineCount = Number.isInteger(lines) && lines > 0 ? lines : 2

  useEffect(() => {
    setVisible(false)
  }, [text, lineCount])

  return (
    <Tooltip
      visible={visible}
      onVisibleChange={nextVisible => {
        const element = textRef.current
        setVisible(
          Boolean(
            nextVisible &&
              element &&
              (element.scrollHeight > element.clientHeight ||
                element.scrollWidth > element.clientWidth)
          )
        )
      }}
      trigger={['hover', 'focus']}
      mouseEnterDelay={0.1}
      mouseLeaveDelay={0.15}
      placement="top"
      showArrow
      overlayClassName="text-white dark:text-dark-light dark:[&.rc-tooltip-placement-top_.rc-tooltip-arrow]:!border-t-[currentColor] dark:[&.rc-tooltip-placement-bottom_.rc-tooltip-arrow]:!border-b-[currentColor]"
      destroyTooltipOnHide
      getTooltipContainer={() => document.body}
      overlay={
        <div className="w-[360px] max-w-[calc(100vw-2rem)] max-h-[60vh] overflow-y-auto px-3 py-2.5 text-sm leading-6 text-black whitespace-pre-wrap break-words bg-white rounded-sm shadow-lg font-number dark:bg-dark-light dark:text-white">
          {text}
        </div>
      }
    >
      <span
        ref={textRef}
        tabIndex={text ? 0 : undefined}
        className={`w-full min-w-0 overflow-hidden whitespace-pre-wrap break-words font-number focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${className}`}
        style={{
          display: '-webkit-box',
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: lineCount
        }}
        onKeyDown={event => {
          if (event.key === 'Escape') setVisible(false)
        }}
      >
        {text}
      </span>
    </Tooltip>
  )
}

export { TextClamp }
