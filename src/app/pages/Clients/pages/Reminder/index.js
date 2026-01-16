import { useInfiniteQuery } from '@tanstack/react-query'
import React, { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import MembersAPI from 'src/_ezs/api/members.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { Button } from 'src/_ezs/partials/button'
import { InputDatePickerSolid } from 'src/_ezs/partials/forms/input/InputDatePickerSolid'
import { SelectStocks } from 'src/_ezs/partials/select'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatArray } from 'src/_ezs/utils/formatArray'
import Select from 'react-select'
import moment from 'moment'
import Text from 'react-texty'

const OptionsStatus = [
  {
    value: '0',
    label: 'Chưa nhắc'
  },
  {
    value: '1',
    label: 'Đã nhắc'
  }
]

function Reminder(props) {
  const { CrStocks } = useAuth()

  const { LayoutIframe } = useLayout()

  const { pos_mng } = useRoles(['pos_mng'])

  const [filters, setFilters] = useState({
    StockID: CrStocks?.ID,
    From: new Date(), //'2026-01-01'
    To: new Date(),
    IsNoti: '',
    Ps: 20
  })

  const { control, handleSubmit } = useForm({
    defaultValues: filters
  })

  const {
    data,
    fetchNextPage,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    isRefetching
  } = useInfiniteQuery({
    queryKey: ['ReminderId', filters],
    queryFn: async ({ pageParam = 1 }) => {
      const { data } = await MembersAPI.memberReminder({
        ...filters,
        IsNoti: filters.IsNoti ? Number(filters.IsNoti) : "",
        From: moment(filters.From).format('YYYY-MM-DD'), //'2026-01-01'
        To: moment(filters.To).format('YYYY-MM-DD'),
        Pi: pageParam
      })

      return data
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.Pi === lastPage.Pcount ? undefined : lastPage.Pi + 1,
    keepPreviousData: true
  })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'lst')
  const stripHtml = value => {
    if (!value) return ''
    try {
      const doc = new DOMParser().parseFromString(value, 'text/html')
      return doc.body.textContent || ''
    } catch (error) {
      return ''
    }
  }

  const columns = useMemo(
    () => [
      {
        key: 'MemberFullName',
        title: 'Khách hàng',
        dataKey: 'MemberFullName',
        width: 300,
        sortable: false
      },
      {
        key: 'MemberMobilePhone',
        title: 'Số điện thoại',
        dataKey: 'MemberMobilePhone',
        width: 200,
        sortable: false
      },
      {
        key: 'Content',
        title: 'Nội dung nhắc',
        dataKey: 'Content',
        cellRenderer: ({ rowData }) => (
          <Text tooltipMaxWidth={280}>{stripHtml(rowData?.Content)}</Text>
        ),
        width: 300,
        sortable: false
      },
      {
        key: 'NotiDate',
        title: 'Thời gian nhắc',
        dataKey: 'NotiDate',
        cellRenderer: ({ rowData }) => (
          <>{moment(rowData.NotiDate).format('HH:mm DD-MM-YYYY')}</>
        ),
        width: 200,
        sortable: false
      },
      {
        key: 'IsEd',
        title: 'Trạng thái',
        dataKey: 'IsEd',
        cellRenderer: ({ rowData }) => (
          <>
            {rowData.IsNoti ? (
              <div className="text-success">Đã nhắc</div>
            ) : (
              <div className="text-warning">Chưa nhắc</div>
            )}
          </>
        ),
        width: 200,
        sortable: false
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const onSubmit = data => {
    setFilters({
      ...data,
      timeSnap: new Date().getTime()
    })
  }

  return (
    <div className="h-full bg-white">
      <div className="flex flex-col h-full p-4 mx-auto lg:px-8 lg:pt-8 lg:pb-5 max-w-7xl">
        {!LayoutIframe && (
          <div className="flex flex-wrap items-end justify-between mb-5">
            <div className="text-3xl font-bold dark:text-white">
              Danh sách lịch nhắc
            </div>
            <div className="mt-1.5">
              Quản lý tất cả các lịch nhắc của khách hàng
            </div>
          </div>
        )}
        <form className="flex gap-3 mb-4" onSubmit={handleSubmit(onSubmit)}>
          <Controller
            name="From"
            control={control}
            render={({ field }) => (
              <div className="xl:w-[180px] w-[150px]">
                <InputDatePickerSolid
                  placeholderText="Chọn ngày"
                  selected={field.value}
                  dateFormat="dd/MM/yyyy"
                  onChange={val => field.onChange(val)}
                />
              </div>
            )}
          />
          <Controller
            name="To"
            control={control}
            render={({ field }) => (
              <div className="xl:w-[180px] w-[150px]">
                <InputDatePickerSolid
                  placeholderText="Chọn ngày"
                  selected={field.value}
                  dateFormat="dd/MM/yyyy"
                  onChange={val => field.onChange(val)}
                />
              </div>
            )}
          />
          <Controller
            name={`StockID`}
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <div className="w-[300px]">
                <SelectStocks
                  StockRoles={pos_mng.StockRoles}
                  value={field.value}
                  onChange={val => field.onChange(val?.value || '')}
                  className="select-control select-control-solid"
                  menuPosition="fixed"
                  styles={{
                    menuPortal: base => ({
                      ...base,
                      zIndex: 9999
                    })
                  }}
                  menuPortalTarget={document.body}
                />
              </div>
            )}
          />
          <Controller
            name="IsNoti"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <div className="w-[220px]">
                <Select
                  isClearable
                  value={OptionsStatus.filter(x => field?.value === x?.value)}
                  className="select-control select-control-solid"
                  onChange={val => {
                    field.onChange(val?.value || '')
                  }}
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
              </div>
            )}
          />

          <div>
            <Button
              hideText={isRefetching}
              disabled={isRefetching}
              loading={isRefetching}
              type="submit"
              className="relative w-[130px] flex items-center h-12 px-4 text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-60"
            >
              Thực hiện lọc
            </Button>
          </div>
        </form>
        <ReactBaseTable
          wrapClassName="grow"
          rowKey="id"
          columns={columns || []}
          data={Lists}
          rowHeight={70}
          //estimatedRowHeight={70}
          onEndReachedThreshold={1}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage()
            }
          }}
          emptyRenderer={() =>
            !isLoading && (
              <div className="flex items-center justify-center h-full">
                Không có dữ liệu.
              </div>
            )
          }
          loading={isLoading}
        />
      </div>
    </div>
  )
}

export default Reminder
