import React, { useMemo, useState } from 'react'
import { FloatingPortal } from '@floating-ui/react'
import { InformationCircleIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, m } from 'framer-motion'
import moment from 'moment'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { useAuth } from 'src/_ezs/core/Auth'
import Text from 'react-texty'
import Tooltip from 'rc-tooltip'
import { getTreatmentCardDetails } from './treatmentCardSummary'

function PickerTreatmentCards({ rowData, children }) {
  const { Stocks } = useAuth()
  const [visible, setVisible] = useState(false)
  const [showOtherMembers, setShowOtherMembers] = useState(false)

  const onHide = () => {
    setShowOtherMembers(false)
    setVisible(false)
  }

  let MemberInfo = rowData?.MemberInfo ? JSON.parse(rowData?.MemberInfo) : null

  const { data, isLoading } = useQuery({
    queryKey: ['PickerTreatmentCards', { ...rowData }],
    queryFn: async () => {
      let rs = await ProdsAPI.getTreatmentCardDetail({
        ProdServiceID: rowData?.ProdServiceID,
        OrderID: rowData?.OrderID,
        OrderItemID: rowData?.OrderItemID
      })
      return rs?.data?.lst || []
    },
    enabled: visible
  })

  const { items, summary, otherMembers } = useMemo(
    () => getTreatmentCardDetails(data, MemberInfo?.ID, rowData?.SenderID),
    [data, MemberInfo?.ID, rowData?.SenderID]
  )

  const columns = useMemo(
    () => [
      {
        key: 'OrderTitle',
        title: 'Tên thẻ / Dịch vụ gốc',
        dataKey: 'OrderTitle',
        width: 360,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => (
          <div className="w-full">
            <div className="mb-1 font-semibold cursor-pointer font-number">
              <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                {rowData.OrderTitle}
              </Text>
            </div>
            <div className="flex gap-1 text-[13px]">
              <div className="inline-flex items-center gap-2 px-2 rounded text-primary bg-primarylight">
                #{rowData.ID}
                <div className="w-1 h-1 rounded-full bg-primary"></div>
                {rowData.RootTitle2 || rowData.RootTitle}
              </div>
            </div>
          </div>
        )
      },
      {
        key: 'Status',
        title: 'Trạng thái / Nhân viên',
        dataKey: 'Status',
        width: 280,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          let employees = rowData.SalaryJSON
          if (typeof employees === 'string') {
            try {
              employees = JSON.parse(employees)
            } catch {
              employees = null
            }
          }
          const employeeNames = Array.isArray(employees?.salaryList)
            ? employees.salaryList
                .map(employee => employee.UserFullName || employee.StaffName)
                .filter(Boolean)
                .join(', ')
            : ''

          return (
            <div className="w-full">
              {rowData.Status && (
                <div className="mb-1">
                  Trạng thái:{' '}
                  <span className="italic">
                    {{ doing: 'Đang thực hiện', done: 'Đã sử dụng' }[
                      rowData.Status
                    ] || ''}
                  </span>
                </div>
              )}
              {employeeNames && (
                <div>
                  Nhân viên : <span className="italic">{employeeNames}</span>
                </div>
              )}
            </div>
          )
        }
      },
      {
        key: 'BookDate',
        title: 'Ngày dùng / Cơ sở',
        dataKey: 'BookDate',
        width: 220,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => (
          <div className="w-full">
            {rowData.Status === 'done' &&
            rowData.BookDate &&
            moment(rowData.BookDate).isValid() ? (
              <div className="mb-1">
                {moment(rowData.BookDate).format('DD-MM-YYYY')}
              </div>
            ) : (
              ''
            )}

            <div className="italic">
              {Stocks?.find(
                stock => Number(stock.ID) === Number(rowData.StockID)
              )?.Title ||
                rowData.StockTitle ||
                ''}
            </div>
          </div>
        )
      },
      {
        key: 'Other',
        title: 'Khác',
        width: 280,
        sortable: false,
        cellRenderer: ({ rowData: service }) => {
          return (
            <div className="italic">
              {service.MemberID &&
                rowData?.SenderID &&
                Number(service.MemberID) !== Number(rowData.SenderID) && (
                  <div>
                    Đã chuyển từ {rowData?.SenderID} - {rowData?.SenderName}
                  </div>
                )}
            </div>
          )
        },
        className: '!font-number'
      }
    ],
    [Stocks, rowData]
  )

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      <AnimatePresence>
        <FloatingPortal root={document.body}>
          {visible && (
            <div className="fixed inset-0 flex items-center justify-center z-[1010]">
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute w-full h-full top-0 left bg-black/[.2] dark:bg-black/[.4]"
                onClick={onHide}
              ></m.div>
              <m.div
                className="absolute top-0 right-0 z-10 flex w-full h-full max-w-[80%] bg-white dark:bg-dark-aside"
                initial={{ x: '100%' }}
                transition={{
                  transform: { ease: 'linear' }
                }}
                animate={{ x: '0' }}
              >
                <div className="flex flex-col w-full h-full">
                  <div className="flex items-center justify-between px-4 py-4 border-b lg:px-6 border-separator dark:border-dark-separator">
                    <div className="w-10/12 text-xl font-bold truncate lg:text-2xl dark:text-graydark-800">
                      {MemberInfo?.FullName} ({rowData?.MaDichVu} -{' '}
                      {rowData?.Ten_dich_vu})
                    </div>
                    <div
                      className="flex items-center justify-center w-10 h-10 transition cursor-pointer lg:w-12 lg:h-12 dark:text-graydark-800 hover:text-primary"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-7 lg:w-9" />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 px-4 pt-4 lg:px-6">
                    <div
                      className="flex-1 min-w-0 space-y-px italic font-number"
                      aria-live="polite"
                      aria-busy={isLoading}
                    >
                      <div>
                        Khách hàng <b>{MemberInfo?.FullName}</b>
                      </div>
                      <div>
                        Tổng số buổi :{' '}
                        <span className="font-bold tabular-nums">
                          {isLoading ? '...' : summary.total}
                        </span>
                        {' / Đã dùng : '}
                        <span className="font-bold tabular-nums">
                          {isLoading ? '...' : summary.used}
                        </span>
                        {' / Đã xoá : '}
                        <span className="font-bold tabular-nums">
                          {isLoading ? '...' : summary.deleted}
                        </span>
                        {' / Còn : '}
                        <span className="font-bold tabular-nums">
                          {isLoading ? '...' : summary.remaining}
                        </span>
                        {otherMembers.length > 0 && (
                          <Tooltip
                            placement="bottomLeft"
                            trigger={['click']}
                            visible={showOtherMembers}
                            onVisibleChange={setShowOtherMembers}
                            overlayStyle={{ zIndex: 1020 }}
                            overlay={
                              <div className="w-[380px] max-w-[calc(100vw-2rem)] max-h-[60vh] overflow-y-auto rounded-sm bg-white text-black shadow-lg dark:bg-dark-light dark:text-dark-gray font-number">
                                {otherMembers.map(member => (
                                  <div
                                    key={member.ID}
                                    className="px-4 py-3 border-b border-separator dark:border-dark-separator last:border-b-0"
                                  >
                                    <div>
                                      Khách hàng{' '}
                                      <b className="font-semibold">
                                        {member.FullName} (#{member.ID})
                                      </b>
                                    </div>
                                    <div className="text-[14px] italic mt-px text-gray-900">
                                      Tổng số buổi :{' '}
                                      <b>{member.summary.total}</b> / Đã dùng :{' '}
                                      <b>{member.summary.used}</b> / Đã xoá :{' '}
                                      <b>{member.summary.deleted}</b> / Còn :{' '}
                                      <b>{member.summary.remaining}</b>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            }
                          >
                            <button
                              type="button"
                              aria-label="Xem tổng buổi của các khách hàng khác"
                              aria-expanded={showOtherMembers}
                              onKeyDown={event => {
                                if (event.key === 'Escape') {
                                  setShowOtherMembers(false)
                                }
                              }}
                              className="inline-flex items-center justify-center p-1 ml-1 align-middle rounded text-warning focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                            >
                              <InformationCircleIcon
                                className="w-5 h-5"
                                aria-hidden="true"
                              />
                            </button>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                    {rowData?.SenderID && (
                      <div
                        onClick={() => {
                          window.top.location.href = `/admin/?mdl=store&act=sell#mp:${rowData?.SenderID}`
                        }}
                        className="inline-flex items-center justify-center px-4 ml-auto font-medium border rounded shrink-0 h-11 text-primary border-primary hover:bg-primarylight focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        Truy cập khách hàng
                      </div>
                    )}
                  </div>
                  <ReactBaseTable
                    wrapClassName="grow p-4 lg:p-6"
                    paginationClassName="flex items-center justify-between w-full px-4 pb-4 lg:px-6 lg:pb-6"
                    rowKey="ID"
                    columns={columns}
                    data={items.filter(x => Number(x.IsPending) !== 1)}
                    rowClassName="min-h-[76px]"
                    estimatedRowHeight={76}
                    emptyRenderer={() =>
                      !isLoading && (
                        <div className="flex items-center justify-center h-full">
                          Không có dữ liệu
                        </div>
                      )
                    }
                    loading={isLoading}
                  />
                </div>
              </m.div>
            </div>
          )}
        </FloatingPortal>
      </AnimatePresence>
    </>
  )
}

export default PickerTreatmentCards
