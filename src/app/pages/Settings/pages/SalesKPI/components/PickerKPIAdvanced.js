import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import {
  ChevronDownIcon,
  PlusCircleIcon,
  TrashIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import moment from 'moment'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useAuth } from 'src/_ezs/core/Auth'
import { Input, InputNumber, InputTextarea } from 'src/_ezs/partials/forms'
import SettingsAPI from 'src/_ezs/api/settings.api'
import Tooltip from 'rc-tooltip'

const requiredNumber = message =>
  yup
    .number()
    .transform((value, originalValue) =>
      originalValue === '' || originalValue === null ? undefined : value
    )
    .typeError(message)
    .required(message)

const schemaUpdate = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên cấu hình'),
    Value: yup.object({
      FromDate: yup.string().required('Vui lòng chọn thời gian bắt đầu'),
      ToDate: yup.string().required('Vui lòng chọn thời gian kết thúc'),
      Ratios: yup
        .array()
        .of(
          yup.object({
            From: requiredNumber('Vui lòng nhập giá trị từ'),
            To: requiredNumber('Vui lòng nhập giá trị đến'),
            Value: requiredNumber('Vui lòng nhập tỉ lệ')
          })
        )
        .min(1, 'Vui lòng thêm ít nhất một tỉ lệ')
        .required('Vui lòng thêm tỉ lệ')
    })
  })
  .required()

