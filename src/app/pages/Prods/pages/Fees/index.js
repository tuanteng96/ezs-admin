import {
  AdjustmentsVerticalIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  MagnifyingGlassIcon,
  ScaleIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import Tooltip from 'rc-tooltip'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { Button } from 'src/_ezs/partials/button'
import { ImageLazy } from 'src/_ezs/partials/images'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { toAbsolutePath } from 'src/_ezs/utils/assetPath'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { formatString } from 'src/_ezs/utils/formatString'
import Swal from 'sweetalert2'
import { useProds } from '../../ProdsLayout'
import { PickerAddEdit, PickerFilter } from './components'
import {
  PickerCatalogue,
  PickerSettingsCommission,
  PickerSettingsUnits,
  PickerSettingsImages,
  PickerSettingsTourSalary
} from '../../components'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { Link, useParams } from 'react-router-dom'
import useDebounce from 'src/_ezs/hooks/useDebounce'
import { PickerProvider } from 'src/_ezs/partials/picker'
import Text from 'react-texty'

let initials = {
  prods: '1',
  pi: 1,
  ps: 20,
  typeid: '',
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
  ServiceOrFee: 2,
  skip_display: 1
}

function FreesPage(props) {
  let { CateID, CateSubID } = useParams()

  const { ReadCate, ReadApp_type } = useRoles(['ReadCate', 'ReadApp_type'])
  let { MenuActive, SubActive } = useProds()

  const skipDebouncedKeySyncRef = useRef(false)

  const [key, setKey] = useState('')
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

  const { data, isLoading, isFetching, refetch, fetchNextPage } =
    useInfiniteQuery({
      queryKey: ['ListProdsFees', { filters: requestFilters }],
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

        return rs?.data?.data
      },
      getNextPageParam: (lastPage, pages) =>
        lastPage.pi === lastPage.pcount ? undefined : lastPage.pi + 1
    })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'list')

  const columns = useMemo(
    () => [
      // {
      //   key: 'ID',
      //   title: 'ID',
      //   dataKey: 'ID',
      //   width: 100,
      //   sortable: false
      // },
      {
        key: 'TypeText',
        title: 'Hình ảnh',
        dataKey: 'TypeText',
        cellRenderer: ({ rowData }) => (
          <div className="flex w-full">
            <div className="border border-separator">
              {rowData?.Thumbnail ? (
                <ImageLazy
                  wrapperClassName="object-cover w-16 h-16 !block"
                  className="object-cover w-16 h-16"
                  effect="blur"
                  src={toAbsolutePath(rowData?.Thumbnail)}
                  alt={rowData.Title}
                />
              ) : (
                <svg
                  className="w-16 h-16"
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
          </div>
        ),
        width: 100,
        sortable: false
        //align: 'center',
      },

      {
        key: 'Title',
        title: 'Tên phụ phí',
        dataKey: 'Title',
        width: 280,
        sortable: false,
        className: '!font-number',
        flexGrow: 1,
        cellRenderer: ({ rowData }) => (
          <div>
            <div className="mb-1 font-semibold font-number">
              <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                {rowData.Title_1}
              </Text>
            </div>
            <div className="flex gap-1.5 text-[13px]">
              <div className="inline-flex items-center gap-2 px-2 rounded text-primary bg-primarylight">
                #{rowData?.ID_1}
                <div className="w-1 h-1 rounded-full bg-primary"></div>
                {rowData?.DynamicID_1}
              </div>
              {rowData.OnStocks === '' && (
                <div className="inline-flex items-center gap-2 px-2 rounded text-danger bg-dangerlight">
                  Ngừng kinh doanh
                </div>
              )}
            </div>
          </div>
        )
      },

      {
        key: 'TypeName',
        title: 'Phân loại',
        dataKey: 'TypeName',
        width: 250,
        className: '!font-number',
        sortable: false
      },
      {
        key: 'PriceProduct_1',
        title: 'Giá bán',
        dataKey: 'PriceProduct_1',
        width: 180,
        cellRenderer: ({ rowData }) => (
          <div className="font-semibold font-number">
            {formatString.formatVND(rowData?.PriceProduct_1)}
          </div>
        ),
        sortable: false
      },
      {
        key: '#',
        title: 'Lựa chọn',
        dataKey: '#',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <PickerProvider keys={['edit']}>
              {pickers => (
                <>
                  <PickerAddEdit initialValues={rowData}>
                    {({ open }) => {
                      pickers.bind('edit', open)
                      return null
                    }}
                  </PickerAddEdit>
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
                            <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
                            <path d="m15 5 4 4" />
                          </svg>
                          Chỉnh sửa phụ phí
                        </div>
                        <div
                          className="group w-full font-medium text-sm flex items-center gap-2 px-4 py-2.5 text-left hover:bg-[#f2f2f7] transition cursor-pointer hover:text-primary"
                          onClick={() => {
                            const params = new URLSearchParams({
                              code: rowData.DynamicID,
                              name: rowData.Title,
                              price: rowData.PriceProduct
                            })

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
                      offset: [0, 0]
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
        ),
        headerClassName: 'justify-center',
        width: 160,
        sortable: false,
        frozen: 'right'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const deleteProdsIDMutation = useMutation({
    mutationFn: body => ProdsAPI.deleteProdsID(body)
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
          title: 'Xóa phụ phí ?',
          html: `<span class="text-danger">Phụ phí ${item?.Title} đã phát sinh giao dịch. Bạn không thể xóa vĩnh viễn mà chỉ có thể chuyển về chế độ Ngừng Kinh doanh.</span>`,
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
              toast.success('Đã xóa phụ phí.')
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
          title: 'Xóa phụ phí ?',
          html: `Bạn có chắc chắn muốn xoá phụ phí <span class="text-primary font-medium">${item?.Title}</span>? Hành động này không thể được hoàn tác.`,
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
              toast.success('Đã xóa phụ phí.')
            } else {
              toast.error('Xảy ra lỗi không xác định.')
            }
          }
        })
      }
    }
  }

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
                    Phụ phí
                  </span>
                </div>
              </li>
            </ol>
          </nav>
          <div className="text-3xl font-extrabold dark:text-white">
            {SubActive?.Title ? `Nhóm ${SubActive.Title}` : 'Danh sách phụ phí'}
          </div>
        </div>
        <div className="flex pb-1 gap-2.5">
          <PickerAddEdit>
            {({ open }) => (
              <Button
                onClick={() => {
                  if (!ReadCate?.hasRight) {
                    toast.error('Bạn không có quyền truy cập chức năng này.')
                  } else {
                    open()
                  }
                }}
                type="button"
                className="relative flex items-center h-12 px-2.5 md:px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
              >
                <PlusIcon className="w-6 md:hidden" />
                <span className="hidden md:block">Thêm mới</span>
              </Button>
            )}
          </PickerAddEdit>
        </div>
      </div>
      <div className="flex justify-between gap-2 p-4 mb-2 bg-[#f8f8fb] rounded sm:gap-0 md:rounded-none md:mb-0">
        <div className="flex w-full gap-2 md:gap-3 md:w-auto">
          <div className="relative flex-1">
            <div className="absolute top-0 left-0 flex items-center justify-center h-full pointer-events-none w-11 text-muted2">
              <MagnifyingGlassIcon className="w-5" />
            </div>
            <input
              className="border border-[#d3d3d3] h-11 rounded-lg pl-11 text-[14px] focus:border-primary transiton-all w-full md:max-w-[250px] md:min-w-[250px] xl:max-w-[450px] xl:min-w-[450px] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
              type="text"
              placeholder="Nhập tên phụ phí"
              value={key}
              onChange={e => {
                setKey(e.target.value)
              }}
            />
            {isFetching && (
              <div
                role="status"
                className="absolute top-0 right-0 flex items-center justify-center h-full w-11"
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
            keys={['fee', 'commission', 'tour', 'images', 'units']}
          >
            {pickers => (
              <>
                <PickerCatalogue TypeOf="PP">
                  {({ open }) => {
                    pickers.bind('fee', open)
                    return null
                  }}
                </PickerCatalogue>
                <PickerSettingsCommission
                  Type={{
                    label: 'Tất cả phụ phí',
                    value: MenuActive?.ID
                  }}
                  invalidateQueries={['ListProdsFees']}
                >
                  {({ open }) => {
                    pickers.bind('commission', open)
                    return null
                  }}
                </PickerSettingsCommission>
                <PickerSettingsTourSalary
                  Type={{
                    label: 'Tất cả phụ phí',
                    value: MenuActive?.ID
                  }}
                  invalidateQueries={['ListProdsFees']}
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
                          pickers.open('fee')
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
                        className="group w-full gap-3 text-[14px] flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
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
                        className="group w-full gap-3 text-[14px] flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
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
                          <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                          <rect width={20} height={14} x={2} y={6} rx={2} />
                        </svg>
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
                        className="group w-full gap-3 text-[14px] flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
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
      <ReactBaseTable
        wrapClassName="grow basetable-no-border"
        rowKey="ID"
        columns={columns}
        data={Lists || []}
        estimatedRowHeight={96}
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

export default FreesPage
