import { FloatingPortal } from '@floating-ui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { AnimatePresence, m } from 'framer-motion'
import moment from 'moment'
import React, { useMemo, useState } from 'react'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatString } from 'src/_ezs/utils/formatString'

function PickerHoldList({ children, Items = [], rowData }) {
  const [visible, setVisible] = useState(false)

  const columns = useMemo(
    () => [
      {
        key: 'CreateDate',
        title: 'Ngày tạo',
        dataKey: 'CreateDate',
        width: 200,
        cellRenderer: ({ rowData }) => (
          <div className="font-number">
            {moment(rowData.CreateDate).format('DD/MM/YYYY')}
          </div>
        ),
        sortable: false
      },
      {
        key: 'CreateDate',
        title: 'Tháng giữ lương',
        dataKey: 'CreateDate',
        width: 200,
        cellRenderer: ({ rowData }) => (
          <div className="font-number">{rowData.Rel}</div>
        ),
        sortable: false
      },
      {
        key: 'Value',
        title: 'Số tiền',
        dataKey: 'Value',
        width: 150,
        cellRenderer: ({ rowData }) => (
          <div className="font-number">
            {formatString.formatVND(rowData.Value)}
          </div>
        ),
        sortable: false
      },
      {
        key: 'Loại',
        title: 'Loại',
        dataKey: 'Loại',
        width: 150,
        cellRenderer: ({ rowData }) => <div>Giữ lương</div>,
        sortable: false
      },
      {
        key: 'Desc',
        title: 'Ghi chú',
        dataKey: 'Desc',
        width: 400,
        sortable: false
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [Items]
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
                onClick={() => setVisible(false)}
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
                      Giữ lương {rowData?.User?.FullName}
                    </div>
                    <div
                      className="flex items-center justify-center w-10 h-10 transition cursor-pointer lg:w-12 lg:h-12 dark:text-graydark-800 hover:text-primary"
                      onClick={() => setVisible(false)}
                    >
                      <XMarkIcon className="w-7 lg:w-9" />
                    </div>
                  </div>
                  <ReactBaseTable
                    wrapClassName="grow p-4 lg:p-6"
                    paginationClassName="flex items-center justify-between w-full px-4 pb-4 lg:px-6 lg:pb-6"
                    rowKey="id"
                    columns={columns}
                    data={Items || []}
                    estimatedRowHeight={96}
                    emptyRenderer={() => (
                      <div className="flex items-center justify-center h-full">
                        Không có dữ liệu
                      </div>
                    )}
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

export default PickerHoldList
