import { FunnelIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { useInfiniteQuery } from '@tanstack/react-query'
import React, { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import MembersAPI from 'src/_ezs/api/members.api'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { formatString } from 'src/_ezs/utils/formatString'
import Text from 'react-texty'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import moment from 'moment'
import { Controller, useForm } from 'react-hook-form'
import { SelectStocks } from 'src/_ezs/partials/select'

import { useAuth } from 'src/_ezs/core/Auth'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { SelectMembers } from 'src/_ezs/partials/select/SelectMembers'
import Select from 'react-select'
import clsx from 'clsx'

const OptionsStatus = [
  {
    value: '1',
    label: 'Đã thực hiện'
  },
  {
    value: '0',
    label: 'Chưa thực hiện'
  }
]

function CustomerNotes(props) {
  let { CrStocks, Stocks } = useAuth()

  const { pos_mng } = useRoles(['pos_mng'])

  const [filters, setFilters] = useState({
    StockID: '',
    From: new Date(),
    To: new Date(),
    NotiDateFrom: null,
    NotiDateTo: null,
    IsNoti: '',
    MemberID: '',
    Pi: 1,
    Ps: 20
  })

  const { control, handleSubmit, watch } = useForm({
    defaultValues: {
      MemberID: '',
      StockID: CrStocks?.ID,
      From: new Date(),
      To: new Date(),
      NotiDateFrom: null,
      NotiDateTo: null,
      IsNoti: ''
    }
  })

  const { data, isLoading, isFetching, fetchNextPage } = useInfiniteQuery({
    queryKey: ['CustomerNotes', filters],
    queryFn: async ({ pageParam = 1 }) => {
      let rs = await MembersAPI.getCustomerNotes({
        ...filters,
        From: filters.From ? moment(filters.From).format('YYYY-MM-DD') : null,
        To: filters.To ? moment(filters.To).format('YYYY-MM-DD') : null,
        NotiDateFrom: filters.NotiDateFrom
          ? moment(filters.NotiDateFrom).format('YYYY-MM-DD')
          : null,
        NotiDateTo: filters.NotiDateTo
          ? moment(filters.NotiDateTo).format('YYYY-MM-DD')
          : null,
        IsNoti: filters?.IsNoti || '',
        Pi: pageParam,
        MemberID: filters.MemberID?.value || '',
        StockID: filters?.StockID === '-1' ? '' : filters?.StockID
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

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'lst')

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
        width: 220,
        sortable: false,
        className: '!font-number',
        flexGrow: 1,
        cellRenderer: ({ rowData }) => {
          let Title = Stocks?.find(x => x.ID === rowData?.StockID)?.Title

          return (
            <div className="w-full">
              <div>{moment(rowData?.CreateDate).format('DD/MM/YYYY')}</div>

              <div className="italic">
                <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                  {Title}
                </Text>
              </div>
            </div>
          )
        }
      },
      {
        key: 'Member.FullName',
        title: 'Tên khách hàng',
        dataKey: 'Member.FullName',
        width: 250,
        cellRenderer: ({ rowData }) => (
          <div>
            <div className="mb-1 font-semibold font-number">
              <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                {rowData?.MemberFullName}
              </Text>
            </div>
            <div className="flex gap-1.5 text-[13px]">
              <div className="inline-flex items-center gap-2 px-2 rounded text-primary bg-primarylight">
                #{rowData?.MemberID}
                <div className="w-1 h-1 rounded-full bg-primary"></div>
                {rowData?.MemberMobilePhone}
              </div>
            </div>
          </div>
        ),
        className: '!font-number',
        sortable: false
      },
      {
        key: 'IsNoti',
        title: 'Loại',
        dataKey: 'IsNoti',
        width: 160,
        cellRenderer: ({ rowData }) => {
          if (!rowData?.IsNoti) return <></>
          return (
            <div>
              {rowData?.IsNoti ? 'Có lịch nhắc' : ''}
              {rowData?.NotiDate && (
                <div className="italic">
                  Ngày{' '}
                  {moment(rowData?.NotiDate, 'YYYY-MM-DD').format('DD/MM/YYYY')}
                </div>
              )}
            </div>
          )
        },
        className: '!font-number',
        sortable: false
      },
      {
        key: 'IsEd',
        title: 'Trạng thái',
        dataKey: 'IsEd',
        width: 130,
        cellRenderer: ({ rowData }) => {
          if (!rowData?.IsNoti) return <></>
          return (
            <div
              className={clsx(rowData?.IsEd ? 'text-success' : 'text-warning')}
            >
              {rowData?.IsEd ? 'Đã nhắc' : 'Chưa nhắc'}
            </div>
          )
        },
        className: '!font-number',
        sortable: false
      },

      {
        key: 'Content',
        title: 'Nội dung ghi chú',
        cellRenderer: ({ rowData }) => {
          return (
            <div
              className="w-full min-w-0 py-3 break-words whitespace-normal"
              dangerouslySetInnerHTML={{
                __html: formatString.fixedContentDomain(rowData?.Content)
              }}
            ></div>
          )
        },
        dataKey: 'Content',
        width: 400,
        sortable: false,
        className: '!font-number'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  let { StockID } = watch()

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
              <div className="font-number">Từ ngày</div>
              <div className="mt-1">
                <Controller
                  name="From"
                  control={control}
                  render={({ field: { ref, value, ...field }, fieldState }) => (
                    <InputDatePicker
                      placeholderText="Chọn thời gian"
                      autoComplete="off"
                      selected={value ? new Date(value) : null}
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
            <div className="min-w-0">
              <div className="font-number">Đến ngày</div>
              <div className="mt-1">
                <Controller
                  name="To"
                  control={control}
                  render={({ field: { ref, value, ...field }, fieldState }) => (
                    <InputDatePicker
                      placeholderText="Chọn thời gian"
                      autoComplete="off"
                      selected={value ? new Date(value) : null}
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

            <div className="min-w-0 sm:col-span-2 lg:col-span-1">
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
              <div className="font-number">Thời gian nhắc lịch</div>
              <div className="grid grid-cols-1 gap-3.5 mt-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div className="min-w-0">
                  <Controller
                    name="NotiDateFrom"
                    control={control}
                    render={({
                      field: { ref, value, ...field },
                      fieldState
                    }) => (
                      <InputDatePicker
                        placeholderText="Chọn từ ngày"
                        autoComplete="off"
                        selected={value ? new Date(value) : null}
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
                <div className="min-w-0">
                  <Controller
                    name="NotiDateTo"
                    control={control}
                    render={({
                      field: { ref, value, ...field },
                      fieldState
                    }) => (
                      <InputDatePicker
                        placeholderText="Chọn đến ngày"
                        autoComplete="off"
                        selected={value ? new Date(value) : null}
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
            <div className="min-w-0">
              <div>Trạng thái</div>
              <div className="mt-1">
                <Controller
                  name="IsNoti"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <Select
                      isClearable
                      value={OptionsStatus.filter(
                        x => field?.value === x?.value
                      )}
                      className="select-control"
                      onChange={val => field.onChange(val?.value || '')}
                      classNamePrefix="select"
                      options={OptionsStatus}
                      placeholder="Chọn trạng thái"
                      noOptionsMessage={() => 'Không có dữ liệu'}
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
            </div>
            <div className="min-w-0">
              <div className="mb-px text-sm">Khách hàng</div>
              <Controller
                name="MemberID"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <SelectMembers
                    StockID={StockID}
                    isClearable={true}
                    value={field.value}
                    onChange={val => field.onChange(val)}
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
        estimatedRowHeight={85}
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

export default CustomerNotes
