import { FloatingPortal } from '@floating-ui/react'
import React, { useMemo, useState } from 'react'
import { m } from 'framer-motion'
import {
  BellAlertIcon,
  CubeIcon,
  PlusIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Button } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { toast } from 'react-toastify'
import clsx from 'clsx'

function PickerCare({ children, item }) {
  const [visible, setVisible] = useState(false)

  const queryClient = useQueryClient()

  const { control, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      Items: []
    }
  })

  const { fields, remove, append } = useFieldArray({
    control,
    name: 'Items'
  })

  let watchForm = watch()

  const { isLoading } = useQuery({
    queryKey: [
      'CareServiceId',
      {
        ID: item?.ID,
        visible
      }
    ],
    queryFn: async () => {
      var bodyFormData = new FormData()
      bodyFormData.append('prodid', item?.ID)

      const { data } = await ProdsAPI.updateCareServiceId(bodyFormData)
      return data?.data || []
    },
    onSuccess: rs => {
      reset({
        Items: rs && rs.length > 0 ? rs : []
      })
    },
    enabled: Boolean(item?.ID) && visible
  })

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = ProdsAPI.updateCareServiceId(body)
      await queryClient.invalidateQueries({ queryKey: ['ListProdsServices'] })
      return rs
    }
  })

  const columns = useMemo(
    () => [
      {
        key: 'DayIndex',
        title: 'Thứ tự',
        dataKey: 'DayIndex',
        width: 100,
        sortable: false,
        cellRenderer: ({ rowIndex }) => (
          <div className="w-full">
            <Controller
              name={`Items[${rowIndex}].DayIndex`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <InputNumber
                  placeholder="Nhập thứ tự"
                  thousandSeparator={true}
                  allowNegative={false}
                  value={field.value}
                  onValueChange={val => field.onChange(val.floatValue || '')}
                  errorMessageForce={fieldState?.invalid}
                  errorMessage={fieldState?.error?.message}
                />
              )}
            />
          </div>
        )
      },
      {
        key: 'AfterDay',
        title: 'Số ngày',
        cellRenderer: ({ rowIndex }) => (
          <div>
            <Controller
              name={`Items[${rowIndex}].AfterDay`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <div className="pb-3.5 group-last:pb-0 pt-3.5">
                  <InputNumber
                    placeholder="Nhập số ngày"
                    thousandSeparator={true}
                    allowNegative={false}
                    value={field.value}
                    onValueChange={val => field.onChange(val.floatValue || '')}
                    errorMessageForce={fieldState?.invalid}
                    errorMessage={fieldState?.error?.message}
                  />
                </div>
              )}
            />
          </div>
        ),
        dataKey: 'AfterDay',
        width: 100,
        sortable: false
      },
      {
        key: 'Title',
        title: 'Tiêu đề',
        cellRenderer: ({ rowIndex }) => (
          <div className="w-full">
            <Controller
              name={`Items[${rowIndex}].Title`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <div className="pb-3.5 group-last:pb-0 pt-3.5">
                  <Input
                    placeholder="Nhập tiêu đề"
                    value={field.value}
                    onChange={field.onChange}
                    errorMessageForce={fieldState?.invalid}
                    errorMessage={fieldState?.error?.message}
                  />
                </div>
              )}
            />
          </div>
        ),
        dataKey: 'Title',
        width: 250,
        sortable: false,
        flexGrow: 1
      },
      {
        key: 'Content',
        title: 'Nội dung',
        cellRenderer: ({ rowIndex }) => (
          <div className="w-full">
            <Controller
              name={`Items[${rowIndex}].Content`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <div className="pb-3.5 group-last:pb-0 pt-3.5">
                  <Input
                    placeholder="Nhập nội dung"
                    value={field.value}
                    onChange={field.onChange}
                    errorMessageForce={fieldState?.invalid}
                    errorMessage={fieldState?.error?.message}
                  />
                </div>
              )}
            />
          </div>
        ),
        dataKey: 'Content',
        width: 300,
        sortable: false
      },
      {
        key: '#',
        title: '',
        dataKey: '#',
        cellRenderer: ({ rowIndex }) => (
          <div className="flex justify-center w-full gap-1.5">
            {/* <button
              className="flex items-center justify-center text-white transition-all rounded w-9 h-9 bg-success hover:bg-successhv"
              type="button"
              onClick={() => {
                insert(rowIndex + 1, {
                  AfterDay: 1,
                  Content: '',
                  DayIndex: rowIndex + 2,
                  Title: ''
                })
              }}
            >
              <PlusIcon className="w-5" />
            </button> */}
            <button
              className="flex items-center justify-center text-gray-700 transition-all rounded-lg hover:text-danger hover:bg-dangerlight w-9 h-9 disabled:opacity-30"
              type="button"
              onClick={() => {
                remove(rowIndex)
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
        ),
        headerClassName: 'justify-center',
        width: 70,
        sortable: false
        // frozen: 'right'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [watchForm.Items]
  )

  const onHide = () => {
    setVisible(false)
  }

  const onSubmit = values => {
    let newValues = values?.Items ? values?.Items.filter(x => x.Title) : []
    var bodyFormData = new FormData()
    bodyFormData.append('items', JSON.stringify(newValues))
    bodyFormData.append('prodid', item?.ID)

    updateMutation.mutate(bodyFormData, {
      onSuccess: () => {
        toast.success('Cập nhật thành công.')
        onHide()
      }
    })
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
              AfterDay: 1,
              Content: '',
              DayIndex: watchForm.Items.length + 1,
              Title: ''
            })
          }}
        >
          <PlusIcon className="w-4" /> Thêm kịch bản
        </div>
        {/* {tableData && tableData.length > 0 && (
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
        )} */}
      </div>
    )
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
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
              exit={{ opacity: 0 }}
              onClick={onHide}
            ></m.div>
            <m.div
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 max-w-[910px] w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-12 h-12 shadow rounded-xl bg-warninglight text-warning">
                      <BellAlertIcon className="w-6" />
                    </div>
                    <div>
                      <div className="text-xl font-bold">Kịch bản tin nhắn</div>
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
                <ReactBaseTable
                  wrapClassName={clsx(
                    'grow p-5 BaseTable__body_radius BaseTable__body_noborder BaseTable__body_footer'
                  )}
                  rowKey="id"
                  columns={columns}
                  data={fields || []}
                  emptyRenderer={() =>
                    !isLoading && (
                      <div className="flex items-center justify-center h-full text-sm font-light text-muted2 font-number">
                        <div className="text-center">
                          <div className="flex justify-center mb-4">
                            <CubeIcon className="w-16 text-muted2" />
                          </div>
                          <div className="mb-1 font-semibold text-gray-800">
                            Chưa có kịch bản nào.
                          </div>
                          <div>Bấm "Thêm kịch bản" bên dưới để thiết lập</div>
                        </div>
                      </div>
                    )
                  }
                  loading={isLoading}
                  footerRenderer={footerRenderer}
                  footerHeight={70}
                  rowHeight={75}
                  fixed={false}
                />
                <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                  <Button
                    onClick={onHide}
                    type="button"
                    className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Đóng
                  </Button>
                  <Button
                    loading={updateMutation.isLoading}
                    disabled={updateMutation.isLoading}
                    type="submit"
                    className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                  >
                    Lưu thay đổi
                  </Button>
                </div>
              </div>
            </m.div>
          </form>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerCare
