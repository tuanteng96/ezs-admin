import { InformationCircleIcon } from '@heroicons/react/24/outline'
import moment from 'moment'
import {
  autoPlacement,
  autoUpdate,
  FloatingPortal,
  offset,
  safePolygon,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole
} from '@floating-ui/react'
import React, { useState } from 'react'
import { formatString } from 'src/_ezs/utils/formatString'

const formatDate = (value, format) =>
  value && moment(value).isValid() ? moment(value).format(format) : '--'

function HolidayOvertimeGroup({ title, items }) {
  return (
    <div className="pb-3 mb-3 border-b border-separator">
      <div className="mb-2 font-medium">
        {title}: {items.length} lượt
      </div>
      {!items.length && <div>Không có lượt chấm công</div>}
      {items.map((item, index) => (
        <div key={index} className="mt-2">
          <div className="flex justify-between gap-2 font-medium">
            <span>{formatDate(item.CheckIn, 'DD/MM/YYYY')}</span>
            <span>{formatString.formatVND(item.HolidayOvertimeValue)} đ</span>
          </div>
          <div>
            IN: {formatDate(item.CheckIn, 'HH:mm')} - OUT:{' '}
            {formatDate(item.CheckOut, 'HH:mm')}
          </div>
          <div>Hệ số lễ: {item?.Info?.Ratio?.ratio || 0}</div>
          {item?.Info?.WorkToday?.Title && (
            <div>{item.Info.WorkToday.Title}</div>
          )}
        </div>
      ))}
    </div>
  )
}

function AttendanceDetails({
  title,
  trackValue,
  groups = [],
  totalLabel,
  total: providedTotal,
  children
}) {
  const [isOpen, setIsOpen] = useState(false)
  const { x, y, strategy, refs, context } = useFloating({
    open: isOpen,
    onOpenChange: setIsOpen,
    strategy: 'fixed',
    middleware: [
      offset(8),
      autoPlacement({ padding: 16 }),
      shift({ padding: 16 })
    ],
    whileElementsMounted: autoUpdate
  })
  const hover = useHover(context, { handleClose: safePolygon() })
  const focus = useFocus(context)
  const click = useClick(context)
  const dismiss = useDismiss(context)
  const role = useRole(context, { role: 'tooltip' })
  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    click,
    dismiss,
    role
  ])

  const total =
    providedTotal ??
    groups.reduce((sum, group) => sum + Number(trackValue?.[group.key] || 0), 0)
  if (!total) return null

  return (
    <>
      <button
        ref={refs.setReference}
        {...getReferenceProps()}
        type="button"
        aria-label={`Chi tiết ${title.toLowerCase()}`}
        className="flex items-center justify-center rounded w-7 h-7 text-warning focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <InformationCircleIcon className="w-5 h-5" aria-hidden="true" />
      </button>
      {isOpen && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={{
              position: strategy,
              top: y ?? 0,
              left: x ?? 0,
              zIndex: 1100
            }}
            {...getFloatingProps()}
            className="px-4 py-3.5 text-sm bg-white rounded dark:bg-dark-light shadow-lg text-gray-800 dark:text-graydark-800 max-w-[calc(100vw-32px)] w-[320px] max-h-[300px] overflow-y-auto text-left font-number"
          >
            <div className="mb-3 font-semibold uppercase">{title}</div>
            {children ??
              groups.map(({ key, title }) => {
                const items = trackValue?.[`${key}_DS`] || []

                if (key === 'TANG_CA_LE') {
                  return (
                    <HolidayOvertimeGroup
                      key={key}
                      title={title}
                      items={items}
                    />
                  )
                }

                return (
                  <div
                    key={key}
                    className="pb-3 mb-3 border-b border-separator"
                  >
                    <div className="font-medium">
                      {title}: {items.length} ngày
                    </div>
                    <div className="mt-1 text-sm break-words">
                      {items.length
                        ? items
                            .map(item => {
                              const date = item.CheckIn || item.CheckOut
                              return date && moment(date).isValid()
                                ? moment(date).format('DD/MM/YYYY')
                                : 'Chưa có ngày'
                            })
                            .join(', ')
                        : 'Không có ngày chấm công'}
                    </div>
                    <div className="mt-1 text-sm">
                      Tổng: {formatString.formatVND(trackValue?.[key] || 0)}
                    </div>
                  </div>
                )
              })}
            <div className="flex justify-between gap-2 font-semibold">
              <span>{totalLabel}</span>
              <span>{formatString.formatVND(total)}</span>
            </div>
          </div>
        </FloatingPortal>
      )}
    </>
  )
}

export default AttendanceDetails
