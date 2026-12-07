import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AdjustmentsVerticalIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  CreditCardIcon,
  EllipsisHorizontalCircleIcon,
  MagnifyingGlassIcon,
  PrinterIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { Link } from 'react-router-dom'
import { Menu } from '@headlessui/react'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import CashAPI from 'src/_ezs/api/cash.api'
import ConfigAPI from 'src/_ezs/api/config'
import moment from 'moment'
import { useAuth } from 'src/_ezs/core/Auth'
import { formatString } from 'src/_ezs/utils/formatString'
import clsx from 'clsx'
import { useCashs } from '../CashsContext'
import { PickerProvider } from 'src/_ezs/partials/picker'
import Tooltip from 'rc-tooltip'
import PickerAddEdit from './PickerAddEdit'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import useDebounce from 'src/_ezs/hooks/useDebounce'
import PickerFilter from './PickerFilter'
import PickerBankAccounts from './PickerBankAccounts'
import PickerPrinterConfig from './PickerPrinterConfig'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import PickerCashFlow from './PickerCashFlow'
import PickerViewsOrder from './PickerViewsOrder'
import PickerViewsCashsWallet from './PickerViewsCashsWallet'
import PickerViewsCashsIE from './PickerViewsCashsIE'
import Text from 'react-texty'
import UsersAPI from 'src/_ezs/api/users.api'

let initials = {
  key: '',
  Dir: 0,
  InOut: '',
  tag: '',
  MethodID: '',
  pi: 1,
  ps: 20,
  From: '',
  To: '',
  sort: '[CreateDate] desc',
  CustomType: '',
  StockID: '',
  OrderOrMMID: ''
}

const detectRangeType = (from, to, weekStart = 1) => {
  moment.updateLocale('vi', {
    week: { dow: weekStart }
  })

  if (!from || !to) return null

  const f = moment(from)
  const t = moment(to)
  const now = moment()

  if (f.isSame(now, 'day') && t.isSame(now, 'day')) {
    return 'today'
  }

  if (
    f.isSame(now.clone().subtract(1, 'day'), 'day') &&
    t.isSame(now.clone().subtract(1, 'day'), 'day')
  ) {
    return 'yesterday'
  }

  if (
    f.isSame(now.clone().startOf('week'), 'day') &&
    t.isSame(now.clone().endOf('week'), 'day')
  ) {
    return 'week'
  }

  if (
    f.isSame(now.clone().startOf('month'), 'day') &&
    t.isSame(now.clone().endOf('month'), 'day')
  ) {
    return 'month'
  }

  if (
    f.isSame(now.clone().startOf('year'), 'day') &&
    t.isSame(now.clone().endOf('year'), 'day')
  ) {
    return 'year'
  }

  return 'custom'
}

const getRangeByType = (type, { iso = false, weekStart = 1 } = {}) => {
  // set start of week (VN: Thứ 2)
  moment.updateLocale('vi', {
    week: { dow: weekStart }
  })

  const now = moment()

  let from, to

  switch (type) {
    case 'today':
      from = now.clone().startOf('day')
      to = now.clone().endOf('day')
      break

    case 'yesterday':
      return {
        from: now.clone().subtract(1, 'day').startOf('day').toDate(),
        to: now.clone().subtract(1, 'day').endOf('day').toDate()
      }

    case 'week':
      from = now.clone().startOf('week')
      to = now.clone().endOf('week')
      break

    case 'month':
      from = now.clone().startOf('month')
      to = now.clone().endOf('month')
      break

    case 'year':
      from = now.clone().startOf('year')
      to = now.clone().endOf('year')
      break

    default:
      return null
  }

  return {
    from: iso ? from.toISOString() : from.toDate(),
    to: iso ? to.toISOString() : to.toDate()
  }
}

function CashComponent(props) {
  const { CrStocks } = useAuth()
  const { active, TagCash } = useCashs()
  const { GlobalConfig, isGlobalConfigLoading } = useLayout()

  const { adminTools_byStock, tong_hop, tong_hop_cash } = useRoles([
    'adminTools_byStock',
    'tong_hop',
    'tong_hop_cash'
  ])

  const fetchedOrderCashIdsRef = useRef(new Set())

  const activeTagIds = useMemo(() => {
    if (active?.Type === 'ALL') {
      return TagCash.filter(x => x.Options)
        .flatMap(x => x.Options)
        .map(x => x.ID)
        .toString()
    }
    return active?.Options
      ? active.Options.map(x => x.ID).toString()
      : active?.ID

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  const [filters, setFilters] = useState({
    ...initials,
    StockID: CrStocks?.ID || '',
    ActiveTagIds: activeTagIds
  })

  const [key, setKey] = useState('')
  const [printerConfigVisible, setPrinterConfigVisible] = useState(false)

  const debouncedKey = useDebounce(key, 500)

  const skipDebouncedKeySyncRef = useRef(false)
  const prevActiveTagIdsRef = useRef(activeTagIds)
  const openBankAccountsRef = useRef(null)

  useEffect(() => {
    const params = new URLSearchParams(window.top.location.search)

    if (params.get('action') === 'banks') {
      openBankAccountsRef.current?.()
    }
  }, [])

  const openCashTool = open => {
    if (!tong_hop?.hasRight) {
      toast.error('Bạn không có quyền thực hiện chức năng này.')
      return
    }

    open()
  }

  const requestFilters = useMemo(() => {
    const { keyValue, ...rest } = filters
    return rest
  }, [filters])

  const excludedClassifications =
    !requestFilters.CustomType?.length &&
    !tong_hop_cash?.hasRight &&
    GlobalConfig?.Admin?.isCalendarKaraoke
      ? GlobalConfig.Admin.Karaoke_phan_loai_co_ban_an
      : undefined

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
        ActiveTagIds: activeTagIds,
        key: debouncedKey,
        keyValue: '',
        From: '',
        To: '',
        ...(isSameKey && hasKeyValue ? { timeStamp: new Date().getTime() } : {})
      }
    })
  }, [activeTagIds, debouncedKey])

  useEffect(() => {
    const isActiveChanged = prevActiveTagIdsRef.current !== activeTagIds

    if (isActiveChanged && key !== '') {
      skipDebouncedKeySyncRef.current = true
    }

    setFilters({
      ...initials,
      StockID: CrStocks?.ID || '',
      ActiveTagIds: activeTagIds
    })
    setKey('')
    fetchedOrderCashIdsRef.current.clear()
    prevActiveTagIdsRef.current = activeTagIds

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTagIds, CrStocks?.ID])

  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    fetchNextPage,
    refetch
  } = useInfiniteQuery({
    queryKey: [
      'ListCashs',
      { filters: requestFilters, excludedClassifications }
    ],
    enabled: Boolean(tong_hop_cash?.hasRight || !isGlobalConfigLoading),
    staleTime: 1000,
    queryFn: async ({ pageParam = 1 }) => {
      let tags = requestFilters.ActiveTagIds

      if (requestFilters?.tag && requestFilters?.tag.length > 0) {
        tags = requestFilters?.tag.map(x => x.ID).toString()
      }

      let customType = requestFilters.CustomType?.length
        ? requestFilters.CustomType.map(x => x.value).join(',')
        : ''

      if (excludedClassifications) {
        const excluded = new Set(
          String(excludedClassifications)
            .split(',')
            .map(value => value.trim().toUpperCase())
        )
        const { data: config } = await ConfigAPI.getName(
          'CashCustomType:CHI_THUONG,CashCustomType:THU_PHAT'
        )
        const allowed = (config?.data || [])
          .flatMap(item => item.Value?.split(',') || [])
          .filter(
            value => value.trim() && !excluded.has(value.trim().toUpperCase())
          )

        if (!allowed.length)
          return { list: [], Pi: pageParam, PCount: pageParam }

        customType = [...new Set(allowed)].join(',')
      }

      const { data } = await CashAPI.listCashs({
        cmd: 'get',
        '(filter)Dir': requestFilters.Dir,
        '(filter)InOut': requestFilters.InOut,
        '(filter)tag': tags,
        '(filter)StockID': requestFilters?.StockID || '',
        '(filter)MethodID': requestFilters.MethodID || '',
        '(filter)CustomType': customType,
        '(filter)key': requestFilters.key,
        '(filter)from': filters.From
          ? moment(filters.From).format('DD-MM-YYYY')
          : '',
        '(filter)to': filters.To ? moment(filters.To).format('DD-MM-YYYY') : '',
        '(filter)OrderOrMMID': filters.OrderOrMMID || '',
        '(filter)ReceiverUserID': requestFilters.ReceiverUserID
          ? requestFilters.ReceiverUserID?.value
          : '',
        '(filter)UserID': requestFilters.UserID
          ? requestFilters.UserID?.value
          : '',
        sort: requestFilters.sort,
        Pi: pageParam,
        Ps: requestFilters.ps
      })
      let lists = data?.data?.list || []
      if (data?.data?.list && data?.data?.list.length > 0) {
        let users = await UsersAPI.getStaffsIds({
          UserIDs: data?.data?.list.map(x => x.UserID)
        })
        lists = lists.map(x => {
          return {
            ...x,
            UserName: users?.data?.find(k => k.ID === x.UserID)?.FullName || ''
          }
        })
      }

      return data?.data ? { ...data?.data, list: lists } : null
    },
    getNextPageParam: lastPage =>
      lastPage.Pi === lastPage.PCount ? undefined : lastPage.Pi + 1
  })

  const Lists = useMemo(
    () => formatArray.useInfiniteQuery(data?.pages, 'list'),
    [data?.pages]
  )

  const dataWithOrderFirst = useMemo(
    () =>
      (Lists || []).map(item => ({
        ...item
      })),
    [Lists]
  )

  const columns = useMemo(
    () => [
      {
        key: 'CreateDate',
        title: 'Ngày',
        dataKey: 'CreateDate',
        width: 180,
        cellRenderer: ({ rowData }) =>
          moment(rowData?.CreateDate).format('HH:mm DD/MM/YYYY'),
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Value',
        title: 'Tiền mặt',
        dataKey: 'Value',
        cellRenderer: ({ rowData }) => {
          let SysTag = null
          if (rowData?.SysTagID) {
            SysTag =
              TagCash.filter(x => x.Options)
                .flatMap(x => x.Options)
                .find(x => x.ID === rowData?.SysTagID) || null
          }

          let Total = rowData?.GroupCash
            ? rowData?.GroupCash
            : rowData.MethodID <= 1
            ? Math.abs(rowData?.Value)
            : 0

          if (Total === 0)
            return <div className="font-normal text-muted">0</div>
          return (
            <div
              className={clsx(
                (rowData.MethodID <= 1 || rowData?.GroupCash) &&
                  (SysTag?.Title?.includes('THU')
                    ? 'text-success'
                    : 'text-danger')
              )}
            >
              {rowData?.GroupCash
                ? formatString.formatVND(rowData?.GroupCash)
                : rowData.MethodID <= 1
                ? formatString.formatVND(Math.abs(rowData?.Value))
                : 0}
            </div>
          )
        },
        width: 150,
        sortable: false,
        className: '!font-number font-semibold'
      },
      {
        key: 'GroupEBank',
        title: 'Chuyển khoản',
        dataKey: 'GroupEBank',
        cellRenderer: ({ rowData }) => {
          let SysTag = null
          if (rowData?.SysTagID) {
            SysTag =
              TagCash.filter(x => x.Options)
                .flatMap(x => x.Options)
                .find(x => x.ID === rowData?.SysTagID) || null
          }

          let Total = rowData?.GroupEBank
            ? rowData?.GroupEBank
            : rowData.MethodID === 2
            ? Math.abs(rowData?.Value)
            : 0
          if (Total === 0)
            return <div className="font-normal text-muted">0</div>
          return (
            <div
              className={clsx(
                (rowData.MethodID === 2 || rowData?.GroupEBank) &&
                  (SysTag?.Title?.includes('THU')
                    ? 'text-success'
                    : 'text-danger')
              )}
            >
              {rowData?.GroupEBank
                ? formatString.formatVND(rowData?.GroupEBank)
                : rowData.MethodID === 2
                ? formatString.formatVND(Math.abs(rowData?.Value))
                : 0}
            </div>
          )
        },
        width: 150,
        sortable: false,
        className: '!font-number font-semibold'
      },
      {
        key: 'GroupCardBank',
        title: 'Quẹt thẻ',
        dataKey: 'GroupCardBank',
        cellRenderer: ({ rowData }) => {
          let SysTag = null
          if (rowData?.SysTagID) {
            SysTag =
              TagCash.filter(x => x.Options)
                .flatMap(x => x.Options)
                .find(x => x.ID === rowData?.SysTagID) || null
          }

          let Total = rowData?.GroupCardBank
            ? rowData?.GroupCardBank
            : rowData.MethodID === 3
            ? Math.abs(rowData?.Value)
            : 0
          if (Total === 0)
            return <div className="font-normal text-muted">0</div>
          return (
            <div
              className={clsx(
                (rowData.MethodID === 3 || rowData?.GroupCardBank) &&
                  (SysTag?.Title?.includes('THU')
                    ? 'text-success'
                    : 'text-danger')
              )}
            >
              {rowData?.GroupCardBank
                ? formatString.formatVND(rowData?.GroupCardBank)
                : rowData.MethodID === 3
                ? formatString.formatVND(Math.abs(rowData?.Value))
                : 0}
            </div>
          )
        },
        width: 150,
        sortable: false,
        className: '!font-number font-semibold'
      },
      {
        key: 'Desc',
        title: 'Nội dung',
        dataKey: 'Desc',
        width: 300,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          return (
            <div className="w-full">
              <div>
                <Text tooltipMaxWidth={280}>{rowData?.Desc}</Text>
              </div>
              {rowData.Source === 'OrderEnt' && rowData?.SourceID > 0 && (
                <div
                  className="w-full mt-px cursor-pointer text-primary"
                  onClick={() => {
                    const topWindow = window.top || window
                    const loadCss = () => {
                      const cssPath =
                        '/adminz/user.user.searchm.detail/sell20.css'

                      try {
                        const topDocument = topWindow?.document
                        if (!topDocument?.head) return

                        let link = [
                          ...topDocument.querySelectorAll(
                            'link[rel="stylesheet"]'
                          )
                        ].find(item => item.href && item.href.includes(cssPath))

                        if (!link) {
                          link = topDocument.createElement('link')
                          link.rel = 'stylesheet'
                          link.type = 'text/css'
                          link.href = cssPath
                          topDocument.head.appendChild(link)
                        }

                        link.disabled = false
                        link.media = 'all'
                      } catch (error) {
                        console.log(error)
                      }
                    }

                    // gọi khi cần
                    loadCss()
                    window?.top?.ModalOrder &&
                      window?.top?.ModalOrder(rowData?.SourceID, null, 'HCNS')
                  }}
                >
                  Đơn hàng
                  <span className="pl-1.5">#{rowData?.SourceID}</span>
                </div>
              )}
              {rowData.Source === 'Bonus' && rowData?.SourceID > 0 && (
                <div className="mt-px">
                  Thưởng đơn hàng
                  <span className="pl-1.5 text-primary">
                    #{rowData?.SourceID}
                  </span>
                </div>
              )}
              {rowData.Source === 'MemberMoneyEnt' && rowData?.SourceID > 0 && (
                <PickerViewsCashsWallet initialValues={rowData}>
                  {({ open }) => (
                    <div
                      onClick={open}
                      className="mt-px cursor-pointer text-primary"
                    >
                      Nạp ví
                      <span className="pl-1.5">#{rowData?.SourceID}</span>
                    </div>
                  )}
                </PickerViewsCashsWallet>
              )}
              {rowData.Source === 'OrderServiceEnt' && (
                <div>
                  TIP dịch vụ
                  <span className="mt-px text-primary pl-1.5">
                    #{rowData?.SourceID}
                  </span>
                </div>
              )}
              {(rowData.Source === 'ImportExportEnt' ||
                rowData.Source === 'ImportExportPayed') && (
                <PickerViewsCashsIE initialValues={rowData}>
                  {({ open }) => (
                    <div
                      onClick={open}
                      className="mt-px cursor-pointer text-primary"
                    >
                      Nhập xuất kho
                      <span className="pl-1.5">#{rowData?.SourceID}</span>
                    </div>
                  )}
                </PickerViewsCashsIE>
              )}
            </div>
          )
        }
      },
      //   {
      //     key: 'SourceID',
      //     title: 'Nguồn',
      //     dataKey: 'SourceID',
      //     width: 200,
      //     sortable: false,
      //     className: '!font-number',
      //     cellRenderer: ({ rowData }) => {
      //       return (
      //         <PickerViewsCashs initialValues={rowData}>
      //           {({ open }) => (
      //             <div onClick={open} className="cursor-pointer">
      //               Xem chi tiết
      //             </div>
      //           )}
      //         </PickerViewsCashs>
      //       )
      //     }
      //   },
      {
        key: 'CustomType',
        title: 'Phân loại',
        dataKey: 'CustomType',
        width: 250,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'SysTagID',
        title: 'Tag',
        dataKey: 'SysTagID',
        width: 250,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          let SysTag = ''
          if (rowData?.SysTagID) {
            SysTag =
              TagCash.filter(x => x.Options)
                .flatMap(x => x.Options)
                .find(x => x.ID === rowData?.SysTagID)?.label || ''
          }

          return SysTag
        }
      },
      {
        key: 'StockTitle',
        title: 'Cơ sở',
        dataKey: 'StockTitle',
        width: 250,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'UserID',
        title: 'Người tạo',
        dataKey: 'UserID',
        cellRenderer: ({ rowData }) => {
          return rowData?.UserName
        },
        width: 250,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Action',
        title: '',
        dataKey: 'Action',
        width: 160,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <PickerProvider keys={['edit', 'view']}>
              {pickers => (
                <>
                  <PickerAddEdit initialValues={rowData}>
                    {({ open }) => {
                      pickers.bind('edit', open)
                      return null
                    }}
                  </PickerAddEdit>

                  <PickerViewsOrder initialValues={rowData}>
                    {({ open }) => {
                      pickers.bind('view', open)
                      return null
                    }}
                  </PickerViewsOrder>

                  <Tooltip
                    //visible={true}
                    showArrow={false}
                    overlayClassName=""
                    placement="topRight"
                    trigger={['click']}
                    overlay={
                      <div className="font-number border-[#e5e5e5] border bg-white shadow-lg rounded-lg py-2 w-[130px]">
                        {(!rowData?.GroupIDValue ||
                          rowData.GroupIDValue.length <= 1) && (
                          <div
                            className="group w-full font-medium text-sm flex items-center gap-2 px-4 py-2.5 text-left hover:bg-[#f2f2f7] transition cursor-pointer hover:text-primary"
                            onClick={() => {
                              if (
                                !GlobalConfig?.Admin?.isCalendarKaraoke &&
                                moment(
                                  rowData.CreateDate,
                                  'YYYY-MM-DD HH:mm'
                                ).format('DD-MM-YYYY') !==
                                  moment().format('DD-MM-YYYY')
                              ) {
                                if (!adminTools_byStock?.hasRight) {
                                  toast.error(
                                    'Bạn không có quyền truy cập chức năng này.'
                                  )
                                  return
                                }
                              }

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
                            Chỉnh sửa
                          </div>
                        )}
                        {rowData?.GroupIDValue &&
                          rowData.GroupIDValue.length > 1 && (
                            <div
                              onClick={() => {
                                pickers.open('view')
                              }}
                              className="group font-medium text-sm w-full flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary transition cursor-pointer dark:hover:text-primary dark:text-white gap-2"
                            >
                              <EllipsisHorizontalCircleIcon className="w-[18px] text-gray-400 transition-colors group-hover:text-primary" />
                              Chi tiết
                            </div>
                          )}
                        <div
                          onClick={() => {
                            const topWindow = window.top || window
                            const popup = topWindow.open(
                              '/services/printHelder.aspx?cashid=' +
                                rowData.ID +
                                '&cashMode=1&printParams=' +
                                (rowData.GroupIDValue &&
                                rowData.GroupIDValue.length > 1
                                  ? 'printgroup-1'
                                  : ''),
                              '_blank',
                              `width=600,height=${topWindow.innerHeight}`
                            )

                            if (!popup) return

                            popup.onload = function () {
                              const loc = this.location.href
                              if (!loc.includes('printHelder.aspx')) {
                                this.print()
                              }
                            }
                          }}
                          className="group font-medium text-sm w-full flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary transition cursor-pointer dark:hover:text-primary dark:text-white gap-2"
                        >
                          <PrinterIcon className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary" />
                          In
                        </div>
                        {(!rowData?.GroupIDValue ||
                          rowData.GroupIDValue.length <= 1) && (
                          <>
                            <div className="h-px my-1.5 bg-gray-200 border-0"></div>
                            <div
                              className="flex w-full gap-2 px-4 py-2.5 text-sm font-medium text-left transition cursor-pointer hover:bg-dangerlight text-danger"
                              onClick={() => {
                                if (
                                  moment(
                                    rowData.CreateDate,
                                    'YYYY-MM-DD HH:mm'
                                  ).format('DD-MM-YYYY') !==
                                  moment().format('DD-MM-YYYY')
                                ) {
                                  if (!adminTools_byStock?.hasRight) {
                                    toast.error(
                                      'Bạn không có quyền truy cập chức năng này.'
                                    )
                                    return
                                  }
                                }
                                onDelete(rowData)
                              }}
                            >
                              <TrashIcon className="w-4" />
                              Xoá
                            </div>
                          </>
                        )}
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
        ),
        frozen: 'right'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [adminTools_byStock]
  )

  const deleteMutation = useMutation({
    mutationFn: body => CashAPI.deleteCashs(body)
  })

  const onDelete = rowData => {
    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: `Xóa khoản ${rowData?.CashType} ?`,
      html: `Bạn có chắc chắn muốn xóa khoản ${rowData?.CashType} này? Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        let bodyFormData = new FormData()
        bodyFormData.append('ID', rowData.ID)

        const data = await deleteMutation.mutateAsync(bodyFormData)
        await refetch()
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

  const getByTitle = () => {
    if (!active?.Options) {
      if (active?.Type === 'ALL') {
        return 'Danh sách tất cả thu chi'
      }
      return (
        'Danh sách ' +
        active?.label?.charAt(0).toLowerCase() +
        active?.label?.slice(1)
      )
    }
    return active.Type === 'THU' ? 'Danh sách khoản thu' : 'Danh sách khoản chi'
  }

  return (
    <div className="flex-1 h-full min-w-0 bg-white">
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
                    Phần mềm
                  </Link>
                </li>
                <li>
                  <div className="flex items-center">
                    <ChevronRightIcon className="w-3.5 text-muted2" />
                    <span className="ml-1 text-sm font-medium md:ml-2 dark:text-white">
                      Thu chi & Sổ quỹ
                    </span>
                  </div>
                </li>
              </ol>
            </nav>
            <div className="text-3xl font-extrabold dark:text-white">
              {getByTitle()}
            </div>
          </div>
          <div className="flex pb-1 gap-2.5">
            {(() => {
              let TagsAdd = TagCash.filter(x => x.Options).map(x => ({
                ...x,
                Options: x.Options ? x.Options.filter(k => k.isAdd) : []
              }))
              const allOptions = TagsAdd.flatMap(x => x.Options)

              const TagOptions = TagsAdd.map(group => {
                let filterTitles

                if (group.Type === 'THU') {
                  filterTitles = ['THU', 'CHI']
                } else {
                  filterTitles = ['THU_HOAN_UNG', 'CHI_TAM_UNG']
                }

                return {
                  ...group,
                  Options: allOptions.filter(opt =>
                    filterTitles.includes(opt.Title)
                  )
                }
              })

              return (
                <PickerProvider keys={['add']}>
                  {pickers => (
                    <>
                      <PickerAddEdit>
                        {({ open }) => {
                          pickers.bind('add', open)
                          return null
                        }}
                      </PickerAddEdit>
                      <Tooltip
                        showArrow={false}
                        overlayClassName=""
                        placement="bottomRight"
                        trigger={['click']}
                        overlay={
                          <div className="rounded px-0 py-2 border-0 w-[190px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                            {TagOptions.map((item, index) => (
                              <div
                                className="pb-2 mb-2 border-b border-gray-200 last:pb-0 last:mb-0 last:border-0"
                                key={index}
                              >
                                {item?.Options.map((otp, i) => (
                                  <div
                                    data-x={otp.ID}
                                    key={otp?.ID || otp?.value || i}
                                    onClick={() => {
                                      pickers.open('add', otp)
                                    }}
                                    className={clsx(
                                      'group gap-3 w-full text-[15px] flex items-center px-4 py-3 hover:bg-[#F4F6FA] hover:text-primary font-number transition cursor-pointer',
                                      otp?.ID === 2041 &&
                                        'hover:!text-[#10b981]',
                                      otp?.ID === 2049 &&
                                        'hover:!text-[#ef4444]',
                                      otp?.ID === 2052 &&
                                        'hover:!text-[#f97316]'
                                    )}
                                  >
                                    {otp?.ID === 2041 && (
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
                                        className="w-4 text-[#10b981]"
                                        aria-hidden="true"
                                      >
                                        <circle cx={12} cy={12} r={10} />
                                        <path d="M12 8v8" />
                                        <path d="m8 12 4 4 4-4" />
                                      </svg>
                                    )}
                                    {otp?.ID === 2049 && (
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
                                        className="w-4 text-[#ef4444] rotate-180"
                                        aria-hidden="true"
                                      >
                                        <circle cx={12} cy={12} r={10} />
                                        <path d="M12 8v8" />
                                        <path d="m8 12 4 4 4-4" />
                                      </svg>
                                    )}
                                    {otp?.ID === 2044 && (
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
                                        className="w-4 text-primary"
                                        aria-hidden="true"
                                      >
                                        <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                                        <path d="M21 3v5h-5" />
                                        <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                                        <path d="M8 16H3v5" />
                                      </svg>
                                    )}
                                    {otp?.ID === 2052 && (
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
                                        className="w-4 h-4 text-[#f97316]"
                                        aria-hidden="true"
                                      >
                                        <path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17" />
                                        <path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" />
                                        <path d="m2 16 6 6" />
                                        <circle cx={16} cy={9} r="2.9" />
                                        <circle cx={6} cy={5} r={3} />
                                      </svg>
                                    )}

                                    {otp.label}
                                  </div>
                                ))}
                              </div>
                            ))}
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
              )
            })()}
          </div>
        </div>

        <div className="flex justify-between gap-2 p-4 mb-2 bg-[#f8f8fb] rounded sm:gap-0 md:rounded-none md:mb-0">
          <div className="flex flex-wrap w-full min-w-0 gap-2 sm:flex-nowrap md:gap-3 md:w-auto">
            <div className="flex basis-full -space-x-px bg-white shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg sm:basis-auto">
              {[
                {
                  Title: 'Hôm nay',
                  Value: 'today'
                },
                {
                  Title: 'Hôm qua',
                  Value: 'yesterday'
                },
                {
                  Title: 'Tuần này',
                  Value: 'week'
                },
                {
                  Title: 'Tháng này',
                  Value: 'month'
                }
              ].map((x, i) => (
                <button
                  className={clsx(
                    'min-h-[44px] flex-1 px-1.5 sm:flex-none sm:px-3 text-gray-700 border border-[#d3d3d3] font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all',
                    detectRangeType(filters.From, filters.To) === x.Value &&
                      'border-primary bg-primary text-white border-r-primary'
                  )}
                  type="button"
                  key={i}
                  onClick={() => {
                    if (detectRangeType(filters.From, filters.To) === x.Value) {
                      setFilters(prevState => ({
                        ...prevState,
                        ...initials,
                        StockID: CrStocks?.ID || '',
                        ActiveTagIds: activeTagIds,
                        From: '',
                        To: '',
                        key: '',
                        keyValue: ''
                      }))
                    } else {
                      let { from, to } = getRangeByType(x.Value)
                      setFilters(prevState => ({
                        ...prevState,
                        ...initials,
                        StockID: CrStocks?.ID || '',
                        ActiveTagIds: activeTagIds,
                        From: from,
                        To: to,
                        key: '',
                        keyValue: ''
                      }))
                    }
                  }}
                >
                  {x.Title}
                </button>
              ))}
            </div>
            <div className="relative flex-1 min-w-0">
              <div className="absolute top-0 left-0 flex items-center justify-center h-full pointer-events-none w-11 text-muted2">
                <MagnifyingGlassIcon className="w-5" />
              </div>
              <input
                className="border border-[#d3d3d3] h-11 rounded-lg pl-11 text-[14px] focus:border-primary transiton-all w-full md:max-w-[250px] md:min-w-[250px] xl:max-w-[250px] xl:min-w-[250px] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
                type="text"
                placeholder="Tìm kiếm theo nội dung"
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
                  className="font-number flex items-center justify-center border border-[#d3d3d3] h-11 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg bg-white hover:bg-[#f5f5f5] transiton-all px-2.5"
                >
                  <AdjustmentsVerticalIcon className="w-5" />
                </button>
              )}
            </PickerFilter>
          </div>
          <PickerBankAccounts>
            {({ open: openBankAccounts }) => {
              const openBanks = () => openCashTool(openBankAccounts)
              openBankAccountsRef.current = openBanks

              return (
                <PickerCashFlow>
                  {({ open: openCashFlow }) => (
                    <Menu
                      as="div"
                      className="relative self-end shrink-0 sm:self-center"
                    >
                      <Menu.Button
                        type="button"
                        aria-label="Cài đặt"
                        className="flex items-center justify-center border border-[#d3d3d3] h-11 rounded-lg bg-white hover:bg-[#f5f5f5] transition-colors px-4 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <span className="hidden pr-2 text-sm font-medium font-number sm:block whitespace-nowrap">
                          Cài đặt
                        </span>
                        <Cog6ToothIcon className="w-5" aria-hidden="true" />
                      </Menu.Button>
                      <Menu.Items className="absolute right-0 top-full z-[1001] rounded px-0 py-2 w-[200px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                        {[
                          {
                            label: 'Phân loại',
                            Icon: Cog6ToothIcon,
                            onClick: () => openCashTool(openCashFlow)
                          },
                          {
                            label: 'Ngân hàng',
                            Icon: CreditCardIcon,
                            onClick: openBanks
                          },
                          {
                            label: 'Máy in',
                            Icon: PrinterIcon,
                            onClick: () =>
                              openCashTool(() => setPrinterConfigVisible(true))
                          }
                        ].map(({ label, Icon, onClick }) => (
                          <Menu.Item key={label}>
                            {({ active }) => (
                              <button
                                type="button"
                                onClick={onClick}
                                className={clsx(
                                  'w-full gap-3 text-[14px] flex items-center px-4 py-2.5 font-inter transition-colors dark:text-white',
                                  active &&
                                    'bg-[#F4F6FA] text-primary dark:bg-dark-light dark:!text-primary'
                                )}
                              >
                                <Icon
                                  className={clsx(
                                    'w-4 h-4',
                                    active ? 'text-primary' : 'text-gray-400'
                                  )}
                                  aria-hidden="true"
                                />
                                {label}
                              </button>
                            )}
                          </Menu.Item>
                        ))}
                      </Menu.Items>
                    </Menu>
                  )}
                </PickerCashFlow>
              )
            }}
          </PickerBankAccounts>
          <PickerPrinterConfig
            visible={printerConfigVisible}
            onClose={() => setPrinterConfigVisible(false)}
            paths={['printCashSizeA5', 'printCashSize80']}
            titles={{ printCashSizeA5: 'A4 / A5', printCashSize80: 'K80' }}
          />
        </div>
        <ReactBaseTable
          //fixed={false}
          wrapClassName="grow basetable-no-border" //basetable-no-border
          rowKey="ID"
          columns={columns}
          data={dataWithOrderFirst}
          rowHeight={85}
          emptyRenderer={() =>
            !isLoading && (
              <div className="flex items-center justify-center h-full">
                Không có dữ liệu
              </div>
            )
          }
          loading={isLoading || isFetchingNextPage}
          onEndReachedThreshold={1}
          onEndReached={fetchNextPage}
          rowClassName={({ rowData }) =>
            rowData.OrderFirst ? '!bg-[#fff6e6]' : ''
          }
        />
      </div>
    </div>
  )
}

export default CashComponent
