import { FloatingPortal } from '@floating-ui/react'
import React, { useMemo, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import {
  ArrowPathIcon,
  CubeIcon,
  InformationCircleIcon,
  PlusIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Button } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import { SelectProdSelect2 } from 'src/_ezs/partials/select'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import clsx from 'clsx'
import Tooltip from 'rc-tooltip'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'

const HoverTip = ({ text, children }) =>
  text ? (
    <Tooltip
      overlayClassName="text-white dark:text-dark-light"
      overlayStyle={{ zIndex: 1004 }}
      placement="top"
      trigger={['hover']}
      overlay={
        <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
          {text}
        </div>
      }
    >
      <div>{children}</div>
    </Tooltip>
  ) : (
    children
  )

function PickerConsumableMaterials({ children, item }) {
  const [visible, setVisible] = useState(false)
  const [hidden, setHidden] = useState(false)

  const { GlobalConfig } = useLayout()

  const queryClient = useQueryClient()

  const { control, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      Items: []
    }
  })

  const { fields, remove, update, append, replace } = useFieldArray({
    control,
    name: 'Items'
  })

  let watchForm = watch()

  const createEmptyItem = () => ({
    Product: null,
    ProdID: '',
    DayIndex: -999,
    ItemID: '',
    Qty: '',
    Unit: '',
    ForRootID: 0
  })

  const { isLoading, data } = useQuery({
    queryKey: [
      'ConsumableMaterialsId',
      {
        ID: item?.ID,
        visible
      }
    ],
    queryFn: async () => {
      let Ids = [item?.ID, item?.Root?.ID].filter(x => x).toString()
      const { data } = await ProdsAPI.consumableMaterialsId(Ids)
      return data?.data
        ? data?.data.map(x => ({
            Product: {
              ...x.Product,
              label: x.Product?.Title,
              value: x.Product?.ID
            },
            ID: x.ID,
            ProdID: x.ProdID,
            DayIndex: x.DayIndex,
            ItemID: x.ItemID,
            ItemDynamicID: x.ItemDynamicID,
            ItemPriceBase: x.ItemPriceBase,
            Qty: x.Qty,
            Unit: x.Unit,
            ForRootID: x.ForRootID,
            CreateDate: x.CreateDate,
            disabled: item?.Root?.ID && item?.Root?.ID === x.ProdID
          }))
        : []
    },
    onSuccess: rs => {
      let packages = rs.filter(x => !x.disabled)
      if (packages && packages.length > 0) {
        reset({
          Items: packages
        })
      } else {
        reset({
          Items:
            rs && rs.length > 0
              ? rs
              : [
                  {
                    Product: null,
                    ProdID: '',
                    DayIndex: -999,
                    ItemID: '',
                    Qty: '',
                    Unit: '',
                    ForRootID: 0
                  }
                ]
        })
      }
    },
    enabled: Boolean(item?.ID) && visible
  })

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = ProdsAPI.updateConsumableMaterialsId(body)
      await queryClient.invalidateQueries({ queryKey: ['ListProdsServices'] })
      return rs
    }
  })

  const columns = useMemo(
    () => [
      {
        key: 'Title',
        title: 'Nguyên vật liệu',
        dataKey: 'Title',
        width: 340,
        flexGrow: 1,
        sortable: false,
        cellRenderer: ({ rowIndex, rowData }) => {
          const actualIndex = rowData.__index ?? rowIndex
          return (
            <div className="w-full">
              <Controller
                name={`Items[${actualIndex}].Product`}
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <HoverTip text={field.value?.Title || field.value?.label}>
                    <SelectProdSelect2
                      isDisabled={rowData.disabled}
                      placeholder="Chọn mặt hàng"
                      className="flex-1 select-control"
                      Params={{
                        cmd: 'prod',
                        includeSource: 1,
                        cate_name:
                          GlobalConfig?.Admin?.nvl_cho_dich_vu || 'nvl',
                        _type: 'query'
                      }}
                      removes={[-1]}
                      isClearable
                      value={field.value}
                      onChange={(val, triggeredAction) => {
                        if (val) {
                          update(actualIndex, {
                            Product: {
                              ...val?.source,
                              label: val?.source?.Title,
                              value: val?.source?.ID
                            },
                            ProdID: item?.ID,
                            DayIndex: -999,
                            ItemID: val?.value,
                            Qty: 1,
                            Unit: val?.source?.StockUnit || '',
                            ForRootID: 0
                          })
                        } else {
                          update(actualIndex, {
                            Product: null,
                            ProdID: '',
                            DayIndex: -999,
                            ItemID: '',
                            Qty: '',
                            Unit: '',
                            ForRootID: 0
                          })
                        }
                      }}
                    />
                  </HoverTip>
                )}
              />
              {/* <div className="mb-1 font-medium">{rowData.Product?.Title}</div>
            <div className="text-sm text-muted2">#{rowData.Product?.ID}</div> */}
            </div>
          )
        }
      },
      {
        key: 'Product.DynamicID',
        title: 'Mã',
        dataKey: 'Product.DynamicID',
        cellRenderer: ({ rowData }) => (
          <HoverTip text={rowData?.Product?.DynamicID}>
            <Input
              type="text"
              value={rowData?.Product?.DynamicID || ''}
              disabled
              readOnly
            />
          </HoverTip>
        ),
        width: 150,
        sortable: false
      },
      {
        key: 'Qty',
        title: 'Số lượng',
        cellRenderer: ({ rowData, rowIndex }) => {
          const actualIndex = rowData.__index ?? rowIndex
          return (
            <div>
              <Controller
                name={`Items[${actualIndex}].Qty`}
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <div className="pb-3.5 group-last:pb-0 pt-3.5">
                    <InputNumber
                      placeholder="SL"
                      thousandSeparator={true}
                      allowNegative={false}
                      value={field.value}
                      onValueChange={val =>
                        field.onChange(val.floatValue || '')
                      }
                      errorMessageForce={fieldState?.invalid}
                      errorMessage={fieldState?.error?.message}
                      disabled={
                        !watchForm.Items?.[actualIndex]?.Product ||
                        rowData.disabled
                      }
                    />
                  </div>
                )}
              />
            </div>
          )
        },
        dataKey: 'Qty',
        width: 100,
        sortable: false
      },
      {
        key: 'Unit',
        title: 'Đơn vị',
        dataKey: 'Unit',
        width: 120,
        cellRenderer: ({ rowData }) => (
          <Input type="text" value={rowData?.Unit || ''} disabled readOnly />
        ),
        sortable: false
      },

      {
        key: '#',
        title: '',
        dataKey: '#',
        cellRenderer: ({ rowIndex, rowData }) => {
          const actualIndex = rowData.__index ?? rowIndex
          return (
            <div className="flex justify-center w-full gap-1.5">
              {/* {!rowData.disabled && (
                <button
                  className="flex items-center justify-center text-white transition-all rounded w-9 h-9 bg-success hover:bg-successhv"
                  type="button"
                  onClick={() => {
                    insert(actualIndex + 1, {
                      Product: null,
                      ProdID: '',
                      DayIndex: -999,
                      ItemID: '',
                      Qty: '',
                      Unit: '',
                      ForRootID: 0
                    })
                  }}
                >
                  <PlusIcon className="w-5" />
                </button>
              )} */}

              <button
                className="flex items-center justify-center text-gray-700 transition-all rounded-lg hover:text-danger hover:bg-dangerlight w-9 h-9 disabled:opacity-30"
                type="button"
                onClick={() => {
                  remove(actualIndex)
                }}
                disabled={rowData.disabled}
              >
                <svg
                  className="w-5"
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 32 32"
                >
                  <path
                    fillRule="evenodd"
                    d="M10.879 3.545A3 3 0 0 1 13 2.667h6a3 3 0 0 1 3 3v1h5a1 1 0 1 1 0 2h-1v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-18H5a1 1 0 0 1 0-2h5v-1a3 3 0 0 1 .879-2.122M8 8.667v18h16v-18zm12-2h-8v-1a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1zm-7 6a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0v-8a1 1 0 0 1 1-1m5 1a1 1 0 1 1 2 0v8a1 1 0 1 1-2 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          )
        },
        headerClassName: 'justify-center',
        width: 70,
        sortable: false,
        frozen: 'right'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [watchForm.Items]
  )

  const tableData = useMemo(
    () =>
      (fields || [])
        .map((field, index) => ({ ...field, __index: index }))
        .filter(x => (hidden ? !x.disabled : true)),
    [fields, hidden]
  )

  const onHide = () => {
    setHidden(false)
    setVisible(false)
  }

  let lengthSingle = data ? data?.filter(x => x.disabled).length : 0
  let lengthPackage = data ? data?.filter(x => !x.disabled).length : 0

  const onSubmit = values => {
    let newValues = values?.Items
      ? values?.Items.filter(x => x.Product && !x.disabled).map(x => ({
          ...x,
          Product: null
        }))
      : []
    var bodyFormData = new FormData()

    if (
      newValues &&
      newValues.length > 0 &&
      item?.Root?.ID &&
      lengthSingle === 0 &&
      lengthPackage === 0
    ) {
      Swal.fire({
        title: 'Xác nhận lưu?',
        html: `
    Bạn muốn thực hiện cho tất cả thẻ thuộc dịch vụ 
    <b>${item?.Root?.Title}</b> (Gốc) 
    hay lưu riêng cho thẻ <b>${item?.Title}</b>?
  `,
        icon: 'warning',

        showConfirmButton: true,
        showDenyButton: true,
        showCancelButton: true,

        confirmButtonText: 'Lưu dịch vụ (Gốc)',
        denyButtonText: 'Lưu riêng thẻ',
        cancelButtonText: 'Đóng',

        customClass: {
          confirmButton: '!bg-primary',
          denyButton: '!bg-primary',
          cancelButton: 'bg-secondary'
        },

        reverseButtons: false,
        showLoaderOnConfirm: true,
        showLoaderOnDeny: true,

        preConfirm: async () => {
          bodyFormData.append(
            'data',
            JSON.stringify(
              newValues.map(x => ({ ...x, ProdID: item?.Root?.ID }))
            )
          )
          bodyFormData.append('prodid', item?.Root?.ID)
          let rs = await updateMutation.mutateAsync(bodyFormData)
          return rs
        },

        preDeny: async () => {
          bodyFormData.append('data', JSON.stringify(newValues))
          bodyFormData.append('prodid', item?.ID)

          let rs = await updateMutation.mutateAsync(bodyFormData)
          return rs
        },

        allowOutsideClick: () => !Swal.isLoading()
      }).then(result => {
        if (result.isConfirmed || result.isDenied) {
          toast.success('Cập nhật thành công.')
          onHide()
        }
      })
    } else {
      bodyFormData.append('data', JSON.stringify(newValues))
      bodyFormData.append('prodid', item?.ID)

      updateMutation.mutate(bodyFormData, {
        onSuccess: () => {
          toast.success('Cập nhật thành công.')
          onHide()
        }
      })
    }
  }

  const handleSubmitWithoutPropagation = e => {
    e.preventDefault()
    e.stopPropagation()
    handleSubmit(onSubmit)(e)
  }

  const footerRenderer = arg => {
    return (
      <div className="h-full bg-[#fafbfc] flex px-4 justify-center items-center relative">
        <div
          className="transition-all duration-200 ease-out flex items-center h-10 gap-1 px-5 text-sm font-semibold border border-dashed rounded-full cursor-pointer border-primary text-primary font-number shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] hover:scale-[1.03] hover:bg-white"
          onClick={() => {
            append({
              Product: null,
              ProdID: '',
              DayIndex: -999,
              ItemID: '',
              Qty: '',
              Unit: '',
              ForRootID: 0
            })
          }}
        >
          <PlusIcon className="w-4" /> Thêm nguyên liệu
        </div>
        {tableData && tableData.length > 0 && (
          <div
            className="absolute flex items-center h-10 gap-1 px-3 text-sm font-medium transition-all duration-200 ease-out rounded-lg cursor-pointer right-4 hover:bg-dangerlight text-danger font-number"
            onClick={() => {
              const currentItems = watchForm?.Items || []
              replace(currentItems.filter(x => x.disabled))
            }}
          >
            <svg
              className="w-5"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 32 32"
            >
              <path
                fillRule="evenodd"
                d="M10.879 3.545A3 3 0 0 1 13 2.667h6a3 3 0 0 1 3 3v1h5a1 1 0 1 1 0 2h-1v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-18H5a1 1 0 0 1 0-2h5v-1a3 3 0 0 1 .879-2.122M8 8.667v18h16v-18zm12-2h-8v-1a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1zm-7 6a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0v-8a1 1 0 0 1 1-1m5 1a1 1 0 1 1 2 0v8a1 1 0 1 1-2 0z"
                clipRule="evenodd"
              />
            </svg>
            Xoá tất cả
          </div>
        )}
      </div>
    )
  }

  const isFooter = hidden || tableData.every(item => !item.disabled)

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      <AnimatePresence>
        {visible && (
          <FloatingPortal root={document.body}>
            <form
              onSubmit={handleSubmitWithoutPropagation}
              className="fixed inset-0 flex items-center justify-center z-[1003]"
              autoComplete="off"
              onKeyDown={e => {
                if (e.key === 'Enter') e.preventDefault()
              }}
            >
              <m.div
                className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0 } }}
                transition={{ duration: 0.25 }}
                onClick={onHide}
              ></m.div>
              <m.div
                className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 max-w-[910px] w-full"
                initial={{ opacity: 0, top: '60%' }}
                animate={{ opacity: 1, top: 'auto' }}
                exit={{
                  opacity: 0,
                  top: '60%',
                  transition: { duration: 0.15 }
                }}
                transition={{ duration: 0.25 }}
              >
                <div className="flex flex-col h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                  <div>
                    <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-12 h-12 shadow rounded-xl bg-warninglight text-warning">
                          <CubeIcon className="w-6" />
                        </div>
                        <div>
                          <div className="text-xl font-bold">
                            Nguyên liệu tiêu hao
                          </div>
                          <div className="mt-px text-sm font-number text-muted2">
                            Cài đặt cho
                            <span className="pl-1 text-sm font-semibold uppercase text-primary">
                              {!item?.Root?.ID ? `${item?.Title}` : item?.Title}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div
                        className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                        onClick={onHide}
                      >
                        <XMarkIcon className="w-8" />
                      </div>
                    </div>
                    <div className="px-5 pt-5">
                      {!hidden && (
                        <div className="flex py-3 px-4 gap-3 border rounded-lg bg-infolight border-[#c7d2fe] text-info text-sm">
                          <div className="pt-1.5">
                            <InformationCircleIcon className="w-6" />
                          </div>
                          <div className="font-number text-[14px] flex-1 pr-4">
                            {!item?.Root?.ID ? (
                              <div>
                                Nguyên vật liệu cài đặt tại đây sẽ được
                                <b className="px-1">tự động áp dụng</b>
                                cho tất cả các dịch vụ con thuộc nhóm này.
                                <div className="italic opacity-80">
                                  (*) Lưu ý: Những dịch vụ con có cài đặt tiêu
                                  hao riêng sẽ được giữ nguyên và không bị ghi
                                  đè
                                </div>
                              </div>
                            ) : (
                              <>
                                <div>
                                  {lengthSingle > 0 && lengthPackage === 0 && (
                                    <div>
                                      <b className="pr-1">
                                        Không có cài đặt riêng cho
                                      </b>
                                      thẻ
                                      <span className="px-1">
                                        {item?.Title}
                                      </span>
                                      <div className="italic opacity-80">
                                        (*) Nguyên liệu tiêu hao được tính theo
                                        cài đặt chung của nhóm{' '}
                                        {item?.Root?.Title} (Gốc). Các mục dưới
                                        đây chỉ để xem
                                      </div>
                                    </div>
                                  )}
                                  {lengthPackage > 0 && (
                                    <div>
                                      Nguyên liệu tiêu hao được
                                      <b className="px-1">cài đặt riêng</b>
                                      cho dịch vụ thẻ
                                      <span className="pl-1">
                                        {item?.Title}
                                      </span>
                                      <div className="italic opacity-80">
                                        (*) Không theo cài đặt chung của nhóm
                                        <span className="pl-1">
                                          {item?.Title} (Gốc)
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                  {lengthSingle === 0 &&
                                    lengthPackage === 0 && (
                                      <>
                                        <b>Chưa có cài đặt tiêu hao</b> cho thẻ
                                        <span className="pl-1">
                                          {item?.Title}
                                        </span>
                                        <div className="italic opacity-80">
                                          (*) Hiện tại chưa có cấu hình tiêu hao
                                          cho nhóm hoặc dịch vụ này. Vui lòng
                                          thiết lập bên dưới
                                        </div>
                                      </>
                                    )}
                                </div>
                              </>
                            )}
                          </div>
                          {lengthSingle > 0 && lengthPackage === 0 && (
                            <div className="flex items-center">
                              <div
                                className="text-sm font-semibold bg-white cursor-pointer border border-[#c7d2fe] text-primary shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg text-center py-2.5 px-3.5 hover:bg-infolight transition-all"
                                onClick={() => {
                                  if (!hidden) {
                                    const currentItems = watchForm?.Items || []
                                    const disabledItems = currentItems.filter(
                                      x => x.disabled
                                    )
                                    const editableItems = currentItems.filter(
                                      x => !x.disabled && x.Product
                                    )

                                    replace([
                                      ...disabledItems,
                                      ...editableItems,
                                      createEmptyItem()
                                    ])
                                    setHidden(true)
                                  }
                                }}
                              >
                                Tạo cấu hình riêng
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {hidden && (
                        <div className="flex items-center justify-between font-number">
                          <div className="text-base font-semibold">
                            Cấu hình tiêu hao riêng biệt
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => {
                                const currentItems = watchForm?.Items || []
                                replace(
                                  currentItems.filter(
                                    x => x.disabled || Boolean(x.Product)
                                  )
                                )
                                setHidden(false)
                              }}
                              className="flex items-center justify-center h-10 gap-2 px-3.5 bg-gray-50 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] border border-gray-200 rounded-lg font-semibold text-sm text-gray-700 hover:text-primary hover:bg-primarylight hover:border-[#bfdbfe]"
                            >
                              <ArrowPathIcon className="w-5" />
                              Khôi phục cài đặt nhóm cha
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <ReactBaseTable
                    fixed={false}
                    wrapClassName={clsx(
                      'grow p-5 BaseTable__body_radius BaseTable__body_noborder',
                      isFooter && 'BaseTable__body_footer'
                    )}
                    rowKey="id"
                    columns={columns}
                    data={tableData}
                    emptyRenderer={() =>
                      !isLoading && (
                        <div className="flex items-center justify-center h-full text-sm font-light text-muted2 font-number">
                          <div className="text-center">
                            <div className="flex justify-center mb-4">
                              <CubeIcon className="w-16 text-muted2" />
                            </div>
                            <div className="mb-1 font-semibold text-gray-800">
                              Chưa có nguyên vật liệu nào.
                            </div>
                            <div>
                              Bấm "Thêm nguyên liệu" bên dưới để thiết lập
                            </div>
                          </div>
                        </div>
                      )
                    }
                    loading={isLoading}
                    rowHeight={75}
                    footerRenderer={isFooter ? footerRenderer : null}
                    footerHeight={isFooter ? 70 : 0}
                  />
                  <div className="flex justify-end gap-2.5 px-5 py-4 border-t border-separator dark:border-dark-separator">
                    <Button
                      onClick={onHide}
                      type="button"
                      className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                    >
                      Đóng
                    </Button>
                    <Button
                      loading={updateMutation.isLoading}
                      disabled={updateMutation.isLoading}
                      type="submit"
                      className="relative flex items-center px-4 font-semibold text-white transition rounded-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      Lưu thay đổi
                    </Button>
                  </div>
                </div>
              </m.div>
            </form>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerConsumableMaterials
