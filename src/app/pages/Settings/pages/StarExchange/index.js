import { Link } from 'react-router-dom'
import React, { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import Select from 'react-select'
import useInfiniteScroll from 'react-infinite-scroll-hook'
import { StarIcon } from '@heroicons/react/24/outline'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { formatArray } from 'src/_ezs/utils/formatArray'
import useDebounce from 'src/_ezs/hooks/useDebounce'
import { Input } from 'src/_ezs/partials/forms/input/Input'
import { InputNumber } from 'src/_ezs/partials/forms/input/InputNumber'
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import ConfigAPI from 'src/_ezs/api/config'
import { LoadingComponentFull } from 'src/_ezs/layout/components/loading/LoadingComponentFull'
import { Button } from 'src/_ezs/partials/button'

const tabs = [
  { title: 'Cài đặt tích điểm', path: 'clients/settings-point' },
  { title: 'Cài đặt đổi sao', path: 'settings/star-exchange' },
  { title: 'Cài đặt đổi thưởng', path: 'settings/point-voucher' }
]

const periods = [
  { value: 'MONTH', label: 'Theo tháng' },
  { value: 'QUARTER', label: 'Theo quý' },
  { value: 'YEAR', label: 'Theo năm' }
]

const periodSchema = yup
  .string()
  .oneOf(periods.map(period => period.value))
  .required('Vui lòng chọn chu kỳ.')

const starsSchema = yup
  .number()
  .transform((value, original) => (original === '' ? 0 : value))
  .typeError('Vui lòng nhập số sao hợp lệ.')
  .integer('Số sao phải là số nguyên.')
  .min(0, 'Số sao không được âm.')

const itemSchema = yup.object({
  ServiceID: yup.number().required(),
  Title: yup.string(),
  Stars: starsSchema
})

const configSchema = yup.object({
  Type: periodSchema,
  Items: yup.array().of(itemSchema)
})

const formSchema = yup.object({
  Type: periodSchema,
  Items: yup.lazy(items =>
    yup.object(
      Object.fromEntries(Object.keys(items ?? {}).map(key => [key, itemSchema]))
    )
  )
})

async function loadStarConfig() {
  const { data } = await ConfigAPI.getName('doisao')
  if (data?.error) throw new Error('Load failed')
  const value = data?.data?.[0]?.Value
  const config = typeof value === 'string' && value ? JSON.parse(value) : value
  if (config && (typeof config !== 'object' || Array.isArray(config)))
    throw new Error('Invalid config')
  return configSchema.validate({
    Type: config?.Type ?? 'MONTH',
    Items: config?.Items ?? []
  })
}

export default function StarExchange() {
  const [search, setSearch] = useState('')
  const searchTerm = useDebounce(search.trim(), 600)
  const { control, handleSubmit, reset } = useForm({
    defaultValues: { Type: 'MONTH', Items: {} },
    shouldUnregister: false,
    resolver: yupResolver(formSchema)
  })
  const config = useQuery({
    queryKey: ['StarExchangeConfig'],
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    queryFn: loadStarConfig,
    onSuccess: ({ Type }) => reset({ Type, Items: {} })
  })
  const catalog = useInfiniteQuery({
    queryKey: ['StarExchangeOriginalServices', searchTerm],
    cacheTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
    queryFn: async ({ pageParam = 1, queryKey: [, key] }) => {
      const { data } = await ProdsAPI.originalServices({
        pi: pageParam,
        ps: 10,
        key
      })
      if (data?.error || (data?.lst != null && !Array.isArray(data.lst)))
        throw new Error('Could not load original services')
      return data ? { ...data, Pi: pageParam } : null
    },
    getNextPageParam: formatArray.getNextPageParam
  })
  const services = [
    ...new Map(
      formatArray
        .useInfiniteQuery(catalog.data?.pages, 'lst')
        .map(service => [Number(service.ID), service.Title])
    )
  ]
  const configuredItems = new Map(
    config.data?.Items.map(item => [item.ServiceID, item])
  )
  const saveMutation = useMutation({
    mutationFn: async values => {
      const { data } = await ConfigAPI.saveName({
        name: 'doisao',
        body: JSON.stringify(values)
      })
      if (data?.error) throw new Error('Save failed')
      return values
    },
    onSuccess: () => toast.success('Lưu cài đặt đổi sao thành công.'),
    onError: () =>
      toast.error('Không thể lưu cài đặt đổi sao. Vui lòng thử lại.')
  })
  const loading = config.isFetching || catalog.isInitialLoading
  const loadError = config.isError || catalog.isLoadingError
  const disabled =
    loading || loadError || !config.data || saveMutation.isLoading
  const loadMore = () => {
    if (
      search.trim() === searchTerm &&
      catalog.hasNextPage &&
      !catalog.isFetching
    )
      catalog.fetchNextPage({ cancelRefetch: false })
  }
  const [sentryRef, { rootRef }] = useInfiniteScroll({
    loading: catalog.isFetching,
    hasNextPage: catalog.hasNextPage,
    disabled: catalog.isRefetchError,
    onLoadMore: loadMore
  })
  const onSubmit = ({ Type, Items }) => {
    if (disabled) return
    const items = new Map(configuredItems)
    Object.values(Items).forEach(item => items.set(item.ServiceID, item))
    saveMutation.mutate({
      Type,
      Items: [...items.values()].filter(item => item.Stars > 0)
    })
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
                  className={`flex items-center shrink-0 px-3 border font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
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
        className="flex flex-col flex-1 min-h-0 overflow-hidden bg-white border rounded-lg font-number border-separator dark:bg-dark-aside dark:border-dark-separator"
      >
        <div className="grid grid-cols-[minmax(0,1fr)_6rem] sm:grid-cols-[minmax(0,1fr)_9rem] items-center gap-3 shrink-0 px-4 py-2 text-sm font-semibold border-b bg-light border-separator sm:px-5 dark:bg-dark-light dark:border-dark-separator">
          <Input
            type="search"
            name="serviceSearch"
            aria-label="Tìm tên dịch vụ gốc"
            placeholder="Tìm dịch vụ…"
            className="h-10 !py-0 text-sm"
            value={search}
            onChange={event => setSearch(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing)
                event.preventDefault()
            }}
          />
          <span aria-hidden="true" className="text-center">
            Số sao
          </span>
        </div>
        <div
          className="relative flex flex-col flex-1 min-h-0 overflow-hidden"
          aria-busy={loading}
          aria-label="Danh sách dịch vụ gốc"
          role="region"
        >
          <LoadingComponentFull
            loading={loading}
            bgClassName="bg-white/80 dark:bg-dark-aside/80"
          />
          {loadError && !loading && (
            <div
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 p-5 text-center bg-white dark:bg-dark-aside"
              role="alert"
            >
              <p className="text-sm text-danger">
                Không thể tải danh sách dịch vụ hoặc cài đặt đổi sao.
              </p>
              <Button
                type="button"
                onClick={() => {
                  if (config.isError) config.refetch()
                  if (catalog.isLoadingError) catalog.refetch()
                }}
                className="h-10 px-4 border rounded border-separator hover:bg-light dark:border-dark-separator"
              >
                Thử lại
              </Button>
            </div>
          )}
          {!loading && !loadError && services.length > 0 && config.data && (
            <div
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain"
              ref={rootRef}
            >
              <ul className="divide-y divide-separator dark:divide-dark-separator">
                {services.map(([id, title]) => (
                  <li
                    key={id}
                    className="grid grid-cols-[minmax(0,1fr)_6rem] sm:grid-cols-[minmax(0,1fr)_9rem] items-center gap-3 px-4 sm:px-5 py-4 even:bg-gray-100/50 hover:bg-primarylight/20 dark:even:bg-dark-light/40 dark:hover:bg-dark-light transition-colors [content-visibility:auto] [contain-intrinsic-block-size:auto_44px]"
                  >
                    <span className="min-w-0 text-sm font-medium leading-6 break-words">
                      {title}
                    </span>
                    <div className="min-w-0">
                      <Controller
                        name={`Items.service${id}`}
                        defaultValue={{
                          ServiceID: id,
                          Title: title,
                          Stars: configuredItems.get(id)?.Stars ?? 0
                        }}
                        control={control}
                        render={({ field, fieldState }) => (
                          <>
                            <label
                              htmlFor={`star-exchange-Stars-${id}`}
                              className="sr-only"
                            >
                              Số sao
                              <span className="sr-only"> cho {title}</span>
                            </label>
                            <div className="relative">
                              <InputNumber
                                id={`star-exchange-Stars-${id}`}
                                disabled={disabled}
                                name={field.name}
                                onBlur={() => {
                                  if (field.value.Stars === '')
                                    field.onChange({ ...field.value, Stars: 0 })
                                  field.onBlur()
                                }}
                                getInputRef={field.ref}
                                value={field.value.Stars}
                                onValueChange={(value, sourceInfo) => {
                                  if (sourceInfo.source === 'event')
                                    field.onChange({
                                      ServiceID: id,
                                      Title: title,
                                      Stars: value.floatValue ?? ''
                                    })
                                }}
                                allowNegative={false}
                                decimalScale={0}
                                inputMode="numeric"
                                className={`h-11 pl-3 pr-9 text-right font-medium tabular-nums font-number ${
                                  fieldState.invalid ? '!border-danger' : ''
                                }`}
                                aria-invalid={fieldState.invalid}
                                aria-describedby={
                                  fieldState.error?.Stars
                                    ? `star-exchange-error-${id}`
                                    : undefined
                                }
                              />
                              <StarIcon
                                className="absolute w-4 h-4 right-3 top-3.5 text-warning pointer-events-none"
                                aria-hidden="true"
                              />
                            </div>
                            {fieldState.error?.Stars && (
                              <p
                                id={`star-exchange-error-${id}`}
                                role="alert"
                                className="mt-1 text-xs text-danger"
                              >
                                {fieldState.error?.Stars.message}
                              </p>
                            )}
                          </>
                        )}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              {catalog.hasNextPage && (
                <div
                  ref={sentryRef}
                  className="flex items-center justify-center gap-3 px-4 py-2 text-sm border-t border-separator dark:border-dark-separator"
                >
                  {catalog.isFetchingNextPage ? (
                    <span role="status">Đang tải thêm dịch vụ…</span>
                  ) : (
                    <>
                      {catalog.isRefetchError && (
                        <span role="alert" className="text-danger">
                          Không thể tải thêm dịch vụ.
                        </span>
                      )}
                      <Button
                        type="button"
                        onClick={loadMore}
                        className="px-3 rounded text-primary h-9 hover:bg-primarylight focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        {catalog.isRefetchError ? 'Thử lại' : 'Tải thêm'}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
          {!loading && !loadError && services.length === 0 && (
            <p
              role="status"
              className="p-5 text-sm text-center text-gray-600 dark:text-dark-muted"
            >
              {searchTerm
                ? 'Không tìm thấy dịch vụ gốc phù hợp.'
                : 'Không có dịch vụ gốc.'}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center px-4 py-3 border-t gap-x-4 gap-y-2 shrink-0 border-separator sm:px-5 dark:border-dark-separator">
          <div className="flex items-center max-w-full gap-3">
            <label htmlFor="star-exchange-Type" className="text-sm font-medium">
              Chương trình áp dụng
            </label>
            <div className="w-36 shrink-0 sm:w-40">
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
                      value={periods.find(
                        period => period.value === field.value
                      )}
                      onChange={option => field.onChange(option.value)}
                      isClearable={false}
                      isDisabled={disabled}
                      menuPlacement="top"
                      className="select-control"
                      classNames={{
                        valueContainer: () => '!px-2 sm:!px-3.5'
                      }}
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
          </div>

          <p className="text-sm text-gray-600 dark:text-dark-muted">
            Hết chu kỳ, số sao tích được sẽ về 0.
          </p>
          <Button
            type="submit"
            disabled={disabled}
            loading={saveMutation.isLoading}
            className="px-4 ml-auto font-semibold text-white rounded shadow-lg h-11 bg-primary hover:bg-primaryhv focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Lưu cài đặt
          </Button>
        </div>
      </form>
    </div>
  )
}
