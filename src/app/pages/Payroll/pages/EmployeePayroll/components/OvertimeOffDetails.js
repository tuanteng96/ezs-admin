import moment from 'moment'
import React from 'react'
import { DatetimeHelpers } from 'src/_ezs/utils/DatetimeHelpers'
import { formatString } from 'src/_ezs/utils/formatString'
import AttendanceDetails from './AttendanceDetails'

function OvertimeOffDetails({ items = [], hourlySalary = 0, total }) {
  return (
    <AttendanceDetails title="Tăng ca OFF" totalLabel="Tổng cộng" total={total}>
      <div className="mb-3 uppercase">
        <div>Lương giờ: {formatString.formatVND(hourlySalary)} đ/giờ</div>
        <div className="mt-1">Số phút ÷ 60 × lương giờ ÷ 1,5 × 2</div>
      </div>
      {items.map((item, index) => {
        const minutes = DatetimeHelpers.getTotalWorkingMinutes([item])
        const hasCheckIn = item.CheckIn && moment(item.CheckIn).isValid()
        const hasCheckOut = item.CheckOut && moment(item.CheckOut).isValid()

        return (
          <div
            key={index}
            className="pb-3 mb-3 text-sm border-b border-separator"
          >
            <div className="font-medium">
              {hasCheckIn
                ? moment(item.CheckIn).format('DD/MM/YYYY')
                : 'Chưa có ngày check-in'}
            </div>
            <div className="mt-1">
              IN: {hasCheckIn ? moment(item.CheckIn).format('HH:mm') : '--:--'}
              {' - '}
              OUT:{' '}
              {hasCheckOut ? moment(item.CheckOut).format('HH:mm') : '--:--'}
            </div>
            <div className="mt-1">
              {minutes} phút ÷ 60 × {formatString.formatVND(hourlySalary)} ÷ 1,5
              × 2 ={' '}
              {formatString.formatVND(
                (((minutes / 60) * (hourlySalary || 0)) / 1.5) * 2
              )}{' '}
              đ
            </div>
          </div>
        )
      })}
    </AttendanceDetails>
  )
}

export default OvertimeOffDetails
