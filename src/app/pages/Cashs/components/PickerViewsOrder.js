import React, { useState, useMemo } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { CubeIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import clsx from 'clsx'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { toast } from 'react-toastify'
import CashAPI from 'src/_ezs/api/cash.api'
import { formatString } from 'src/_ezs/utils/formatString'
import { PickerProvider } from 'src/_ezs/partials/picker'
import Tooltip from 'rc-tooltip'
import moment from 'moment'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import PickerAddEdit from './PickerAddEdit'
import Swal from 'sweetalert2'

function PickerViewsOrder({ children, initialValues }) {
  const queryClient = useQueryClient()

  const { adminTools_byStock } = useRoles(['adminTools_byStock'])

  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const { isLoading, isFetching, refetch, data } = useQuery({
    queryKey: ['PickerViewOrderThuChi', { initialValues }],
    queryFn: async () => {
      var bodyFormData = new FormData()
      bodyFormData.append(
        'ids',
        initialValues.GroupIDValue?.map(x => x.ID).toString()
      )
      bodyFormData.append('source', 'OrderEnt')

      const { data } = await CashAPI.getWithSource(bodyFormData)

      return data?.data || []
    },
    enabled: visible
  })

  const columns = useMemo(
    () => [
      {
        key: 'Title',
        title: 'Thành phần',
        dataKey: 'Title',
        width: 340,
        flexGrow: 1,
        sortable: false
      },
      {
        key: 'MethodPay',
        title: 'PTTT',
        dataKey: 'MethodPay',
        width: 180,
        sortable: false
      },
      {
        key: 'Value',
        title: 'Số tiền',
        dataKey: 'Value',
        width: 180,
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData?.Value),
        sortable: false,
        className: '!font-number font-medium'
      },
      {
        key: '#',
        title: '',
        dataKey: '#',
        headerClassName: 'justify-center',
        width: 160,
        sortable: false,
        frozen: 'right',
        className: '!font-number',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <PickerProvider keys={['edit']}>
              {pickers => (
                <>
                  <PickerAddEdit initialValues={rowData}>
                    {({ open }) => {
                      pickers.bind('edit', open)
                      return null
                    }}
                  </PickerAddEdit>

                  <Tooltip
                    zIndex={1004}
                    //visible={true}
                    showArrow={false}
                    overlayClassName="z-[1003]"
                    placement="topRight"
                    trigger={['click']}
                    overlay={
                      <div className="font-number border-[#e5e5e5] border bg-white shadow-lg rounded-lg py-2 w-[130px]">
                        <div
                          className="group w-full font-medium text-sm flex items-center gap-2 px-4 py-2.5 text-left hover:bg-[#f2f2f7] transition cursor-pointer hover:text-primary"
                          onClick={() => {
                            if (
                              moment(
                                rowData.CreateDate,
                                'YYYY-MM-DD HH:mm'
                              ).format('DD-MM-YYYY') !==
                              moment().format('DD-MM-YYYY')
                            ) {
                              if (!adminTools_byStock?.hasRight) {
                                toast.error(
                                  'Bạn không có quyền truy cập chức năng này.'
                                )
                                return
                              }
                            }

                            pickers.open('edit')
                          }}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width={24}
                            height={24}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                            aria-hidden="true"
                          >
                            <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
                            <path d="m15 5 4 4" />
                          </svg>
                          Chỉnh sửa
                        </div>
                        <div className="h-px my-1.5 bg-gray-200 border-0"></div>
                        <div
                          className="flex w-full gap-2 px-4 py-2.5 text-sm font-medium text-left transition cursor-pointer hover:bg-dangerlight text-danger"
                          onClick={() => {
                            if (
                              moment(
                                rowData.CreateDate,
                                'YYYY-MM-DD HH:mm'
                              ).format('DD-MM-YYYY') !==
                              moment().format('DD-MM-YYYY')
                            ) {
                              if (!adminTools_byStock?.hasRight) {
                                toast.error(
                                  'Bạn không có quyền truy cập chức năng này.'
                                )
                                return
                              }
                            }
                            onDelete(rowData)
                          }}
                        >
                          <TrashIcon className="w-4" />
                          Xoá
                        </div>
                      </div>
                    }
                    align={{
                      offset: [9, 0]
                    }}
                  >
                    <div className="flex items-center justify-center transition rounded-lg cursor-pointer border-[#d3d3d3] border px-3.5 h-10 text-[14px] font-medium hover:bg-[#f5f5f5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                      Chỉnh sửa
                      <svg
                        className="w-5 ml-1"
                        fill="currentColor"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 32 32"
                      >
                        <path
                          fillRule="evenodd"
                          d="M15.293 12.293a1 1 0 0 1 1.414 0l6.25 6.25a1 1 0 0 1-1.414 1.414L16 14.414l-5.543 5.543a1 1 0 0 1-1.414-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  </Tooltip>
                </>
              )}
            </PickerProvider>
          </div>
        )
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const deleteMutation = useMutation({
    mutationFn: body => CashAPI.deleteCashs(body)
  })

  const onDelete = rowData => {
    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: `Xóa thanh toán này ?`,
      html: `Bạn có chắc chắn muốn xóa khoản khoản thanh toán này? Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        let bodyFormData = new FormData()
        bodyFormData.append('ID', rowData.ID)
        const data = await deleteMutation.mutateAsync(bodyFormData)
        await refetch()
        await queryClient.invalidateQueries({ queryKey: ['ListCashs'] })

        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        if (!result?.value?.data?.error) {
          toast.success('Xoá thành công.')
        } else {
          toast.error('Xảy ra lỗi không xác định.')
        }
      }
    })
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      <AnimatePresence>
        {visible && (
          <FloatingPortal root={document.body}>
            <div className="fixed inset-0 flex items-center justify-center z-[1003]">
              <m.div
                key="filter-backdrop"
                className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onHide}
              ></m.div>
              <m.div
                key="filter-panel"
                className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[910px] max-w-full"
                initial={{ opacity: 0, top: '60%' }}
                animate={{ opacity: 1, top: 'auto' }}
                exit={{ opacity: 0, top: '60%' }}
              >
                <div className="flex flex-col h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                  <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                    <div className="text-2xl font-bold">
                      Thanh toán đơn hàng #{initialValues?.SourceID}
                    </div>
                    <div
                      className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-8" />
                    </div>
                  </div>
                  <ReactBaseTable
                    fixed={false}
                    wrapClassName={clsx(
                      'grow p-5 BaseTable__body_radius BaseTable__body_noborder'
                    )}
                    rowKey="ID"
                    columns={columns}
                    data={data || []}
                    emptyRenderer={() =>
                      !isLoading && (
                        <div className="flex items-center justify-center h-full text-sm font-light text-muted2 font-number">
                          <div className="text-center">
                            <div className="flex justify-center mb-4">
                              <CubeIcon className="w-16 text-muted2" />
                            </div>
                            <div className="mb-1 font-semibold text-gray-800">
                              Không có dữ liệu.
                            </div>
                          </div>
                        </div>
                      )
                    }
                    loading={isLoading || isFetching}
                    rowHeight={65}
                  />

                  <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                    {/* <Button
                    type="button"
                    className="relative flex items-center px-4 transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-info focus:outline-none focus:shadow-none text-info"
                    onClick={() => reset()}
                  >
                    Xóa bộ lọc
                  </Button> */}
                    <div className="flex justify-end">
                      <Button
                        onClick={onHide}
                        type="button"
                        className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded-lg shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                      >
                        Đóng
                      </Button>
                    </div>
                  </div>
                </div>
              </m.div>
            </div>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerViewsOrder
