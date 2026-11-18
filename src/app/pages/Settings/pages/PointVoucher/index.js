import { Link } from 'react-router-dom'
import React, { useMemo, useState } from 'react'
import { Button } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { toast } from 'react-toastify'
import {
  AdjustmentsVerticalIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { PickerAddEdit } from './components'
import Swal from 'sweetalert2'
import PickerFilter from './components/PickerFilter'

const DEFAULT_TYPE = '0'

function PointVoucher(props) {
  const [{ type, timestamp }, setFilter] = useState({
    type: DEFAULT_TYPE,
    timestamp: 0
  })
  const { data, isLoading, isFetching, hasNextPage, fetchNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['ListSettingsPointVoucher', type, timestamp],
      queryFn: async ({ pageParam = 1 }) => {
        let { data } = await SettingsAPI.getPointVoucher({
          Pi: pageParam,
          Ps: 20,
          Type: type
        })
        return data
      },
      getNextPageParam: formatArray.getNextPageParam,
      keepPreviousData: true
    })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'items')

  const deleteMutation = useMutation({
    mutationFn: body => SettingsAPI.deletePointVoucher(body)
  })

  const onDelete = id => {
    const dataPost = {
      delete: [id]
    }
    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: 'Xóa giải thưởng này ?',
      html: `Bạn có chắc chắn muốn xóa giải thưởng này? Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await deleteMutation.mutateAsync(dataPost)
        await refetch()
        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        if (!result?.value?.data?.error) {
          toast.success('Đã xóa.')
        } else {
          toast.error('Xảy ra lỗi không xác định.')
        }
      }
    })
  }

  const columns = useMemo(
    () => [
      {
        key: 'ID',
        title: 'STT',
        dataKey: 'ID',
        width: 60,
        sortable: false,
        align: 'center',
        cellRenderer: ({ rowIndex }) => rowIndex + 1
      },
      {
        key: 'Title',
        title: 'Tên giải thưởng',
        dataKey: 'Title',
        width: 280,
        sortable: false
      },
      {
        key: 'Desc',
        title: 'Mô tả',
        dataKey: 'Desc',
        width: 400,
        sortable: false
      },
      {
        key: 'Point',
        title: 'Điểm quy đổi',
        dataKey: 'Point',
        width: 200,
        sortable: false
      },
      {
        key: 'Type',
        title: 'Loại',
        dataKey: 'Type',
        width: 140,
        sortable: false,
        cellRenderer: ({ cellData }) =>
          String(cellData) === '1' ? 'Đổi sao' : 'Đổi điểm'
      },
      {
        key: 'IsPublic',
        title: 'Trạng thái',
        dataKey: 'IsPublic',
        cellRenderer: ({ rowData }) => (
          <>
            {rowData.IsPublic ? (
              <span className="text-success">Hoạt động</span>
            ) : (
              <span className="text-danger">Ẩn</span>
            )}
          </>
        ),
        width: 160,
        sortable: false
      },
      {
        key: 'Action',
        title: 'Lựa chọn',
        dataKey: 'Action',
        width: 120,
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full gap-2">
            <PickerAddEdit data={rowData}>
              {({ open }) => (
                <Button
                  onClick={open}
                  type="button"
                  className="p-2 text-sm text-white transition rounded cursor-pointer bg-primary hover:bg-primaryhv"
                >
                  <PencilIcon className="w-4" />
                </Button>
              )}
            </PickerAddEdit>
            <Button
              type="button"
              onClick={() => onDelete(rowData.ID)}
              className="p-2 text-sm text-white transition rounded cursor-pointer bg-danger hover:bg-dangerhv"
            >
              <TrashIcon className="w-4" />
            </Button>
          </div>
        ),
        sortable: false,
        headerClassNames: 'center',
        frozen: 'right'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  return (
    <div className="flex flex-col h-full p-4 mx-auto lg:px-8 lg:pt-8 lg:pb-5 max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="text-xl font-bold sm:text-3xl dark:text-white">
          Cài đặt đổi thưởng
        </div>
        <div className="flex flex-wrap max-w-full gap-4">
          <div className="max-w-full overflow-x-auto">
            <div className="flex -space-x-px overflow-x-auto whitespace-nowrap bg-white shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg h-12">
              <Link
                to="/clients/settings-point"
                className="flex items-center shrink-0 px-3 text-gray-700 border border-[#d3d3d3] font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all"
              >
                Cài đặt tích điểm
              </Link>

              <Link
                to="/settings/star-exchange"
                className="flex items-center shrink-0 px-3 text-gray-700 border border-[#d3d3d3] font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all"
              >
                Cài đặt đổi sao
              </Link>
              <Link
                to="/settings/point-voucher"
                aria-current="page"
                className="flex items-center shrink-0 px-3 border font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all border-primary bg-primary text-white border-r-primary"
              >
                Cài đặt đổi thưởng
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <PickerFilter
              initialValues={{ Type: type }}
              onApply={({ Type }) => {
                const now = Date.now()
                setFilter(previous => ({
                  type: Type,
                  timestamp: Math.max(now, previous.timestamp + 1)
                }))
              }}
            >
              {({ open }) => (
                <button
                  type="button"
                  onClick={open}
                  aria-label="Bộ lọc"
                  aria-haspopup="dialog"
                  className={`flex items-center justify-center w-12 h-12 border rounded transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    type !== DEFAULT_TYPE
                      ? 'text-primary border-primary bg-primarylight'
                      : 'text-gray-700 border-gray-300 hover:border-primary hover:text-primary dark:text-white dark:border-dark-separator'
                  }`}
                >
                  <AdjustmentsVerticalIcon
                    className="w-6 h-6"
                    aria-hidden="true"
                  />
                </button>
              )}
            </PickerFilter>
            <PickerAddEdit>
              {({ open }) => (
                <Button
                  onClick={open}
                  type="button"
                  className="relative flex items-center h-12 px-4 font-medium text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
                >
                  Thêm mới
                </Button>
              )}
            </PickerAddEdit>
          </div>
        </div>
      </div>
      <ReactBaseTable
        wrapClassName="grow"
        rowKey="ID"
        columns={columns || []}
        data={Lists || []}
        rowHeight={70}
        emptyRenderer={() =>
          !isLoading && (
            <div className="flex items-center justify-center h-full">
              Không có dữ liệu
            </div>
          )
        }
        onEndReachedThreshold={1}
        onEndReached={() => {
          if (hasNextPage && !isFetching)
            fetchNextPage({ cancelRefetch: false })
        }}
        loading={isLoading}
      />
    </div>
  )
}

export default PointVoucher
