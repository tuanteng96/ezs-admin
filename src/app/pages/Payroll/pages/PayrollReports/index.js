import { useQuery } from '@tanstack/react-query'
import moment from 'moment'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import UsersAPI from 'src/_ezs/api/users.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import Text from 'react-texty'
import { formatString } from 'src/_ezs/utils/formatString'
import clsx from 'clsx'
import Tooltip from 'rc-tooltip'
import { InformationCircleIcon } from '@heroicons/react/24/outline'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { SelectStocks } from 'src/_ezs/partials/select'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import ExcelHepers from 'src/_ezs/utils/ExcelHepers'

import { registerLocale } from 'react-datepicker'
import { vi } from 'date-fns/locale'

registerLocale('vi', vi)

const PayrollSetupTooltip = ({ User, filters, title, name, queryKey }) => {
  let [visible, setVisible] = useState(false)
  const wrapperRef = useRef(null)
  const overlayClassName = 'payroll-report-tooltip'

  useEffect(() => {
    if (!visible) return undefined

    const handleClickOutside = event => {
      const clickedInsideOverlay = event.target.closest(`.${overlayClassName}`)

      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target) &&
        !clickedInsideOverlay
      ) {
        setVisible(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [visible])

  const { data, isLoading } = useQuery({
    queryKey: [queryKey, User?.ID, filters.Mon, visible],
    queryFn: async () => {
      let { data } = await UsersAPI.getSetupPayroll({
        body: {
          UserID: User?.ID,
          Mon: filters.Mon ? moment(filters.Mon).format('MM/YYYY') : ''
        },
        Name: name
      })
      return data
    },
    enabled: visible
  })

  return (
    <div ref={wrapperRef}>
      <Tooltip
        visible={visible}
        showArrow={false}
        overlayClassName={overlayClassName}
        placement="top"
        autoDestroy
        builtinPlacements={{
          top: {
            points: ['bc', 'tc'],
            overflow: {
              adjustX: 1,
              adjustY: 1
            },
            offset: [0, -8]
          },
          bottom: {
            points: ['tc', 'bc'],
            overflow: {
              adjustX: 1,
              adjustY: 1
            },
            offset: [0, 8]
          }
        }}
        overlay={
          <div className="px-4 py-3.5 bg-white rounded dark:bg-dark-light shadow-lg dark:text-graydark-800 max-w-[350px] w-[350px]">
            <div className="mb-4 font-medium text-black uppercase">
              {title} - {User.FullName}
            </div>
            {isLoading && <div>Đang tải ...</div>}
            {!isLoading && (
              <>
                {data &&
                  data.map((item, index) => (
                    <div
                      className="flex justify-between pb-3 mb-3 border-b last:pb-0 last:mb-0 last:border-0 font-number border-separator"
                      key={index}
                    >
                      <div className="flex-1 min-w-0">{item?.StockTitle}</div>
                      <div className="font-semibold text-black w-[150px] text-right">
                        {formatString.formatVND(Math.abs(item.Value))}
                      </div>
                    </div>
                  ))}
              </>
            )}
          </div>
        }
      >
        <InformationCircleIcon
          onClick={() => setVisible(prev => !prev)}
          className="w-5 cursor-pointer text-warning"
        />
      </Tooltip>
    </div>
  )
}

function PayrollReports(props) {
  const { CrStocks, Stocks } = useAuth()
  const { csluong_bangluong } = useRoles(['csluong_bangluong'])

  const [filters, setFilters] = useState({
    StockID: CrStocks?.ID || '',
    Mon: new Date(), // Ngày bắt đầu
    Pi: 1, // Trang hiện tại
    Ps: 15, // Số lượng item
    Shows: '1'
  })
  const [isExcel, setIsExcel] = useState(false)

  const { data, isLoading, isPreviousData, isFetching } = useQuery({
    queryKey: ['PayrollReports', filters],
    queryFn: async () => {
      let { data } = await UsersAPI.staffPayroll({
        ...filters,
        Mon: moment(filters.Mon).format('MM/YYYY'),
        StockID: filters.StockID === '0' ? '' : filters.StockID
      })
      return data?.result
        ? {
            ...data?.result,
            Mon: filters.Mon,
            StockID: filters.StockID === '0' ? '' : filters.StockID,
            Items: data?.result?.Items
              ? data?.result?.Items.map(x => ({
                  ...x,
                  ID: x?.Staff?.ID
                }))
              : []
          }
        : null
    },
    keepPreviousData: true
  })

  const { control, handleSubmit } = useForm({
    defaultValues: filters
  })

  const columns = useMemo(
    () => [
      {
        key: 'index',
        title: 'STT',
        dataKey: 'index',
        cellRenderer: ({ rowIndex }) =>
          filters.Ps * (filters.Pi - 1) + (rowIndex + 1),
        width: 60,
        sortable: false,
        align: 'center',
        className: '!font-number',
        frozen: 'left'
      },
      {
        key: 'Id',
        title: 'ID',
        dataKey: 'Id',
        cellRenderer: ({ rowData }) => `${rowData.Staff?.ID}`,
        width: 100,
        sortable: false,
        className: '!font-number',
        frozen: 'left'
      },
      {
        key: 'Staff.FullName',
        title: 'Tên nhân viên',
        dataKey: 'Staff.FullName',
        className: '!font-number',
        cellRenderer: ({ rowData }) => rowData?.Staff?.FullName || '',
        width: 250,
        sortable: false,
        frozen: 'left'
      },
      {
        key: 'DiemQL',
        title: 'Cơ sở',
        dataKey: 'DiemQL',
        cellRenderer: ({ rowData }) => (
          <Text tooltipMaxWidth={300}>
            {rowData?.DiemQL && rowData?.DiemQL.length > 0
              ? rowData?.DiemQL.map(stock => stock.StockTitle).join(', ')
              : 'Chưa xác định'}
          </Text>
        ),
        width: 250,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'LUONG_CHAM_CONG',
        title: 'Lương chấm công',
        dataKey: 'LUONG_CHAM_CONG',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(
            rowData?.TrackValue?.WorkQty * rowData?.NGAY_LUONG_CO_BAN
          ),
        width: 180,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'DI_SOM_VE_MUON',
        title: 'Đi sớm, Về muộn',
        dataKey: 'LUONG_CHAM_CONG',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(
            rowData?.TrackValue?.DI_SOM + rowData?.TrackValue?.VE_MUON
          ),
        width: 180,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'DI_SOM_VE_MUON',
        title: 'Đi muộn, Về sớm',
        dataKey: 'LUONG_CHAM_CONG',
        cellRenderer: ({ rowData }) =>
          rowData?.TrackValue?.DI_MUON + rowData?.TrackValue?.VE_SOM > 0
            ? formatString.formatVND(
                (rowData?.TrackValue?.DI_MUON + rowData?.TrackValue?.VE_SOM) *
                  -1
              )
            : formatString.formatVND(
                rowData?.TrackValue?.DI_MUON + rowData?.TrackValue?.VE_SOM
              ),
        width: 180,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'PHU_CAP_NGAY',
        title: 'Phụ cấp ngày',
        dataKey: 'PHU_CAP_NGAY',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(
            (rowData?.TrackValue?.WorkQtyAllowance || 0) * rowData?.TRO_CAP_NGAY
          ),
        width: 180,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'LUONG_CHAM_CONG',
        title: 'Lương chính sách',
        dataKey: 'LUONG_CHAM_CONG',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-between w-full">
            <div>{formatString.formatVND(rowData.LUONG_CHAM_CONG)}</div>
            <PayrollSetupTooltip
              filters={filters}
              User={rowData.Staff}
              title="Lương chính sách"
              name="LUONG_CHINH_SACH"
              queryKey="LUONG_CHAM_CONG_SETTING"
            />
          </div>
        ),
        footerRenderer: () => (
          <span className="text-base text-success font-number">
            {formatString.formatVND(data?.Sum?.LUONG_CHAM_CONG)}
          </span>
        ),
        width: 180,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'PHU_CAP',
        title: 'Phụ cấp',
        dataKey: 'PHU_CAP',
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData.PHU_CAP),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.PHU_CAP)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'THUONG',
        title: 'Thưởng',
        dataKey: 'THUONG',
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData.THUONG),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.THUONG)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'TRU_PHAT',
        title: 'Phạt',
        dataKey: 'TRU_PHAT',
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData.TRU_PHAT),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number text-danger">
            {formatString.formatVND(data?.Sum?.TRU_PHAT)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'LUONG_CA_CAI_DAT',
        title: 'Lương ca cài đặt',
        dataKey: 'LUONG_CA_CAI_DAT',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.LUONG_CA_CAI_DAT),
        width: 180,
        sortable: false,
        hidden: Number(filters.Shows) === 0,
        className: '!font-number'
      },
      {
        key: 'LUONG_CA_EXTRA',
        title: 'Thưởng KH chọn',
        dataKey: 'LUONG_CA_EXTRA',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.LUONG_CA_EXTRA),
        width: 180,
        sortable: false,
        hidden: Number(filters.Shows) === 0,
        className: '!font-number'
      },
      {
        key: 'LUONG_CA',
        title: 'Lương Tour',
        dataKey: 'LUONG_CA',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-between w-full">
            <div>{formatString.formatVND(rowData.LUONG_CA)}</div>
            <PayrollSetupTooltip
              filters={filters}
              User={rowData.Staff}
              title="Lương Tour"
              name="LUONG_TOUR"
              queryKey="LUONG_CA_SETTING"
            />
          </div>
        ),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.LUONG_CA)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'HOA_HONG_Sanpham',
        title: 'HH Sản phẩm',
        dataKey: 'HOA_HONG_Sanpham',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.HOA_HONG_Sanpham),
        width: 180,
        sortable: false,
        hidden: Number(filters.Shows) === 0,
        className: '!font-number'
      },
      {
        key: 'HOA_HONG_Dichvu',
        title: 'HH Dịch vụ',
        dataKey: 'HOA_HONG_Dichvu',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.HOA_HONG_Dichvu),
        width: 180,
        sortable: false,
        hidden: Number(filters.Shows) === 0,
        className: '!font-number'
      },
      {
        key: 'HOA_HONG_Thetien',
        title: 'HH Thẻ tiền',
        dataKey: 'HOA_HONG_Thetien',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.HOA_HONG_Thetien),
        width: 180,
        sortable: false,
        hidden: Number(filters.Shows) === 0,
        className: '!font-number'
      },
      {
        key: 'HOA_HONG_NVL',
        title: 'HH NVL',
        dataKey: 'HOA_HONG_NVL',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.HOA_HONG_NVL),
        width: 180,
        sortable: false,
        hidden: Number(filters.Shows) === 0,
        className: '!font-number'
      },
      {
        key: 'HOA_HONG_Phuphi',
        title: 'HH Phụ phí',
        dataKey: 'HOA_HONG_Phuphi',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.HOA_HONG_Phuphi),
        width: 180,
        sortable: false,
        hidden: Number(filters.Shows) === 0,
        className: '!font-number'
      },
      {
        key: 'HOA_HONG',
        title: 'Hoa Hồng',
        dataKey: 'HOA_HONG',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-between w-full">
            <div>{formatString.formatVND(rowData.HOA_HONG)}</div>
            <PayrollSetupTooltip
              filters={filters}
              User={rowData.Staff}
              title="Hoa hồng"
              name="HOA_HONG"
              queryKey="HOA_HONG_SETTING"
            />
          </div>
        ),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.HOA_HONG)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'DOANH_SO_THANG',
        title: 'Doanh số',
        dataKey: 'DOANH_SO_THANG',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-between w-full">
            <div>{formatString.formatVND(rowData.DOANH_SO)}</div>
            <PayrollSetupTooltip
              filters={filters}
              User={rowData.Staff}
              title="Doanh số"
              name="DOANH_SO"
              queryKey="DOANH_SO_SETTING"
            />
          </div>
        ),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.DOANH_SO_THANG)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'KPI_Hoa_hong',
        title: 'KPI',
        dataKey: 'KPI_Hoa_hong',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData?.KPI_Hoa_hong),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.KPI_Hoa_hong)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'LUONG_DU_KIEN',
        title: 'Thu nhập dự kiến',
        dataKey: 'LUONG_DU_KIEN',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.LUONG_DU_KIEN),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.LUONG_DU_KIEN)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'GIU_LUONG',
        title: 'Giữ lương',
        dataKey: 'GIU_LUONG',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.GIU_LUONG),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.GIU_LUONG)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'THUC_TRA_DU_KIEN',
        title: 'Thực trả dự kiến',
        dataKey: 'THUC_TRA_DU_KIEN',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.THUC_TRA_DU_KIEN),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.THUC_TRA_DU_KIEN)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'TAM_UNG',
        title: 'Tạm ứng',
        dataKey: 'TAM_UNG',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData?.TAM_UNG - rowData?.HOAN_UNG),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.TAM_UNG - data?.Sum?.HOAN_UNG)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'Phai_Tra_Nhan_Vien',
        title: 'Phải trả nhân viên',
        dataKey: 'Phai_Tra_Nhan_Vien',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(
            rowData.THUC_TRA_DU_KIEN - (rowData.TAM_UNG - rowData.HOAN_UNG)
          ),
        width: 200,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number text-success">
            {formatString.formatVND(
              data?.Sum?.THUC_TRA_DU_KIEN -
                (data?.Sum?.TAM_UNG - data?.Sum?.HOAN_UNG)
            )}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'DA_TRA',
        title: 'Đã trả',
        dataKey: 'DA_TRA',
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData.DA_TRA),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.DA_TRA)}
          </span>
        ),
        className: '!font-number'
      },
      {
        key: 'TON_GIU_LUONG',
        title: 'Tồn giữ lương',
        dataKey: 'TON_GIU_LUONG',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.TON_GIU_LUONG),
        width: 180,
        sortable: false,
        footerRenderer: () => (
          <span className="text-[15px] font-number">
            {formatString.formatVND(data?.Sum?.TON_GIU_LUONG)}
          </span>
        ),
        className: '!font-number'
      }
    ], // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters, data]
  )

  const headerRenderer = ({ cells, columns, headerIndex }) => {
    if (headerIndex === 0) {
      return cells
    }
    const groupCells = []
    columns.forEach((column, columnIndex) => {
      groupCells.push(
        <div
          className={clsx(
            cells[columnIndex].props.className,
            !column.footerRenderer &&
              'bg-[repeating-linear-gradient(45deg,_#e1e1e1_0,_#e1e1e1_1px,_transparent_0,_transparent_50%)] bg-[size:4px_4px] bg-fixed',
            'bg-gray-200'
          )}
          key={`header-group-cell-${column.key}`}
          style={{ ...cells[columnIndex].props.style }}
        >
          {column.footerRenderer && column.footerRenderer()}
        </div>
      )
    })
    return groupCells
  }

  const onSubmit = values => {
    setFilters({
      ...values,
      timeStamp: new Date().getTime()
    })
  }

  const onExport = () => {
    if (!data || isExcel) return

    setIsExcel(true)

    setTimeout(() => {
      try {
        window?.top?.loading &&
          window?.top?.loading('Đang thực hiện ...', () => {
            let StockTitle = 'Tất cả cơ sở'
            let CrStocksID = Stocks.find(x => x.ID === Number(data?.StockID))
            if (CrStocksID) {
              StockTitle = CrStocksID?.Title
            }
            ExcelHepers.dataToExcel(
              `bang-luong-nhan-vien-thang-` +
                moment(data?.Mon).format('MM/YYYY') +
                `-` +
                StockTitle,
              (sheet, workbook) => {
                workbook.suspendPaint()
                workbook.suspendEvent()
                let Head = [
                  'STT',
                  'ID',
                  'TÊN NHÂN VIÊN',
                  'CƠ SỞ',
                  'LƯƠNG CHẤM CÔNG',
                  'ĐI SỚM, VỀ MUỘN',
                  'ĐI MUỘN, VỀ SỚM',
                  'PHỤ CẤP NGÀY',
                  'LƯƠNG CHÍNH SÁCH',
                  'PHỤ CẤP',
                  /*"NGÀY NGHỈ",*/
                  'THƯỞNG',
                  'PHẠT',
                  'LƯƠNG CÀI ĐẶT',
                  'THƯỞNG KH CHỌN',
                  'LƯƠNG CA',
                  'HH SẢN PHẨM',
                  'HH DỊCH VỤ',
                  'HH THẺ TIỀN',
                  'HH NVL',
                  'HH PHỤ PHÍ',
                  'HOA HỒNG',
                  'DOANH SỐ',
                  'KPI',
                  'THU NHẬP DỰ KIẾN',
                  'GIỮ LƯƠNG',
                  'THỰC TRẢ DỰ KIẾN',
                  'TẠM ỨNG',
                  'PHẢI TRẢ NHÂN VIÊN',
                  'ĐÃ TRẢ',
                  'TỒN GIỮ LƯƠNG'
                ]

                let Response = [Head]

                for (let [index, item] of (data?.Items || []).entries()) {
                  const stock = item.DiemQL
                    ? item.DiemQL.map(e => e.StockTitle).join(', ')
                    : ''
                  var idStaff = item.Staff['ID']
                  var nameStaff = item.Staff['FullName']

                  let newArray = [
                    index + 1,
                    '#' + idStaff,
                    nameStaff,
                    stock,
                    item?.TrackValue?.WorkQty * item?.NGAY_LUONG_CO_BAN,
                    item?.TrackValue?.DI_SOM + item?.TrackValue?.VE_MUON,
                    item?.TrackValue?.DI_MUON + item?.TrackValue?.VE_SOM > 0
                      ? (item?.TrackValue?.DI_MUON + item?.TrackValue?.VE_SOM) *
                        -1
                      : item?.TrackValue?.DI_MUON + item?.TrackValue?.VE_SOM,
                    (item?.TrackValue?.WorkQtyAllowance || 0) *
                      item?.TRO_CAP_NGAY,
                    item.LUONG_CHAM_CONG,
                    item.PHU_CAP,
                    /*item.TRU_NGAY_NGHI,*/
                    item.THUONG,
                    item.TRU_PHAT,
                    item.LUONG_CA_CAI_DAT,
                    item.LUONG_CA_EXTRA,
                    item.LUONG_CA,
                    item.HOA_HONG_Sanpham,
                    item.HOA_HONG_Dichvu,
                    item.HOA_HONG_Thetien,
                    item.HOA_HONG_NVL,
                    item.HOA_HONG_Phuphi,
                    item.HOA_HONG,
                    item.DOANH_SO_THANG,
                    item.KPI_Hoa_hong,
                    item.LUONG_DU_KIEN,
                    item.GIU_LUONG,
                    item.THUC_TRA_DU_KIEN,
                    item.TAM_UNG - item.HOAN_UNG,
                    item.THUC_TRA_DU_KIEN - (item.TAM_UNG - item.HOAN_UNG),
                    item.DA_TRA,
                    item.TON_GIU_LUONG
                  ]

                  Response.push(newArray)
                }

                let { Sum } = data
                const FooterTable = [
                  'Tổng',
                  '',
                  '',
                  '',
                  Sum.LUONG_CHAM_CONG,
                  Sum.PHU_CAP,
                  /*ngayNghi,*/
                  Sum.THUONG,
                  Sum.TRU_PHAT,
                  '',
                  '',
                  Sum.LUONG_CA_EXTRA,
                  '',
                  '',
                  '',
                  '',
                  '',
                  Sum.HOA_HONG,
                  Sum.DOANH_SO_THANG,
                  Sum.KPI_Hoa_hong,
                  Sum.LUONG_DU_KIEN,
                  Sum.GIU_LUONG,
                  Sum.THUC_TRA_DU_KIEN,
                  Sum.TAM_UNG - Sum.HOAN_UNG,
                  Sum.THUC_TRA_DU_KIEN - (Sum.TAM_UNG - Sum.HOAN_UNG),
                  Sum.DA_TRA,
                  Sum.TON_GIU_LUONG
                ]
                Response.push(FooterTable)

                let TotalRow = Response.length
                let TotalColumn = Head.length

                sheet.setArray(2, 0, Response)

                //title
                workbook
                  .getActiveSheet()
                  .getCell(0, 0)
                  .value(
                    `Bảng lương nhân viên ${moment(data?.Mon).format(
                      'MM/YYYY'
                    )} (${StockTitle})`
                  )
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

                workbook
                  .getActiveSheet()
                  .setColumnWidth(
                    0,
                    60.0,
                    window.GC.Spread.Sheets.SheetArea.viewport
                  )
                workbook
                  .getActiveSheet()
                  .setColumnWidth(
                    1,
                    90.0,
                    window.GC.Spread.Sheets.SheetArea.viewport
                  )
                workbook
                  .getActiveSheet()
                  .setColumnWidth(
                    2,
                    220.0,
                    window.GC.Spread.Sheets.SheetArea.viewport
                  )
                workbook
                  .getActiveSheet()
                  .setColumnWidth(
                    3,
                    220.0,
                    window.GC.Spread.Sheets.SheetArea.viewport
                  )

                for (let i = 4; i < TotalColumn; i++) {
                  workbook.getActiveSheet().autoFitColumn(i)
                }

                for (let rowIndex = 3; rowIndex < TotalRow + 2; rowIndex++) {
                  for (
                    let columnIndex = 4;
                    columnIndex < TotalColumn;
                    columnIndex++
                  ) {
                    workbook
                      .getActiveSheet()
                      .setFormatter(rowIndex, columnIndex, '#,##0')
                  }
                }

                workbook
                  .getActiveSheet()
                  .getRange(TotalRow + 1, 0, 1, TotalColumn)
                  .backColor('#FFF3BF')
                workbook
                  .getActiveSheet()
                  .getRange(TotalRow + 1, 0, 1, TotalColumn)
                  .font('bold 13pt Arial')

                window.top?.toastr?.remove()
                setIsExcel(false)
                //Finish
                workbook.resumePaint()
                workbook.resumeEvent()
              }
            )
          })
      } finally {
        setIsExcel(false)
      }
    }, 0)
  }

  return (
    <div>
      <form
        className="flex items-end gap-4 p-4 mb-4 bg-white rounded"
        onSubmit={handleSubmit(onSubmit)}
        autoComplete="off"
      >
        <div className="flex-1 min-w-0">
          <div className="mb-px text-gray-700 font-number">Cơ sở</div>
          <Controller
            name="StockID"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <SelectStocks
                allOption={
                  csluong_bangluong?.hasRight
                    ? [
                        {
                          label: 'Tất cả cơ sở',
                          value: '0'
                        }
                      ]
                    : []
                }
                StockRoles={csluong_bangluong.StockRoles}
                value={field.value}
                onChange={val => {
                  field.onChange(val?.value)
                }}
                className="select-control"
                menuPosition="fixed"
                styles={{
                  menuPortal: base => ({
                    ...base,
                    zIndex: 9999
                  })
                }}
                menuPortalTarget={document.body}
              />
            )}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="mb-px text-gray-700 font-number">Tháng lương</div>
          <Controller
            name="Mon"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <InputDatePicker
                placeholderText="Chọn tháng"
                autoComplete="off"
                onChange={e => {
                  field.onChange(e)
                }}
                selected={field.value}
                showMonthYearPicker
                showFourColumnMonthYearPicker
                dateFormat="MM/yyyy"
                locale="vi"
              />
            )}
          />
        </div>
        <div className="flex gap-2.5 shrink-0">
          <Button
            disabled={isFetching}
            loading={isFetching}
            type="submit"
            className="min-w-[124px] relative flex items-center h-12 px-4 font-medium text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70 font-number"
          >
            Hiển thị
          </Button>
          <Button
            onClick={onExport}
            disabled={isFetching || isExcel}
            hideText={isFetching || isExcel}
            loading={isFetching || isExcel}
            type="button"
            className="min-w-[124px] relative flex items-center h-12 px-4 font-medium text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70 font-number"
          >
            Xuất Excel ({moment(data?.Mon).format('MM/YYYY')})
          </Button>
        </div>
      </form>

      <ReactBaseTable
        pagination
        wrapClassName="h-[500px]"
        rowKey="ID"
        columns={columns}
        data={data?.Items || []}
        //estimatedRowHeight={96}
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
        pageOffset={filters.Pi}
        pageSizes={filters.Ps}
        onChange={({ pageIndex, pageSize }) => {
          setFilters(prevState => ({
            ...prevState,
            Pi: pageIndex,
            Ps: pageSize
          }))
        }}
        headerHeight={[50, 50]}
        headerRenderer={headerRenderer}
      />
    </div>
  )
}

export default PayrollReports
