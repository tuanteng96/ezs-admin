import React, { useMemo, useState } from 'react'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import Select from 'react-select'
import { Button } from 'src/_ezs/partials/button'
import { useMutation, useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'
import { PickerAddEdit } from './components'
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import Swal from 'sweetalert2'
import { toast } from 'react-toastify'

let Options = [
  { label: 'Đang kích hoạt', value: '1' },
  { label: 'Ngừng kích hoạt', value: '0' }
]

function TagsOrder(props) {
  const { LayoutIframe } = useLayout()

  let [filters, setFilters] = useState({
    Status: ''
  })

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['TagsOrder', { filters }],
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('tagorder')
      let rs =
        data?.data?.length > 0 && data?.data[0].Value
          ? JSON.parse(data?.data[0].Value)
          : []
      if (filters?.Status) {
        rs = rs.filter(x => x.Status === filters?.Status)
      }

      return rs.sort((a, b) => a.Index - b.Index)
    },
    keepPreviousData: true
  })

  const deleteMutation = useMutation({
    mutationFn: async body => {
      let rs = await ConfigAPI.saveName(body)
      await refetch()
      return rs
    }
  })

  const onDelete = rowData => {
    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: 'Bạn muốn xoá ?',
      html: `Bạn có chắc chắn muốn xoá tags này ? Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const rs = await deleteMutation.mutateAsync({
          name: 'tagorder',
          body: JSON.stringify(data?.filter(x => x.ID !== rowData?.ID))
        })
        return rs
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        if (!result?.value?.data?.error) {
          toast.success('Xoá thành công.')
        } else {
          toast.error('Xảy ra lỗi không xác định.')
        }
      }
    })
  }

  const columns = useMemo(
    () => [
      {
        key: 'Title',
        title: 'Tên Tags',
        dataKey: 'Title',
        width: 300,
        flexGrow: 1,
        flexShrink: 0,
        sortable: false
      },
      {
        key: 'Status',
        title: 'Trạng thái',
        dataKey: 'Status',
        cellRenderer: ({ rowData }) => (
          <>
            {rowData?.Status === '1' ? (
              <div className="text-success">Đang kích hoạt</div>
            ) : (
              <div className="text-danger">Ngừng kích hoạt</div>
            )}
          </>
        ),
        width: 200,
        flexShrink: 0,
        sortable: false
      },
      {
        key: 'Action',
        title: 'Lựa chọn',
        dataKey: 'Action',
        width: 120,
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full gap-1.5">
            <PickerAddEdit data={rowData} Items={data || []} refetch={refetch}>
              {({ open }) => (
                <Button
                  onClick={open}
                  type="button"
                  className="flex items-center justify-center text-sm text-white transition rounded cursor-pointer w-9 h-9 bg-primary hover:bg-primaryhv"
                >
                  <PencilIcon className="w-5" />
                </Button>
              )}
            </PickerAddEdit>

            <Button
              type="button"
              onClick={() => onDelete(rowData)}
              className="flex items-center justify-center text-sm text-white transition rounded cursor-pointer w-9 h-9 bg-danger hover:bg-dangerhv"
            >
              <TrashIcon className="w-5" />
            </Button>
          </div>
        ),
        sortable: false,
        headerClassNames: 'center',
        flexShrink: 0,
        frozen: 'right'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  )

  return (
    <div className="h-full bg-white">
      <div className="flex flex-col h-full p-4 mx-auto xl:px-8 xl:pt-8 xl:pb-5 max-w-7xl">
        {!LayoutIframe && (
          <div className="flex flex-col justify-between mb-5">
            <div className="text-3xl font-bold dark:text-white">
              Tags đơn hàng
            </div>
            <div className="mt-1">Quản lý tất cả các tags của đơn hàng</div>
          </div>
        )}
        <div className="flex justify-between gap-4 mb-4">
          <div className="flex-1 max-w-[350px]">
            <Select
              isClearable
              className="select-control"
              classNamePrefix="select"
              options={Options || []}
              value={
                filters.Status
                  ? Options.filter(x => x.value === filters.Status)
                  : null
              }
              onChange={val => {
                setFilters(prevSate => ({
                  ...prevSate,
                  Status: val?.value || ''
                }))
              }}
              placeholder="Chọn trạng thái"
              noOptionsMessage={() => 'Không có dữ liệu'}
            />
          </div>
          <div>
            <PickerAddEdit Items={data || []} refetch={refetch}>
              {({ open }) => (
                <Button
                  onClick={open}
                  type="sumbit"
                  className="relative flex items-center h-12 px-4 font-medium text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
                >
                  Thêm mới
                </Button>
              )}
            </PickerAddEdit>
          </div>
        </div>
        <ReactBaseTable
          wrapClassName="grow"
          fixed={false}
          rowKey="ID"
          columns={columns || []}
          data={data || []}
          rowHeight={70}
          estimatedRowHeight={70}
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

export default TagsOrder
