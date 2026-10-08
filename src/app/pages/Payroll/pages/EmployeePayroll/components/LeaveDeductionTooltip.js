import moment from 'moment'
import React from 'react'
import { formatString } from 'src/_ezs/utils/formatString'
import AttendanceDetails from './AttendanceDetails'

function LeaveDeductionTooltip({ title, groups, dailySalary, total }) {
  if (!(Number(total) > 0)) return null

  return (
    <AttendanceDetails title={title} totalLabel="Tổng trừ" total={total}>
      {groups.map(({ title, dates, multiplier }) => (
        <div key={title} className="pb-3 mb-3 border-b border-separator">
          <div className="font-medium">
            {title}: {dates.length} ngày
          </div>
          <div className="mt-1 text-sm break-words">
            {dates.length
              ? dates
                  .map(item => moment(item.Date).format('DD/MM/YYYY'))
                  .join(', ')
              : 'Không có ngày nghỉ'}
          </div>
          <div className="mt-1 text-sm">
            {dates.length} × {formatString.formatVND(dailySalary)} ×{' '}
            {multiplier} ={' '}
            {formatString.formatVND(
              dates.length * (dailySalary || 0) * multiplier
            )}
          </div>
        </div>
      ))}
    </AttendanceDetails>
  )
}

export default LeaveDeductionTooltip
