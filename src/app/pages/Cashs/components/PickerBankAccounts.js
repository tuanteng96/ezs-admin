import React, { useState, useMemo } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import {
  ArrowUpIcon,
  CubeIcon,
  PlusIcon,
  QrCodeIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { SelectBanksOptions } from 'src/_ezs/partials/select'
import { Input } from 'src/_ezs/partials/forms'
import clsx from 'clsx'
import { useMutation, useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { toast } from 'react-toastify'
import Tooltip from 'rc-tooltip'

function PickerBankAccounts({ children, initialValues, onChange }) {
  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset, setValue } = useForm({
    defaultValues: {
      ngan_hang: [],
      ma_nhan_dien: ''
    }
  })

  const { fields, append, move, remove } = useFieldArray({
    control, // control props comes from useForm (optional: if you are using FormProvider)
    name: 'ngan_hang' // unique name for your Field Array
  })

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await ConfigAPI.saveName(body)

      await refetch()
      return rs
    }
  })

  const { isLoading, isFetching, refetch } = useQuery({
    queryKey: ['PickerBankAccounts', { visible }],
    queryFn: async () => {
      const data = await ConfigAPI.getName('MA_QRCODE_NGAN_HANG')
      return data?.data?.data
        ? data?.data?.data.find(x => x.Name === 'MA_QRCODE_NGAN_HANG')
        : null
    },
    onSuccess: rs => {
      let newValues = rs?.Value ? JSON.parse(rs?.Value) : null
      if (newValues) {
        reset({
          ...newValues,
          ngan_hang: newValues?.ngan_hang
            ? newValues?.ngan_hang.map(x => ({
                ...x,
                ngan_hang: x.ngan_hang
                  ? {
                      label: x.ngan_hang,
                      value: x.ma_nh
                    }
                  : null
              }))
            : []
        })
      }
    },
    enabled: visible
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      ngan_hang: values?.ngan_hang
        ? values?.ngan_hang.map(x => ({
            ...x,
            ngan_hang: x?.ngan_hang?.label || '',
            ma_nh: x?.ngan_hang?.value || ''
          }))
        : []
    }
    updateMutation.mutate(
      {
        name: 'MA_QRCODE_NGAN_HANG',
        body: newValues
      },
      {
        onSuccess: () => {
          onHide()
          toast.success('Lưu thay đổi thành công.')
        }
      }
    )
  }

  const handleSubmitWithoutPropagation = e => {
    e.preventDefault()
    e.stopPropagation()
    handleSubmit(onSubmit)(e)
  }

  const tableData = useMemo(
    () => (fields || []).map((field, index) => ({ ...field, __index: index })),
    [fields]
  )

  const columns = useMemo(
    () => [
      {
        key: 'Title',
        title: 'Ngân hàng',
        dataKey: 'Title',
        width: 340,
        flexGrow: 1,
        sortable: false,
        cellRenderer: ({ rowIndex, rowData }) => {
          const actualIndex = rowData.__index ?? rowIndex
          return (
            <div className="w-full">
              <Controller
                name={`ngan_hang[${actualIndex}].ngan_hang`}
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Tooltip
                    placement="top"
                    trigger={['hover']}
                    overlayClassName="!z-[10000]"
                    overlay={
                      field.value ? (
                        <div className="max-w-[420px] break-words bg-white shadow-lg p-4 font-number rounded">
                          <div className="font-semibold">
                            {field.value?.label || 'N/A'}
                          </div>
                        </div>
                      ) : (
                        <></>
                      )
                    }
                    destroyTooltipOnHide
                  >
                    <div>
                      <SelectBanksOptions
                        isDisabled={rowData.disabled}
                        placeholder="Chọn ngân hàng"
                        className="flex-1 select-control"
                        isClearable
                        value={field.value}
                        onChange={(val, triggeredAction) => {
                          field.onChange(val)
                        }}
                      />
                    </div>
                  </Tooltip>
                )}
              />
            </div>
          )
        }
      },
      {
        key: 'ten',
        title: 'Tên chủ tài khoản',
        dataKey: 'ten',
        cellRenderer: ({ rowData, rowIndex }) => {
          const actualIndex = rowData.__index ?? rowIndex
          return (
            <Controller
              name={`ngan_hang[${actualIndex}].ten`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <div className="w-full">
                  <Input
                    placeholder="Nhập tên chủ tài khoản"
                    value={field.value}
                    {...field}
                  />
                </div>
              )}
            />
          )
        },
        width: 250,
        sortable: false
      },
      {
        key: 'stk',
        title: 'Số tài khoản',
        cellRenderer: ({ rowData, rowIndex }) => {
          const actualIndex = rowData.__index ?? rowIndex
          return (
            <Controller
              name={`ngan_hang[${actualIndex}].stk`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <div className="w-full">
                  <Input
                    placeholder="Nhập số tài khoản"
                    value={field.value}
                    {...field}
                  />
                </div>
              )}
            />
          )
        },
        dataKey: 'stk',
        width: 220,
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
              <button
                type="button"
                aria-label="Đưa lên đầu"
                title="Đưa lên đầu"
                className="flex items-center justify-center text-gray-700 rounded-lg w-9 h-9 hover:text-primary hover:bg-primarylight focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-30 dark:text-gray-200"
                disabled={actualIndex === 0}
                onClick={() => move(actualIndex, 0)}
              >
                <ArrowUpIcon className="w-5" aria-hidden="true" />
              </button>
              <button
                className="flex items-center justify-center text-gray-700 transition-all rounded-lg hover:text-danger hover:bg-dangerlight w-9 h-9 disabled:opacity-30"
                type="button"
                onClick={() => {
                  remove(actualIndex)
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
              </button>
            </div>
          )
        },
        headerClassName: 'justify-center',
        width: 104,
        sortable: false,
        frozen: 'right'
      }
    ],
    [control, move, remove]
  )

  const footerRenderer = arg => {
    return (
      <div className="h-full bg-[#fafbfc] flex px-4 justify-center items-center relative">
        <div
          className="transition-all duration-200 ease-out flex items-center h-10 gap-1 px-5 text-sm font-semibold border border-dashed rounded-full cursor-pointer border-primary text-primary font-number shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] hover:scale-[1.03] hover:bg-white"
          onClick={() => {
            append({
              ngan_hang: '',
              ma_nh: '',
              stk: '',
              ten: ''
            })
          }}
        >
          <PlusIcon className="w-4" /> Thêm mới ngân hàng
        </div>
        {fields && fields.length > 0 && (
          <div
            className="absolute flex items-center h-10 gap-1 px-3 text-sm font-medium transition-all duration-200 ease-out rounded-lg cursor-pointer right-4 hover:bg-dangerlight text-danger font-number"
            onClick={() => {
              setValue('ngan_hang', [])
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

  let isFooter = true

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
                if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
                  e.preventDefault()
                }
              }}
            >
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
                      Tài khoản ngân hàng
                    </div>
                    <div
                      className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-8" />
                    </div>
                  </div>
                  <div
                    role="note"
                    className="flex items-start gap-3 px-3 py-3 mx-5 mt-4 text-sm leading-5 border rounded-lg shrink-0 border-primarylight bg-infolight dark:border-slate-600 dark:bg-dark-primarylight font-number"
                  >
                    <div className="grid w-8 h-8 bg-white rounded-md shrink-0 place-items-center text-primaryhv dark:bg-dark-aside dark:text-primary">
                      <QrCodeIcon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-site-color dark:text-white">
                        Ngân hàng đầu tiên sẽ dùng để in mã QR thanh toán chung.
                      </p>
                      <p className="mt-1 text-gray-700 dark:text-dark-gray">
                        Nếu bạn muốn cài riêng tài khoản cho từng ngân hàng, vui
                        lòng cài đặt mẫu in hóa đơn.
                      </p>
                    </div>
                  </div>
                  <ReactBaseTable
                    fixed={false}
                    wrapClassName={clsx(
                      'grow px-5 pb-5 pt-3 BaseTable__body_radius BaseTable__body_noborder',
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
                              Chưa có ngân hàng nào.
                            </div>
                            <div>
                              Bấm "Thêm mới ngân hàng" bên dưới để thiết lập
                            </div>
                          </div>
                        </div>
                      )
                    }
                    loading={isLoading || isFetching}
                    rowHeight={75}
                    footerRenderer={isFooter ? footerRenderer : null}
                    footerHeight={isFooter ? 70 : 0}
                  />
                  {/* <div className="relative p-5 overflow-auto grow">
                    <div>
                      {fields &&
                        fields.map((item, index) => (
                          <div className="grid grid-cols-3 gap-3" key={item.id}>
                            <div></div>
                            <div>
                              <div className="font-number">Số tài khoản</div>
                              <div className="mt-1">
                                <Controller
                                  name="stk"
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <Input
                                      placeholder="Nhập số tài khoản"
                                      value={field.value}
                                      {...field}
                                    />
                                  )}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="font-number">Số tài khoản</div>
                              <div className="mt-1">
                                <Controller
                                  name="ten"
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <Input
                                      placeholder="Nhập tên chủ tài khoản"
                                      value={field.value}
                                      {...field}
                                    />
                                  )}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                    {(isLoading || isFetching) && (
                      <div className="absolute top-0 left-0 flex items-center justify-center w-full h-full bg-white/90">
                        <div role="status">
                          <svg
                            aria-hidden="true"
                            className="w-8 h-8 text-gray-300 animate-spin fill-primary"
                            viewBox="0 0 100 101"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                              fill="currentColor"
                            />
                            <path
                              d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                              fill="currentFill"
                            />
                          </svg>
                          <span className="sr-only">Loading...</span>
                        </div>
                      </div>
                    )}
                  </div> */}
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
                        Hủy
                      </Button>
                      <Button
                        loading={updateMutation.isLoading}
                        isDisabled={updateMutation.isLoading}
                        type="submit"
                        className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded-lg shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        Lưu thay đổi
                      </Button>
                    </div>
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

export default PickerBankAccounts
