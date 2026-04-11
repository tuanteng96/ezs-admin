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
import { useAuth } from 'src/_ezs/core/Auth'
import { Button, ButtonAs } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatString } from 'src/_ezs/utils/formatString'
import Swal from 'sweetalert2'
import { PickerProvider } from 'src/_ezs/partials/picker'
import { Link } from 'react-router-dom'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { PickerAddEdit, PickerConfig } from './components'

function Groups(props) {
  const { CrStocks } = useAuth()

  const [filters, setFilters] = useState({
    StockID: CrStocks?.ID || null,
    Pi: 1,
    Ps: 20
  })

  const { data, isLoading, isPreviousData, refetch, isFetching } = useQuery({
    queryKey: ['ListMemberGroups', filters],
    queryFn: async () => {
      let { data } = await SettingsAPI.getMemberGroups({
        cmd: 'get',
        '(filter)StockID': filters?.StockID || '',
        sort: '[Point] desc',
        Pi: filters.Pi,
        Ps: filters.Ps
      })

      let lists = data?.data?.list || []

      if (lists && lists.length > 0) {
        let { data: Counts } = await SettingsAPI.postMemberGroups({
          params: {
            cmd: 'StockMembers'
          },
          body: JSON.stringify({
            ids: lists.map(x => x.ID).join(',')
          })
        })

        lists = lists.map(item => {
          let index = Counts?.data?.findIndex(
            x => x.StockID === filters?.StockID && x.MemberGroupID === item.ID
          )
          return {
            ...item,
            MemberCount: index > -1 ? Counts?.data[index].N : ''
          }
        })
      }

      return data?.data ? { ...data?.data, list: lists } : {}
    },
    keepPreviousData: true
  })

  const deleteMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.postMemberGroups(body)
      await refetch()
      return rs
    }
  })

  const onDelete = rowData => {
    let bodyFormData = new FormData()
    bodyFormData.append('ID', rowData?.ID)

    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: 'Bạn muốn xoá ?',
      html: `Bạn có chắc chắn muốn xoá nhóm ${rowData?.Title} này ? Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await deleteMutation.mutateAsync({
          params: {
            cmd: 'delete'
          },
          body: bodyFormData
        })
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

  const onReset = () => {
    Swal.fire({
      customClass: {
        confirmButton: '!bg-primary'
      },
      title: 'Cập nhật nhóm cho thành viên.',
      html: `Bạn có chắc chắn muốn cập nhật nhóm cho danh sách thành viên? Cẩn thận, rà soát ký các khoản thanh toán, nạp ví, tránh làm mất quyền lợi thành viên. Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Cập nhật',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await deleteMutation.mutateAsync({
          params: {
            cmd: 'refresh'
          },
          body: null
        })
        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        if (!result?.value?.data?.error) {
          toast.success('Cập nhật nhóm khách hàng thành công.')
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
        key: 'Title',
        title: 'Tên nhóm',
        dataKey: 'Title',
        width: 280,
        sortable: false,
        className: '!font-number',
        flexGrow: 1
        //align: 'center',
      },
      {
        key: 'Point',
        title: 'Ngưỡng',
        dataKey: 'Point',
        width: 200,
        sortable: false,
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData?.Point),
        className: '!font-number'
      },
      {
        key: 'MemberCount',
        title: 'Thành viên',
        dataKey: 'MemberCount',
        width: 200,
        sortable: false
      },
      {
        key: 'Color',
        title: 'Màu đại diện',
        dataKey: 'Color',
        width: 250,
        cellRenderer: ({ rowData }) => (
          <div>
            {rowData.Color ? (
              <div className="flex items-center gap-2 font-number">
                <div
                  className="rounded w-7 h-7 border-[3px] border-gray-300"
                  style={{
                    background: rowData.Color
                  }}
                ></div>
                <div className="text-gray-700">{rowData.Color}</div>
              </div>
            ) : (
              <></>
            )}
          </div>
        ),
        sortable: false
      },
      {
        key: 'Action',
        title: 'Lựa chọn',
        dataKey: 'Action',
        width: 120,
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full gap-1.5">
            <PickerAddEdit data={rowData}>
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
    []
  )

  //   let [key, setKey] = useState('')
  //   let [content, setContent] = useState('')
  //   const onSearch = async () => {
  //     const API_KEY = 'AIzaSyChwzioV_Uvb78MjxT5_48gy8US1OJ1NB8'

  //     const res = await fetch(
  //       `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
  //       {
  //         method: 'POST',
  //         headers: {
  //           'Content-Type': 'application/json'
  //         },
  //         body: JSON.stringify({
  //           contents: [
  //             {
  //               parts: [{ text: key }]
  //             }
  //           ]
  //         })
  //       }
  //     )

  //     const data = await res.json()

  //     setContent(
  //       data.candidates?.[0]?.content?.parts?.map(p => p.text)?.join('') || ''
  //     )
  //   }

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
                    Nhóm khách hàng
                  </span>
                </div>
              </li>
            </ol>
          </nav>
          <div className="text-3xl font-extrabold dark:text-white">
            Quản lý nhóm khách hàng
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
                Thêm mới
              </Button>
            )}
          </PickerAddEdit>

          <PickerProvider keys={['config', 'penalty']}>
            {pickers => (
              <>
                <PickerConfig data={data?.Condts}>
                  {({ open }) => {
                    pickers.bind('config', open)
                    return null
                  }}
                </PickerConfig>
                {/*<PickerAddEdit Type="penalty">
                  {({ open }) => {
                    pickers.bind('penalty', open)
                    return null
                  }}
                </PickerAddEdit> */}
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
                    <Menu.Items className="z-[1001] absolute right-0 rounded px-0 py-2 border-0 w-[250px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                      <div>
                        <Menu.Item>
                          <ButtonAs
                            onClick={() => pickers.open('config')}
                            type="button"
                            className="text-left w-full text-[15px] flex items-center !justify-start px-5 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                          >
                            Cấu hình tự động lên cấp
                          </ButtonAs>
                        </Menu.Item>
                        <Menu.Item>
                          <ButtonAs
                            onClick={() => onReset()}
                            type="button"
                            className="text-left w-full text-[15px] flex items-center !justify-start px-5 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                          >
                            Cập nhật nhóm khách hàng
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
      {/* <div className="mb-4">
        <div className="flex gap-2">
          <input
            className="flex-1 px-3.5 py-3 placeholder:font-normal font-medium text-gray-800 transition bg-white autofill:bg-white border rounded outline-none dark:bg-site-aside disabled:bg-gray-200 disabled:border-gray-200 dark:disabled:bg-graydark-200 dark:text-graydark-700 border-gray-300 dark:border-graydark-400 focus:border-primary dark:focus:border-primary"
            type="text"
            value={key}
            onChange={e => {
              setKey(e.target.value)
            }}
          />
          <button
            className="relative flex items-center justify-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
            type="button"
            onClick={onSearch}
          >
            Bắt đầu
          </button>
        </div>
        <div className="mt-2">
          <textarea
            value={content}
            rows={6}
            className="w-full px-3.5 py-3 placeholder:font-normal font-medium text-gray-800 transition bg-white autofill:bg-white border rounded outline-none dark:bg-site-aside disabled:bg-gray-200 disabled:border-gray-200 dark:disabled:bg-graydark-200 dark:text-graydark-700 border-gray-300 dark:border-graydark-400 focus:border-primary dark:focus:border-primary"
          ></textarea>
        </div>
      </div> */}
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

export default Groups
