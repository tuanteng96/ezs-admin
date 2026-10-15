import {
  InformationCircleIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline'
import React, { useMemo, useState } from 'react'
import Select from 'react-select'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { Controller, useForm } from 'react-hook-form'
import { SelectStocks, SelectUserParams } from 'src/_ezs/partials/select'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useAuth } from 'src/_ezs/core/Auth'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { useInfiniteQuery } from '@tanstack/react-query'
import MembersAPI from 'src/_ezs/api/members.api'
import moment from 'moment'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatString } from 'src/_ezs/utils/formatString'
import Tooltip from 'rc-tooltip'
import Text from 'react-texty'
import { PickerTreatmentCards } from './components'

const TypesOptions = [
  {
    label: 'Dịch vụ hết buổi',
    value: 'Het'
  },
  {
    label: 'Dịch vụ còn buổi',
    value: 'Con'
  },
  {
    label: 'Dịch vụ còn buổi hết hạn',
    value: 'Conbuoihethan'
  },
  {
    label: 'Dịch vụ bảo hành',
    value: 'Baohanh'
  },
  {
    label: 'Tồn phụ phí',
    value: 'PHU_PHI_CON'
  }
]

function TreatmentCards(props) {
  const { CrStocks, Stocks } = useAuth()
  const { pos_mng } = useRoles(['pos_mng'])

  let [filters, setFilters] = useState({
    StockID: CrStocks?.ID || '',
    DateStart: null,
    DateEnd: null,
    Pi: 1,
    Ps: 20,
    TenDichvu: '',
    MaDonHang: '',
    Loai: 'Con'
  })

  const { control, handleSubmit } = useForm({
    defaultValues: { ...filters }
  })

  const { data, isLoading, fetchNextPage, isFetching } = useInfiniteQuery({
    queryKey: ['ListTreatmentCards', { filters }],
    queryFn: async ({ pageParam = 1 }) => {
      let { data } = await MembersAPI.getTreatmentCardsManage({
        ...filters,
        DateStart: filters.DateStart
          ? moment(filters.DateStart).format('DD/MM/YYYY')
          : null,
        DateEnd: filters.DateEnd
          ? moment(filters.DateEnd).format('DD/MM/YYYY')
          : null,
        TenDichvu: filters?.TenDichvu
          ? filters?.TenDichvu.map(x => x.value).toString()
          : '',
        StockID: filters?.StockID === '-1' ? '' : filters?.StockID,
        Pi: pageParam
      })

      return data?.result
        ? { ...data?.result, pCount: data?.result?.PCount, Pi: pageParam }
        : null
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.Pi === lastPage.pCount ? undefined : lastPage.Pi + 1
  })

  const Lists = useMemo(
    () => formatArray.useInfiniteQuery(data?.pages, 'Items'),
    [data?.pages]
  )

  const columns = useMemo(
    () => [
      {
        key: 'Member.FullName',
        title: 'Tên khách hàng',
        dataKey: 'Member.FullName',
        width: 250,
        cellRenderer: ({ rowData }) => {
          let MemberInfo = rowData?.MemberInfo
            ? JSON.parse(rowData?.MemberInfo)
            : null
          return (
            <div
              className="w-full"
              onClick={() => {
                window.top.location.href = `/admin/?mdl=store&act=sell#mp:${MemberInfo?.ID}`
              }}
            >
              <div className="mb-1 font-semibold cursor-pointer font-number">
                <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                  {MemberInfo?.FullName}
                </Text>
              </div>
              <div className="flex gap-1 text-[13px]">
                <div className="inline-flex items-center gap-2 px-2 rounded text-primary bg-primarylight">
                  #{MemberInfo?.ID}
                  <div className="w-1 h-1 rounded-full bg-primary"></div>
                  {MemberInfo?.MobilePhone}
                </div>
              </div>
            </div>
          )
        },
        className: '!font-number',
        sortable: false
      },
      {
        key: 'MaDonHang',
        title: 'Đơn hàng',
        dataKey: 'MaDonHang',
        width: 200,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          let Stock = Stocks?.find(
            item => Number(item.ID) === Number(rowData.StockID)
          )
          return (
            <div className="w-full">
              <div>
                #{rowData?.MaDonHang} /{' '}
                {moment(rowData.NgayMua).format('DD-MM-YYYY')}
              </div>
              <div>
                Tại <span className="italic">{Stock?.Title}</span>
              </div>
            </div>
          )
        }
      },
      {
        key: 'Ten_dich_vu',
        title: 'Tên dịch vụ',
        dataKey: 'Ten_dich_vu',
        width: 300,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          return (
            <div>
              <div className="mb-1 cursor-pointer font-number">
                <Text
                  tooltipClassName="uppercase"
                  tooltipMaxWidth={280}
                  className="font-semibold"
                >
                  {rowData?.MaDichVu} - {rowData?.Ten_dich_vu}
                </Text>
              </div>
              <div>{rowData?.Ton_dich_vu_goc}</div>
            </div>
          )
        }
      },
      {
        key: 'NgayHetHan',
        title: 'Ngày hết hạn',
        dataKey: 'NgayHetHan',
        cellRenderer: ({ rowData }) => (
          <div>{moment(rowData.NgayHetHan).format('DD-MM-YYYY')}</div>
        ),
        width: 150,
        sortable: false,
        className: '!font-number'
      },

      // {
      //   key: 'SoLuong',
      //   title: 'Số lượng',
      //   dataKey: 'SoLuong',
      //   width: 120,
      //   sortable: false,
      //   className: '!font-number'
      // },
      // {
      //   key: 'Da_su_dung',
      //   title: 'Đã sử dụng',
      //   dataKey: 'Da_su_dung',
      //   cellRenderer: ({ rowData }) => rowData.Da_su_dung || 0,
      //   width: 120,
      //   sortable: false,
      //   className: '!font-number'
      // },
      {
        key: 'so_buoi_con',
        title: 'Buổi còn',
        dataKey: 'so_buoi_con',
        width: 120,
        sortable: false,
        cellRenderer: ({ rowData }) =>
          (rowData.Tong_buoi || 0) - (rowData.Da_su_dung || 0),
        className: '!font-number font-semibold'
      },
      {
        key: 'Tong_buoi',
        title: 'Đã dùng / Tổng',
        dataKey: 'Tong_buoi',
        width: 140,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => (
          <div className="w-full">
            {rowData.Da_su_dung} / {rowData?.Tong_buoi}
          </div>
        )
      },
      // {
      //   key: 'Tong_tien',
      //   title: 'Tổng số tiền',
      //   dataKey: 'Tong_tien',
      //   cellRenderer: ({ rowData }) =>
      //     formatString.formatVND(rowData.Tong_tien),
      //   width: 180,
      //   sortable: false,
      //   className: '!font-number'
      // },
      {
        key: 'Cong_no',
        title: 'Công nợ',
        dataKey: 'Cong_no',
        cellRenderer: ({ rowData }) => {
          let MemberInfo = rowData?.MemberInfo
            ? JSON.parse(rowData?.MemberInfo)
            : null
          if (MemberInfo?.ID !== rowData?.SenderID) return <></>
          return (
            <div className="flex items-center justify-between w-full gap-2">
              <span>{formatString.formatVND(rowData.Cong_no)}</span>
              <Tooltip
                placement="top"
                trigger={['click']}
                overlay={
                  <div className="min-w-[260px] rounded-sm bg-white text-black shadow-lg dark:bg-dark-light dark:text-dark-gray font-number">
                    {[
                      ['Tổng tiền', rowData.Tong_tien],
                      ['Đã thanh toán', rowData.Da_Thanh_toan],
                      ['Ví', rowData.Vi],
                      ['Thẻ tiền', rowData.The_tien]
                    ].map(([title, value]) => (
                      <div
                        key={title}
                        className="flex justify-between gap-5 px-4 py-3 font-medium border-b border-gray-200 last:border-b-0"
                      >
                        <span>{title}</span>
                        <span>{formatString.formatVND(value)}</span>
                      </div>
                    ))}
                  </div>
                }
              >
                <button
                  type="button"
                  aria-label="Xem chi tiết công nợ"
                  className="inline-flex items-center justify-center p-1 rounded text-warning focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <InformationCircleIcon className="w-5 h-5" />
                </button>
              </Tooltip>
            </div>
          )
        },
        width: 180,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'CostTotal',
        title: 'Giá trị chưa dùng',
        dataKey: 'CostTotal',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.CostTotal),
        width: 180,
        sortable: false,
        className: '!font-number'
      },

      // {
      //   key: 'Da_Thanh_toan',
      //   title: 'Đã thanh toán',
      //   dataKey: 'Da_Thanh_toan',
      //   cellRenderer: ({ rowData }) => (
      //     <Tooltip
      //       placement="top"
      //       trigger={['click']}
      //       overlay={
      //         <div className="min-w-[240px] rounded-sm bg-white text-black shadow-lg dark:bg-dark-light dark:text-dark-gray font-number">
      //           <div className="flex justify-between gap-5 px-4 py-3 font-semibold border-b border-gray-200">
      //             <span>Tiền mặt</span>
      //             <span>{formatString.formatVND(rowData?.tien_mat)}</span>
      //           </div>
      //           <div className="flex justify-between gap-5 px-4 py-3 font-semibold border-b border-gray-200">
      //             <span>Chuyển khoản</span>
      //             <span>{formatString.formatVND(rowData?.ck)}</span>
      //           </div>
      //           <div className="flex justify-between gap-5 px-4 py-3 font-medium">
      //             <span>Quẹt thẻ</span>
      //             <span>{formatString.formatVND(rowData?.qt)}</span>
      //           </div>
      //         </div>
      //       }
      //     >
      //       <button
      //         type="button"
      //         aria-label="Xem chi tiết thanh toán"
      //         className="flex items-center justify-between w-full gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      //       >
      //         {formatString.formatVND(rowData.Da_Thanh_toan)}
      //         <ExclamationCircleIcon className="w-5 shrink-0 text-warning" />
      //       </button>
      //     </Tooltip>
      //   ),
      //   width: 180,
      //   sortable: false,
      //   className: '!font-number'
      // },
      // {
      //   key: 'Vi',
      //   title: 'Ví',
      //   dataKey: 'Vi',
      //   cellRenderer: ({ rowData }) => formatString.formatVND(rowData.Vi),
      //   width: 180,
      //   sortable: false,
      //   className: '!font-number'
      // },
      // {
      //   key: 'The_tien',
      //   title: 'Thẻ tiền',
      //   dataKey: 'The_tien',
      //   cellRenderer: ({ rowData }) => formatString.formatVND(rowData.The_tien),
      //   width: 180,
      //   sortable: false,
      //   className: '!font-number'
      // },
      {
        key: '#',
        title: '',
        dataKey: '#',
        cellRenderer: ({ rowData }) => (
          <PickerTreatmentCards rowData={rowData}>
            {({ open }) => (
              <div className="flex justify-center w-full" onClick={open}>
                <div className="flex items-center justify-center transition rounded-lg cursor-pointer border-[#d3d3d3] border px-2.5 h-10 text-[14px] font-medium hover:bg-[#f5f5f5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                  <ArrowRightIcon className="w-5" />
                </div>
              </div>
            )}
          </PickerTreatmentCards>
        ),
        headerClassName: 'justify-center',
        width: 90,
        sortable: false,
        frozen: 'right'
      }
    ],
    [Stocks]
  )
  const onSubmit = values => {
    let newValues = {
      Pi: 1,
      Ps: filters.Ps,
      timeStamp: new Date().getTime(),
      ...values
    }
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="min-w-0">
              <div className="mb-px text-sm">Cơ sở / Chi nhánh</div>
              <Controller
                name={`StockID`}
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <SelectStocks
                    isClearable={pos_mng?.IsStocks}
                    StockRoles={(pos_mng?.IsStocks
                      ? [{ label: 'Tất cả cơ sở', value: '-1' }]
                      : []
                    ).concat(
                      pos_mng?.StockRoles
                        ? pos_mng?.StockRoles.map(x => ({
                            ...x,
                            label: x.Title,
                            value: x.ID
                          }))
                        : []
                    )}
                    value={field.value}
                    onChange={val => field.onChange(val?.value || '')}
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
            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
              <div className="mb-px text-sm">Theo ngày mua</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Controller
                  name="DateStart"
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
                  name="DateEnd"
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
            </div>
            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
              <div className="mb-px text-sm">Dịch vụ</div>
              <Controller
                name="TenDichvu"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <SelectUserParams
                    isMulti
                    isClearable
                    params={{
                      cmd: 'prod',
                      fee: '0',
                      ignore_all: '1',
                      srv: '1',
                      no_root: 1
                    }}
                    placeholder="Chọn dịch vụ"
                    value={field.value}
                    onChange={val => {
                      field.onChange(val)
                    }}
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
            <div className="min-w-0">
              <div>
                <div className="mb-1 text-sm">Loại</div>
                <Controller
                  name="Loai"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <Select
                      options={TypesOptions}
                      classNamePrefix="select"
                      placeholder="Chọn loại"
                      isClearable
                      value={TypesOptions?.filter(
                        x => x.value === field?.value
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

export default TreatmentCards
