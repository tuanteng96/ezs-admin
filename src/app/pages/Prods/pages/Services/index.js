import {
  AdjustmentsVerticalIcon,
  BanknotesIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CircleStackIcon,
  Cog6ToothIcon,
  CreditCardIcon,
  EllipsisVerticalIcon,
  MagnifyingGlassIcon,
  ScaleIcon,
  PlusCircleIcon,
  TrashIcon,
  XCircleIcon
} from '@heroicons/react/24/outline'
import { Square3Stack3DIcon } from '@heroicons/react/24/solid'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import Tooltip from 'rc-tooltip'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { ImageLazy } from 'src/_ezs/partials/images'
import { toAbsolutePath } from 'src/_ezs/utils/assetPath'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { formatString } from 'src/_ezs/utils/formatString'
import Swal from 'sweetalert2'
import { useProds } from '../../ProdsLayout'
import {
  PickerAddEdit,
  PickerCare,
  PickerCombosAddEdit,
  PickerConsumableMaterials,
  PickerFilter,
  PickerNailsAddEdit,
  PickerRootAddEdit
} from './components'
import {
  PickerCatalogue,
  PickerSettingsCommission,
  PickerSettingsUnits,
  PickerSettingsImages,
  PickerSettingsTourSalary
} from '../../components'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { Link, useParams } from 'react-router-dom'
import useInfiniteScroll from 'react-infinite-scroll-hook'
import { NotFound } from 'src/_ezs/layout/components/notfound'
import useDebounce from 'src/_ezs/hooks/useDebounce'
import Text from 'react-texty'

import { PickerProvider } from 'src/_ezs/partials/picker'
import clsx from 'clsx'
import Disclosure from 'src/_ezs/partials/Disclosure'

let initials = {
  prods: 1,
  pi: 1,
  ps: 20,
  manu: '',
  byStock: '',
  is_service: 0,
  is_fee: 0,
  key: '',
  display: '1',
  byPublic: '',
  rightApp: '',
  v: 2,
  is_sale: 0,
  ServiceOrFee: 1,
  skip_display: 1,
  Status: '',
  keyValue: ''
}

const MAX_LENGTH = 3

function ServicesPage(props) {
  let { CateID, CateSubID } = useParams()

  const { ReadCate, ReadApp_type } = useRoles(['ReadCate', 'ReadApp_type'])
  let { MenuActive, SubActive } = useProds()
  const [key, setKey] = useState('')
  const skipDebouncedKeySyncRef = useRef(false)
  const debouncedKey = useDebounce(key, 500)

  let [filters, setFilters] = useState({
    ...initials,
    typeid: SubActive || MenuActive
  })

  const requestFilters = useMemo(() => {
    const { keyValue, ...rest } = filters
    return rest
  }, [filters])

  useEffect(() => {
    if (skipDebouncedKeySyncRef.current) {
      skipDebouncedKeySyncRef.current = false
      return
    }

    setFilters(prevState => {
      const isSameKey = prevState.key === debouncedKey
      const hasKeyValue = Boolean(prevState.keyValue)

      if (isSameKey && !hasKeyValue) return prevState

      return {
        ...prevState,
        ...initials,
        typeid: SubActive
          ? filters?.typeid || SubActive || MenuActive
          : MenuActive,
        key: debouncedKey,
        keyValue: '',
        display: debouncedKey ? '' : initials.display,
        ...(isSameKey && hasKeyValue ? { timeStamp: new Date().getTime() } : {})
      }
    })

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKey])

  useEffect(() => {
    setFilters(prevState => ({
      ...prevState,
      typeid: SubActive || MenuActive,
      key: debouncedKey
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [SubActive, MenuActive])

  const { data, isLoading, isFetching, refetch, fetchNextPage, hasNextPage } =
    useInfiniteQuery({
      queryKey: ['ListProdsServices', { filters: requestFilters }],
      queryFn: async ({ pageParam = 1 }) => {
        let rs = await ProdsAPI.get({
          ...requestFilters,
          typeid:
            typeof requestFilters?.typeid === 'object' &&
            requestFilters?.typeid !== null
              ? requestFilters?.typeid?.value
              : requestFilters?.typeid || CateSubID || CateID,
          manu: requestFilters?.manu?.value || '',
          byStock: requestFilters?.byStock || '',
          skip_display: !requestFilters.display ? '1' : '0',
          pi: pageParam
        })

        let newLists = [...(rs?.data?.data?.list || [])]

        if (newLists && newLists.length > 0) {
          var bodyFormData = new FormData()
          bodyFormData.append('ids', newLists.map(x => x.ID).toString())
          bodyFormData.append('sale', false)
          bodyFormData.append('bystock', filters?.byStock || '')
          bodyFormData.append('x', '1')
          bodyFormData.append(
            'filters',
            JSON.stringify({
              ...requestFilters,
              typeid:
                typeof requestFilters?.typeid === 'object' &&
                requestFilters?.typeid !== null
                  ? requestFilters?.typeid?.value
                  : requestFilters?.typeid || CateSubID || CateID,
              manu: requestFilters?.manu?.value || '',
              byStock: requestFilters?.byStock || '',
              skip_display: !requestFilters.display ? '1' : '0',
              pi: pageParam,
              key: ''
            })
          )

          if (filters?.display === '2') {
            bodyFormData.append('OnStocks', 'Empty')
          } else if (!filters?.display || filters?.display === '') {
            bodyFormData.append('OnStocks', '')
          }

          let { data } = await ProdsAPI.getListIds(bodyFormData)
          if (data?.data && data?.data.length > 0) {
            for (let item of data?.data) {
              let index = newLists.findIndex(x => x.ID === item.id)
              if (index > -1)
                newLists[index]['Items'] = item.items
                  ? (() => {
                      const keyword = formatString.removeVietnameseTones(
                        filters.key || ''
                      )

                      const items = item.items.map(x => ({ ...x }))

                      const matchedItems = items.filter(x =>
                        formatString
                          .removeVietnameseTones(x.Title || '')
                          .includes(keyword)
                      )

                      return keyword && matchedItems.length > 0
                        ? matchedItems
                        : items
                    })()
                  : null
            }
          }
        }

        return {
          ...rs?.data?.data,
          list: newLists
        }
      },
      getNextPageParam: (lastPage, pages) =>
        lastPage.pi === lastPage.pcount ? undefined : lastPage.pi + 1
    })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'list')

  const deleteProdsIDMutation = useMutation({
    mutationFn: body => ProdsAPI.deleteProdsID(body)
  })

  const deleteProdsOriginMutation = useMutation({
    mutationFn: body => ProdsAPI.getInitialProdId(body)
  })

  const recheckProdsIDMutation = useMutation({
    mutationFn: body => ProdsAPI.getInitialProdId(body)
  })

  const onDelete = async item => {
    if (!ReadCate?.hasRight) {
      toast.error('Bạn không có quyền truy cập chức năng này.')
    } else {
      toast.loading('Đang kiểm tra ...', {
        icon: (
          <div className="absolute left-4 top-2/4 -translate-y-2/4">
            <svg
              aria-hidden="true"
              className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600"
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
          </div>
        )
      })

      var bodyFormData = new FormData()
      bodyFormData.append('delete', item?.ID)
      bodyFormData.append('precheck', '1')

      let recheck = await recheckProdsIDMutation.mutateAsync(bodyFormData)

      toast.dismiss()

      if (recheck?.data?.error) {
        Swal.fire({
          customClass: {
            confirmButton: '!bg-danger'
          },
          title: 'Xóa dịch vụ ?',
          html: `<span class="text-danger">Dịch vụ ${item?.Title} đã phát sinh giao dịch. Bạn không thể xóa vĩnh viễn mà chỉ có thể chuyển về chế độ Ngừng Kinh doanh.</span>`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Ngừng kinh doanh',
          cancelButtonText: 'Đóng',
          reverseButtons: true,
          showLoaderOnConfirm: true,
          preConfirm: async () => {
            var formData = new FormData()
            formData.append('hidden', item?.ID)
            const data = await recheckProdsIDMutation.mutateAsync(formData)
            await refetch()
            return data
          },
          allowOutsideClick: () => !Swal.isLoading()
        }).then(result => {
          if (result.isConfirmed) {
            if (!result?.value?.data?.error) {
              toast.success('Đã xóa dịch vụ.')
            } else {
              toast.error('Xảy ra lỗi không xác định.')
            }
          }
        })
      } else {
        Swal.fire({
          customClass: {
            confirmButton: '!bg-danger'
          },
          title: 'Xóa dịch vụ ?',
          html: `Bạn có chắc chắn muốn xoá dịch vụ <span class="text-primary font-medium">${item?.Title}</span>? Hành động này không thể được hoàn tác.`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Thực hiện',
          cancelButtonText: 'Đóng',
          reverseButtons: true,
          showLoaderOnConfirm: true,
          preConfirm: async () => {
            const dataDelete = {
              delete: [item?.ID]
            }
            const data = await deleteProdsIDMutation.mutateAsync(dataDelete)
            await refetch()
            return data
          },
          allowOutsideClick: () => !Swal.isLoading()
        }).then(result => {
          if (result.isConfirmed) {
            if (!result?.value?.data?.error) {
              toast.success('Đã xóa dịch vụ.')
            } else {
              toast.error('Xảy ra lỗi không xác định.')
            }
          }
        })
      }
    }
  }

  const onDeleteOrigin = async item => {
    if (!ReadCate?.hasRight) {
      toast.error('Bạn không có quyền truy cập chức năng này.')
    } else {
      toast.loading('Đang kiểm tra ...', {
        icon: (
          <div className="absolute left-4 top-2/4 -translate-y-2/4">
            <svg
              aria-hidden="true"
              className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600"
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
          </div>
        )
      })

      var bodyFormData = new FormData()
      bodyFormData.append('delete', item?.ID)
      bodyFormData.append('precheck', '1')

      let recheck = await recheckProdsIDMutation.mutateAsync(bodyFormData)

      toast.dismiss()

      if (recheck?.data?.error) {
        Swal.fire({
          customClass: {
            confirmButton: '!bg-danger'
          },
          title: 'Xóa dịch vụ ?',
          html: `<span class="text-danger">Dịch vụ ${item?.Title} đã phát sinh giao dịch. Bạn không thể xóa vĩnh viễn mà chỉ có thể chuyển về chế độ Ngừng Kinh doanh.</span>`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Ngừng kinh doanh',
          cancelButtonText: 'Đóng',
          reverseButtons: true,
          showLoaderOnConfirm: true,
          preConfirm: async () => {
            var formData = new FormData()
            formData.append('hidden', item?.ID)
            const data = await recheckProdsIDMutation.mutateAsync(formData)
            await refetch()
            return data
          },
          allowOutsideClick: () => !Swal.isLoading()
        }).then(result => {
          if (result.isConfirmed) {
            if (!result?.value?.data?.error) {
              toast.success('Đã xóa dịch vụ.')
            } else {
              toast.error('Xảy ra lỗi không xác định.')
            }
          }
        })
      } else {
        Swal.fire({
          customClass: {
            confirmButton: '!bg-danger'
          },
          title: 'Xóa dịch vụ ?',
          html: `Bạn có chắc chắn muốn xoá dịch vụ <span class="text-primary font-medium">${item?.Title}</span>? Hành động này không thể được hoàn tác.`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Thực hiện',
          cancelButtonText: 'Đóng',
          reverseButtons: true,
          showLoaderOnConfirm: true,
          preConfirm: async () => {
            var formData = new FormData()
            formData.append('delete', item?.ID)

            const data = await deleteProdsOriginMutation.mutateAsync(formData)
            await refetch()
            return data
          },
          allowOutsideClick: () => !Swal.isLoading()
        }).then(result => {
          if (result.isConfirmed) {
            if (!result?.value?.data?.error) {
              toast.success('Đã xóa dịch vụ.')
            } else {
              toast.error('Xảy ra lỗi không xác định.')
            }
          }
        })
      }
    }
  }

  const [sentryRef, { rootRef }] = useInfiniteScroll({
    loading: isLoading,
    hasNextPage: hasNextPage,
    onLoadMore: () => fetchNextPage()
    //disabled: !!error,
  })

  return (
    <div className="flex flex-col h-full sm:px-10 sm:py-8 p-4 max-w-[1155px] mx-auto">
      <div className="flex items-end justify-between mb-5">
        <div>
          <nav className="flex mb-1" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-2">
              <li className="inline-flex items-center">
                <Link
                  to=""
                  className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-blue-600 dark:text-gray-400 dark:hover:text-white"
                >
                  Danh mục
                </Link>
              </li>
              <li>
                <div className="flex items-center">
                  <ChevronRightIcon className="w-3.5 text-muted2" />
                  <span className="ml-1 text-sm font-medium md:ml-2 dark:text-white">
                    Dịch vụ
                  </span>
                </div>
              </li>
            </ol>
          </nav>
          <div className="text-3xl font-extrabold dark:text-white">
            {SubActive?.Title ? `Nhóm ${SubActive.Title}` : 'Danh sách dịch vụ'}
          </div>
        </div>
        <div className="flex pb-1 gap-2.5">
          <PickerProvider keys={['add', 'combo', 'nails']}>
            {pickers => (
              <>
                <PickerAddEdit>
                  {({ open }) => {
                    pickers.bind('add', open)
                    return null
                  }}
                </PickerAddEdit>
                <PickerCombosAddEdit>
                  {({ open }) => {
                    pickers.bind('combo', open)
                    return null
                  }}
                </PickerCombosAddEdit>
                <PickerNailsAddEdit>
                  {({ open }) => {
                    pickers.bind('nails', open)
                    return null
                  }}
                </PickerNailsAddEdit>
                <Tooltip
                  showArrow={false}
                  overlayClassName=""
                  placement="bottomRight"
                  trigger={['click']}
                  overlay={
                    <div className="rounded px-0 py-2 border-0 w-[260px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                      <div
                        onClick={() => {
                          if (!ReadCate?.hasRight) {
                            toast.error(
                              'Bạn không có quyền truy cập chức năng này.'
                            )
                          } else {
                            pickers.open('add')
                          }
                        }}
                        className="group gap-3 w-full text-[15px] flex items-center px-4 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-number transition cursor-pointer dark:hover:text-primary dark:text-white"
                      >
                        <PlusCircleIcon className="w-5 text-gray-400 transition-colors group-hover:text-primary" />
                        Thêm mới dịch vụ (Buổi lẻ)
                      </div>
                      <div
                        onClick={() => {
                          if (!ReadCate?.hasRight) {
                            toast.error(
                              'Bạn không có quyền truy cập chức năng này.'
                            )
                          } else {
                            pickers.open('combo')
                          }
                        }}
                        className="w-full gap-3 group text-[15px] flex items-center px-4 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-number transition cursor-pointer dark:hover:text-primary dark:text-white"
                      >
                        <CreditCardIcon className="w-5 text-gray-400 transition-colors group-hover:text-primary" />
                        Thêm mới thẻ liệu trình
                      </div>
                      <div
                        onClick={() => {
                          if (!ReadCate?.hasRight) {
                            toast.error(
                              'Bạn không có quyền truy cập chức năng này.'
                            )
                          } else {
                            pickers.open('nails')
                          }
                        }}
                        className="group gap-3 w-full text-[15px] flex items-center px-4 py-3 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-number transition cursor-pointer dark:hover:text-primary dark:text-white"
                      >
                        <svg
                          className="w-5 text-gray-400 transition-colors group-hover:text-primary"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M12 2v6" strokeWidth="2.5" />
                          <rect
                            x={10}
                            y={2}
                            width={4}
                            height={6}
                            rx={1}
                            fill="currentColor"
                            fillOpacity="0.2"
                          />
                          <path d="M6 10c0-1.1.9-2 2-2h8a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-9z" />
                          <path
                            d="M8 14c0 1.5 1.5 2.5 4 2.5s4-1 4-2.5v-1.5H8V14z"
                            fill="currentColor"
                            fillOpacity="0.75"
                            className="text-gray-400 group-hover:text-primary"
                          />
                          <path
                            d="M19 3.5l-.5 1-1 .5 1 .5.5 1 .5-1 1-.5-1-.5z"
                            fill="currentColor"
                            className="text-gray-400 group-hover:text-primary"
                          />
                          <path
                            d="M5 6.5l-.3.7-.7.3.7.3.3.7.3-.7.7-.3-.7-.3z"
                            fill="currentColor"
                            className="text-gray-400 group-hover:text-primary"
                          />
                        </svg>
                        Thêm mới dịch vụ Nail
                      </div>
                    </div>
                  }
                  align={{
                    offset: [0, 0]
                  }}
                >
                  <button className="relative flex items-center h-12 px-2.5 md:px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70">
                    Thêm mới
                    <ChevronDownIcon
                      className="w-5 h-5 ml-2 -mr-1 text-violet-200 hover:text-violet-100"
                      aria-hidden="true"
                    />
                  </button>
                </Tooltip>
              </>
            )}
          </PickerProvider>
        </div>
      </div>
      <div className="flex justify-between gap-2 p-4 mb-2 bg-[#f8f8fb] rounded sm:gap-0 md:rounded-none md:mb-0">
        <div className="flex w-full gap-2 md:gap-4 md:w-auto">
          <div className="relative flex-1">
            <div className="absolute top-0 left-0 flex items-center justify-center h-full pointer-events-none w-11 text-muted2">
              <MagnifyingGlassIcon className="w-5" />
            </div>
            <input
              className="border border-[#d3d3d3] h-11 rounded-lg pl-11 text-[14px] focus:border-primary transiton-all w-full md:max-w-[250px] md:min-w-[250px] xl:max-w-[450px] xl:min-w-[450px] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
              type="text"
              placeholder="Nhập tên dịch vụ"
              value={key}
              onChange={e => {
                setKey(e.target.value)
              }}
            />
            {isFetching && (
              <div
                role="status"
                className="absolute top-0 right-0 flex items-center justify-center w-10 h-full"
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
          <PickerFilter
            onChange={val => {
              if (key !== '') {
                skipDebouncedKeySyncRef.current = true
              }
              setKey('')
              setFilters(prevState => ({
                ...prevState,
                ...val,
                key: val?.keyValue || '',
                timeStamp: new Date().getTime()
              }))
            }}
            initialValues={filters}
          >
            {({ open }) => (
              <button
                type="button"
                onClick={open}
                className="font-number flex items-center justify-center border border-[#d3d3d3] h-11 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg bg-white hover:bg-[#f5f5f5] transiton-all px-4"
              >
                <span className="hidden pr-2 text-sm font-medium md:block font-number">
                  Bộ lọc
                </span>
                <AdjustmentsVerticalIcon className="w-5" />
              </button>
            )}
          </PickerFilter>
        </div>
        <div>
          <PickerProvider
            keys={['service', 'commission', 'tour', 'images', 'units']}
          >
            {pickers => (
              <>
                <PickerCatalogue TypeOf="DV">
                  {({ open }) => {
                    pickers.bind('service', open)
                    return null
                  }}
                </PickerCatalogue>
                <PickerSettingsCommission
                  Type={{
                    label: 'Tất cả dịch vụ',
                    value: MenuActive?.ID
                  }}
                  invalidateQueries={['ListProdsServices']}
                >
                  {({ open }) => {
                    pickers.bind('commission', open)
                    return null
                  }}
                </PickerSettingsCommission>
                <PickerSettingsTourSalary
                  Type={{
                    label: 'Tất cả dịch vụ',
                    value: MenuActive?.ID
                  }}
                  invalidateQueries={['ListProdsServices']}
                >
                  {({ open }) => {
                    pickers.bind('tour', open)
                    return null
                  }}
                </PickerSettingsTourSalary>
                <PickerSettingsImages>
                  {({ open }) => {
                    pickers.bind('images', open)
                    return null
                  }}
                </PickerSettingsImages>
                <PickerSettingsUnits>
                  {({ open }) => {
                    pickers.bind('units', open)
                    return null
                  }}
                </PickerSettingsUnits>
                <Tooltip
                  showArrow={false}
                  overlayClassName=""
                  placement="bottomRight"
                  trigger={['click']}
                  overlay={
                    <div className="rounded px-0 py-2 border-0 w-[200px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                      <div
                        onClick={() => {
                          pickers.open('service')
                        }}
                        className="group w-full text-[14px] flex items-center gap-3 px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width={24}
                          height={24}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        >
                          <rect width={7} height={7} x={3} y={3} rx={1} />
                          <rect width={7} height={7} x={3} y={14} rx={1} />
                          <path d="M14 4h7" />
                          <path d="M14 9h7" />
                          <path d="M14 15h7" />
                          <path d="M14 20h7" />
                        </svg>
                        Quản lý danh mục
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!ReadCate?.hasRight) {
                            toast.error(
                              'Bạn không có quyền truy cập chức năng này.'
                            )
                          } else {
                            pickers.open('commission')
                          }
                        }}
                        className="group w-full text-[14px] flex items-center gap-3 px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width={24}
                          height={24}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        >
                          <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
                          <path d="m15 9-6 6" />
                          <path d="M9 9h.01" />
                          <path d="M15 15h.01" />
                        </svg>
                        Quản lý hoa hồng
                      </button>
                      <div
                        onClick={() => {
                          pickers.open('tour')
                        }}
                        className="group w-full text-[14px] flex items-center gap-3 px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                      >
                        <BanknotesIcon className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary" />
                        Quản lý lương Tour
                      </div>
                      <hr className="h-px my-2 bg-gray-200 border-0" />
                      <button
                        type="button"
                        onClick={() => {
                          if (ReadApp_type?.hasRight) {
                            pickers.open('images')
                          } else {
                            toast.error(
                              'Bạn không có quyền truy cập chức năng này.'
                            )
                          }
                        }}
                        className="group w-full text-[14px] flex items-center gap-3 px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width={24}
                          height={24}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        >
                          <rect
                            width={18}
                            height={18}
                            x={3}
                            y={3}
                            rx={2}
                            ry={2}
                          />
                          <circle cx={9} cy={9} r={2} />
                          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                        </svg>
                        Cài đặt hình ảnh
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (ReadApp_type?.hasRight) {
                            pickers.open('units')
                          } else {
                            toast.error(
                              'Bạn không có quyền truy cập chức năng này.'
                            )
                          }
                        }}
                        className="group w-full gap-3 text-[14px] flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                      >
                        <ScaleIcon
                          className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                        Cài đặt đơn vị
                      </button>
                    </div>
                  }
                  align={{
                    offset: [0, 0]
                  }}
                >
                  <button
                    type="button"
                    className="flex items-center justify-center border border-[#d3d3d3] h-11 rounded-lg bg-white hover:bg-[#f5f5f5] transiton-all px-4 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
                  >
                    <span className="hidden pr-2 text-sm font-medium font-number sm:block">
                      Công cụ
                    </span>
                    <Cog6ToothIcon className="w-5" />
                  </button>
                </Tooltip>
              </>
            )}
          </PickerProvider>
        </div>
      </div>
      <div className="overflow-auto grow" ref={rootRef}>
        {isLoading && (
          <>
            {Array(2)
              .fill()
              .map((_, index) => (
                <div key={index}>
                  <div className="flex py-1 items-center relative after:w-full after:h-[1px] after:content-[''] after:border-t font-number after:border-dashed after:border-[#eee] after:absolute after:top-7 after:left-0 after:hidden border-b border-[#eee]">
                    <div className="w-2/4">
                      <div className="relative z-10 inline-block pr-4 text-sm font-semibold uppercase bg-white text-primary">
                        <div className="w-48 h-4 bg-gray-200 rounded-full animate-pulse"></div>
                      </div>
                    </div>
                    <div className="relative z-10 flex items-center justify-end flex-1 pr-4">
                      <div className="inline-block pr-2 bg-white text-muted2">
                        <div className="w-32 h-3 bg-gray-200 rounded-full animate-pulse"></div>
                      </div>
                      <div className="flex items-center justify-center w-12 h-12 bg-white cursor-pointer">
                        <EllipsisVerticalIcon className="w-6" />
                      </div>
                    </div>
                  </div>
                  <div className="p-4 border-b border-[#eee]">
                    <div>
                      <div className="flex items-center justify-center w-16 h-16 bg-gray-200 rounded-sm ">
                        <svg
                          className="w-6 h-6 text-gray-300"
                          aria-hidden="true"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="currentColor"
                          viewBox="0 0 20 18"
                        >
                          <path d="M18 0H2a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2Zm-5.5 4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm4.376 10.481A1 1 0 0 1 16 15H4a1 1 0 0 1-.895-1.447l3.5-7A1 1 0 0 1 7.468 6a.965.965 0 0 1 .9.5l2.775 4.757 1.546-1.887a1 1 0 0 1 1.618.1l2.541 4a1 1 0 0 1 .028 1.011Z" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </>
        )}
        {!isLoading && (
          <>
            {Lists &&
              Lists.length > 0 &&
              Lists.map((item, index) => (
                <div
                  className="mt-4 border border-[#eaeaea] rounded shadow"
                  key={index}
                  ref={sentryRef}
                >
                  <div className="bg-[#f8fafc] h-[85px] flex gap-3.5 py-3 items-center relative after:w-full after:h-[1px] after:content-[''] after:border-t font-number after:border-dashed after:border-[#eee] after:absolute after:top-7 after:left-0 after:hidden border-b border-[#eee] pl-4">
                    <div className="relative flex justify-center">
                      <div className="border-[2px] border-white rounded-lg shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                        {item?.Thumbnail ? (
                          <ImageLazy
                            wrapperClassName="object-cover w-14 h-14 !block"
                            className="object-cover rounded-lg w-14 h-14"
                            effect="blur"
                            src={toAbsolutePath(item?.Thumbnail)}
                            alt={item.Title}
                          />
                        ) : (
                          <svg
                            className="rounded-lg w-14 h-14"
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 1000 1000"
                          >
                            <path fill="#fff" d="M0 0h1000v1000H0z" />
                            <g opacity=".1">
                              <path d="M566.64 267.54V237.6c0-6.74-5.46-12.2-12.2-12.2h-5.37v-68.2c0-6.74-5.46-12.2-12.2-12.2h-73.72c-6.74 0-12.2 5.46-12.2 12.2v68.18h-5.37c-6.74 0-12.2 5.46-12.2 12.2v29.94c-43.58 4.54-76.71 41.22-76.81 85.03v490.23c0 6.74 5.46 12.21 12.2 12.21h262.49c6.74 0 12.2-5.46 12.2-12.2V352.56c-.11-43.81-33.24-80.49-76.82-85.02zM500 166.48c15.23 0 27.58 12.35 27.58 27.58 0 15.23-12.35 27.58-27.58 27.58-15.23 0-27.58-12.35-27.58-27.58 0-15.23 12.35-27.58 27.58-27.58zm-42.23 83.32h84.46v17.33h-84.46V249.8zm161.27 580.79H380.96V352.56c.04-33.68 27.34-60.98 61.02-61.02h116.03c33.68.04 60.98 27.34 61.02 61.02v478.03z" />
                              <path d="M419.04 406.1c-6.74 0-12.2 5.46-12.2 12.2v263.14c0 6.74 5.46 12.2 12.2 12.2s12.2-5.46 12.2-12.2V418.31c.01-6.74-5.46-12.21-12.2-12.21z" />
                            </g>
                          </svg>
                        )}
                      </div>
                      <div className="absolute -bottom-3 w-[2px] h-3 bg-[#e5e7eb] z-0"></div>
                    </div>
                    <div className="flex flex-col justify-center">
                      <div className="flex gap-1.5 mb-1 items-center">
                        <div className="px-2 font-bold text-[10px] uppercase rounded text-primary bg-primarylight leading-5">
                          {item.TypeName}
                        </div>

                        {item.OnStocks === '' && (
                          <div className="px-2 font-bold text-[10px] uppercase rounded bg-dangerlight text-danger leading-5">
                            Ngừng kinh doanh
                          </div>
                        )}
                        <div className="text-[12px] font-bold bg-[#f3f4f4] text-gray-500 uppercase tracking-tighter px-2 rounded">
                          #{item.ID}
                        </div>
                      </div>
                      <div className="relative z-10 inline-block text-base font-extrabold uppercase max-w-[350px] truncate font-number">
                        <Text
                          tooltipClassName="uppercase"
                          tooltipMaxWidth={280}
                        >
                          {item.Title}
                        </Text>
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-end flex-1 gap-2 pr-4">
                      <div className="flex gap-2 font-number">
                        {(() => {
                          let ContextJSON = item.ContextJSON
                            ? JSON.parse(item.ContextJSON)
                            : null
                          if (ContextJSON?.IsNail) return <></>
                          return (
                            <PickerCombosAddEdit RootActive={item}>
                              {({ open }) => {
                                return (
                                  <div
                                    onClick={open}
                                    className="text-sm cursor-pointer border-primary text-primary bg-white border px-3 h-10 rounded-lg flex items-center gap-1.5 transition-all"
                                  >
                                    <PlusCircleIcon className="w-5" />
                                    Tạo thẻ
                                  </div>
                                )
                              }}
                            </PickerCombosAddEdit>
                          )
                        })()}

                        {item.Bonus > 0 && (
                          <PickerRootAddEdit
                            initialValues={item}
                            focusField="_USERLEVEL"
                          >
                            {({ open }) => (
                              <div
                                onClick={open}
                                className="text-sm cursor-pointer hover:border-primary hover:text-primary bg-white border border-[#ebebee] px-3 h-10 rounded-lg text-[#1b1718] flex items-center gap-1.5 transition-all"
                              >
                                <BanknotesIcon className="w-5" />
                                Lương
                                <span>
                                  (
                                  <span className="font-semibold">
                                    {formatString.formatVND(item.Bonus)}
                                    {item.Bonus <= 100 ? '%' : ''}
                                  </span>
                                  )
                                </span>
                              </div>
                            )}
                          </PickerRootAddEdit>
                        )}

                        {/* <PickerRootAddEdit
                          initialValues={item}
                          focusField="ServiceMinutes"
                        >
                          {({ open }) => (
                            <div
                              onClick={open}
                              className="text-sm cursor-pointer hover:border-primary hover:text-primary bg-white border border-[#ebebee] px-3 h-10 rounded-lg text-[#1b1718] flex items-center gap-1.5 transition-all"
                            >
                              <ClockIcon className="w-4" />
                              {item.ServiceMinutes}p
                            </div>
                          )}
                        </PickerRootAddEdit> */}

                        <PickerRootAddEdit
                          initialValues={item}
                          Type="WEB"
                          focusField="IsRootPublic"
                        >
                          {({ open }) => (
                            <div
                              className={clsx(
                                'border border-[#ebebee] text-sm px-3 h-10 rounded-lg flex items-center gap-1.5 font-number cursor-pointer bg-white hover:bg-white transition-all',
                                item?.IsRootPublic
                                  ? 'text-success hover:border-success'
                                  : 'text-danger hover:border-danger'
                              )}
                              onClick={open}
                            >
                              {item?.IsRootPublic ? (
                                <CheckIcon className="w-5" />
                              ) : (
                                <XCircleIcon className="w-5" />
                              )}

                              {item?.IsRootPublic
                                ? 'Đặt lịch Online'
                                : 'Cấm đặt lịch'}
                            </div>
                          )}
                        </PickerRootAddEdit>
                        {(() => {
                          let ContextJSON = item.ContextJSON
                            ? JSON.parse(item.ContextJSON)
                            : null
                          if (ContextJSON?.IsNail) return <></>
                          return (
                            <PickerConsumableMaterials item={item}>
                              {({ open }) => (
                                <div
                                  className="text-sm hover:text-primary hover:border-primary border border-[#ebebee] bg-white px-3 h-10 rounded-lg text-[#1b1718] cursor-pointer flex items-center gap-1.5 hover:bg-white transition-all"
                                  onClick={() => {
                                    if (!ReadCate?.hasRight) {
                                      toast.error(
                                        'Bạn không có quyền truy cập chức năng này.'
                                      )
                                    } else {
                                      let Combo = item.Combo
                                        ? JSON.parse(item.Combo)
                                        : null
                                      if (Combo && Combo.length > 1) {
                                        toast.error(
                                          `Thẻ này chứa ${Combo.length} dịch vụ, bạn cần thiết lập nguyên liệu cho từng dịch vụ con.`
                                        )
                                      } else {
                                        open()
                                      }
                                    }
                                  }}
                                >
                                  <CircleStackIcon className="w-4" />
                                  Tiêu hao
                                </div>
                              )}
                            </PickerConsumableMaterials>
                          )
                        })()}

                        <PickerProvider keys={['edit', 'web']}>
                          {pickers => (
                            <>
                              <PickerRootAddEdit
                                initialValues={item}
                                Type="POS"
                              >
                                {({ open }) => {
                                  pickers.bind('edit', open)
                                  return null
                                }}
                              </PickerRootAddEdit>
                              <PickerRootAddEdit
                                initialValues={item}
                                Type="WEB"
                              >
                                {({ open }) => {
                                  pickers.bind('web', open)
                                  return null
                                }}
                              </PickerRootAddEdit>
                              <Tooltip
                                //visible={true}
                                showArrow={false}
                                overlayClassName=""
                                placement="topRight"
                                trigger={['click']}
                                overlay={
                                  <div className="font-number border-[#e5e5e5] border bg-white shadow-lg rounded-lg py-2">
                                    <div
                                      className="group flex text-sm font-medium w-full gap-2 items-center px-4 py-2.5 text-left hover:bg-[#f2f2f7] hover:text-primary transition cursor-pointer"
                                      onClick={() => {
                                        pickers.open('edit')
                                      }}
                                    >
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width={24}
                                        height={24}
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                                        aria-hidden="true"
                                      >
                                        <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                                        <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                                        <path d="M10 9H8" />
                                        <path d="M16 13H8" />
                                        <path d="M16 17H8" />
                                      </svg>
                                      Thông tin dịch vụ
                                    </div>
                                    <div
                                      className="group flex text-sm font-medium w-full gap-2 items-center px-4 py-2.5 text-left hover:bg-[#f2f2f7] hover:text-primary transition cursor-pointer"
                                      onClick={() => {
                                        pickers.open('web')
                                      }}
                                    >
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width={24}
                                        height={24}
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                                        aria-hidden="true"
                                      >
                                        <path d="M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8" />
                                        <path d="M10 19v-3.96 3.15" />
                                        <path d="M7 19h5" />
                                        <rect
                                          width={6}
                                          height={10}
                                          x={16}
                                          y={12}
                                          rx={2}
                                        />
                                      </svg>
                                      Thông tin WEB/APP
                                    </div>
                                    <div className="h-px my-1.5 bg-gray-200 border-0"></div>
                                    <div
                                      className="flex w-full gap-2 px-4 py-2.5 text-sm font-medium text-left transition cursor-pointer hover:bg-dangerlight text-danger"
                                      onClick={() => {
                                        onDeleteOrigin(item)
                                      }}
                                    >
                                      <TrashIcon className="w-4" />
                                      Xoá
                                    </div>
                                  </div>
                                }
                                align={{
                                  offset: [0, 0]
                                }}
                              >
                                <div className="hover:text-primary hover:border-primary border border-[#ebebee] bg-white w-10 justify-center h-10 rounded-lg text-[#1b1718] cursor-pointer flex items-center gap-1.5 hover:bg-white transition-all">
                                  <EllipsisVerticalIcon className="w-5" />
                                </div>
                              </Tooltip>
                            </>
                          )}
                        </PickerProvider>
                      </div>
                    </div>
                  </div>

                  {(() => {
                    let newItems = item?.Items
                      ? item?.Items?.map(x => {
                          const { Items, ...root } = item
                          return { ...x, Root: root }
                        })
                      : []

                    if (newItems && newItems.length > 0) {
                      return (
                        <Disclosure initialState={false}>
                          {({ isOpen, toggle }) => (
                            <div>
                              {newItems
                                .slice(0, isOpen ? newItems.length : MAX_LENGTH)
                                .map((rowData, idx) => (
                                  <div
                                    className="group border-b border-b-[#eee] flex h-[75px] pl-[65px] hover:bg-[#f9fafb] transition-all font-number"
                                    key={idx}
                                  >
                                    <div className="w-[52px] flex items-center relative">
                                      {(() => {
                                        let ContextJSON = item.ContextJSON
                                          ? JSON.parse(item.ContextJSON)
                                          : null
                                        let Combo = rowData.Combo
                                          ? JSON.parse(rowData.Combo)
                                          : []

                                        let Qty =
                                          Combo && Combo.length > 0
                                            ? Number(Combo[0].qty)
                                            : 0

                                        if (Combo.length > 1) {
                                          return (
                                            <div className="flex items-center justify-center w-11 h-11 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] bg-successlight/50 text-success rounded-lg">
                                              <Square3Stack3DIcon className="w-6" />
                                            </div>
                                          )
                                        }

                                        if (ContextJSON?.IsNail && Qty === 0) {
                                          return (
                                            <div className="border border-[#e5e7eb] font-number flex items-center justify-center font-semibold rounded-lg shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] w-12 h-12">
                                              <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="#ec4899"
                                                strokeWidth={1}
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="w-9 svg-element"
                                              >
                                                {/* Outline ngón tay */}
                                                <path d="M8 22V10c0-2.5 1.8-4 4-4s4 1.5 4 4v12" />
                                                {/* Móng dáng tròn thanh thoát */}
                                                <path d="M10 8c0-1.8.8-2.5 2-2.5s2 .7 2 2.5v5c0 1.1-.9 2-2 2s-2-.9-2-2V8z" />
                                                {/* Đường nếp nhăn khớp tay nhẹ nhàng */}
                                                <path
                                                  d="M10 18c1-.5 3-.5 4 0"
                                                  strokeDasharray="2 2"
                                                />
                                              </svg>
                                            </div>
                                          )
                                        }

                                        return (
                                          <div className="border border-[#e5e7eb] font-number flex items-center justify-center font-semibold rounded-lg shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] w-12 h-12">
                                            {Qty}B
                                          </div>
                                        )
                                      })()}
                                      <div className="absolute -left-5 top-0 w-[21px] h-2/4 border-l-2 border-b-2 border-[#e5e7eb] rounded-bl-[12px] z-0"></div>

                                      {(newItems.length > MAX_LENGTH
                                        ? true
                                        : newItems.length - 1 !== idx) && (
                                        <div className="absolute -left-5 top-2/4 bottom-0 w-[2px] bg-[#e5e7eb] z-0"></div>
                                      )}
                                    </div>
                                    <div className="flex flex-col justify-center flex-1 min-w-0 p-3.5">
                                      <div className="mb-1 font-semibold font-number">
                                        <Text
                                          tooltipClassName="uppercase"
                                          tooltipMaxWidth={280}
                                        >
                                          {rowData.Title}
                                        </Text>
                                      </div>
                                      <div className="flex gap-1.5">
                                        <div className="inline-flex px-2 text-[13px] rounded text-primary font-number bg-primarylight gap-2 items-center">
                                          #{rowData.ID}
                                          <div className="w-1 h-1 rounded-full bg-primary"></div>
                                          {rowData?.DynamicID}
                                        </div>
                                        {rowData.OnStocks === '' && (
                                          <div className="inline-flex px-2 text-[13px] rounded text-danger font-number bg-dangerlight gap-2 items-center">
                                            Ngừng kinh doanh
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex flex-col justify-center w-[250px] p-3.5">
                                      <Text tooltipMaxWidth={280}>
                                        {rowData.TypeName}
                                      </Text>
                                    </div>
                                    <div className="font-semibold flex flex-col justify-center w-[160px] p-3.5">
                                      {formatString.formatVND(
                                        rowData?.PriceProduct
                                      )}
                                    </div>
                                    <div className="flex flex-col justify-center w-[160px] p-3.5">
                                      {(() => {
                                        let Combo = rowData.Combo
                                          ? JSON.parse(rowData.Combo)
                                          : []
                                        let ContextJSON = item.ContextJSON
                                          ? JSON.parse(item.ContextJSON)
                                          : null
                                        return (
                                          <div className="flex justify-center w-full">
                                            <PickerProvider
                                              keys={[
                                                'combo',
                                                'care',
                                                'nl',
                                                'nails'
                                              ]}
                                            >
                                              {pickers => (
                                                <>
                                                  <PickerNailsAddEdit
                                                    initialValues={rowData}
                                                  >
                                                    {({ open }) => {
                                                      pickers.bind(
                                                        'nails',
                                                        open
                                                      )
                                                      return null
                                                    }}
                                                  </PickerNailsAddEdit>
                                                  <PickerCombosAddEdit
                                                    initialValues={rowData}
                                                  >
                                                    {({ open }) => {
                                                      pickers.bind(
                                                        'combo',
                                                        open
                                                      )
                                                      return null
                                                    }}
                                                  </PickerCombosAddEdit>
                                                  <PickerCare item={rowData}>
                                                    {({ open }) => {
                                                      pickers.bind('care', open)
                                                      return null
                                                    }}
                                                  </PickerCare>
                                                  <PickerConsumableMaterials
                                                    item={rowData}
                                                  >
                                                    {({ open }) => {
                                                      pickers.bind('nl', open)
                                                      return null
                                                    }}
                                                  </PickerConsumableMaterials>

                                                  <Tooltip
                                                    //visible={true}
                                                    showArrow={false}
                                                    overlayClassName=""
                                                    placement="topRight"
                                                    trigger={['click']}
                                                    overlay={
                                                      <div className="font-number border-[#e5e5e5] border bg-white shadow-lg rounded-lg py-2">
                                                        <div
                                                          className="group w-full font-medium text-sm flex items-center gap-2 px-4 py-2.5 text-left hover:bg-[#f2f2f7] transition cursor-pointer hover:text-primary"
                                                          onClick={() => {
                                                            if (
                                                              ContextJSON?.IsNail
                                                            ) {
                                                              pickers.open(
                                                                'nails'
                                                              )
                                                            } else {
                                                              pickers.open(
                                                                'combo'
                                                              )
                                                            }
                                                          }}
                                                        >
                                                          <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            width={24}
                                                            height={24}
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth={2}
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                                                            aria-hidden="true"
                                                          >
                                                            <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
                                                            <path d="m15 5 4 4" />
                                                          </svg>
                                                          Chỉnh sửa dịch vụ
                                                        </div>
                                                        <div
                                                          className="group w-full font-medium text-sm flex items-center gap-2 px-4 py-2.5 text-left hover:bg-[#f2f2f7] transition cursor-pointer hover:text-primary"
                                                          onClick={() => {
                                                            const params =
                                                              new URLSearchParams(
                                                                {
                                                                  code: rowData.DynamicID,
                                                                  name: rowData.Title,
                                                                  price:
                                                                    rowData.PriceProduct
                                                                }
                                                              )

                                                            window.open(
                                                              `/print.html?${params.toString()}`,
                                                              '_blank'
                                                            )
                                                          }}
                                                        >
                                                          <svg
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            width={24}
                                                            height={24}
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth={2}
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            data-lucide="scan-barcode"
                                                            aria-hidden="true"
                                                            className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                                                          >
                                                            <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                                                            <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                                                            <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                                                            <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                                                            <path d="M8 7v10" />
                                                            <path d="M12 7v10" />
                                                            <path d="M17 7v10" />
                                                          </svg>
                                                          In mã vạch
                                                        </div>
                                                        <div
                                                          onClick={() => {
                                                            if (
                                                              !ReadCate?.hasRight
                                                            ) {
                                                              toast.error(
                                                                'Bạn không có quyền truy cập chức năng này.'
                                                              )
                                                            } else {
                                                              if (
                                                                Combo &&
                                                                Combo.length > 1
                                                              ) {
                                                                toast.error(
                                                                  `Thẻ này chứa ${Combo.length} dịch vụ, bạn cần thiết lập nguyên liệu cho từng dịch vụ con.`
                                                                )
                                                              } else {
                                                                pickers.open(
                                                                  'nl'
                                                                )
                                                              }
                                                            }
                                                          }}
                                                          className="group font-medium text-sm w-full flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary transition cursor-pointer dark:hover:text-primary dark:text-white gap-2"
                                                        >
                                                          <CircleStackIcon className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary" />
                                                          NL Tiêu hao
                                                        </div>

                                                        {!ContextJSON?.IsNail &&
                                                          Combo &&
                                                          Combo.length ===
                                                            1 && (
                                                            <div
                                                              onClick={() => {
                                                                if (
                                                                  !ReadCate?.hasRight
                                                                ) {
                                                                  toast.error(
                                                                    'Bạn không có quyền truy cập chức năng này.'
                                                                  )
                                                                } else {
                                                                  pickers.open(
                                                                    'care'
                                                                  )
                                                                }
                                                              }}
                                                              className="group text-sm font-medium gap-2 w-full flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary transition cursor-pointer dark:hover:text-primary dark:text-white"
                                                            >
                                                              <Cog6ToothIcon className="w-[18px] text-gray-400 transition-colors group-hover:text-primary" />
                                                              Kịch bản tin nhắn
                                                            </div>
                                                          )}
                                                        <div className="h-px my-1.5 bg-gray-200 border-0"></div>
                                                        <div
                                                          className="flex w-full gap-2 px-4 py-2.5 text-sm font-medium text-left transition cursor-pointer hover:bg-dangerlight text-danger"
                                                          onClick={() => {
                                                            onDelete(rowData)
                                                          }}
                                                        >
                                                          <TrashIcon className="w-4" />
                                                          Xoá
                                                        </div>
                                                      </div>
                                                    }
                                                    align={{
                                                      offset: [9, 0]
                                                    }}
                                                  >
                                                    <div className="flex items-center justify-center transition rounded-lg cursor-pointer border-[#d3d3d3] border px-3.5 h-10 text-[14px] font-medium hover:bg-[#f5f5f5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                                      Chỉnh sửa
                                                      <svg
                                                        className="w-5 ml-1"
                                                        fill="currentColor"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        viewBox="0 0 32 32"
                                                      >
                                                        <path
                                                          fillRule="evenodd"
                                                          d="M15.293 12.293a1 1 0 0 1 1.414 0l6.25 6.25a1 1 0 0 1-1.414 1.414L16 14.414l-5.543 5.543a1 1 0 0 1-1.414-1.414z"
                                                          clipRule="evenodd"
                                                        />
                                                      </svg>
                                                    </div>
                                                  </Tooltip>
                                                </>
                                              )}
                                            </PickerProvider>
                                          </div>
                                        )
                                      })()}
                                    </div>
                                  </div>
                                ))}
                              {newItems.length > MAX_LENGTH && (
                                <div className="group border-b border-b-[#eee] flex h-[55px] pl-[65px] hover:bg-[#f9fafb] transition-all font-number">
                                  <div className="relative flex items-center">
                                    <div
                                      className="flex items-center gap-1 ml-4 text-sm font-medium cursor-pointer text-primary"
                                      onClick={toggle}
                                    >
                                      {!isOpen
                                        ? `Xem thêm ${
                                            newItems.length - MAX_LENGTH
                                          } dịch vụ`
                                        : 'Thu gọn'}
                                      <div className="pt-px">
                                        <ChevronDownIcon
                                          className={clsx(
                                            'w-4 transition-all',
                                            isOpen ? 'rotate-180' : ''
                                          )}
                                        />
                                      </div>
                                    </div>
                                    <div className="absolute -left-5 top-0 w-[21px] h-2/4 border-l-2 border-b-2 border-[#e5e7eb] rounded-bl-[12px] z-0"></div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </Disclosure>
                      )
                    }
                    return (
                      <div className="h-20">
                        <div className="flex items-center justify-center h-full text-sm font-light text-muted2">
                          Chưa có thẻ nào.
                        </div>
                      </div>
                    )
                  })()}
                </div>
              ))}
            {(!Lists || Lists.length === 0) && (
              <NotFound
                Title="Không có dữ liệu"
                Desc={'Hiện tại chưa có dịch vụ nào.'}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default ServicesPage
