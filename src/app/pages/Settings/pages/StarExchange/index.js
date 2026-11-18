import { Link } from 'react-router-dom'
import React from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import Select from 'react-select'
import { PlusIcon, StarIcon, TrashIcon } from '@heroicons/react/24/outline'
import { SelectOriginalService } from 'src/_ezs/partials/select/SelectOriginalService'
import { InputNumber } from 'src/_ezs/partials/forms/input/InputNumber'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import ConfigAPI from 'src/_ezs/api/config'
import { LoadingComponentFull } from 'src/_ezs/layout/components/loading/LoadingComponentFull'
import { Button } from 'src/_ezs/partials/button'

const tabs = [
  { title: 'Cài đặt tích điểm', path: 'clients/settings-point' },
  { title: 'Cài đặt đổi thưởng', path: 'settings/point-voucher' },
  { title: 'Cài đặt đổi sao', path: 'settings/star-exchange' }
]

const periods = [
  { value: 'MONTH', label: 'Theo tháng' },
  { value: 'QUARTER', label: 'Theo quý' },
  { value: 'YEAR', label: 'Theo năm' }
]

const schema = yup.object({
  Type: yup
    .string()
    .oneOf(periods.map(period => period.value))
    .required('Vui lòng chọn loại.'),
  Items: yup.array().of(
    yup.object({
      ServiceID: yup.number().required(),
      Title: yup.string().required(),
      Stars: yup
        .number()
        .transform((value, original) => (original === '' ? undefined : value))
        .typeError('Vui lòng nhập số sao hợp lệ.')
        .required('Vui lòng nhập số sao.')
        .integer('Số sao phải là số nguyên.')
        .min(0, 'Số sao không được âm.')
    })
  )
})

