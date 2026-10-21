import ManagementFilter from 'src/app/pages/Management/components/ManagementFilter'
import React, { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useAuth } from 'src/_ezs/core/Auth'
import Text from 'react-texty'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import {
  SelectClientGroup,
  SelectOriginalService,
  SelectProds,
  SelectStocks,
  SelectTypeGenerate
} from 'src/_ezs/partials/select'
import Select from 'react-select'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import clsx from 'clsx'
import {
  ArrowRightIcon,
  CheckIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'
import { useInfiniteQuery } from '@tanstack/react-query'
import { formatArray } from 'src/_ezs/utils/formatArray'
import MembersAPI from 'src/_ezs/api/members.api'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { ImageLazy } from 'src/_ezs/partials/images'
import { formatString } from 'src/_ezs/utils/formatString'
import { toAbsolutePath } from 'src/_ezs/utils/assetPath'
import moment from 'moment'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLocation } from 'react-router-dom'

const DateOptions = [
  {
    label: 'Hôm nay',
    value: 'today'
  },
  {
    label: 'Hôm qua',
    value: 'yesterday'
  },
  {
    label: 'Tuần này',
    value: 'this_week'
  },
  {
    label: 'Tháng này',
    value: 'this_month'
  },
  {
    label: 'Năm nay',
    value: 'this_year'
  },
  {
    label: 'Tùy chọn ngày',
    value: 'custom'
  }
]

const NotVisitedOptions = [
  {
    label: '7 ngày chưa quay lại',
    value: 7
  },
  {
    label: '14 ngày chưa quay lại',
    value: 14
  },
  {
    label: '30 ngày chưa quay lại',
    value: 30
  },
  {
    label: '60 ngày chưa quay lại',
    value: 60
  },
  {
    label: '90 ngày chưa quay lại',
    value: 90
  },
  {
    label: '180 ngày chưa quay lại',
    value: 180
  },
  {
    label: 'Trên 1 năm chưa quay lại',
    value: 365
  },
  {
    label: 'Tự nhập',
    value: 'custom'
  }
]

let TypeAdvancedOptions = [
  {
    label: 'Theo sản phẩm, dịch vụ đã mua',
    value: 1
  },
  {
    label: 'Theo Dịch vụ sử dụng',
    value: 2
  },
  {
    label: 'Theo chi tiêu',
    value: 3
  },
  {
    label: 'Theo công nợ',
    value: 4
  },
  {
    label: 'Lâu không đến',
    value: 5
  }
]

let MatchTypeOptions = [
  {
    label: 'Đã mua một trong các mục đã chọn',
    value: '0'
  },
  {
    label: 'Đã mua tất cả mục đã chọn',
    value: '1'
  }
]

function getShortName(name = '') {
  const words = String(name || '')
    .replace(/\([^)]*\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (!words.length) return ''

  const first = words[0].charAt(0)
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : ''

  return `${first}${last}`.toUpperCase()
}

function ClientsHome(props) {
  let { CrStocks } = useAuth()
  const location = useLocation()

  const { pos_mng } = useRoles(['pos_mng'])

  const defaultFilters = useMemo(
    () => ({
      Pi: 1,
      Ps: 20,

      Key: '',
      CreateDate: '', // "31/12/20202,31/12/2026"
      StockIDs: CrStocks?.ID, //"1,2,3"
      GroupIDs: '', //1,2,3
      BirthDate: '', // string:  truyền 1 ngày 01 hoặc truyền ngày/tháng 12/03 hoặc đầy đủ 12/03/2026

      ServiceRootIDs: '', //sử dụng dv gốc id,id
      ServiceRootIDsCondt: '', //0,1  0: chỉ dùng 1 trong dv gốc ServiceRootIDs, 1: bao gồm mua tất cả ServiceRootIDs
      ServiceProdIDs: '', //sử dụng dv thẻ id,id
      ServiceProdIDsCondt: '', //0,1  0: chỉ dùng  1 trong thẻ ServiceProdIDs, 1: bao gồm mua tất cả ServiceProdIDs
      //"ServiceInDays": "a", //sử dụng dv số ngày

      OrderProdIDs: '', //mua spdv id,id
      OrderProdIDsCondt: '', //0,1        0: chỉ cần mua  1 trong OrderProdIDs, 1: bao gồm mua tất cả OrderProdIDs
      OrderAmounts: '', //số tiền từ a đến b
      OrderAmountsCondt: '', //0,1         0: số tiền đã chi tiêu, 1: số tiền còn nợ
      OrderAmountsPayableFrom: '',
      OrderAmountsPayableTo: '',

      LongDay: '', // số ngày lâu ko đến làm dịch vụ, mua hàng
      Laukoden_type: '',

      TypeAdvanced: ''
    }),
    [CrStocks?.ID]
  )

  const defaultFormValues = useMemo(
    () => ({
      Key: '',
      CreateDate: '', // "31/12/20202,31/12/2026"
      CreateDateFrom: '',
      CreateDateTo: '',
      StockIDs: CrStocks ? [CrStocks] : [], //"1,2,3"
      GroupIDs: '', //1,2,3
      BirthDate: '', // string:  truyền 1 ngày 01 hoặc truyền ngày/tháng 12/03 hoặc đầy đủ 12/03/2026
      BirthDateDD: '',
      BirthDateMM: '',
      BirthDateYYYY: '',

      ServiceRootIDs: '', //sử dụng dv gốc id,id
      ServiceRootIDsCondt: '', //0,1  0: chỉ dùng 1 trong dv gốc ServiceRootIDs, 1: bao gồm mua tất cả ServiceRootIDs
      ServiceProdIDs: '', //sử dụng dv thẻ id,id
      ServiceProdIDsCondt: '', //0,1  0: chỉ dùng  1 trong thẻ ServiceProdIDs, 1: bao gồm mua tất cả ServiceProdIDs
      //"ServiceInDays": "a", //sử dụng dv số ngày

      OrderProdIDs: '', //mua spdv id,id
      OrderProdIDsCondt: '', //0,1        0: chỉ cần mua  1 trong OrderProdIDs, 1: bao gồm mua tất cả OrderProdIDs
      OrderAmounts: '', //số tiền từ a đến b
      OrderAmountsCondt: '', //0,1         0: số tiền đã chi tiêu, 1: số tiền còn nợ
      OrderAmountsFrom: '',
      OrderAmountsTo: '',
      OrderAmountsPayableFrom: '',
      OrderAmountsPayableTo: '',

      LongDay: '', // số ngày lâu ko đến làm dịch vụ, mua hàng
      LongDayCustom: '',
      Laukoden_type: '',

      TypeAdvanced: ''
    }),
    [CrStocks]
  )

  let [filters, setFilters] = useState(defaultFilters)

  const { control, handleSubmit, setValue, watch, reset } = useForm({
    defaultValues: defaultFormValues
  })

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search)
    const typeAdvanced = Number(searchParams.get('TypeAdvanced')) || ''
    const orderAmountsPayableFrom =
      searchParams.get('OrderAmountsPayableFrom') || ''
    const orderAmountsPayableTo =
      searchParams.get('OrderAmountsPayableTo') || ''

    const nextFormValues = {
      ...defaultFormValues,
      TypeAdvanced: typeAdvanced,
      OrderAmountsPayableFrom: orderAmountsPayableFrom,
      OrderAmountsPayableTo: orderAmountsPayableTo
    }

    const nextFilters = {
      ...defaultFilters,
      timeStamp: new Date().getTime(),
      TypeAdvanced: typeAdvanced,
      OrderAmountsPayableFrom: orderAmountsPayableFrom,
      OrderAmountsPayableTo: orderAmountsPayableTo
    }

    if (typeAdvanced === 4) {
      nextFilters.OrderAmountsCondt = '1'
      nextFilters.OrderAmounts = [
        orderAmountsPayableFrom,
        orderAmountsPayableTo
      ]
        .filter(x => x !== '')
        .toString()
    }

    reset(nextFormValues)
    setFilters(nextFilters)
  }, [defaultFilters, defaultFormValues, location.search, reset])

  const { data, isLoading, isFetching, fetchNextPage } = useInfiniteQuery({
    queryKey: ['ListManageClients', { filters }],
    queryFn: async ({ pageParam = 1 }) => {
      let rs = await MembersAPI.getClientsManage({
        ...filters,
        Pi: pageParam
      })
      return rs?.data
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.Pi === lastPage.pCount ? undefined : lastPage.Pi + 1
  })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'Lst')

  const columns = useMemo(
    () => [
      // {
      //   key: 'TypeText',
      //   title: 'Avatar',
      //   dataKey: 'TypeText',
      //   cellRenderer: ({ rowData }) => (
      //     <div className="flex w-full">
      //       <div className="overflow-hidden">
      //         {rowData?.Photo ? (
      //           <ImageLazy
      //             wrapperClassName="object-cover w-14 h-14 !block rounded-full"
      //             className="object-cover border rounded-full w-14 h-14 border-separator"
      //             effect="blur"
      //             src={toAbsolutePath(rowData?.Photo)}
      //             alt={rowData?.FullName}
      //           />
      //         ) : (
      //           <div className="flex items-center justify-center text-sm font-semibold rounded-full w-14 h-14 bg-primarylight text-primary">
      //             {getShortName(rowData?.FullName)}
      //           </div>
      //         )}
      //       </div>
      //     </div>
      //   ),
      //   width: 90,
      //   sortable: false
      //   //align: 'center',
      // },

      {
        key: 'Title',
        title: 'Khách hàng',
        dataKey: 'Title',
        width: 300,
        sortable: false,
        className: '!font-number',
        flexGrow: 1,
        cellRenderer: ({ rowData }) => (
          <div className="flex items-center gap-3">
            <div className="flex w-12">
              <div className="overflow-hidden">
                {rowData?.Photo ? (
                  <ImageLazy
                    wrapperClassName="object-cover w-12 h-12 !block rounded-full"
                    className="object-cover w-12 h-12 border rounded-full border-separator"
                    effect="blur"
                    src={toAbsolutePath(rowData?.Photo)}
                    alt={rowData?.FullName}
                  />
                ) : (
                  <div className="flex items-center justify-center w-12 h-12 text-sm font-semibold rounded-full bg-primarylight text-primary">
                    {getShortName(rowData?.FullName)}
                  </div>
                )}
              </div>
            </div>
            <div className="flex-1">
              <div className="mb-1 font-semibold font-number">
                <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                  {rowData.FullName}
                </Text>
              </div>
              <div className="flex gap-1.5 text-[13px]">
                <div className="inline-flex items-center gap-2 px-2 rounded text-primary bg-primarylight">
                  #{rowData?.ID}
                  <div className="w-1 h-1 rounded-full bg-primary"></div>
                  {rowData?.MobilePhone}
                </div>
                {/* {rowData.OnStocks === '' && (
                <div className="inline-flex items-center gap-2 px-2 rounded text-danger bg-dangerlight">
                  Ngừng kinh doanh
                </div>
              )} */}
              </div>
            </div>
          </div>
        )
      },
      // {
      //   key: 'TypeName',
      //   title: 'Địa chỉ',
      //   dataKey: 'TypeName',
      //   cellRenderer: ({ rowData }) => {
      //     return (
      //       <div>
      //         {rowData?.HomeAddress && (
      //           <div className="italic text-gray-600">
      //             {rowData?.HomeAddress}
      //           </div>
      //         )}
      //       </div>
      //     )
      //   },
      //   width: 250,
      //   className: '!font-number',
      //   sortable: false
      // },
      {
        key: 'ByStockJSON',
        title: 'Nhóm & Cơ sở',
        dataKey: 'ByStockJSON',
        cellRenderer: ({ rowData }) => {
          let ByStockJSON = rowData?.ByStockJSON
            ? JSON.parse(rowData?.ByStockJSON)
            : null

          let GroupJSON = rowData?.GroupJSON
            ? JSON.parse(rowData?.GroupJSON)
            : null
          if (GroupJSON) {
            GroupJSON = GroupJSON.filter(x => x.Title)
          }

          return (
            <div>
              {GroupJSON && GroupJSON.length > 0 && (
                <div className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-[#f1f5f9] text-[#334155] border border-[#e2e8f0] mb-1">
                  {GroupJSON?.map(x => x.Title).join(', ')}
                </div>
              )}

              <div>{ByStockJSON?.Title}</div>
            </div>
          )
        },
        width: 220,
        className: '!font-number font-medium',
        sortable: false
      },
      {
        key: 'no',
        title: 'Nợ',
        dataKey: 'no',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold text-danger">
              {formatString.formatVND(rowData?.Present?.no)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'da_chi_tieu',
        title: 'Đã chi tiêu',
        dataKey: 'da_chi_tieu',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold text-success">
              {formatString.formatVND(rowData?.Present?.da_chi_tieu)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'nap_vi',
        title: 'Ví',
        dataKey: 'nap_vi',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.Present?.nap_vi)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'the_tien_kha_dung',
        title: 'Thẻ tiền',
        dataKey: 'the_tien_kha_dung',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.Present?.the_tien_kha_dung)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'points',
        title: 'Tích điểm',
        dataKey: 'points',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.Present?.points)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: '#',
        title: '',
        dataKey: '#',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <div
              onClick={() => {
                const searchParams = new URLSearchParams(location.search)
                const typeAdvanced =
                  Number(searchParams.get('TypeAdvanced')) || ''
                if (typeAdvanced === 4) {
                  window.top.location.href = `/admin/?mdl=store&act=sell#mp:${rowData?.ID}:event:debts`
                } else {
                  window.top.location.href = `/admin/?mdl=store&act=sell#mp:${rowData?.ID}`
                }
              }}
              className="flex items-center justify-center transition rounded-lg cursor-pointer border-[#d3d3d3] border px-2.5 h-10 text-[14px] font-medium hover:bg-[#f5f5f5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
            >
              <ArrowRightIcon className="w-5" />
            </div>
          </div>
        ),
        headerClassName: 'justify-center',
        width: 90,
        sortable: false,
        frozen: 'right'
      }
    ],
    [location.search]
  )

  let { TypeAdvanced, CreateDate, BirthDate, LongDay } = watch()

  const onSubmit = values => {
    let newValues = {
      Pi: 1,
      Ps: filters.Ps,
      timeStamp: new Date().getTime()
    }

    newValues['Key'] = values.Key || ''

    if (values.StockIDs && values.StockIDs.length > 0) {
      newValues['StockIDs'] = values.StockIDs
        ? values.StockIDs.map(x => x.value).toString()
        : ''
    } else {
      newValues['StockIDs'] = pos_mng.StockRoles.map(x => x.ID).toString()
    }

    newValues['CreateDate'] = [
      values.CreateDateFrom
        ? moment(values.CreateDateFrom).format('DD/MM/YYYY')
        : null,
      values.CreateDateTo
        ? moment(values.CreateDateTo).format('DD/MM/YYYY')
        : null
    ]
      .filter(x => x)
      .toString()
    newValues['GroupIDs'] = values?.GroupIDs
      ? values?.GroupIDs.map(x => x.value).toString()
      : ''
    if (values?.BirthDate?.value === 'custom') {
      if (values?.BirthDateDD) {
        newValues['BirthDate'] = values?.BirthDateDD
      }
      if (values?.BirthDateDD && values?.BirthDateMM) {
        newValues['BirthDate'] = `${values?.BirthDateDD}/${values?.BirthDateMM}`
      }
      if (values?.BirthDateDD && values?.BirthDateMM && values?.BirthDateYYYY) {
        newValues[
          'BirthDate'
        ] = `${values?.BirthDateDD}/${values?.BirthDateMM}/${values?.BirthDateYYYY}`
      }
      if (
        !values?.BirthDateDD &&
        values?.BirthDateMM &&
        values?.BirthDateYYYY
      ) {
        newValues[
          'BirthDate'
        ] = `${values?.BirthDateMM}/${values?.BirthDateYYYY}`
      }
    } else {
      newValues['BirthDate'] = values?.BirthDate?.value
    }

    newValues['OrderProdIDs'] = values?.OrderProdIDs
      ? values?.OrderProdIDs.map(x => x.value).toString()
      : ''
    newValues['OrderProdIDsCondt'] = values?.OrderProdIDsCondt?.value || ''

    newValues['ServiceProdIDsCondt'] = values?.ServiceProdIDsCondt?.value || ''
    newValues['ServiceProdIDs'] = values?.ServiceProdIDs
      ? values?.ServiceProdIDs.map(x => x.value).toString()
      : ''
    newValues['ServiceRootIDsCondt'] = values?.ServiceRootIDsCondt?.value || ''
    newValues['ServiceRootIDs'] = values?.ServiceRootIDs
      ? values?.ServiceRootIDs.map(x => x.value).toString()
      : ''

    newValues['OrderAmountsCondt'] = ''
    newValues['OrderAmounts'] = ''
    if (values.TypeAdvanced === 3) {
      newValues['OrderAmountsCondt'] = '0'
      newValues['OrderAmounts'] = [
        values.OrderAmountsFrom,
        values.OrderAmountsTo
      ]
        .filter(x => x !== '')
        .toString()
    }
    if (values.TypeAdvanced === 4) {
      newValues['OrderAmountsCondt'] = '1'
      newValues['OrderAmounts'] = [
        values.OrderAmountsPayableFrom,
        values.OrderAmountsPayableTo
      ]
        .filter(x => x !== '')
        .toString()
    }

    newValues['LongDay'] =
      values?.LongDay?.value === 'custom'
        ? Number(values.LongDayCustom) || ''
        : values?.LongDay?.value || ''
    newValues['Laukoden_type'] = values?.Laukoden_type?.value ?? ''

    setFilters(newValues)
  }

  return (
    <div className="flex flex-col flex-1 min-w-0 min-h-0 gap-4 overflow-y-auto lg:flex-row lg:gap-5 lg:overflow-hidden">
      <ManagementFilter
        onSubmit={handleSubmit(onSubmit)}
        total={data?.pages?.[0]?.Total}
      >
        <div className="p-4 lg:p-5 lg:overflow-auto lg:grow">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 [&>*]:min-w-0">
            <div>
              <div className="mb-px text-sm">Từ khóa tìm kiếm</div>
              <div>
                <Controller
                  name="Key"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <div className="relative">
                      <div className="absolute top-0 left-0 z-10 flex items-center justify-center h-full pointer-events-none w-11 text-muted">
                        <MagnifyingGlassIcon className="w-5" />
                      </div>
                      <Input
                        className="pl-11"
                        placeholder="Nhập tên hoặc số điện thoại"
                        autoComplete="off"
                        type="text"
                        {...field}
                      />
                    </div>
                  )}
                />
              </div>
            </div>
            <div>
              <div className="mb-px text-sm">Cơ sở / Chi nhánh</div>
              <Controller
                name={`StockIDs`}
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <SelectStocks
                    isMulti
                    isClearable={false}
                    StockRoles={
                      pos_mng?.StockRoles
                        ? pos_mng?.StockRoles.map(x => ({
                            ...x,
                            label: x.Title,
                            value: x.ID
                          }))
                        : []
                    }
                    value={field.value}
                    onChange={val => field.onChange(val)}
                    className="select-control"
                    menuPosition="fixed"
                    styles={{
                      menuPortal: base => ({
                        ...base,
                        zIndex: 9999
                      })
                    }}
                    menuPortalTarget={document.body}
                  />
                )}
              />
            </div>
            <div>
              <div className="mb-px text-sm">Nhóm thành viên</div>
              <Controller
                name={`GroupIDs`}
                control={control}
                render={({ field, fieldState }) => (
                  <SelectClientGroup
                    isMulti
                    placeholder="Chọn nhóm thành viên"
                    className="select-control"
                    menuPosition="fixed"
                    styles={{
                      menuPortal: base => ({
                        ...base,
                        zIndex: 9999
                      })
                    }}
                    menuPortalTarget={document.body}
                    isClearable
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
            <div>
              <div>
                <div className="mb-px text-sm">Sinh nhật</div>
                <Controller
                  name="BirthDate"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <SelectTypeGenerate
                      appendOption={[
                        { label: 'Tự nhập Ngày/Tháng/Năm', value: 'custom' }
                      ]}
                      label="Tháng"
                      Total={12}
                      placeholder="Chọn tháng sinh nhật"
                      isClearable
                      value={field.value}
                      onChange={val => {
                        setValue('BirthDateDD', '')
                        setValue('BirthDateMM', '')
                        setValue('BirthDateYYYY', '')
                        field.onChange(val)
                      }}
                      className="select-control"
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={{
                        menuPortal: base => ({
                          ...base,
                          zIndex: 9999
                        })
                      }}
                    />
                  )}
                />
              </div>
              {BirthDate?.value === 'custom' && (
                <div className="grid grid-cols-3 gap-3 mt-3 [&>*]:min-w-0">
                  <div>
                    <div>
                      <Controller
                        name="BirthDateDD"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Input
                            placeholder="DD"
                            autoComplete="off"
                            type="text"
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div>
                    <div>
                      <Controller
                        name="BirthDateMM"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Input
                            placeholder="MM"
                            autoComplete="off"
                            type="text"
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div>
                    <div>
                      <Controller
                        name="BirthDateYYYY"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Input
                            placeholder="YYYY"
                            autoComplete="off"
                            type="text"
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div>
              <div>
                <div className="mb-1 text-sm">Ngày tạo</div>
                <Controller
                  name="CreateDate"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <Select
                      options={DateOptions}
                      classNamePrefix="select"
                      placeholder="Chọn ngày"
                      isClearable
                      value={field.value}
                      onChange={val => {
                        if (val?.value === 'custom') {
                          setValue('CreateDateFrom', '')
                          setValue('CreateDateTo', '')
                        } else if (val?.value === 'today') {
                          setValue('CreateDateFrom', moment().toDate())
                          setValue('CreateDateTo', moment().toDate())
                        } else if (val?.value === 'yesterday') {
                          setValue(
                            'CreateDateFrom',
                            moment().subtract(1, 'days').toDate()
                          )
                          setValue(
                            'CreateDateTo',
                            moment().subtract(1, 'days').toDate()
                          )
                        } else if (val?.value === 'this_week') {
                          setValue(
                            'CreateDateFrom',
                            moment().startOf('isoWeek').toDate()
                          )

                          setValue(
                            'CreateDateTo',
                            moment().endOf('isoWeek').toDate()
                          )
                        } else if (val?.value === 'this_month') {
                          setValue(
                            'CreateDateFrom',
                            moment().startOf('month').toDate()
                          )

                          setValue(
                            'CreateDateTo',
                            moment().endOf('month').toDate()
                          )
                        } else if (val?.value === 'this_year') {
                          setValue(
                            'CreateDateFrom',
                            moment().startOf('year').toDate()
                          )

                          setValue(
                            'CreateDateTo',
                            moment().endOf('year').toDate()
                          )
                        } else {
                          setValue('CreateDateFrom', '')
                          setValue('CreateDateTo', '')
                        }

                        field.onChange(val)
                      }}
                      className="select-control"
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={{
                        menuPortal: base => ({
                          ...base,
                          zIndex: 9999
                        })
                      }}
                    />
                  )}
                />
              </div>
              {CreateDate?.value === 'custom' && (
                <div className="grid grid-cols-1 gap-3 mt-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 [&>*]:min-w-0">
                  <Controller
                    name="CreateDateFrom"
                    control={control}
                    render={({ field: { ref, ...field }, fieldState }) => (
                      <InputDatePicker
                        placeholderText="Từ ngày"
                        autoComplete="off"
                        onChange={field.onChange}
                        selected={field.value ? new Date(field.value) : null}
                        {...field}
                        dateFormat="dd/MM/yyyy"
                      />
                    )}
                  />
                  <Controller
                    name="CreateDateTo"
                    control={control}
                    render={({ field: { ref, ...field }, fieldState }) => (
                      <InputDatePicker
                        placeholderText="Đến ngày"
                        autoComplete="off"
                        onChange={field.onChange}
                        selected={field.value ? new Date(field.value) : null}
                        {...field}
                        dateFormat="dd/MM/yyyy"
                      />
                    )}
                  />
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-3 mt-5">
            <Controller
              name="TypeAdvanced"
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <>
                  {TypeAdvancedOptions.map((item, index) => (
                    <div
                      className="border border-[oklch(92%_0.004_286.32)] rounded overflow-hidden shadow-[0_1px_2px_0_color-mix(in_oklab,rgba(0,0,0,0.05)_100%,transparent)]"
                      key={index}
                    >
                      <div
                        className={clsx(
                          'flex items-center gap-2.5 px-4 py-3.5 cursor-pointer hover:bg-[oklch(96.7%_0.003_264.542)] transition-all group',
                          field.value === item.value &&
                            '!bg-[oklch(96.7%_0.003_264.542)]'
                        )}
                        onClick={() => {
                          for (let key of [
                            'OrderProdIDs',
                            'OrderProdIDsCondt',
                            'ServiceRootIDs',
                            'ServiceRootIDsCondt',
                            'ServiceProdIDs',
                            'ServiceProdIDsCondt',
                            'OrderAmountsFrom',
                            'OrderAmountsTo',
                            'OrderAmountsPayableFrom',
                            'OrderAmountsPayableTo',
                            'LongDay',
                            'LongDayCustom',
                            'Laukoden_type'
                          ]) {
                            setValue(key, '')
                          }

                          field.onChange(
                            item?.value === field.value ? '' : item?.value
                          )
                        }}
                      >
                        <div
                          className={clsx(
                            'w-[22px] h-[22px] shrink-0 rounded group-hover:bg-white relative',
                            field.value === item.value
                              ? '!bg-primary'
                              : 'bg-gray-200'
                          )}
                        >
                          <CheckIcon
                            className={clsx(
                              'absolute w-5 text-white top-px left-px',
                              field.value === item.value
                                ? 'opacity-100'
                                : 'opacity-0'
                            )}
                          />
                        </div>
                        <div className="text-sm font-medium">{item.label}</div>
                      </div>
                      {TypeAdvanced === index + 1 && (
                        <div className="flex flex-col gap-4 p-4">
                          {TypeAdvanced === 1 && (
                            <>
                              <div>
                                <div className="text-sm">
                                  Sản phẩm, dịch vụ, ...
                                </div>
                                <div className="mt-1">
                                  <Controller
                                    name="OrderProdIDs"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectProds
                                        isMulti
                                        isClearable
                                        placeholder="Chọn sản phẩm, dịch vụ ..."
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(val)
                                        }}
                                        className={clsx(
                                          'select-control',
                                          fieldState?.invalid &&
                                            'select-control-error'
                                        )}
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                        Params={
                                          {
                                            //StockID: StockIDs
                                          }
                                        }
                                        menuPortalTarget={document.body}
                                        errorMessageForce={fieldState?.invalid}
                                        errorMessage={
                                          fieldState?.error?.message
                                        }
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                              <div>
                                <div className="text-sm">Điều kiện mua</div>
                                <div className="mt-1">
                                  <Controller
                                    name="OrderProdIDsCondt"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Select
                                        isClearable={false}
                                        options={MatchTypeOptions}
                                        classNamePrefix="select"
                                        placeholder="Chọn thời gian"
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(val)
                                        }}
                                        className="select-control"
                                        menuPortalTarget={document.body}
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                            </>
                          )}

                          {TypeAdvanced === 2 && (
                            <>
                              <div>
                                <div className="text-sm">Dịch vụ gốc</div>
                                <div className="mt-1">
                                  <Controller
                                    name="ServiceRootIDs"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectOriginalService
                                        isMulti
                                        className={clsx(
                                          'select-control',
                                          fieldState.invalid &&
                                            'select-control-error'
                                        )}
                                        isClearable
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(val)
                                        }}
                                        placeholder="Nhập tên mặt hàng"
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                              <div>
                                <div className="text-sm">
                                  Điều kiện mua dịch vụ
                                </div>
                                <div className="mt-1">
                                  <Controller
                                    name="ServiceRootIDsCondt"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Select
                                        isClearable={false}
                                        options={MatchTypeOptions}
                                        classNamePrefix="select"
                                        placeholder="Chọn điều kiện"
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(val)
                                        }}
                                        className="select-control"
                                        menuPortalTarget={document.body}
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                              <div>
                                <div className="text-sm">Thẻ dịch vụ</div>
                                <div className="mt-1">
                                  <Controller
                                    name="ServiceProdIDs"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectProds
                                        isMulti
                                        isClearable
                                        placeholder="Chọn thẻ dịch vụ"
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(val)
                                        }}
                                        className={clsx(
                                          'select-control',
                                          fieldState?.invalid &&
                                            'select-control-error'
                                        )}
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                        Params={{
                                          cates: '795'
                                          //StockID: StockIDs
                                        }}
                                        menuPortalTarget={document.body}
                                        errorMessageForce={fieldState?.invalid}
                                        errorMessage={
                                          fieldState?.error?.message
                                        }
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                              <div>
                                <div className="text-sm">
                                  Điều kiện mua thẻ dịch vụ
                                </div>
                                <div className="mt-1">
                                  <Controller
                                    name="ServiceProdIDsCondt"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Select
                                        isClearable={false}
                                        options={MatchTypeOptions}
                                        classNamePrefix="select"
                                        placeholder="Chọn điều kiện"
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(val)
                                        }}
                                        className="select-control"
                                        menuPortalTarget={document.body}
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                            </>
                          )}

                          {TypeAdvanced === 3 && (
                            <>
                              <div>
                                <div className="text-sm">
                                  Khoảng giá trị chi tiêu
                                </div>
                                <div className="grid grid-cols-1 gap-3 mt-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 [&>*]:min-w-0">
                                  <Controller
                                    name="OrderAmountsFrom"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Số tiền từ"
                                        onValueChange={val => {
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? ''
                                              : val.floatValue
                                          )
                                        }}
                                      />
                                    )}
                                  />
                                  <Controller
                                    name="OrderAmountsTo"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Số tiền đến"
                                        onValueChange={val => {
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? ''
                                              : val.floatValue
                                          )
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                            </>
                          )}

                          {TypeAdvanced === 4 && (
                            <>
                              <div>
                                <div className="text-sm">
                                  Khoảng giá trị công nợ
                                </div>
                                <div className="grid grid-cols-1 gap-3 mt-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 [&>*]:min-w-0">
                                  <Controller
                                    name="OrderAmountsPayableFrom"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Số tiền từ"
                                        onValueChange={val => {
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? ''
                                              : val.floatValue
                                          )
                                        }}
                                      />
                                    )}
                                  />
                                  <Controller
                                    name="OrderAmountsPayableTo"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Số tiền đến"
                                        onValueChange={val => {
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? ''
                                              : val.floatValue
                                          )
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                            </>
                          )}

                          {TypeAdvanced === 5 && (
                            <>
                              <div>
                                <Controller
                                  name="LongDay"
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <Select
                                      options={NotVisitedOptions}
                                      classNamePrefix="select"
                                      placeholder="Chọn thời gian"
                                      isClearable
                                      value={field.value}
                                      onChange={val => {
                                        field.onChange(val)
                                      }}
                                      className="select-control"
                                      menuPortalTarget={document.body}
                                      menuPosition="fixed"
                                      styles={{
                                        menuPortal: base => ({
                                          ...base,
                                          zIndex: 9999
                                        })
                                      }}
                                    />
                                  )}
                                />
                              </div>
                              {LongDay?.value === 'custom' && (
                                <div>
                                  <label
                                    htmlFor="LongDayCustom"
                                    className="text-sm"
                                  >
                                    Số ngày chưa quay lại
                                  </label>
                                  <div className="mt-1">
                                    <Controller
                                      name="LongDayCustom"
                                      control={control}
                                      render={({
                                        field: { ref, ...field }
                                      }) => (
                                        <InputNumber
                                          id="LongDayCustom"
                                          name={field.name}
                                          value={field.value}
                                          onBlur={field.onBlur}
                                          onValueChange={({ floatValue }) =>
                                            field.onChange(floatValue ?? '')
                                          }
                                          decimalScale={0}
                                          allowNegative={false}
                                          isAllowed={({ floatValue }) =>
                                            floatValue === undefined ||
                                            floatValue >= 1
                                          }
                                          inputMode="numeric"
                                          required
                                          placeholder="Nhập số ngày"
                                        />
                                      )}
                                    />
                                  </div>
                                </div>
                              )}
                              <div>
                                <label
                                  htmlFor="Laukoden_type"
                                  className="text-sm"
                                >
                                  Loại
                                </label>
                                <div className="mt-1">
                                  <Controller
                                    name="Laukoden_type"
                                    control={control}
                                    render={({ field: { ref, ...field } }) => (
                                      <Select
                                        inputId="Laukoden_type"
                                        options={[
                                          { label: 'Mua hàng', value: 0 },
                                          { label: 'Làm dịch vụ', value: 1 }
                                        ]}
                                        classNamePrefix="select"
                                        placeholder="Chọn loại"
                                        isClearable
                                        value={field.value}
                                        onChange={field.onChange}
                                        className="select-control"
                                        menuPortalTarget={document.body}
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                              {/* <div className="grid grid-cols-2 gap-3">
                                <Controller
                                  name="CreateDate"
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputDatePicker
                                      placeholderText="Từ ngày"
                                      autoComplete="off"
                                      onChange={field.onChange}
                                      selected={
                                        field.value
                                          ? new Date(field.value)
                                          : null
                                      }
                                      {...field}
                                      dateFormat="dd/MM/yyyy"
                                    />
                                  )}
                                />
                                <Controller
                                  name="CreateDate"
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputDatePicker
                                      placeholderText="Đến ngày"
                                      autoComplete="off"
                                      onChange={field.onChange}
                                      selected={
                                        field.value
                                          ? new Date(field.value)
                                          : null
                                      }
                                      {...field}
                                      dateFormat="dd/MM/yyyy"
                                    />
                                  )}
                                />
                              </div> */}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </>
              )}
            />
          </div>
        </div>
        <div className="px-4 lg:px-5 border-t border-[#e2e8f0] pt-4">
          <button
            disabled={isFetching}
            type="submit"
            className="relative flex items-center justify-center w-full gap-2 px-4 font-medium text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-50"
          >
            {isFetching ? (
              <div role="status">
                <svg
                  aria-hidden="true"
                  className="w-5 text-gray-300 animate-spin fill-white"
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
            ) : (
              <MagnifyingGlassIcon className="w-5" />
            )}
            Tìm kiếm ngay
          </button>
        </div>
      </ManagementFilter>
      <ReactBaseTable
        wrapClassName="flex-1 min-w-0 min-h-[320px] shrink-0 lg:min-h-0 lg:shrink border border-[#e2e8f0] rounded-lg shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] overflow-hidden"
        rowKey="ID"
        columns={columns}
        data={Lists || []}
        rowHeight={85}
        emptyRenderer={() =>
          !isLoading && (
            <div className="flex items-center justify-center h-full">
              Không có dữ liệu
            </div>
          )
        }
        loading={isLoading}
        onEndReachedThreshold={1}
        onEndReached={fetchNextPage}
      />
    </div>
  )
}

export default ClientsHome
