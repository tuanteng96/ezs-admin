import React, { useId, useState } from 'react'
import { ChevronDownIcon } from '@heroicons/react/24/outline'
import { FunnelIcon } from '@heroicons/react/24/solid'
import clsx from 'clsx'

function ManagementFilter({ onSubmit, total, children }) {
  const [isOpen, setIsOpen] = useState(false)
  const contentId = useId()

  return (
    <form
      autoComplete="off"
      onSubmit={onSubmit}
      className="flex flex-col w-full min-w-0 shrink-0 lg:w-[320px] xl:w-[370px] bg-white border border-[#e2e8f0] rounded-lg shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] lg:h-full py-4 lg:py-5"
    >
      <div
        className={clsx(
          'border-[#e2e8f0] flex flex-wrap items-center gap-2 px-4 lg:px-5 justify-between lg:border-b lg:pb-4',
          isOpen && 'border-b pb-4'
        )}
      >
        <div className="hidden text-primary gap-1.5 lg:flex">
          <FunnelIcon aria-hidden="true" className="w-5" />
          <div className="font-semibold uppercase">Bộ lọc tìm kiếm</div>
        </div>
        <div className="hidden text-sm font-medium text-gray-600 font-number lg:block">
          {total} kết quả
        </div>
        <button
          type="button"
          aria-label={isOpen ? 'Ẩn bộ lọc' : 'Hiện bộ lọc'}
          aria-expanded={isOpen}
          aria-controls={contentId}
          onClick={() => setIsOpen(open => !open)}
          className="flex items-center justify-between w-[calc(100%+2rem)] min-h-[60px] -mx-4 -my-4 px-4 py-2 text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary lg:hidden"
        >
          <span className="flex items-center gap-1.5">
            <FunnelIcon aria-hidden="true" className="w-5" />
            <span className="font-semibold uppercase">Bộ lọc tìm kiếm</span>
          </span>
          <ChevronDownIcon
            aria-hidden="true"
            className={clsx(
              'w-5 h-5 mx-3 shrink-0 transition-transform motion-reduce:transition-none',
              isOpen && 'rotate-180'
            )}
          />
        </button>
      </div>
      <div
        id={contentId}
        className={clsx(
          'flex-col min-h-0 lg:flex lg:flex-1',
          isOpen ? 'flex' : 'hidden'
        )}
      >
        {children}
      </div>
    </form>
  )
}

export default ManagementFilter