function PickerKPIAdvanced({ children, initialValues }) {
  const queryClient = useQueryClient()

  const { Stocks } = useAuth()

  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  let defaultValues = {
    ID: 0,
    Title: '',
    Desc: '',
    Value: {
      FromDate: '',
      ToDate: '',
      Stocks: Stocks.map(item => ({
        ID: item.ID,
        Title: item.Title,
        Value: ''
      })),
      Ratios: [
        {
          From: '',
          To: '',
          Value: ''
        }
      ]
    }
  }

  const {
    setValue,
    control,
    handleSubmit,
    reset,
    watch,
    trigger,
    clearErrors,
    formState: { errors }
  } = useForm({
    defaultValues,
    resolver: yupResolver(schemaUpdate)
  })

  const stockValues = watch('Value.Stocks') || []
  const {
    fields: ratioFields,
    append: appendRatio,
    remove: removeRatio
  } = useFieldArray({
    control,
    name: 'Value.Ratios'
  })

  useEffect(() => {
    if (!visible) return

    if (ratioFields.length === 0) {
      trigger('Value.Ratios')
      return
    }

    if (errors?.Value?.Ratios?.message) {
      clearErrors('Value.Ratios')
    }
  }, [
    clearErrors,
    errors?.Value?.Ratios?.message,
    ratioFields.length,
    trigger,
    visible
  ])

  useEffect(() => {
    if (!visible) {
      reset(defaultValues)
    } else {
      if (initialValues) {
        let DataJSON = initialValues?.DataJSON
          ? JSON.parse(initialValues?.DataJSON)
          : null

        let currentStocks = Array.isArray(Stocks) ? Stocks : []
        let dataStocks = Array.isArray(DataJSON?.Stocks) ? DataJSON.Stocks : []
        let currentStockIds = new Set(currentStocks.map(item => item.ID))

        let newStocks = dataStocks
          .filter(item => currentStockIds.has(item.ID))
          .map(item => {
            let stockInfo = currentStocks.find(stock => stock.ID === item.ID)

            return {
              ...item,
              Title: stockInfo?.Title || item.Title || ''
            }
          })

        currentStocks.forEach(item => {
          if (!newStocks.some(stock => stock.ID === item.ID)) {
            newStocks.push({
              ID: item.ID,
              Title: item.Title,
              Value: ''
            })
          }
        })

        reset({
          ID: initialValues?.ID || 0,
          Title: initialValues?.Title || '',
          Desc: initialValues?.Desc || '',
          Value: {
            FromDate: moment(DataJSON.FromDate, 'DD/MM/YYYY').toDate(),
            ToDate: moment(DataJSON.ToDate, 'DD/MM/YYYY').toDate(),
            Stocks: newStocks,
            Ratios: DataJSON.Ratios
          }
        })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.addEditKPIAdvanced(body)
      await queryClient.invalidateQueries({ queryKey: ['KPIAdvanced'] })
      return rs
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      Value: '',
      DataJSON: JSON.stringify({
        ...values.Value,
        FromDate: moment(values.Value.FromDate).format('DD/MM/YYYY'),
        ToDate: moment(values.Value.ToDate).format('DD/MM/YYYY')
      })
    }
    updateMutation.mutate(
      {
        edit: [newValues]
      },
      {
        onSuccess: rs => {
          if (rs?.data?.error) {
            toast.error(rs?.data?.error || 'Lỗi chưa xác định.')
          } else {
            toast.success(
              initialValues?.ID
                ? 'Cập nhật thành công.'
                : 'Thêm mới thành công.'
            )
            onHide()
          }
        }
      }
    )
  }

  const handleSubmitWithoutPropagation = e => {
    e.preventDefault()
    e.stopPropagation()
    handleSubmit(onSubmit)(e)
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
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[600px] max-w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="text-2xl font-bold">
                    {initialValues?.ID
                      ? 'Chỉnh sửa cấu hình'
                      : 'Thêm mới cấu hình'}
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow font-number">
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Tên cấu hình</div>
                    <div className="mt-1">
                      <Controller
                        name="Title"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Input
                            placeholder="Nhập tên cấu hình"
                            value={field.value}
                            errorMessageForce={fieldState?.invalid}
                            errorMessage={fieldState?.error?.message}
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Mô tả</div>
                    <div className="mt-1">
                      <Controller
                        name="Desc"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputTextarea
                            placeholder="Nhập tên chương trình"
                            value={field.value}
                            errorMessageForce={fieldState?.invalid}
                            errorMessage={fieldState?.error?.message}
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mb-4 last:mb-0">
                    <div>
                      <div className="font-medium">Ngày bắt đầu</div>
                      <div className="mt-1">
                        <Controller
                          name="Value.FromDate"
                          control={control}
                          rules={{ required: true }}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <InputDatePicker
                              placeholderText="Chọn ngày"
                              autoComplete="off"
                              selected={
                                field.value ? new Date(field.value) : null
                              }
                              {...field}
                              onChange={e => {
                                field.onChange(e)
                              }}
                              dateFormat="dd/MM/yyyy"
                              //showTimeSelect
                              errorMessageForce={fieldState?.invalid}
                              //timeFormat="HH:mm"
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="font-medium">Ngày kết thúc</div>
                      <div className="mt-1">
                        <Controller
                          name="Value.ToDate"
                          control={control}
                          rules={{ required: true }}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <InputDatePicker
                              placeholderText="Chọn ngày"
                              autoComplete="off"
                              selected={
                                field.value ? new Date(field.value) : null
                              }
                              {...field}
                              onChange={e => {
                                field.onChange(e)
                              }}
                              dateFormat="dd/MM/yyyy"
                              //showTimeSelect
                              errorMessageForce={fieldState?.invalid}
                              //timeFormat="HH:mm"
                            />
                          )}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="mb-3 font-medium">Danh sách cơ sở</div>
                    <div className="overflow-x-auto border rounded-lg border-separator dark:border-dark-separator">
                      <table className="min-w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-dark-card">
                          <tr>
                            <th className="px-4 py-3 text-left font-semibold min-w-[220px]">
                              Tên cơ sở
                            </th>
                            <th className="px-4 py-3 text-left font-semibold min-w-[140px]">
                              Giá trị
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {stockValues.map((item, index) => (
                            <tr
                              key={item.ID || index}
                              className="border-t border-separator dark:border-dark-separator"
                            >
                              <td className="px-4 py-3 font-medium">
                                {item.Title}
                              </td>
                              <td className="px-4 py-3">
                                <Controller
                                  name={`Value.Stocks.${index}.Value`}
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputNumber
                                      thousandSeparator={true}
                                      value={field.value}
                                      placeholder="Nhập giá trị"
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val?.value
                                            : val.floatValue
                                        )
                                      }
                                      allowNegative={false}
                                    />
                                  )}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="mb-3 font-medium">Tỉ lệ</div>
                    <div className="overflow-x-auto border rounded-lg border-separator dark:border-dark-separator">
                      <table className="min-w-full text-sm">
                        <thead className="bg-gray-50 dark:bg-dark-card">
                          <tr>
                            <th className="pl-4 py-3 text-left font-semibold min-w-[140px]">
                              Từ
                            </th>
                            <th className="pl-4 py-3 text-left font-semibold min-w-[140px]">
                              Đến
                            </th>
                            <th className="pl-4 py-3 text-left font-semibold min-w-[140px]">
                              Tỉ lệ
                            </th>
                            <th className="pl-4 py-3 text-left font-semibold min-w-[80px]"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {ratioFields.map((item, index) => (
                            <tr
                              key={item.id}
                              className="border-t border-separator dark:border-dark-separator"
                            >
                              <td className="py-3 pl-4">
                                <Controller
                                  name={`Value.Ratios.${index}.From`}
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputNumber
                                      thousandSeparator={false}
                                      value={field.value}
                                      placeholder="Nhập từ"
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val?.value
                                            : val.floatValue
                                        )
                                      }
                                      allowNegative={false}
                                      errorMessageForce={fieldState?.invalid}
                                      //errorMessage={fieldState?.error?.message}
                                    />
                                  )}
                                />
                              </td>
                              <td className="py-3 pl-4">
                                <Controller
                                  name={`Value.Ratios.${index}.To`}
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputNumber
                                      thousandSeparator={false}
                                      value={field.value}
                                      placeholder="Nhập đến"
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val?.value
                                            : val.floatValue
                                        )
                                      }
                                      allowNegative={false}
                                      errorMessageForce={fieldState?.invalid}
                                      //errorMessage={fieldState?.error?.message}
                                    />
                                  )}
                                />
                              </td>
                              <td className="py-3 pl-4">
                                <Controller
                                  name={`Value.Ratios.${index}.Value`}
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputNumber
                                      thousandSeparator={false}
                                      value={field.value}
                                      placeholder="Nhập tỉ lệ"
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val?.value
                                            : val.floatValue
                                        )
                                      }
                                      allowNegative={false}
                                      errorMessageForce={fieldState?.invalid}
                                      //errorMessage={fieldState?.error?.message}
                                    />
                                  )}
                                />
                              </td>
                              <td className="pl-4 py-3 w-[80px]">
                                <Button
                                  type="button"
                                  onClick={() => removeRatio(index)}
                                  className="relative flex items-center justify-center font-medium transition rounded-full w-11 h-11 bg-dangerlight text-danger"
                                >
                                  <TrashIcon className="w-5" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                          {(!ratioFields || ratioFields.length === 0) && (
                            <tr>
                              <td
                                colSpan={4}
                                className="px-4 py-3 text-gray-700"
                              >
                                Chưa có cài đặt.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                    {errors?.Value?.Ratios?.message && (
                      <div className="mt-2 text-[13px] text-danger">
                        (*) {errors.Value.Ratios.message}
                      </div>
                    )}
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() =>
                          appendRatio({
                            From: '',
                            To: '',
                            Value: ''
                          })
                        }
                        className="h-10 items-center flex border border-[#d3d3d3] rounded-full px-4 text-sm"
                      >
                        <PlusCircleIcon className="w-5" />
                        <span className="pl-1.5">Thêm tỉ lệ</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 p-5 border-t border-separator dark:border-dark-separator">
                  <Button
                    onClick={onHide}
                    type="button"
                    className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Đóng
                  </Button>
                  {initialValues?.ID ? (
                    <Tooltip
                      showArrow={false}
                      overlayClassName="z-[100000]"
                      placement="topLeft"
                      trigger={['click']}
                      overlay={
                        <div className="rounded px-0 py-2 border-0 w-[160px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                          <div
                            onClick={() => {
                              handleSubmit(onSubmit)()
                            }}
                            className="group font-medium gap-3 w-full text-[15px] flex items-center px-4 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-number transition cursor-pointer dark:hover:text-primary dark:text-white"
                          >
                            Lưu cập nhật
                          </div>
                          <div
                            onClick={() => {
                              setValue('ID', 0)
                              handleSubmit(onSubmit)()
                            }}
                            className="w-full font-medium gap-3 group text-[15px] flex items-center px-4 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-number transition cursor-pointer dark:hover:text-primary dark:text-white"
                          >
                            Nhân bản
                          </div>
                        </div>
                      }
                      align={{
                        offset: [0, 0]
                      }}
                    >
                      <button
                        type="button"
                        className="relative font-semibold flex items-center h-11 px-2.5 md:px-4 text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        {updateMutation.isLoading && (
                          <div role="status">
                            <svg
                              aria-hidden="true"
                              className="w-6 mr-2 text-gray-400 animate-spin fill-white"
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
                        )}
                        Lưu thay đổi
                        <ChevronDownIcon
                          className="w-5 h-5 ml-2 -mr-1 text-violet-200 hover:text-violet-100"
                          aria-hidden="true"
                        />
                      </button>
                    </Tooltip>
                  ) : (
                    <Button
                      loading={updateMutation.isLoading}
                      disabled={updateMutation.isLoading}
                      type="submit"
                      className="relative flex items-center px-4 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                    </Button>
                  )}
                </div>
              </div>
            </m.div>
          </form>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerKPIAdvanced
