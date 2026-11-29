import { Menu, Transition } from '@headlessui/react'
import {
  AdjustmentsVerticalIcon,
  Bars3Icon,
  ChevronDownIcon,
  EllipsisHorizontalIcon,
  PlusIcon
} from '@heroicons/react/24/outline'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import moment from 'moment'
import React, { useState } from 'react'
import { Fragment } from 'react'
import { useMemo } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { NavLink, createSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import WarehouseAPI from 'src/_ezs/api/warehouse.api'
import { useAuth } from 'src/_ezs/core/Auth'
import useQueryParams from 'src/_ezs/hooks/useQueryParams'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { DropdownMenu } from 'src/_ezs/partials/dropdown'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { formatString } from 'src/_ezs/utils/formatString'
import Swal from 'sweetalert2'
import { useCatalogue } from '../../CatalogueLayout'
import clsx from 'clsx'
import ExcelHepers from 'src/_ezs/utils/ExcelHepers'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { getWarehouseScalePdfLink } from './warehouseScalePdfLink'

let initialQueryConfig = {
  cmd: 'getie',
  Pi: 1,
  Ps: 20,
  StockID: '',
  Private: 0,
  Type: '',
  PayStatus: '',
  UserID: '',
  ReceiverID: '',
  Key: '',
  SupplierID: '',
  ProdID: '',
  From: '',
  To: '',
  Tags: ''
}

function ImportExport(props) {
  const { CrStocks, auth } = useAuth()
  const { openMenu, hasWarehouse } = useCatalogue()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const queryParams = useQueryParams()
  const { xuat_nhap_diem, adminTools_byStock } = useRoles([
    'xuat_nhap_diem',
    'adminTools_byStock'
  ])

  const [type, setType] = useState('N,X')

  const queryConfig = {
    ...initialQueryConfig,
    Pi: queryParams.Pi || 1,
    StockID: 'StockID' in queryParams ? queryParams.StockID : CrStocks?.ID,
    Private: queryParams.Private || 0,
    Type: queryParams.Type || '',
    PayStatus: queryParams.PayStatus || '',
    UserID: queryParams.UserID || '',
    ReceiverID: queryParams.ReceiverID || '',
    Key: queryParams.Key || '',
    SupplierID: queryParams.SupplierID || '',
    ProdID: queryParams.ProdID
      ? {
          value: queryParams.ProdID || '',
          label: queryParams.ProdTitle || ''
        }
      : '',
    From: queryParams.From
      ? moment(queryParams.From, 'YYYY-MM-DD').toDate()
      : '',
    To: queryParams.To ? moment(queryParams.To, 'YYYY-MM-DD').toDate() : '',
    Tags: queryParams.Tags || '',
    timeStamp: queryParams?.timeStamp || ''
  }

  const updateQuery = updates => {
    navigate({
      pathname,
      search: createSearchParams({
        ...queryConfig,
        ...updates
      }).toString()
    })
  }

  const {
    data,
    isLoading,
    fetchNextPage,
    refetch,
    isFetchingNextPage,
    hasNextPage,
    isFetching
  } = useInfiniteQuery({
    queryKey: ['ListImportExport', queryConfig],
    queryFn: async ({ pageParam = 1 }) => {
      let newQueryConfig = {
        cmd: 'getie',
        Pi: pageParam,
        Ps: queryConfig.Ps,
        '(filter)key': queryConfig.Key,
        '(filter)StockID': queryConfig.StockID,
        '(filter)Private': queryConfig.Private,
        '(filter)Type': queryConfig.Type || 'N,X',
        '(filter)PayStatus': queryConfig.PayStatus || '0',
        '(filter)UserID': queryConfig.UserID,
        '(filter)ReceiverID': queryConfig.ReceiverID,
        '(filter)SupplierID': queryConfig.SupplierID,
        ProdID: queryConfig.ProdID ? queryConfig.ProdID.value : '',
        From: queryConfig.From
          ? moment(queryConfig.From).format('YYYY-MM-DD')
          : '',
        To: queryConfig.To ? moment(queryConfig.To).format('YYYY-MM-DD') : '',
        '(filter)Tags': queryConfig.Tags || ''
      }
      let { data } = await WarehouseAPI.getListInventory(newQueryConfig)
      return data?.data ? { ...data?.data } : null
    },
    getNextPageParam: formatArray.getNextPageParam
  })

  const Lists = useMemo(
    () => formatArray.useInfiniteQuery(data?.pages, 'list'),
    [data?.pages]
  )

  const deleteMutation = useMutation({
    mutationFn: body => WarehouseAPI.deleteImportExport(body)
  })

  const onDelete = item => {
    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: 'Xác nhận xóa ?',
      html: `Bạn chắc chắn muốn thực hiện xóa <b class="text-danger">${item.Code}</b> này ?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xóa ngay',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await deleteMutation.mutateAsync({
          cmd: 'delete_ie',
          id: item.ID
        })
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

  const getTypeName = rowData => {
    if (rowData.Type === 'X' && rowData?.Target > 0) {
      let UserName = ''
      if (auth?.AllGroups && auth?.AllGroups?.length > 0) {
        if (rowData?.ReceiverID) {
          let Users = auth?.AllGroups.flatMap(g =>
            Array.isArray(g.Users) ? g.Users : []
          )
          let index = Users.findIndex(u => rowData?.ReceiverID === u.ID)

          if (index > -1) {
            UserName = Users[index].FullName
          }
        }
      }

      return (
        <div>
          Xuất chuyển cơ sở
          {UserName && (
            <div className="text-sm text-gray-700">
              Người nhận đơn: {UserName}
            </div>
          )}
        </div>
      )
    }

    if (rowData.Type === 'N' && rowData?.ReceiverID > 0) return 'Nhập từ cơ sở'
    return rowData.Type === 'N' ? 'Đơn Nhập' : 'Đơn Xuất'
  }

  const columns = useMemo(
    () => [
      {
        key: 'ID',
        title: 'Mã',
        dataKey: 'ID',
        width: 180,
        sortable: false,
        cellRenderer: ({ rowData }) => (
          <div>
            <div
              className={clsx(
                'font-semibold',
                rowData.Type === 'X' ? 'text-danger' : 'text-success'
              )}
            >
              {rowData.Code}
            </div>
            <div className="text-xs bg-warning text-white inline-block px-1.5 py-px rounded">
              #{rowData.ID}
            </div>
          </div>
        ),
        frozen: window.top.innerWidth > 993 ? 'left' : false,
        className: '!font-number'
      },
      {
        key: 'CreateDate',
        title: 'Ngày',
        dataKey: 'CreateDate',
        width: 200,
        cellRenderer: ({ rowData }) =>
          moment(rowData.CreateDate).format('HH:mm DD-MM-YYYY'),
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'ToPay',
        title: 'Tổng giá trị',
        dataKey: 'ToPay',
        width: 180,
        cellRenderer: ({ rowData }) => (
          <div>{formatString.formatVND(rowData?.ToPay)}</div>
        ),
        sortable: false,
        hidden: !xuat_nhap_diem.hasRight,
        className: '!font-number'
      },
      {
        key: 'Payed',
        title: 'Đã thanh toán',
        dataKey: 'Payed',
        width: 180,
        cellRenderer: ({ rowData }) => (
          <div>{formatString.formatVNDPositive(rowData?.Payed)}</div>
        ),
        sortable: false,
        hidden: !xuat_nhap_diem.hasRight,
        className: '!font-number'
      },
      {
        key: 'ToPay-Payed',
        title: 'Còn lại',
        dataKey: 'ToPay-Payed',
        width: 180,
        cellRenderer: ({ rowData }) => (
          <div>
            {formatString.formatVND(rowData?.ToPay - Math.abs(rowData?.Payed))}
          </div>
        ),
        sortable: false,
        hidden: !xuat_nhap_diem.hasRight,
        className: '!font-number'
      },
      {
        key: 'Type',
        title: 'Loại',
        dataKey: 'Type',
        width: 270,
        cellRenderer: ({ rowData }) => getTypeName(rowData),
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'SourceTitle',
        title: 'Cơ sở',
        dataKey: 'SourceTitle',
        width: 200,
        cellRenderer: ({ rowData }) => {
          return rowData.SourceTitle
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'SourceFromTo',
        title: 'Từ / Đến',
        dataKey: 'SourceFromTo',
        width: 300,
        cellRenderer: ({ rowData }) => {
          let Title = ''
          if (rowData.Target > 0) {
            Title = `Đến cơ sở ${rowData?.TargetTitle}`
          }
          if (rowData?.Other) {
            var text = rowData?.Other
            var regex = /\[([^\][]*)]/g
            var results = [],
              m
            while ((m = regex.exec(text))) {
              results.push(m[1])
            }
            let index = results.findIndex(x => x.indexOf('Từ cơ sở') > -1)
            if (index > -1) Title = results[index]
          }
          return Title
        },
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'SupplierText',
        title: 'Nhà cung cấp',
        dataKey: 'SupplierText',
        width: 200,
        cellRenderer: ({ rowData }) => rowData.SupplierText,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'PriceBase',
        title: 'Nhân viên thực hiện',
        dataKey: 'PriceBase',
        width: 200,
        cellRenderer: ({ rowData }) => rowData?.UserName,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Other',
        title: 'Ghi chú',
        dataKey: 'Other',
        cellRenderer: ({ rowData }) => {
          const note = String(rowData.Other ?? '')
            .replace(/\[CAN_KHO_PDF\][^\r\n]*?\[\/CAN_KHO_PDF\]/gi, '')
            .trimEnd()
          const pdfLink = getWarehouseScalePdfLink(rowData.Other)
          if (!pdfLink) return note

          return (
            <div className="min-w-0 leading-5">
              {note && (
                <div className="mb-1 line-clamp-3 break-words" title={note}>
                  {note}
                </div>
              )}
              <a
                href={pdfLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline focus-visible:underline"
              >
                Xem PDF chi tiết
              </a>
            </div>
          )
        },
        width: 200,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Action',
        title: '#',
        dataKey: 'Action',
        headerClassNames: () => 'justify-center',
        width: 80,
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <DropdownMenu
              trigger={
                <button
                  type="button"
                  className="bg-primary hover:bg-primaryhv text-white mx-[2px] text-sm cursor-pointer p-2.5 transition rounded-full"
                >
                  <EllipsisHorizontalIcon className="w-5" />
                </button>
              }
            >
              <div>
                <NavLink
                  to={{
                    pathname:
                      rowData.Type === 'N'
                        ? 'import/' + rowData.ID
                        : (rowData.Target > 0 ? 'export-stock/' : 'export/') +
                          rowData.ID,
                    search: search
                  }}
                  state={{
                    prevFrom: pathname,
                    queryConfig
                  }}
                  className="w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                >
                  Xem chi tiết
                </NavLink>
              </div>
              <div>
                <button
                  type="button"
                  className="w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                  onClick={() => {
                    window.top.open(
                      `/services/printHelder.aspx?importexportid=${rowData.ID}&importexportMode=1`,
                      '_blank',
                      'width=600px; height=' + window.innerHeight + 'px'
                    ).onload = function () {
                      var loc = this.document.location.href
                      if (loc.indexOf('printHelder.aspx') === -1) this.print()
                    }
                  }}
                >
                  In đơn
                </button>
              </div>
              {xuat_nhap_diem.hasRight && (
                <div>
                  <NavLink
                    to={{
                      pathname: 'topay/' + rowData.ID,
                      search: search
                    }}
                    state={{
                      prevFrom: pathname,
                      queryConfig
                    }}
                    className="w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                  >
                    Thanh toán
                  </NavLink>
                </div>
              )}
              {adminTools_byStock?.hasRight && (
                <div>
                  <NavLink
                    to={{
                      pathname: 'change-date/' + rowData.ID,
                      search: search
                    }}
                    state={{
                      prevFrom: pathname,
                      queryConfig
                    }}
                    className="w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                  >
                    Đổi ngày
                  </NavLink>
                </div>
              )}

              {!hasWarehouse &&
                (adminTools_byStock?.hasRight ||
                  (!adminTools_byStock?.hasRight &&
                    moment().format('DD-MM-YYYY') ===
                      moment(rowData.CreateDate).format('DD-MM-YYYY'))) && (
                  <div>
                    <button
                      type="button"
                      className="w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light font-inter transition cursor-pointer dark:text-white text-danger"
                      onClick={() => onDelete(rowData)}
                    >
                      Xóa đơn
                    </button>
                  </div>
                )}
            </DropdownMenu>
          </div>
        ),
        sortable: false,
        frozen: 'right',
        align: 'center'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [search, auth]
  )

  const onExport = async () => {
    let TotalPages = data?.pages?.[0]?.Total || 0

    if (!TotalPages) {
      window?.top?.toastr?.error('', 'Không có dữ liệu xuất Excel.', {
        timeOut: 800
      })
      return
    }

    let newQueryConfig = {
      cmd: 'getie',
      Pi: 1,
      Ps: TotalPages,
      '(filter)key': queryConfig.Key,
      '(filter)StockID': queryConfig.StockID,
      '(filter)Private': queryConfig.Private,
      '(filter)Type': queryConfig.Type || 'N,X',
      '(filter)PayStatus': queryConfig.PayStatus || '0',
      '(filter)UserID': queryConfig.UserID,
      '(filter)ReceiverID': queryConfig.ReceiverID,
      '(filter)SupplierID': queryConfig.SupplierID,
      ProdID: queryConfig.ProdID ? queryConfig.ProdID.value : '',
      From: queryConfig.From
        ? moment(queryConfig.From).format('YYYY-MM-DD')
        : '',
      To: queryConfig.To ? moment(queryConfig.To).format('YYYY-MM-DD') : ''
    }

    let rs = await WarehouseAPI.getListInventory(newQueryConfig)

    window?.top?.loading &&
      window?.top?.loading('Đang thực hiện ...', () => {
        ExcelHepers.dataToExcel(
          'don-nhap-xuat-' + moment().format('DD-MM-YYYY[-]HH-mm-ss'),
          (sheet, workbook) => {
            workbook.suspendPaint()
            workbook.suspendEvent()
            let Head = [
              'ID',
              'MÃ ĐƠN',
              'NGÀY',
              'TỔNG GIÁ TRỊ',
              'ĐÃ THANH TOÁN',
              'CÒN LẠI',
              'LOẠI',
              'CƠ SỞ',
              'TỪ ĐẾN',
              'NHÀ CUNG CẤP',
              'NHÂN VIÊN THỰC HIỆN',
              'TAGS',
              'GHI CHÚ',
              'TÊN SẢN PHẨM',
              'MÃ SẢN PHẨM',
              'ĐƠN VỊ',
              'SỐ LƯỢNG'
            ]

            if (!xuat_nhap_diem.hasRight) {
              Head.splice(3, 3)
            }

            let Response = [Head]
            let newRows = []

            for (let item of rs?.data?.data?.list || []) {
              for (let prod of item?.Items || []) {
                let Title = ''
                if (item.Target > 0) {
                  Title = `Đến cơ sở ${item?.TargetTitle}`
                } else if (item?.Other) {
                  var text = item?.Other
                  var regex = /\[([^\][]*)]/g
                  var results = [],
                    m
                  while ((m = regex.exec(text))) {
                    results.push(m[1])
                  }
                  let index = results.findIndex(x => x.indexOf('Từ cơ sở') > -1)
                  if (index > -1) Title = results[index]
                }

                let newArray = [
                  item.ID,
                  item.Code,
                  moment(item.CreateDate).format('HH:mm DD-MM-YYYY'),
                  item.ToPay,
                  item.Payed,
                  item?.ToPay - Math.abs(item?.Payed),
                  item.Type === 'N' ? 'Đơn Nhập' : 'Đơn Xuất',
                  item.SourceTitle,
                  Title,
                  item.SupplierText,
                  item?.UserName,
                  item?.Tags,
                  item?.Other,
                  prod.ProdTitle,
                  prod.ProdCode,
                  prod.Unit,
                  prod.Qty
                ]
                if (!xuat_nhap_diem.hasRight) {
                  newArray.splice(3, 3)
                }
                Response.push(newArray)
              }
            }

            let TotalRow = Response.length
            let TotalColumn = Head.length

            sheet.setArray(2, 0, Response)

            //title
            workbook
              .getActiveSheet()
              .getCell(0, 0)
              .value('Danh sách đơn nhập xuất')
            workbook.getActiveSheet().getCell(0, 0).font('18pt Arial')

            workbook
              .getActiveSheet()
              .getRange(2, 0, 1, TotalColumn)
              .font('12pt Arial')
            workbook
              .getActiveSheet()
              .getRange(2, 0, 1, TotalColumn)
              .backColor('#E7E9EB')
            //border
            var border = new window.GC.Spread.Sheets.LineBorder()
            border.color = '#000'
            border.style = window.GC.Spread.Sheets.LineStyle.thin
            workbook
              .getActiveSheet()
              .getRange(2, 0, TotalRow, TotalColumn)
              .borderLeft(border)
            workbook
              .getActiveSheet()
              .getRange(2, 0, TotalRow, TotalColumn)
              .borderRight(border)
            workbook
              .getActiveSheet()
              .getRange(2, 0, TotalRow, TotalColumn)
              .borderBottom(border)
            workbook
              .getActiveSheet()
              .getRange(2, 0, TotalRow, TotalColumn)
              .borderTop(border)
            //filter
            var cellrange = new window.GC.Spread.Sheets.Range(
              3,
              0,
              1,
              TotalColumn
            )
            var hideRowFilter =
              new window.GC.Spread.Sheets.Filter.HideRowFilter(cellrange)
            workbook.getActiveSheet().rowFilter(hideRowFilter)

            //format number
            workbook
              .getActiveSheet()
              .getCell(2, 0)
              .hAlign(window.GC.Spread.Sheets.HorizontalAlign.center)

            //auto fit width and height
            workbook.getActiveSheet().autoFitRow(TotalRow + 2)
            workbook.getActiveSheet().autoFitRow(0)
            for (let i = 1; i < TotalColumn; i++) {
              workbook.getActiveSheet().autoFitColumn(i)
            }

            for (const x of newRows) {
              for (let i = 0; i <= (xuat_nhap_diem.hasRight ? 10 : 7); i++) {
                //i là vị trí cột
                workbook
                  .getActiveSheet()
                  .addSpan(
                    x.row,
                    i,
                    x.rowCount,
                    1,
                    window.GC.Spread.Sheets.SheetArea.viewport
                  )
                workbook
                  .getActiveSheet()
                  .getCell(x.row, i)
                  .vAlign(window.GC.Spread.Sheets.VerticalAlign.center)
              }
            }

            window.top?.toastr?.remove()

            //Finish
            workbook.resumePaint()
            workbook.resumeEvent()
          }
        )
      })
  }

  return (
    <div className="flex flex-col h-full p-4 mx-auto lg:px-8 lg:pt-8 lg:pb-5 max-w-7xl">
      <div className="flex items-end justify-between mb-5">
        <div>
          <div className="text-xl font-bold sm:text-3xl dark:text-white">
            Đơn nhập xuất
          </div>
          <div className="mt-1.5 hidden sm:block">
            Quản lý tất cả các đơn nhập - xuất
          </div>
        </div>
        <div className="flex sm:pb-1">
          <Menu as="div" className="relative">
            <div>
              <Menu.Button className="relative flex items-center justify-center w-10 h-10 text-white transition rounded shadow-lg sm:w-12 sm:h-12 md:w-auto md:px-4 bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70">
                <span className="hidden md:block">Thêm mới</span>
                <PlusIcon className="w-6 sm:w-7 md:hidden" />
                <ChevronDownIcon
                  className="hidden w-5 h-5 ml-2 -mr-1 text-violet-200 hover:text-violet-100 md:block"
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
              <Menu.Items className="z-[1001] absolute right-0 rounded px-0 py-2 border-0 w-[225px] bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                <div>
                  {!hasWarehouse && (
                    <>
                      <Menu.Item>
                        <NavLink
                          to={{
                            pathname: 'import',
                            search: search
                          }}
                          state={{
                            prevFrom: pathname,
                            queryConfig
                          }}
                          className="w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                        >
                          Đơn nhập kho
                        </NavLink>
                      </Menu.Item>
                      <Menu.Item>
                        <NavLink
                          to={{
                            pathname: 'export',
                            search: search
                          }}
                          state={{
                            prevFrom: pathname,
                            queryConfig
                          }}
                          className="w-full text-[15px] flex items-center px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                        >
                          Đơn xuất kho
                        </NavLink>
                      </Menu.Item>
                    </>
                  )}

                  <Menu.Item>
                    <NavLink
                      to={{
                        pathname: 'material-conversion',
                        search: search
                      }}
                      state={{
                        prevFrom: pathname
                      }}
                      className="w-full text-[15px] flex flex-col px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                    >
                      Xuất kho làm nguyên liệu
                    </NavLink>
                  </Menu.Item>
                  {!hasWarehouse && (
                    <>
                      <Menu.Item>
                        <NavLink
                          to={{
                            pathname: 'export-stock',
                            search: search
                          }}
                          state={{
                            prevFrom: pathname,
                            queryConfig
                          }}
                          className="w-full text-[15px] flex flex-col px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                        >
                          Xuất chuyển đổi cơ sở
                        </NavLink>
                      </Menu.Item>
                      <Menu.Item>
                        <div
                          className="w-full text-[15px] text-danger flex flex-col px-5 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-danger font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                          onClick={onExport}
                        >
                          Xuất Excel
                        </div>
                      </Menu.Item>
                    </>
                  )}
                </div>
              </Menu.Items>
            </Transition>
          </Menu>
          <button
            className="relative flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70 ml-1 sm:ml-2.5 xl:hidden"
            onClick={openMenu}
          >
            <Bars3Icon className="w-6 sm:w-7" />
          </button>
        </div>
      </div>
      <div className="flex justify-between gap-2 p-4 mb-2 bg-[#f8f8fb] rounded sm:gap-0 md:rounded-none md:mb-0">
        <div className="flex w-full gap-2 md:gap-3 md:w-auto">
          <div className="flex -space-x-px bg-white shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg">
            {[
              {
                Title: 'Đơn nhập - xuất',
                Value: 'N,X'
              },
              {
                Title: 'Đơn xuất kho làm nguyên liệu',
                Value: 'NVL'
              }
            ].map((x, i) => (
              <button
                className={clsx(
                  'px-3 text-gray-700 border border-[#d3d3d3] font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all',
                  type === x.Value &&
                    'border-primary bg-primary text-white border-r-primary'
                )}
                type="button"
                key={i}
                onClick={() => {
                  setType(x.Value)

                  if (x.Value === '-1' || x.Value === 'N,X') {
                    updateQuery({
                      ...initialQueryConfig,
                      StockID: queryConfig.StockID,
                      Key: '',
                      Type: '',
                      Private: 0,
                      Pi: 1
                    })
                  }
                  if (x.Value === 'NVL') {
                    updateQuery({
                      ...initialQueryConfig,
                      StockID: queryConfig.StockID,
                      Key: '',
                      Type: '',
                      Private: 1,
                      Pi: 1
                    })
                  }
                }}
              >
                {x.Title}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <NavLink
            to={{
              pathname: 'filters',
              search: search
            }}
            state={{
              prevFrom: pathname,
              queryConfig
            }}
            className="font-number flex items-center justify-center border border-[#d3d3d3] h-11 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg bg-white hover:bg-[#f5f5f5] transiton-all px-2.5"
          >
            <AdjustmentsVerticalIcon className="w-5" />
          </NavLink>
        </div>
      </div>
      <ReactBaseTable
        //pagination
        wrapClassName="grow basetable-no-border"
        rowKey="ID"
        columns={columns}
        data={Lists || []}
        rowHeight={96}
        emptyRenderer={() =>
          !isLoading && (
            <div className="flex items-center justify-center h-full">
              Không có dữ liệu.
            </div>
          )
        }
        loading={isLoading || isFetchingNextPage}
        onEndReachedThreshold={1}
        onEndReached={() => {
          if (hasNextPage && !isFetching) {
            fetchNextPage({ cancelRefetch: false })
          }
        }}
        // isPreviousData={isPreviousData}
        // loading={isLoading || isPreviousData}
        // pageCount={data?.PCount}
        // pageOffset={Number(queryConfig.Pi)}
        // pageSizes={Number(queryConfig.Ps)}
        // onChange={({ pageIndex, pageSize }) => {
        //   navigate({
        //     pathname: pathname,
        //     search: createSearchParams(
        //       pickBy(
        //         {
        //           ...queryConfig,
        //           Pi: pageIndex,
        //           Ps: pageSize,
        //           From: queryConfig.From
        //             ? moment(queryConfig.From).format('YYYY-MM-DD')
        //             : '',
        //           To: queryConfig.To
        //             ? moment(queryConfig.To).format('YYYY-MM-DD')
        //             : ''
        //         },
        //         identity
        //       )
        //     ).toString()
        //   })
        // }}
        // rowClassName={({ rowData }) =>
        //   rowData.Type === 'X' && '!bg-dangerlight'
        // }
      />
      <Outlet context={{ type, setType }} />
    </div>
  )
}

export default ImportExport
