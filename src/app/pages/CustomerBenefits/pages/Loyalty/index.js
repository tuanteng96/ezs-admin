import { Menu, Transition } from '@headlessui/react'
import {
  ArrowPathIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import React, { Fragment, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { Button, ButtonAs } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatString } from 'src/_ezs/utils/formatString'
import Swal from 'sweetalert2'
import { PickerProvider } from 'src/_ezs/partials/picker'
import { Link } from 'react-router-dom'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { PickerAddEdit } from './components'

var typeText = {
  MUA_HANG: 'Tính lũy chung',
  MUA_HANG_DANHMUC: 'Tích lũy theo danh mục sp/dv',
  MUA_HANG_SANPHAM: 'Tích lũy theo sp/dv',
  GIOI_THIEU: 'Giới thiệu chung',
  GIOI_THIEU_SANPHAM: 'Giới thiệu theo sp/dv',
  GIOI_THIEU_DANHMUC: 'Giới thiệu theo danh mục sp/dv'
}

function Loyalty(props) {
  const [filters, setFilters] = useState({
    Pi: 1,
    Ps: 20
  })

  const { data, isLoading, isPreviousData, refetch, isFetching } = useQuery({
    queryKey: ['ListMemberLoyalty', filters],
    queryFn: async () => {
      let { data } = await SettingsAPI.getMemberConfigs({
        Pi: filters.Pi,
        Ps: filters.Ps,
        Type: 'MUA_HANG'
      })

      return data?.data ? { ...data?.data } : {}
    },
    keepPreviousData: true
  })

  const deleteMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.deleteMemberConfigs(body)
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
      html: `Bạn có chắc chắn muốn xoá cài đặt tích luỹ này ? Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await deleteMutation.mutateAsync({ delete: rowData })
        return data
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
        key: 'ID',
        title: 'ID',
        dataKey: 'ID',
        width: 100,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Type',
        title: 'Loại',
        dataKey: 'Type',
        width: 300,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          switch (rowData.Type) {
            case 'MUA_HANG_SANPHAM':
              return typeText[rowData.Type]
            default:
              return typeText[rowData.Type] || '--'
          }
        }
        //align: 'center',
      },
      {
        key: 'Title',
        title: 'Nhóm / Khách hàng',
        dataKey: 'Title',
        width: 280,
        sortable: false,
        className: '!font-number',
        //flexGrow: 1,
        cellRenderer: ({ rowData }) => {
          if (data?.MGs) {
            var id = parseInt(rowData.GroupMemberID) || 0
            if (data?.MGs.length > 0) {
              for (var i = 0; i < data?.MGs.length; i++) {
                if (data?.MGs[i].ID === id) {
                  return data?.MGs[i].Title
                }
              }
            }
          }
          return <>Tất cả</>
        }
        //align: 'center',
      },
      {
        key: 'NG',
        title: 'NG',
        dataKey: 'NG',
        width: 180,
        sortable: false,
        cellRenderer: ({ rowData }) =>
          rowData?.NG <= 100
            ? `${rowData?.NG}%`
            : `${formatString.formatVND(rowData?.NG)}`,
        className: '!font-number'
      },
      {
        key: 'KM',
        title: 'KM',
        dataKey: 'KM',
        width: 180,
        sortable: false,
        cellRenderer: ({ rowData }) =>
          rowData?.KM <= 100
            ? `${rowData?.KM}%`
            : `${formatString.formatVND(rowData?.KM)}`,
        className: '!font-number'
      },
      {
        key: 'OnCateIDs',
        title: 'Áp dụng',
        dataKey: 'OnCateIDs',
        width: 300,
        cellRenderer: ({ rowData }) => {
          if (rowData.OnCateIDs) {
            var v = rowData.OnCateIDs
            var s = `${v}`
              .split(',')
              .map(x => {
                var tt = ''

                data.Types &&
                  data.Types.every(t => {
                    if (t.ID === parseInt(x)) {
                      tt = t.Title
                      return false
                    }
                    return true
                  })

                return tt
              })
              .join(', ')
            return `Danh mục : ${s}`
          }

          if (rowData.OnProdTitle) {
            return `SP/DV:${rowData.OnProdTitle}`
          }

          return '--'
        },
        sortable: false
      },
      {
        key: 'Action',
        title: 'Lựa chọn',
        dataKey: 'Action',
        width: 120,
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full gap-1.5">
            <PickerAddEdit
              MemberGroups={data?.MGs || []}
              Types={data?.Types || []}
              data={rowData}
            >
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
        frozen: 'right'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data]
  )

  return (
    <div className="flex flex-col h-full px-8 pt-8 pb-5 mx-auto max-w-7xl">
      <div className="flex items-end justify-between mb-5">
        <div>
          <nav className="flex mb-1.5" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-2">
              <li className="inline-flex items-center">
                <Link
                  to=""
                  className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-blue-600 dark:text-gray-400 dark:hover:text-white"
                >
                  Quyền lợi
                </Link>
              </li>
              <li>
                <div className="flex items-center">
                  <ChevronRightIcon className="w-3.5 text-muted2" />
                  <span className="ml-1 text-sm font-medium md:ml-2 dark:text-white">
                    Tích luỹ mua hàng
                  </span>
                </div>
              </li>
            </ol>
          </nav>
          <div className="text-3xl font-extrabold dark:text-white">
            Tích luỹ mua hàng
          </div>
        </div>
        <div className="flex gap-2.5 pb-1">
          <Button
            disabled={isFetching}
            onClick={refetch}
            type="button"
            className="flex items-center justify-center w-12 h-12 text-gray-900 border rounded bg-light border-light dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary disabled:opacity-50"
          >
            <ArrowPathIcon
              className={clsx('w-6', isFetching && 'animate-spin')}
            />
          </Button>
          <PickerAddEdit>
            {({ open }) => (
              <Button
                onClick={open}
                type="button"
                className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
              >
                Thêm mới cài đặt
              </Button>
            )}
          </PickerAddEdit>

          <PickerProvider keys={['config', 'penalty']}>
            {pickers => (
              <>
                <Menu as="div" className="relative">
                  <div>
                    <Menu.Button className="flex items-center justify-center text-gray-900 border rounded border-gray-300 h-12 w-12 dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary hover:border-[#125933]">
                      <Cog6ToothIcon className="w-6" />
                    </Menu.Button>
                  </div>
                  <Transition
                    as={Fragment}
                    leave="transition ease-in duration-100"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                  >
                    <Menu.Items className="z-[1001] absolute right-0 rounded px-0 py-2 border-0 w-[200px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                      <div>
                        <Menu.Item>
                          <ButtonAs
                            onClick={() =>
                              (window.top.location.href =
                                '/admin/?v2=clients/settings-point')
                            }
                            type="button"
                            className="text-left w-full text-[15px] flex items-center !justify-start px-5 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                          >
                            Cài đặt tích điểm
                          </ButtonAs>
                        </Menu.Item>
                        <Menu.Item>
                          <ButtonAs
                            onClick={() =>
                              (window.top.location.href =
                                '/admin/?v2=settings/point-voucher')
                            }
                            type="button"
                            className="text-left w-full text-[15px] flex items-center !justify-start px-5 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                          >
                            Cài đặt đổi thưởng
                          </ButtonAs>
                        </Menu.Item>
                      </div>
                    </Menu.Items>
                  </Transition>
                </Menu>
              </>
            )}
          </PickerProvider>
        </div>
      </div>
      <ReactBaseTable
        fixed={false}
        pagination
        wrapClassName="grow"
        rowKey="ID"
        columns={columns}
        data={data?.list || []}
        rowHeight={60}
        emptyRenderer={() =>
          !isLoading && (
            <div className="flex items-center justify-center h-full">
              Không có dữ liệu
            </div>
          )
        }
        isPreviousData={isPreviousData}
        loading={isLoading || isPreviousData}
        pageCount={data?.PCount}
        pageOffset={Number(data?.Pi || 1)}
        pageSizes={Number(data?.Ps || 1)}
        onChange={({ pageIndex, pageSize }) => {
          setFilters(prevState => ({
            ...prevState,
            Pi: pageIndex,
            Ps: pageSize
          }))
        }}
      />
    </div>
  )
}

export default Loyalty
