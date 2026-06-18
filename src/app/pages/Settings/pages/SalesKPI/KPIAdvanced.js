import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import moment from 'moment'
import React, { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { Button } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatArray } from 'src/_ezs/utils/formatArray'
import Swal from 'sweetalert2'
import { PickerKPIAdvanced } from './components'

function KPIAdvanced(props) {
  let [filters, setFilters] = useState({
    pi: 1,
    ps: 20,
    filter: {
      ID: ''
    }
  })

  const { data, isLoading, fetchNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['KPIAdvanced', filters],
      queryFn: async ({ pageParam = 1 }) => {
        let { data } = await SettingsAPI.getKPIAdvanced({
          ...filters,
          pi: pageParam
        })
        return data || null
      },
      getNextPageParam: (lastPage, pages) =>
        lastPage.pi === lastPage.pcount ? undefined : lastPage.pi + 1
    })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'items')

  const deleteMutation = useMutation({
    mutationFn: body => SettingsAPI.deleteKPIAdvanced(body)
  })

  const onDelete = id => {
    const dataPost = {
      delete: [id]
    }
    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: 'Xóa cấu hình ?',
      html: `Bạn có chắc chắn muốn xóa cấu hình này? Hành động này không thể được hoàn tác.`,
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
        key: 'CreateDate',
        title: 'Ngày tạo',
        dataKey: 'CreateDate',
        cellRenderer: ({ rowData }) => {
          return <div>{moment(rowData.CreateDate).format('DD/MM/YYYY')}</div>
        },
        width: 180,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Title',
        title: 'Tên cấu hình',
        dataKey: 'Title',
        width: 300,
        sortable: false,
        className: '!font-number',
        flexGrow: 1
      },
      {
        key: 'Desc',
        title: 'Mô tả',
        dataKey: 'Desc',
        width: 300,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'FromTo',
        title: 'Ngày áp dụng',
        dataKey: 'FromTo',
        cellRenderer: ({ rowData }) => {
          let DataJSON = rowData.DataJSON ? JSON.parse(rowData.DataJSON) : null
          return (
            <div>
              Từ {DataJSON.FromDate} đến {DataJSON.ToDate}
            </div>
          )
        },
        width: 300,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Action',
        title: '',
        dataKey: 'Action',
        headerClassNames: () => 'justify-center adad',
        width: 110,
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <PickerKPIAdvanced initialValues={rowData}>
              {({ open }) => (
                <Button
                  onClick={open}
                  type="button"
                  className="bg-primary hover:bg-primaryhv text-white mx-[2px] text-sm rounded cursor-pointer p-2.5 transition"
                >
                  <PencilIcon className="w-4" />
                </Button>
              )}
            </PickerKPIAdvanced>
            <Button
              type="button"
              onClick={() => onDelete(rowData.ID)}
              className="bg-danger hover:bg-dangerhv text-white mx-[2px] text-sm rounded cursor-pointer p-2.5 transition"
            >
              <TrashIcon className="w-4" />
            </Button>
          </div>
        ),
        sortable: false,
        frozen: 'right',
        align: 'center'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  return (
    <ReactBaseTable
      //pagination
      fixed={false}
      wrapClassName="grow"
      rowKey="ID"
      columns={columns}
      data={Lists || []}
      rowHeight={86}
      emptyRenderer={() =>
        !isLoading && (
          <div className="flex items-center justify-center h-full">
            Không có dữ liệu.
          </div>
        )
      }
      loading={isLoading || isFetchingNextPage}
      onEndReachedThreshold={1}
      onEndReached={fetchNextPage}
    />
  )
}

export default KPIAdvanced