export default function StarExchange() {
  const { control, handleSubmit, getValues, reset } = useForm({
    defaultValues: {
      Type: 'MONTH',
      Service: [],
      Items: []
    },
    resolver: yupResolver(schema)
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'Items' })
  const queryClient = useQueryClient()
  const { isFetching, isError, refetch } = useQuery({
    queryKey: ['StarExchangeConfig'],
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('doisao')
      if (data?.error) throw new Error('Load failed')
      const value = data?.data?.[0]?.Value
      const config = value
        ? typeof value === 'string'
          ? JSON.parse(value)
          : value
        : {}
      if (!config || typeof config !== 'object' || Array.isArray(config))
        throw new Error('Invalid config')
      return schema.validate({
        Type: config.Type ?? 'MONTH',
        Items: config.Items ?? []
      })
    },
    onSuccess: values => reset({ ...values, Service: [] })
  })
  const saveMutation = useMutation({
    mutationFn: async values => {
      const { data } = await ConfigAPI.saveName({
        name: 'doisao',
        body: JSON.stringify(values)
      })
      if (data?.error) throw new Error('Save failed')
      return values
    },
    onSuccess: values => {
      queryClient.setQueryData(['StarExchangeConfig'], values)
      toast.success('Lưu cài đặt đổi sao thành công.')
    },
    onError: () =>
      toast.error('Không thể lưu cài đặt đổi sao. Vui lòng thử lại.')
  })
  const busy = isFetching || saveMutation.isLoading
  const disabled = busy || isError
  const onSubmit = ({ Type, Items }) => {
    if (disabled) return
    saveMutation.mutate({ Type, Items })
  }
  return (
    <div className="flex flex-col h-full min-h-0 p-4 mx-auto lg:px-8 lg:pt-8 lg:pb-5 max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-xl font-bold sm:text-3xl dark:text-white">
            Cài đặt đổi sao
          </h1>
        </div>
        <nav
          aria-label="Cài đặt đổi thưởng"
          className="max-w-full overflow-x-auto"
        >
          <div className="flex -space-x-px bg-white shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg h-12 whitespace-nowrap">
            {tabs.map(tab => {
              const active = tab.path === 'settings/star-exchange'
              return (
                <Link
                  key={tab.path}
                  to={`/${tab.path}`}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center shrink-0 px-3 border font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    active
                      ? 'border-primary bg-primary text-white border-r-primary'
                      : 'text-gray-700 border-[#d3d3d3]'
                  }`}
                >
                  {tab.title}
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col flex-1 min-h-0 font-number"
      >
        <div
          className="relative flex flex-col flex-1 min-h-0 overflow-hidden"
          aria-busy={isFetching}
        >
          <LoadingComponentFull
            loading={isFetching}
            bgClassName="bg-white/80 dark:bg-dark-aside/80"
          />
          {isError && !isFetching && (
            <div
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 p-5 text-center bg-white dark:bg-dark-aside"
              role="alert"
            >
              <p className="text-sm text-danger">
                Không thể tải cài đặt đổi sao. Vui lòng thử lại.
              </p>
              <Button
                type="button"
                onClick={() => refetch()}
                className="h-10 px-4 border rounded border-separator hover:bg-light dark:border-dark-separator"
              >
                Thử lại
              </Button>
            </div>
          )}
          <div className="flex flex-col flex-1 min-h-0">
            <section
              aria-labelledby="star-exchange-points"
              className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden bg-white border rounded-lg border-separator dark:bg-dark-aside dark:border-dark-separator"
            >
              {/* <div className="flex items-center justify-between gap-3 px-4 py-4 border-b sm:px-5 shrink-0 border-separator dark:border-dark-separator">
                <h2
                  id="star-exchange-points"
                  className="text-base font-semibold"
                >
                  Danh sách dịch vụ
                </h2>
                <span
                  className="px-2.5 py-1 text-xs rounded bg-light text-gray-600 dark:bg-dark-light dark:text-dark-muted"
                  aria-live="polite"
                >
                  {fields.length} dịch vụ
                </span>
              </div> */}
              <div className="p-4 lg:p-5 shrink-0">
                <div className="self-end min-w-0">
                  <label htmlFor="star-exchange-Service" className="sr-only">
                    Thêm dịch vụ gốc
                  </label>
                  <Controller
                    name="Service"
                    control={control}
                    render={({ field }) => (
                      <div className="flex items-stretch gap-3">
                        <div className="flex-1 min-w-0">
                          <SelectOriginalService
                            inputId="star-exchange-Service"
                            isDisabled={disabled}
                            name={field.name}
                            onBlur={field.onBlur}
                            value={field.value}
                            onChange={options => field.onChange(options || [])}
                            isMulti
                            closeMenuOnSelect={false}
                            removes={fields.map(item => item.ServiceID)}
                            className="select-control"
                            classNamePrefix="select"
                            menuPosition="fixed"
                            menuPortalTarget={document.body}
                            styles={{
                              menuPortal: base => ({ ...base, zIndex: 9999 })
                            }}
                            loadingMessage={() => 'Đang tải...'}
                            placeholder="Chọn dịch vụ gốc"
                            loadOptionsOnMenuOpen
                            clearCacheOnMenuClose
                          />
                        </div>
                        <button
                          type="button"
                          disabled={disabled || !field.value?.length}
                          onClick={() => {
                            const selected = field.value || []
                            if (!selected.length) return
                            const existing = new Set(
                              getValues('Items').map(item =>
                                String(item.ServiceID)
                              )
                            )
                            const additions = selected
                              .filter(option => {
                                const id = String(option.value)
                                if (existing.has(id)) return false
                                existing.add(id)
                                return true
                              })
                              .map(option => ({
                                ServiceID: Number(option.value),
                                Title: option.label,
                                Stars: ''
                              }))
                            if (additions.length) append(additions)
                            field.onChange([])
                          }}
                          className="flex items-center gap-1.5 self-stretch px-4 text-sm font-semibold text-white rounded shrink-0 bg-primary hover:bg-primaryhv disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <PlusIcon className="w-4 h-4" aria-hidden="true" />
                            Thêm
                          </span>
                        </button>
                      </div>
                    )}
                  />
                </div>
              </div>
              <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                {fields.length === 0 ? (
                  <div className="flex flex-col items-center px-5 py-10 text-center border-t border-separator dark:border-dark-separator">
                    <StarIcon
                      className="mb-3 text-gray-400 w-7 h-7"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-medium">
                      Chưa có dịch vụ quy đổi
                    </p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-dark-muted">
                      Chọn dịch vụ gốc rồi bấm Thêm để bắt đầu.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                    <ul className="flex-1 min-h-0 overflow-y-auto divide-y overscroll-contain divide-separator dark:divide-dark-separator">
                      {fields.map((item, index) => (
                        <li
                          key={item.id}
                          className="grid grid-cols-[minmax(0,1fr)_44px] sm:grid-cols-[minmax(0,1fr)_144px_44px] items-start sm:items-center gap-3 px-4 sm:px-5 py-4 even:bg-gray-100/50 hover:bg-primarylight/20 dark:even:bg-dark-light/40 dark:hover:bg-dark-light transition-colors"
                        >
                          <div className="flex items-start min-w-0 col-span-2 gap-3 sm:items-center sm:col-span-1">
                            <span
                              className="flex items-center justify-center w-8 h-8 text-xs font-medium text-gray-600 rounded bg-light shrink-0 dark:bg-dark-light dark:text-dark-muted"
                              aria-hidden="true"
                            >
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <span className="min-w-0 text-sm font-medium leading-6 break-words">
                              {item.Title}
                            </span>
                          </div>
                          <div className="max-w-full w-36">
                            <Controller
                              name={`Items.${index}.Stars`}
                              control={control}
                              render={({ field, fieldState }) => (
                                <>
                                  <label
                                    htmlFor={`star-exchange-Stars-${item.id}`}
                                    className="block mb-1 text-xs text-gray-600 sm:sr-only dark:text-dark-muted"
                                  >
                                    Số sao
                                    <span className="sr-only">
                                      {' '}
                                      cho {item.Title}
                                    </span>
                                  </label>
                                  <div className="relative">
                                    <InputNumber
                                      id={`star-exchange-Stars-${item.id}`}
                                      disabled={disabled}
                                      name={field.name}
                                      onBlur={field.onBlur}
                                      getInputRef={field.ref}
                                      value={field.value}
                                      onValueChange={value =>
                                        field.onChange(value.floatValue ?? '')
                                      }
                                      allowNegative={false}
                                      decimalScale={0}
                                      placeholder="Số sao"
                                      inputMode="numeric"
                                      className={`h-11 pl-3 pr-9 text-right font-medium tabular-nums font-number ${
                                        fieldState.invalid
                                          ? '!border-danger'
                                          : ''
                                      }`}
                                      aria-invalid={fieldState.invalid}
                                      aria-describedby={
                                        fieldState.error
                                          ? `star-exchange-error-${item.id}`
                                          : undefined
                                      }
                                    />
                                    <StarIcon
                                      className="absolute w-4 h-4 right-3 top-3.5 text-warning pointer-events-none"
                                      aria-hidden="true"
                                    />
                                  </div>
                                  {fieldState.error && (
                                    <p
                                      id={`star-exchange-error-${item.id}`}
                                      role="alert"
                                      className="mt-1 text-xs text-danger"
                                    >
                                      {fieldState.error.message}
                                    </p>
                                  )}
                                </>
                              )}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => remove(index)}
                            disabled={disabled}
                            aria-label={`Xóa ${item.Title}`}
                            className="flex items-center justify-center mt-5 text-gray-400 transition-colors border border-transparent rounded w-11 h-11 sm:mt-0 shrink-0 hover:border-danger/20 hover:bg-dangerlight hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                          >
                            <TrashIcon className="w-5 h-5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
        <div className="flex items-end justify-between gap-3 pt-4 shrink-0">
          <div className="min-w-0 w-44 sm:w-56">
            <label htmlFor="star-exchange-Type" className="sr-only">
              Loại
            </label>
            <Controller
              name="Type"
              control={control}
              render={({ field, fieldState }) => (
                <>
                  <Select
                    inputId="star-exchange-Type"
                    name={field.name}
                    onBlur={field.onBlur}
                    options={periods}
                    value={periods.find(period => period.value === field.value)}
                    onChange={option => field.onChange(option.value)}
                    isClearable={false}
                    isDisabled={disabled}
                    className="select-control"
                    classNamePrefix="select"
                    menuPosition="fixed"
                    menuPortalTarget={document.body}
                    styles={{
                      menuPortal: base => ({ ...base, zIndex: 9999 })
                    }}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.error && (
                    <p role="alert" className="mt-1 text-sm text-danger">
                      {fieldState.error.message}
                    </p>
                  )}
                </>
              )}
            />
          </div>

          <Button
            type="submit"
            disabled={disabled}
            loading={saveMutation.isLoading}
            className="px-4 font-semibold text-white rounded shadow-lg h-11 bg-primary hover:bg-primaryhv"
          >
            Lưu cài đặt
          </Button>
        </div>
      </form>
    </div>
  )
}
