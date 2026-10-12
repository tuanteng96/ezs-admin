import React, { useMemo, useState } from 'react'
import { FloatingPortal } from '@floating-ui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, m } from 'framer-motion'
import moment from 'moment'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { useAuth } from 'src/_ezs/core/Auth'

function PickerTreatmentCards({ rowData, children }) {
  const { Stocks } = useAuth()
  const [visible, setVisible] = useState(false)

  const onHide = () => setVisible(false)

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

  const summary = useMemo(
    () =>
      (data || []).reduce(
        (totals, service) => {
          totals.total += 1
          if (Number(service.IsPending) === 1) {
            totals.deleted += 1
          } else if (
            service.MemberID &&
            rowData?.SenderID &&
            Number(service.MemberID) !== Number(rowData.SenderID)
          ) {
            totals.transferred += 1
          } else if (service.Status === 'done') {
            totals.used += 1
          } else {
            totals.remaining += 1
          }
          return totals
        },
        { total: 0, used: 0, deleted: 0, transferred: 0, remaining: 0 }
      ),
    [data, rowData?.SenderID]
  )

  const columns = useMemo(
    () => [
      {
        key: 'ID',
        title: 'ID buổi',
        dataKey: 'ID',
        width: 90,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'OrderTitle',
        title: 'Tên thẻ',
        dataKey: 'OrderTitle',
        width: 220,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => rowData.OrderTitle
      },
      {
        key: 'RootTitle',
        title: 'Tên dịch vụ gốc',
        dataKey: 'RootTitle',
        width: 250,
        sortable: false,
        cellRenderer: ({ rowData }) => rowData.RootTitle2 || rowData.RootTitle,
        className: '!font-number'
      },
      {
        key: 'Status',
        title: 'Trạng thái',
        dataKey: 'Status',
        width: 160,
        sortable: false,
        cellRenderer: ({ cellData }) =>
          ({ doing: 'Đang thực hiện', done: 'Hoàn thành' }[cellData] || ''),
        className: '!font-number'
      },
      {
        key: 'BookDate',
        title: 'Ngày dùng',
        dataKey: 'BookDate',
        width: 160,
        sortable: false,
        cellRenderer: ({ rowData }) =>
          rowData.Status === 'done' &&
          rowData.BookDate &&
          moment(rowData.BookDate).isValid()
            ? moment(rowData.BookDate).format('DD-MM-YYYY')
            : '',
        className: '!font-number'
      },
      {
        key: 'SalaryJSON',
        title: 'Nhân viên',
        dataKey: 'SalaryJSON',
        width: 220,
        sortable: false,
        cellRenderer: ({ cellData }) => {
          let employees = cellData
          if (typeof employees === 'string') {
            try {
              employees = JSON.parse(employees)
            } catch {
              return ''
            }
          }
          return Array.isArray(employees?.salaryList)
            ? employees.salaryList
                .map(employee => employee.UserFullName || employee.StaffName)
                .filter(Boolean)
                .join(', ')
            : ''
        },
        className: '!font-number'
      },
      {
        key: 'StockID',
        title: 'Cơ sở',
        dataKey: 'StockID',
        width: 180,
        sortable: false,
        cellRenderer: ({ rowData }) =>
          Stocks?.find(stock => Number(stock.ID) === Number(rowData.StockID))
            ?.Title ||
          rowData.StockTitle ||
          '',
        className: '!font-number'
      },
      {
        key: 'Other',
        title: 'Khác',
        width: 280,
        sortable: false,
        cellRenderer: ({ rowData: service }) => (
          <div className="italic">
            {Number(service.IsPending) === 1 && <div>Đã xóa</div>}
            {service.MemberID &&
              rowData?.SenderID &&
              Number(service.MemberID) !== Number(rowData.SenderID) && (
                <div>Đã chuyển nhượng (ID khách nhận: {service.MemberID})</div>
              )}
          </div>
        ),
        className: '!font-number'
      }
    ],
    [Stocks, rowData?.SenderID]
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
                      {rowData?.SenderName} ({rowData?.MaDichVu} -{' '}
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
                    <dl
                      className="flex flex-wrap items-center flex-1 min-w-0 gap-2 font-number"
                      aria-live="polite"
                      aria-busy={isLoading}
                    >
                      {[
                        [
                          'Tổng số buổi dịch vụ',
                          summary.total,
                          'bg-gray-200 text-gray-700 dark:bg-dark-light dark:text-graydark-800'
                        ],
                        [
                          'Đã dùng',
                          summary.used,
                          'bg-successlight text-successhv dark:bg-dark-successlight dark:text-success'
                        ],
                        [
                          'Đã xóa',
                          summary.deleted,
                          'bg-dangerlight text-dangerhv dark:bg-danger/20 dark:text-danger'
                        ],
                        [
                          'Đã chuyển nhượng',
                          summary.transferred,
                          'bg-warninglight text-warning dark:bg-warning/20'
                        ],
                        [
                          'Còn lại',
                          summary.remaining,
                          'bg-primarylight text-primaryhv dark:bg-dark-primarylight dark:text-primary'
                        ]
                      ].map(([label, value, className]) => (
                        <div
                          key={label}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded ${className}`}
                        >
                          <dt className="text-xs font-medium whitespace-nowrap">
                            {label}
                          </dt>
                          <dd className="text-xs font-bold tabular-nums">
                            {isLoading ? '...' : value}
                          </dd>
                        </div>
                      ))}
                    </dl>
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
                    data={data || []}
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
