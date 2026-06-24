import { Menu, Transition } from '@headlessui/react'
import {
  AdjustmentsVerticalIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import moment from 'moment'
import React, { Fragment, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import UsersAPI from 'src/_ezs/api/users.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { Button } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatString } from 'src/_ezs/utils/formatString'
import Swal from 'sweetalert2'
import {
  PickerAddEdit,
  PickerFilter,
  PickerImport,
  PickerRewardPenaltyType
} from './components'
import { PickerProvider } from 'src/_ezs/partials/picker'
import { Link } from 'react-router-dom'

function RewardPenalty(props) {
  const { CrStocks } = useAuth()

  const [filters, setFilters] = useState({
    StockID: CrStocks?.ID || null,
    from: '',
    to: '',
    UserID: '',
    ReceiverUserID: '',
    CustomType: '',
    tag: '',
    Pi: 1,
    Ps: 20
  })

  const { data, isLoading, isPreviousData, refetch } = useQuery({
    queryKey: ['ListRewardPenalty', filters],
    queryFn: async () => {
      let { data } = await UsersAPI.getRewardPenalty({
        cmd: 'get',
        '(filter)Dir': 0,
        '(filter)InOut': '',
        '(filter)tag': filters.tag || '2043,2051',
        '(filter)StockID': filters?.StockID || '',
        '(filter)from': filters?.from
          ? moment(filters.from).format('DD/MM/YYYY')
          : '',
        '(filter)to': filters?.to
          ? moment(filters.to).format('DD/MM/YYYY')
          : '',
        '(filter)CustomType': filters?.CustomType
          ? filters.CustomType.map(x => x.value).toString()
          : '',
        '(filter)UserID': filters?.UserID?.value || '',
        '(filter)ReceiverUserID': filters?.ReceiverUserID?.value || '',
        Pi: filters.Pi,
        Ps: filters.Ps
      })
      return data?.data
    },
    keepPreviousData: true
  })

  const deleteMutation = useMutation({
    mutationFn: async body => {
      let rs = await UsersAPI.deleteCashs(body)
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
      html: `Bạn có chắc chắn muốn xoá ${
        rowData?.SysTagID === 2043 ? 'thưởng' : 'phạt'
      } này ? Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await deleteMutation.mutateAsync(bodyFormData)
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
        key: 'Value',
        title: 'Số tiền',
        dataKey: 'Value',
        cellRenderer: ({ rowData }) => (
          <div
            className={clsx(
              'font-medium',
              rowData?.SysTagID === 2043 ? 'text-success' : 'text-danger'
            )}
          >
            {formatString.formatVND(rowData?.Value)}
          </div>
        ),
        width: 180,
        sortable: false,
        className: '!font-number'
        //align: 'center',
      },
      {
        key: 'CreatedDate',
        title: 'Ngày',
        dataKey: 'CreatedDate',
        width: 180,
        sortable: false,
        cellRenderer: ({ rowData }) =>
          moment(rowData?.CreateDate).format('HH:mm DD/MM/YYYY'),
        className: '!font-number'
      },
      {
        key: 'CustomType',
        title: 'Phân loại',
        dataKey: 'CustomType',
        width: 250,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Desc',
        title: 'Nội dung',
        dataKey: 'Desc',
        width: 300,
        sortable: false
      },
      {
        key: 'ReceiverName',
        title: 'Người nhận',
        dataKey: 'ReceiverName',
        width: 250,
        cellRenderer: ({ rowData }) => <div>{rowData.ReceiverName}</div>,
        sortable: false
      },
      {
        key: 'CreateName',
        title: 'Người tạo',
        dataKey: 'CreateName',
        width: 250,
        cellRenderer: ({ rowData }) => <div>{rowData.CreateName}</div>,
        sortable: false
      },
      {
        key: 'Action',
        title: 'Lựa chọn',
        dataKey: 'Action',
        width: 120,
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full gap-1.5">
            <PickerAddEdit initialValues={rowData}>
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
                  Cài đặt
                </Link>
              </li>
              <li>
                <div className="flex items-center">
                  <ChevronRightIcon className="w-3.5 text-muted2" />
                  <span className="ml-1 text-sm font-medium md:ml-2 dark:text-white">
                    Thưởng / phạt
                  </span>
                </div>
              </li>
            </ol>
          </nav>
          <div className="text-3xl font-extrabold dark:text-white">
            Quản lý thưởng / phạt
          </div>
        </div>
        <div className="flex gap-2.5 pb-1">
          <PickerImport>
            {({ open }) => (
              <Button
                onClick={open}
                type="button"
                className="flex items-center justify-center text-gray-900 border rounded border-gray-300 h-12 w-12 dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary hover:border-[#125933]"
              >
                <svg
                  className="w-7 h-7 text-[#125933]"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
                  <path d="M14 3v5h5" />
                  <rect x="7.5" y="10" width="9" height="5.5" rx="1" />
                  <path d="M10.5 10v5.5" />
                  <path d="M13.5 10v5.5" />
                  <path d="M7.5 12.75h9" />
                </svg>
              </Button>
            )}
          </PickerImport>
          <PickerFilter
            initialValues={filters}
            onChange={values => {
              setFilters(prevState => ({
                ...prevState,
                ...values,
                timeStamp: new Date().getTime()
              }))
            }}
          >
            {({ open }) => (
              <Button
                onClick={open}
                type="button"
                className="flex items-center justify-center w-12 h-12 text-gray-900 border rounded bg-light border-light dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary"
              >
                <AdjustmentsVerticalIcon className="w-7" />
              </Button>
            )}
          </PickerFilter>
          <PickerRewardPenaltyType>
            {({ open }) => (
              <button
                onClick={() => {
                  // if (!tong_hop?.hasRight) {
                  //   return toast.error(
                  //     'Bạn không có quyền thực hiện chức năng này.'
                  //   )
                  // }

                  open()
                }}
                type="button"
                className="flex items-center justify-center border border-[#d3d3d3] h-12 rounded bg-white hover:bg-[#f5f5f5] transiton-all px-4 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
              >
                <span className="hidden pr-2 text-sm font-medium font-number sm:block">
                  Phân loại
                </span>
                <Cog6ToothIcon className="w-5" />
              </button>
            )}
          </PickerRewardPenaltyType>

          <PickerProvider keys={['reward', 'penalty']}>
            {pickers => (
              <>
                <PickerAddEdit Type="reward">
                  {({ open }) => {
                    pickers.bind('reward', open)
                    return null
                  }}
                </PickerAddEdit>
                <PickerAddEdit Type="penalty">
                  {({ open }) => {
                    pickers.bind('penalty', open)
                    return null
                  }}
                </PickerAddEdit>
                <Menu as="div" className="relative mr-2.5">
                  <div>
                    <Menu.Button className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70">
                      Thêm mới
                      <ChevronDownIcon
                        className="w-5 h-5 ml-2 -mr-1 text-violet-200 hover:text-violet-100"
                        aria-hidden="true"
                      />
                    </Menu.Button>
                  </div>
                  <Transition
                    as={Fragment}
                    leave="transition ease-in duration-100"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                  >
                    <Menu.Items className="z-[1001] absolute right-0 rounded px-0 py-2 border-0 w-[220px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                      <div>
                        <Menu.Item>
                          <Button
                            onClick={() => pickers.open('reward')}
                            type="button"
                            className="w-full text-[15px] flex items-center !justify-start px-5 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                          >
                            Cộng tiền cho nhân viên
                          </Button>
                        </Menu.Item>
                        <Menu.Item>
                          <Button
                            onClick={() => pickers.open('penalty')}
                            type="button"
                            className="w-full text-[15px] flex items-center !justify-start px-5 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                          >
                            Thu tiền từ nhân viên
                          </Button>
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

export default RewardPenalty
