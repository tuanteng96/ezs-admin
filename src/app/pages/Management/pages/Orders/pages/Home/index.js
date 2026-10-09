import React, { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useAuth } from 'src/_ezs/core/Auth'
import Text from 'react-texty'
import { Input } from 'src/_ezs/partials/forms'
import {
  SelectProds,
  SelectStocks,
  SelectTagOrder
} from 'src/_ezs/partials/select'
import Select from 'react-select'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import clsx from 'clsx'
import {
  ArrowRightIcon,
  ExclamationCircleIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'
import { FunnelIcon } from '@heroicons/react/24/solid'
import { useInfiniteQuery } from '@tanstack/react-query'
import { formatArray } from 'src/_ezs/utils/formatArray'
import MembersAPI from 'src/_ezs/api/members.api'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatString } from 'src/_ezs/utils/formatString'
import moment from 'moment'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { SelectMembers } from 'src/_ezs/partials/select/SelectMembers'
import { toast } from 'react-toastify'
import Tooltip from 'rc-tooltip'

const StatusOptions = [
  {
    label: 'Hoàn thành',
    value: '1'
  },
  {
    label: 'Trả hàng',
    value: '2'
  },
  {
    label: 'Huỷ đơn',
    value: '3'
  }
]

const TypeClientOptions = [
  {
    label: 'Khách mới',
    value: '1'
  },
  {
    label: 'Khách cũ',
    value: '0'
  }
]

const PriceTypeOptions = [
  {
    label: 'Đơn nguyên giá',
    value: '0'
  },
  {
    label: 'Đơn giảm giá',
    value: '1'
  }
]

const VoucherTypeOptions = [
  {
    label: 'Không',
    value: '0'
  },
  {
    label: 'Có',
    value: '1'
  }
]

const RemainOptions = [
  {
    label: 'Hết nợ',
    value: '0'
  },
  {
    label: 'Còn nợ',
    value: '1'
  }
]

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

function OrdersHome(props) {
  let { CrStocks } = useAuth()

  const { pos_mng } = useRoles(['pos_mng'])

  let [filters, setFilters] = useState({
    Pi: 1,
    Ps: 20,

    Key: '',
    Status: '1,2',
    CreateDate: '', // "31/12/20202,31/12/2026"
    StockIDs: CrStocks?.ID, //"1,2,3"
    SenderType: '',
    Remain: '',
    PriceType: '',
    ProdIDs: '',
    Tags: '',
    Vouchers: '',
    VoucherType: ''
  })

  const { control, handleSubmit, setValue, watch } = useForm({
    defaultValues: {
      Key: '',
      Status: '1,2',
      CreateDate: '', // "31/12/20202,31/12/2026"
      CreateDateFrom: '',
      CreateDateTo: '',
      StockIDs: [CrStocks], //"1,2,3"
      SenderType: '',
      Remain: '',
      PriceType: '',
      ProdIDs: '',
      Tags: '',
      Vouchers: '',
      VoucherType: ''
    }
  })

  const { data, isLoading, isFetching, fetchNextPage } = useInfiniteQuery({
    queryKey: ['ListManageOrders', { filters }],
    queryFn: async ({ pageParam = 1 }) => {
      let rs = await MembersAPI.getOrdersManage({
        ...filters,
        Pi: pageParam
      })

      return !rs?.data?.error
        ? rs?.data
        : {
            error: rs?.data?.error,
            Lst: [],
            Pi: 1,
            Ps: 20,
            Total: 0,
            pCount: 0
          }
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.Pi === lastPage.pCount ? undefined : lastPage.Pi + 1,
    onSuccess: rs => {
      if (rs?.pages?.[0]?.error) {
        toast.error(rs?.pages?.[0]?.error)
      }
    }
  })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'Lst')

  const columns = useMemo(
    () => [
      // {
      //   key: 'ID',
      //   title: 'ID đơn hàng',
      //   dataKey: 'ID',
      //   width: 120,
      //   sortable: false,
      //   className: '!font-number'
      //   //align: 'center',
      // },
      {
        key: 'CreateDate',
        title: 'Ngày tạo',
        dataKey: 'CreateDate',
        width: 150,
        sortable: false,
        className: '!font-number',
        flexGrow: 1,
        cellRenderer: ({ rowData }) => (
          <div className="w-full">
            <div className="inline-flex items-center gap-2 px-2 rounded text-primary bg-primarylight text-[13px] mb-px">
              #{rowData?.ID}
            </div>
            <div>{moment(rowData?.CreateDate).format('DD/MM/YYYY')}</div>
            <div className="italic">
              <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                {rowData?.Stock?.Title}
              </Text>
            </div>
          </div>
        )
      },
      {
        key: 'Member.FullName',
        title: 'Tên khách hàng',
        dataKey: 'Member.FullName',
        width: 200,
        cellRenderer: ({ rowData }) => (
          <div>
            <div
              className="mb-1 font-semibold cursor-pointer font-number"
              onClick={() =>
                (window.top.location.href = `/admin/?mdl=store&act=sell#mp:${rowData?.Member?.ID}`)
              }
            >
              <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                {rowData?.SenderName || rowData?.Member?.FullName}
              </Text>
            </div>
            <div className="flex gap-1.5 text-[13px]">
              <div className="inline-flex items-center gap-2 px-2 rounded text-primary bg-primarylight">
                {/* #{rowData?.Member?.ID} */}
                {/* <div className="w-1 h-1 rounded-full bg-primary"></div> */}
                {rowData?.SenderPhone || rowData?.Member?.MobilePhone}
              </div>
            </div>
          </div>
        ),
        className: '!font-number',
        sortable: false
      },
      {
        key: 'Detail',
        title: 'Chi tiết đơn hàng',
        cellRenderer: ({ rowData }) => {
          let MetaJSON = rowData?.MetaJSON
            ? JSON.parse(rowData?.MetaJSON)
            : null
          if (MetaJSON?.oi && MetaJSON.oi.length > 0) {
            return (
              <Tooltip
                //visible={true}
                overlayClassName="text-white dark:text-dark-light"
                placement="top"
                trigger={['hover']}
                overlay={
                  <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-sm text-black font-number max-w-[300px]">
                    {MetaJSON.oi.map(x => `${x.name} (x${x.qty})`).join(', ')}
                  </div>
                }
                align={{
                  offset: [9, 0]
                }}
              >
                <div className="line-clamp-3">
                  {MetaJSON.oi.map(x => `${x.name} (x${x.qty})`).join(', ')}
                </div>
              </Tooltip>
            )
          }
          return <div></div>
        },
        dataKey: 'Detail',
        width: 350,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'ToPay',
        title: 'Giá trị',
        dataKey: 'ToPay',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.ToPay)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'TM/CK/QT',
        title: 'Thanh toán',
        dataKey: 'TM/CK/QT',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.CPayedReal)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'VI/THE_TIEN',
        title: 'Ví / Thẻ tiền',
        dataKey: 'VI/THE_TIEN',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.MPayed)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      // {
      //   key: 'KHAU_TRU',
      //   title: 'Khấu trừ',
      //   dataKey: 'KHAU_TRU',
      //   width: 150,
      //   cellRenderer: ({ rowData }) => {
      //     return (
      //       <div className="font-semibold">
      //         {formatString.formatVND(rowData?.CPayed - rowData?.CPayedReal)}
      //       </div>
      //     )
      //   },
      //   sortable: false,
      //   className: '!font-number'
      // },
      {
        key: 'NO',
        title: 'Nợ',
        dataKey: 'NO',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="flex items-center justify-between w-full">
              <div className="font-semibold">
                {formatString.formatVND(
                  rowData?.ToPay - rowData?.CPayed - rowData?.MPayed
                )}
              </div>
              {rowData?.CPayed - rowData?.CPayedReal > 0 && (
                <Tooltip
                  //visible={true}
                  overlayClassName="text-white dark:text-dark-light"
                  placement="top"
                  trigger={['hover']}
                  overlay={
                    <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-sm text-black">
                      Khấu trừ
                      <span className="pl-1.5 font-medium">
                        {formatString.formatVND(
                          rowData?.CPayed - rowData?.CPayedReal
                        )}
                      </span>
                    </div>
                  }
                  align={{
                    offset: [9, 0]
                  }}
                >
                  <ExclamationCircleIcon className="w-5 text-warning" />
                </Tooltip>
              )}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Desc',
        title: 'Ghi chú',
        dataKey: 'Desc',
        width: 260,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'TotalValueTotalProdValue',
        title: 'Nguyên giá',
        dataKey: 'TotalValueTotalProdValue',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-medium">
              {formatString.formatVND(
                rowData?.TotalValue > rowData?.TotalProdValue
                  ? rowData?.TotalValue
                  : rowData?.TotalProdValue
              )}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'TotalSale',
        title: 'Giảm giá',
        dataKey: 'TotalSale',
        width: 135,
        cellRenderer: ({ rowData }) => {
          let NG =
            rowData?.TotalValue > rowData?.TotalProdValue
              ? rowData?.TotalValue
              : rowData?.TotalProdValue
          return (
            <div className="font-medium">
              {formatString.formatVND(NG - rowData?.TotalValue)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'TotalValue',
        title: 'Tổng tiền',
        dataKey: 'TotalValue',
        width: 135,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-medium">
              {formatString.formatVND(rowData?.TotalValue)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'VCode',
        title: 'Mã giảm giá',
        dataKey: 'VCode',
        width: 135,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'VC_GIAM',
        title: 'Voucher Giảm',
        dataKey: 'VC_GIAM',
        width: 180,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.TotalValue - rowData?.ToMoney)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'CustomeDiscount',
        title: 'Giảm giá cả đơn',
        dataKey: 'CustomeDiscount',
        width: 150,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.CustomeDiscount)}
            </div>
          )
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'ToPay1',
        title: 'Cần thanh toán',
        dataKey: 'ToPay1',
        width: 150,
        cellRenderer: ({ rowData }) => {
          return (
            <div className="font-semibold">
              {formatString.formatVND(rowData?.ToPay)}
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
              className="flex items-center justify-center transition rounded-lg cursor-pointer border-[#d3d3d3] border px-2.5 h-10 text-[14px] font-medium hover:bg-[#f5f5f5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
              onClick={() => {
                window?.top?.ORDER_VIEW(null, rowData)
              }}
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  let { CreateDate } = watch()

  const onSubmit = values => {
    let newValues = {
      Pi: 1,
      Ps: filters.Ps,
      timeStamp: new Date().getTime(),
      ...values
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

    newValues['ProdIDs'] = values?.ProdIDs
      ? values?.ProdIDs.map(x => x.value).toString()
      : ''
    newValues['SenderIDs'] = values?.SenderIDs?.value || ''

    delete newValues['CreateDateFrom']
    delete newValues['CreateDateTo']

    setFilters(newValues)
  }

  return (
    <div className="flex flex-col flex-1 min-w-0 min-h-0 gap-4 overflow-y-auto lg:flex-row lg:gap-5 lg:overflow-hidden">
      <form
        autoComplete="off"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col w-full min-w-0 shrink-0 lg:w-[320px] xl:w-[370px] bg-white border border-[#e2e8f0] rounded-lg shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] lg:h-full py-4 lg:py-5"
      >
        <div className="border-b border-[#e2e8f0] flex flex-wrap items-center gap-2 pb-4 px-4 lg:px-5 justify-between">
          <div className="flex  text-primary gap-1.5">
            <FunnelIcon className="w-5" />
            <div className="font-semibold uppercase">Bộ lọc tìm kiếm</div>
          </div>
          <div className="text-sm font-medium text-gray-600 font-number">
            {data?.pages?.[0]?.Total} kết quả
          </div>
        </div>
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
              <div className="mb-1 text-sm">Trạng thái đơn hàng</div>
              <Controller
                name="Status"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Select
                    isMulti
                    options={StatusOptions}
                    classNamePrefix="select"
                    placeholder="Chọn trạng thái"
                    isClearable
                    value={
                      field.value
                        ? StatusOptions.filter(x =>
                            field.value.split(',').includes(x.value)
                          )
                        : null
                    }
                    onChange={val => {
                      field.onChange(
                        val ? val.map(x => x.value).toString() : ''
                      )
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
            <div>
              <div>
                <div className="mb-1 text-sm">Theo ngày bán</div>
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
            <div>
              <div className="mb-1 text-sm">Theo khách hàng</div>
              <Controller
                name="SenderIDs"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <SelectMembers
                    //StockID={CrStocks?.ID}
                    isClearable
                    value={field.value}
                    onChange={val => field.onChange(val)}
                    isSome={true}
                    //isMulti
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
            <div>
              <div className="mb-1 text-sm">Loại khách</div>
              <Controller
                name="SenderType"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Select
                    options={TypeClientOptions}
                    classNamePrefix="select"
                    placeholder="Chọn loại khách"
                    isClearable
                    value={TypeClientOptions.filter(
                      x => field.value === x.value
                    )}
                    onChange={val => {
                      field.onChange(val?.value || '')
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
            <div>
              <div className="mb-1 text-sm">Trạng thái thanh toán</div>
              <Controller
                name="Remain"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Select
                    options={RemainOptions}
                    classNamePrefix="select"
                    placeholder="Chọn trạng thái"
                    isClearable
                    value={RemainOptions.filter(x => field.value === x.value)}
                    onChange={val => {
                      field.onChange(val?.value || '')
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
            <div>
              <div className="mb-1 text-sm">Nguyên giá / Giảm giá</div>
              <Controller
                name="PriceType"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Select
                    options={PriceTypeOptions}
                    classNamePrefix="select"
                    placeholder="Chọn loại"
                    isClearable
                    value={PriceTypeOptions.filter(
                      x => field.value === x.value
                    )}
                    onChange={val => {
                      field.onChange(val?.value || '')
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
            <div>
              <div className="mb-1 text-sm">Sản phẩm, dịch vụ, ...</div>
              <div>
                <Controller
                  name="ProdIDs"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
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
                        fieldState?.invalid && 'select-control-error'
                      )}
                      menuPosition="fixed"
                      styles={{
                        menuPortal: base => ({
                          ...base,
                          zIndex: 9999
                        })
                      }}
                      //   Params={{
                      //     StockID: StockIDs
                      //   }}
                      menuPortalTarget={document.body}
                      errorMessageForce={fieldState?.invalid}
                      errorMessage={fieldState?.error?.message}
                    />
                  )}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 text-sm">Tags</div>
              <Controller
                name="Tags"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <SelectTagOrder
                    isClearable
                    value={field.value}
                    onChange={val => {
                      field.onChange(
                        val ? val.map(x => x.value).toString() : ''
                      )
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
            <div>
              <div className="mb-1 text-sm">Voucher</div>
              <Controller
                name="Voucher"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Select
                    options={VoucherTypeOptions}
                    classNamePrefix="select"
                    placeholder="Chọn"
                    isClearable
                    value={VoucherTypeOptions.filter(
                      x => field.value === x.value
                    )}
                    onChange={val => {
                      field.onChange(val?.value || '')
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
            <div>
              <div className="mb-px text-sm">Mã Voucher</div>
              <div>
                <Controller
                  name="Vouchers"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <div className="relative">
                      <Input
                        placeholder="Nhập mã"
                        autoComplete="off"
                        type="text"
                        {...field}
                      />
                    </div>
                  )}
                />
              </div>
            </div>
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
      </form>
      <ReactBaseTable
        wrapClassName="flex-1 min-w-0 min-h-[320px] shrink-0 lg:min-h-0 lg:shrink border border-[#e2e8f0] rounded-lg shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] overflow-hidden"
        rowKey="ID"
        columns={columns}
        data={Lists || []}
        rowHeight={90}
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

export default OrdersHome
