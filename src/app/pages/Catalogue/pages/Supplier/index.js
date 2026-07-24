import {
  AdjustmentsVerticalIcon,
  Bars3Icon,
  MagnifyingGlassIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import { identity, pickBy } from 'lodash-es'
import React, { useEffect, useMemo, Fragment } from 'react'
import {
  Outlet,
  createSearchParams,
  useLocation,
  useNavigate
} from 'react-router-dom'
import { useAuth } from 'src/_ezs/core/Auth'
import useQueryParams from 'src/_ezs/hooks/useQueryParams'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { PickerAddEdit } from './components'
import { Button } from 'src/_ezs/partials/button'
import Swal from 'sweetalert2'
import { toast } from 'react-toastify'
import { Menu, Transition } from '@headlessui/react'
import clsx from 'clsx'
import WarehouseAPI from 'src/_ezs/api/warehouse.api'
import { useCatalogue } from '../../CatalogueLayout'
import { useState } from 'react'

function Supplier(props) {
  const { CrStocks } = useAuth()
  const { openMenu } = useCatalogue()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const queryParams = useQueryParams()

  const [Key, setKey] = useState('')
  const [debouncedKey, setDebouncedKey] = useState('')

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedKey(Key.trim())
    }, 500)

    return () => clearTimeout(timeoutId)
  }, [Key])

  const queryConfig = {
    cmd: 'get',
    Pi: queryParams.Pi || 1,
    Ps: queryParams.Ps || 15,
    StockID: queryParams.StockID || CrStocks?.ID,
    Type: queryParams.Type || ''
  }

  const { data, isLoading, isPreviousData, refetch } = useQuery({
    queryKey: ['ListSupplier', { queryConfig, Key: debouncedKey }],
    queryFn: async () => {
      let newQueryConfig = {
        cmd: queryConfig.cmd,
        Pi: queryConfig.Pi,
        Ps: queryConfig.Ps,
        '(filter)StockID': queryConfig.StockID,
        '(filter)Type': queryConfig.Type,
        '(filter)Key': debouncedKey
      }
      let { data } = await WarehouseAPI.getListSupplier(newQueryConfig)
      return {
        data: data?.data?.list || [],
        PCount: data?.data?.PCount || 1
      }
    },
    keepPreviousData: true
  })

  const deleteMutation = useMutation({
    mutationFn: body => WarehouseAPI.deleteSupplier(body)
  })

  const onDelete = item => {
    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: 'Xác nhận xóa ?',
      html: `Bạn chắc chắn muốn thực hiện xóa <b class="text-danger">${item.Title}</b> này ?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xóa ngay',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        var bodyFormData = new FormData()
        bodyFormData.append('[ID]', item.ID)
        const data = await deleteMutation.mutateAsync(bodyFormData)
        await refetch()
        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        toast.success('Xóa thành công.')
      }
    })
  }

  const columns = useMemo(
    () => [
      {
        key: 'Code',
        title: 'Mã',
        dataKey: 'Code',
        width: 180,
        sortable: false,
        cellRenderer: ({ rowData }) => rowData.Code
      },
      {
        key: 'Title',
        title: 'Tên nhà cung cấp, đại lý',
        dataKey: 'Title',
        width: 250,
        sortable: false
      },
      {
        key: 'Phone',
        title: 'Số điện thoại',
        dataKey: 'Phone',
        width: 180,
        sortable: false
      },
      {
        key: 'Type',
        title: 'Phân loại',
        dataKey: 'Type',
        cellRenderer: ({ rowData }) =>
          rowData.Type === 'NCC' ? 'Nhà cung cấp' : 'Đại lý',
        width: 150,
        sortable: false
      },
      {
        key: 'Address',
        title: 'Địa chỉ',
        dataKey: 'Address',
        width: 300,
        cellRenderer: ({ rowData }) => rowData.Address,
        sortable: false
      },
      {
        key: 'Desc',
        title: 'Ghi chú',
        dataKey: 'Desc',
        width: 300,
        sortable: false
      },
      {
        key: 'Action',
        title: '#',
        dataKey: 'Action',
        headerClassNames: () => 'justify-center',
        width: 120,
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <PickerAddEdit data={rowData}>
              {({ open }) => (
                <button
                  onClick={open}
                  type="button"
                  className="bg-primary hover:bg-primaryhv text-white mx-[2px] text-sm cursor-pointer p-2.5 transition rounded"
                >
                  <PencilIcon className="w-4" />
                </button>
              )}
            </PickerAddEdit>
            <button
              type="button"
              className="bg-danger hover:bg-dangerhv text-white mx-[2px] text-sm cursor-pointer p-2.5 transition rounded"
              onClick={() => onDelete(rowData)}
            >
              <TrashIcon className="w-4" />
            </button>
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
    <div className="flex flex-col h-full p-4 mx-auto lg:px-8 lg:pt-8 lg:pb-5 max-w-7xl">
      <div className="flex items-end justify-between mb-5">
        <div className="pr-3">
          <div className="text-xl font-bold sm:text-3xl dark:text-white">
            Nhà cung cấp, đại lý
          </div>
          <div className="mt-1.5 hidden sm:block">
            Quản lý tất cả các nhà cung cấp, đại lý
          </div>
        </div>
        <div className="flex sm:gap-2.5 gap-1 sm:pb-1">
          <div className="relative flex-1">
            <div className="absolute top-0 left-0 flex items-center justify-center h-full pointer-events-none w-11 text-muted2">
              <MagnifyingGlassIcon className="w-5" />
            </div>
            <input
              className="border border-[#d3d3d3] h-12 rounded pl-11 text-[14px] focus:border-primary transiton-all w-full md:max-w-[250px] md:min-w-[250px] xl:max-w-[350px] xl:min-w-[350px] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
              type="text"
              placeholder="Nhập từ khoá ..."
              value={Key}
              onChange={e => {
                setKey(e.target.value)
              }}
            />
            {isLoading && (
              <div
                role="status"
                className="absolute top-0 right-0 flex items-center justify-center w-12 h-full"
              >
                <svg
                  aria-hidden="true"
                  className="w-6 text-gray-200 animate-spin fill-primary"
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
            )}
          </div>
          <Menu as="div" className="relative">
            <div>
              <Menu.Button className="flex items-center justify-center w-10 h-10 text-gray-900 border rounded bg-light border-light sm:w-12 sm:h-12 dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary">
                <AdjustmentsVerticalIcon className="w-6 sm:w-7" />
              </Menu.Button>
            </div>
            <Transition
              as={Fragment}
              leave="transition ease-in duration-100"
              leaveFrom="opacity-100"
              leaveTo="opacity-0"
            >
              <Menu.Items className="z-[1001] absolute rounded px-0 py-2 border-0 w-[180px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                <div>
                  <Menu.Item>
                    <div
                      className={clsx(
                        'w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white',
                        queryConfig.Type === '' && 'text-primary bg-[#F4F6FA]'
                      )}
                      onClick={() =>
                        navigate({
                          pathname: pathname,
                          search: createSearchParams(
                            pickBy(
                              {
                                ...queryConfig,
                                Type: ''
                              },
                              identity
                            )
                          ).toString()
                        })
                      }
                    >
                      Tất cả
                    </div>
                  </Menu.Item>
                  <Menu.Item>
                    <div
                      className={clsx(
                        'w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white',
                        queryConfig.Type === 'NCC' &&
                          'text-primary bg-[#F4F6FA]'
                      )}
                      onClick={() =>
                        navigate({
                          pathname: pathname,
                          search: createSearchParams(
                            pickBy(
                              {
                                ...queryConfig,
                                Type: 'NCC'
                              },
                              identity
                            )
                          ).toString()
                        })
                      }
                    >
                      Nhà cung cấp
                    </div>
                  </Menu.Item>
                  <Menu.Item>
                    <div
                      className={clsx(
                        'w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white',
                        queryConfig.Type === 'DAI_LY' &&
                          'text-primary bg-[#F4F6FA]'
                      )}
                      onClick={() =>
                        navigate({
                          pathname: pathname,
                          search: createSearchParams(
                            pickBy(
                              {
                                ...queryConfig,
                                Type: 'DAI_LY'
                              },
                              identity
                            )
                          ).toString()
                        })
                      }
                    >
                      Đại lý
                    </div>
                  </Menu.Item>
                </div>
              </Menu.Items>
            </Transition>
          </Menu>
          <PickerAddEdit>
            {({ open }) => (
              <Button
                onClick={open}
                type="button"
                className="relative flex items-center justify-center w-10 h-10 text-white transition rounded shadow-lg sm:w-12 sm:h-12 md:w-auto md:px-4 bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
              >
                <span className="hidden md:block">Thêm mới</span>
                <PlusIcon className="w-6 sm:w-7 md:hidden" />
              </Button>
            )}
          </PickerAddEdit>
          <button
            className="relative flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70 ml-1 sm:ml-2.5 xl:hidden"
            onClick={openMenu}
          >
            <Bars3Icon className="w-6 sm:w-7" />
          </button>
        </div>
      </div>
      <ReactBaseTable
        pagination
        wrapClassName="grow"
        rowKey="ID"
        columns={columns}
        data={data?.data || []}
        //estimatedRowHeight={96}
        rowHeight={75}
        emptyRenderer={() =>
          !isLoading && (
            <div className="flex items-center justify-center h-full">
              Không có dữ liệu.
            </div>
          )
        }
        isPreviousData={isPreviousData}
        loading={isLoading || isPreviousData}
        pageCount={data?.PCount}
        pageOffset={Number(queryConfig.Pi)}
        pageSizes={Number(queryConfig.Ps)}
        onChange={({ pageIndex, pageSize }) => {
          navigate({
            pathname: pathname,
            search: createSearchParams(
              pickBy(
                {
                  ...queryConfig,
                  Pi: pageIndex,
                  Ps: pageSize
                },
                identity
              )
            ).toString()
          })
        }}
      />
      <Outlet />
    </div>
  )
}

export default Supplier
