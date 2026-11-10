import { InformationCircleIcon } from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import moment from 'moment'
import Tooltip from 'rc-tooltip'
import React, { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import UsersAPI from 'src/_ezs/api/users.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { Button } from 'src/_ezs/partials/button'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { SelectStocks, SelectUserParams } from 'src/_ezs/partials/select'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { formatString } from 'src/_ezs/utils/formatString'
import { registerLocale } from 'react-datepicker'
import { vi } from 'date-fns/locale'
import OrdersAPI from 'src/_ezs/api/orders'
import { Switch } from '@headlessui/react'
import { AttendanceDetails, PickerPay } from './components'
import ExcelHepers from 'src/_ezs/utils/ExcelHepers'

registerLocale('vi', vi)

let SUM_ALL_PENDING_OR_NOPENDING = true

let NGUONG_TNCN = [
  {
    Min: 0,
    Max: 10000000,
    Value: 0,
    PercentDifference: 5
  },
  {
    Min: 10000000,
    Max: 30000000,
    Value: 500000,
    PercentDifference: 10
  },
  {
    Min: 30000000,
    Max: 60000000,
    Value: 2500000,
    PercentDifference: 20
  },
  {
    Min: 60000000,
    Max: 100000000,
    Value: 8500000,
    PercentDifference: 30
  },
  {
    Min: 100000000,
    Value: 20500000,
    PercentDifference: 35
  }
]

function EmployeePayroll(props) {
  const summaryRef = useRef(null)
  const { CrStocks } = useAuth()
  const { csluong_bangluong } = useRoles(['csluong_bangluong'])

  const { GlobalConfig } = useLayout()

  let [filters, setFilters] = useState({
    StockID: CrStocks?.ID,
    UserID: '',
    Mon: new Date(),
    chamcongthang: 1
  })
  let [skipStatus, setSkipStatus] = useState(false)
  let [isSwitch, setIsSwitch] = useState(true)
  let [isSwitchSales, setIsSwitchSales] = useState(true)
  let [isExcel, setIsExcel] = useState(false)

  const { control, handleSubmit, watch } = useForm({
    defaultValues: filters
  })

  let { data, isFetching } = useQuery({
    queryKey: ['EmployeePayroll', filters],
    queryFn: async () => {
      let { data } = await UsersAPI.userSalary({
        cmd: 'salary',
        userid: filters.UserID?.value,
        mon: moment(filters.Mon).format('MM/YYYY'),
        chamcongthang: 1
      })

      let newItem = {
        ...data?.data,
        HOAN_UNG: Math.abs(data?.data?.TON_TAM_UNG)
      }

      if (newItem?.TrackValue) {
        let WorksList = newItem?.TrackValue?.List || []
        newItem.TrackValue ??= {}
        newItem.TrackValue['DI_MUON_DS'] = WorksList.filter(
          x => typeof x?.Info?.['DI_MUON']?.Value !== 'undefined'
        )
        newItem.TrackValue['DI_SOM_DS'] = WorksList.filter(
          x => typeof x?.Info?.['DI_SOM']?.Value !== 'undefined'
        )
        newItem.TrackValue['VE_MUON_DS'] = WorksList.filter(
          x => typeof x?.Info?.CheckOut?.['VE_MUON']?.Value !== 'undefined'
        )
        newItem.TrackValue['VE_SOM_DS'] = WorksList.filter(
          x => typeof x?.Info?.CheckOut?.['VE_SOM']?.Value !== 'undefined'
        )
      }

      if (GlobalConfig?.Admin?.bang_luong_nang_cao) {
        let LUONG_DU_KIEN_ = LUONG_DU_KIEN(newItem)

        newItem['DONG_BHXH'] = 0

        newItem['GIAM_TRU_GIA_CANH'] = 0

        newItem['NGUONG_THUE'] = 0

        if (
          newItem?.User?.Address &&
          newItem?.User?.Address?.toUpperCase() === 'CHÍNH THỨC'
        ) {
          newItem['DONG_BHXH'] =
            (getValueConfig(newItem?.UserSalaryConfig || [], 'LUONG_NOP_BHXH') *
              10.5) /
            100
        }

        if (
          getValueConfig(
            newItem?.UserSalaryConfig || [],
            'WORKING_STATUS',
            ''
          ) !== 0 &&
          newItem?.User?.Address &&
          newItem?.User?.Address?.toUpperCase() === 'CHÍNH THỨC'
        ) {
          newItem['GIAM_TRU_GIA_CANH'] = getValueConfig(
            newItem?.UserSalaryConfig || [],
            'GIAM_TRU_GIA_CANH'
          )

          newItem['NGUONG_THUE'] = 15500000
        }

        newItem['THU_NHAP_CHIU_THUE'] =
          LUONG_DU_KIEN_ -
          newItem['NGUONG_THUE'] -
          newItem['DONG_BHXH'] -
          newItem['GIAM_TRU_GIA_CANH']

        if (newItem['THU_NHAP_CHIU_THUE'] < 0) {
          newItem['THU_NHAP_CHIU_THUE'] = 0
        }

        newItem['THUE_THU_NHAP_CA_NHAN'] = 0

        if (
          getValueConfig(
            newItem?.UserSalaryConfig || [],
            'WORKING_STATUS',
            ''
          ) !== 0 &&
          newItem?.User?.Address &&
          newItem?.User?.Address?.toUpperCase() === 'CHÍNH THỨC'
        ) {
          const NGUONG_TNCN_CURRENT = NGUONG_TNCN.find(
            item =>
              newItem['THU_NHAP_CHIU_THUE'] > item.Min &&
              (item.Max ? newItem['THU_NHAP_CHIU_THUE'] <= item.Max : true)
          )
          if (NGUONG_TNCN_CURRENT) {
            newItem['THUE_THU_NHAP_CA_NHAN'] =
              NGUONG_TNCN_CURRENT.Value +
              (newItem['THU_NHAP_CHIU_THUE'] - NGUONG_TNCN_CURRENT.Min) *
                (NGUONG_TNCN_CURRENT.PercentDifference / 100)
          }
        } else {
          if (newItem['THU_NHAP_CHIU_THUE'] < 5000000) {
            newItem['THUE_THU_NHAP_CA_NHAN'] = 0
          } else {
            newItem['THUE_THU_NHAP_CA_NHAN'] =
              (newItem['THU_NHAP_CHIU_THUE'] * 10) / 100
          }
        }
        newItem['LUONG_THUC_NHAN'] =
          LUONG_DU_KIEN_ -
          newItem['DONG_BHXH'] -
          newItem['THUE_THU_NHAP_CA_NHAN']

        newItem['GIU_LUONG'] = getValueConfig(
          newItem?.UserSalaryConfig || [],
          'GIU_LUONG',
          ''
        )

        if (newItem['GIU_LUONG'] <= 100) {
          newItem['GIU_LUONG'] =
            (newItem['LUONG_THUC_NHAN'] * newItem['GIU_LUONG']) / 100
        }

        newItem['THUC_TRA_DU_KIEN'] =
          newItem['LUONG_THUC_NHAN'] - newItem['GIU_LUONG']
      }

      return newItem
    },
    keepPreviousData: true,
    enabled: Boolean(filters.UserID && filters.Mon)
  })

  useLayoutEffect(() => {
    if (!summaryRef.current) return

    const updateHeight = () => {
      const element = summaryRef.current
      if (element) {
        element.style.maxHeight = `${Math.max(
          0,
          window.innerHeight - element.getBoundingClientRect().top - 16
        )}px`
      }
    }
    updateHeight()
    window.addEventListener('resize', updateHeight)
    window.addEventListener('scroll', updateHeight, true)
    return () => {
      window.removeEventListener('resize', updateHeight)
      window.removeEventListener('scroll', updateHeight, true)
    }
  }, [data])

  let Order = useQuery({
    queryKey: ['EmployeePayrollOrder', { data: data?.BonusSales }],
    queryFn: async () => {
      let oiid = []
      let oid = []
      data.BonusSales.forEach(function (x) {
        if (x.SubSourceID) {
          oiid.push(x.SubSourceID)
        }
        if (x.SourceID) {
          oid.push(x.SourceID)
        }
      })

      let rs = {
        SubSourceIDs: [],
        SourceID: []
      }

      if (oiid && oiid.length > 0) {
        let bodyFormData = new FormData()
        bodyFormData.append('selected', oiid.join(','))
        let { data } = await OrdersAPI.getOrderSalary({
          query: {
            cmd: 'orderitem',
            includeSource: '1'
          },
          data: bodyFormData
        })
        rs.SubSourceIDs = data?.data || []
      }

      if (oid && oid.length > 0) {
        let bodyFormData = new FormData()
        bodyFormData.append('selected', oid.join(','))
        let { data } = await OrdersAPI.getOrderSalary({
          query: {
            cmd: 'order',
            includeSource: '1'
          },
          data: bodyFormData
        })
        rs.SourceID = data?.data || []
      }

      return {
        ...rs,
        SubSourceIDs: rs.SubSourceIDs.map(x => {
          let SenderPhone = rs?.SourceID?.find(
            y => y?.id === x?.source?.OrderID
          )
          let obj = {
            ...x,
            source: {
              ...x.source,
              SenderPhone: SenderPhone?.source?.SenderPhone || ''
            }
          }
          return obj
        })
      }
    },
    keepPreviousData: true,
    enabled: Boolean(data?.BonusSales && data?.BonusSales.length > 0)
  })

  const getValueConfig = (dataConfig, nameConfig, initial = 0) => {
    if (!dataConfig) return initial
    const index = dataConfig.findIndex(item => item.Name === nameConfig)
    if (index > -1) {
      return dataConfig[index].Value
    }
    return initial
  }

  const onSubmit = values => {
    setFilters({
      ...values,
      timeStamp: new Date().getTime()
    })
  }

  let { StockID, UserID, Mon } = watch()

  let isSalaryPayed = data?.CHI_LUONG_TAT_CA?.some(x => x.IsSalaryEndPay)

  let SUM1 = params => {
    const salaryData = params ?? data

    if (!salaryData) return 0

    let n = 0

    n += salaryData.CHAM_CONG_TINH_LUONG
      ? salaryData.LUONG_CHAM_CONG || 0
      : salaryData.LUONG_CO_BAN || 0

    n += salaryData.PHU_CAP || 0

    return n
  }

  const LUONG_DU_KIEN = params => {
    const salaryData = params ?? data

    if (!salaryData) return 0

    const isSalaryPayed = salaryData.CHI_LUONG_TAT_CA?.some(
      x => x.IsSalaryEndPay
    )

    // if (isSalaryPayed) {
    //   return formatArray.sumTotalKey(salaryData.CHI_LUONG_TAT_CA, 'Value')
    // }

    let value = SUM1(salaryData)

    value += formatArray.sumTotalKey(
      salaryData.SalaryServices?.filter(
        item => SUM_ALL_PENDING_OR_NOPENDING || !item.IsPending
      ),
      'Value'
    )

    value += formatArray.sumTotalKey(salaryData.BonusSales, 'Value')
    value += formatArray.sumTotalKey(salaryData.Bonus, 'Value')

    value -= formatArray.sumTotalKey(salaryData.NGAY_NGHI, 'Value')
    value -= formatArray.sumTotalKey(salaryData.PHAT, 'Value')

    if (!isSalaryPayed) {
      value += salaryData.KpiTourResult?.Value || 0

      if (GlobalConfig?.Admin?.kpi2) {
        value += salaryData.Kpi2Result?.Value || 0
      } else {
        value += salaryData.THUONG_HOA_HONG_DOANH_SO?.Value || 0
      }
    }

    return value
  }

  let GIU_LUONG = () => {
    if (!data) return 0
    var salary = LUONG_DU_KIEN()
    var v = data?.TY_LE_GIU_LUONG
    return v > 100 ? v : (1.0 * v * salary) / 100
  }

  let DA_TRA = () => {
    if (!data) return 0
    var t = 0
    data?.CHI_LUONG_TAT_CA.forEach(x => (t += x.Value))
    return t
  }

  let CON_LAI = () => {
    if (!data) return 0
    if (isSalaryPayed) return 0
    var v = data?.HOAN_UNG
      ? Math.max(
          LUONG_DU_KIEN() - (data?.HOAN_UNG || 0) - GIU_LUONG() - DA_TRA(),
          0
        )
      : LUONG_DU_KIEN() - GIU_LUONG() - DA_TRA()

    if (GlobalConfig?.Admin?.bang_luong_nang_cao) {
      v = data?.THUC_TRA_DU_KIEN - (data?.HOAN_UNG || 0) - DA_TRA()
    }
    v = Math.round(v)
    return v
  }

  let sumFee = z => {
    if (!data) return 0
    var t = 0
    data?.SalaryServices?.forEach(function (x) {
      t += x.ID !== z.ID && x.OrderServiceID === z.OrderServiceID ? x.Value : 0
    })
    return t
  }

  // let getFee = z => {
  //   return data?.SalaryServices
  //     ? data?.SalaryServices?.filter(function (x) {
  //         return x.ID !== z.ID && x.OrderServiceID === z.OrderServiceID
  //       })
  //     : []
  // }

  let CA_DICH_VU = data?.SalaryServices
    ? data?.SalaryServices.filter(x => !x.OfAddFee)
    : []

  const getBonusWrap = ({ Items, Key }) => {
    if (Key === 'SourceID' && !isSwitch) {
      return Items
    }
    if (Key === 'OrderID' && !isSwitch) {
      return Items
    }
    let newArr = []
    for (let item of Items) {
      let indexDay = newArr.findIndex(
        x =>
          moment(x.CreateDate).format('DD-MM-YYYY') ===
            moment(item.CreateDate).format('DD-MM-YYYY') && item[Key] === x[Key]
      )
      if (indexDay > -1) {
        newArr[indexDay].Value += item.Value
        newArr[indexDay].ProdTitle = [
          ...newArr[indexDay].ProdTitles,
          item.ProdTitle
        ].join(', ')
        newArr[indexDay].ProdTitles = [
          ...newArr[indexDay].ProdTitles,
          item.ProdTitle
        ]
      } else {
        let obj = {
          ...item,
          CreateDate: item.CreateDate,
          Value: item.Value,
          ProdTitle: item.ProdTitle,
          ProdTitles: [item.ProdTitle]
        }
        newArr.push(obj)
      }
    }
    return newArr
  }

  const getSalesWrap = items => {
    if (!data) return items

    if (!isSwitchSales) return items

    let newArr = []

    for (let item of items) {
      let index = newArr.findIndex(x => item.OrderID === x.OrderID)
      if (index > -1) {
        newArr[index].Value += item.Value
        newArr[index].ProdTitle = [
          ...newArr[index].ProdTitles,
          item.ProdTitle
        ].join(', ')
        newArr[index].ProdTitles = [...newArr[index].ProdTitles, item.ProdTitle]
      } else {
        let obj = {
          ...item,
          Value: item.Value,
          ProdTitle: item.ProdTitle,
          ProdTitles: [item.ProdTitle]
        }
        newArr.push(obj)
      }
    }
    return newArr
  }

  const getSourceID = item => {
    let text = ''
    let SubSource = Order?.data?.SubSourceIDs?.find(
      x => x.id === item.SubSourceID
    )
    if (!isSwitch) {
      text = SubSource?.text || ''
    } else {
      let SubSources = (Order?.data?.SubSourceIDs || []).filter(
        x => x?.source?.OrderID === item.SourceID
      )
      text = SubSources.map(x => x?.text).join(', ')
    }

    return (
      <>
        <div className="text-[14px] text-gray-600">
          Đơn hàng : #{SubSource?.source?.OrderID} - {SubSource?.suffix || '--'}{' '}
          - {SubSource?.source?.SenderPhone || '--'}
        </div>
        <div className="mt-1">SP: {text}</div>
      </>
    )
  }

  const getSourceText = item => {
    let text = ''
    let subSource = Order?.data?.SubSourceIDs?.find(
      x => x.id === item.SubSourceID
    )
    if (!isSwitch) {
      text = subSource?.text || ''
    } else {
      let subSources = Order?.data?.SubSourceIDs?.filter(
        x => x?.source?.OrderID === item.SourceID
      )
      text = subSources?.map(x => x?.text).join(', ') || ''
    }

    return {
      orderText: subSource?.source?.OrderID
        ? `Đơn hàng #${subSource.source.OrderID}`
        : '',
      serviceText: text,
      customerText: subSource?.suffix ? `KH: ${subSource.suffix}` : ''
    }
  }

  const SumTotalKPI = () => {
    let Total = 0
    if (
      !GlobalConfig?.Admin?.kpi2 &&
      data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList &&
      data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList.length > 0
    ) {
      Total += formatArray.sumTotalKey(
        data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList,
        'Value'
      )
    } else if (
      data?.Kpi2Result?.ItemList &&
      data?.Kpi2Result?.ItemList.length > 0
    ) {
      Total += formatArray.sumTotalKey(data?.Kpi2Result?.ItemList, 'BonusValue')
    }

    if (data?.KpiTourResult) {
      Total += data?.KpiTourResult?.Value || 0
    }
    return Total
  }

  const attendanceSalary =
    data?.TrackValue?.WorkQty === data?.NGAY_CONG
      ? data?.LUONG_CO_BAN_THANG || 0
      : (data?.TrackValue?.WorkQty || 0) * (data?.NGAY_LUONG_CO_BAN || 0)
  const dailyAllowance =
    (data?.TrackValue?.WorkQtyAllowance || 0) * (data?.TRO_CAP_NGAY || 0) +
    (GlobalConfig?.Admin?.phu_cap_ngay_cong2
      ? (data?.TrackValue?.WorkQtyAllowance2 || 0) *
        ((data?.TRO_CAP_NGAY || 0) / 2)
      : 0)

  const exportEmpPayrollTable = () => {
    if (!data) return

    const response = []
    const titleRows = []
    const sectionRows = []
    const totalRows = []
    const infoRows = []
    const moneyRows = []
    const spacerRows = []

    const pushRow = (row, options = {}) => {
      const rowIndex = response.length
      response.push(row)

      if (options.title) titleRows.push(rowIndex)
      if (options.section) sectionRows.push(rowIndex)
      if (options.total) totalRows.push(rowIndex)
      if (options.info) infoRows.push(rowIndex)
      if (options.money) moneyRows.push(rowIndex)
      if (options.spacer) spacerRows.push(rowIndex)

      return rowIndex
    }

    const pushSection = ({
      title,
      items = [],
      total,
      emptyText = 'Không có dữ liệu'
    }) => {
      pushRow([title, '', '', ''], { section: true })

      if (!items.length) {
        pushRow([emptyText, '', '', ''], { info: true })
      }

      items.forEach(item => {
        pushRow(
          [
            item.title || '',
            item.description || '',
            item.meta || '',
            typeof item.value === 'number' ? item.value : item.value || ''
          ],
          { money: typeof item.value === 'number' }
        )
      })

      if (typeof total === 'number') {
        pushRow(['Tổng', '', '', total], { total: true, money: true })
      }

      pushRow(['', '', '', ''], { spacer: true })
    }

    pushRow(
      [
        `BẢNG LƯƠNG NHÂN VIÊN ${moment(filters.Mon).format('MM/YYYY')}`,
        '',
        '',
        ''
      ],
      { title: true }
    )
    pushSection({
      title: 'Thông tin nhân viên',
      items: [
        {
          title: 'Nhân viên',
          description: data?.User?.FullName || '',
          meta: 'Kỳ lương',
          value: moment(filters.Mon).format('MM/YYYY')
        },
        {
          title: 'Trạng thái',
          description: isSalaryPayed
            ? 'Đã thanh toán đủ lương'
            : 'Chưa thanh toán đủ lương',
          meta: 'Số lần chi lương',
          value: data?.CHI_LUONG_TAT_CA?.length || 0
        },
        ...(GlobalConfig?.Admin?.bang_luong_nang_cao
          ? [
              {
                title: 'Loại hợp đồng',
                description: data?.User?.Address || ''
              },
              {
                title: 'Tình trạng',
                description:
                  getValueConfig(
                    data?.UserSalaryConfig || [],
                    'WORKING_STATUS',
                    ''
                  ) === 0
                    ? 'Đã nghỉ'
                    : 'Hoạt động'
              }
            ]
          : [])
      ]
    })

    pushSection({
      title: 'Tổng quan lương',
      items: [
        {
          title: 'Lương dự kiến',
          description: 'Tổng thu nhập dự kiến trong kỳ',
          meta: '',
          value: LUONG_DU_KIEN()
        },
        ...(GlobalConfig?.Admin?.bang_luong_nang_cao
          ? [
              { title: 'BHXH (10.5%)', value: data?.DONG_BHXH || 0 },
              {
                title: 'Giảm trừ gia cảnh',
                value: data?.GIAM_TRU_GIA_CANH || 0
              },
              {
                title: 'Thu nhập chịu thuế',
                value: data?.THU_NHAP_CHIU_THUE || 0
              },
              {
                title: 'Thuế thu nhập cá nhân',
                value: data?.THUE_THU_NHAP_CA_NHAN || 0
              },
              {
                title: 'Lương thực nhận',
                value:
                  LUONG_DU_KIEN() -
                  (data?.DONG_BHXH || 0) -
                  (data?.THUE_THU_NHAP_CA_NHAN || 0)
              }
            ]
          : []),
        {
          title: 'Giữ lương',
          description: 'Khoản lương đang giữ lại',
          meta: '',
          value: GIU_LUONG()
        },
        {
          title: 'Đã tạm ứng',
          description: 'Tổng tiền nhân viên đã tạm ứng',
          meta: '',
          value: Math.abs(data?.TON_TAM_UNG || 0)
        },
        {
          title: isSalaryPayed ? 'Đã thanh toán lương' : 'Đã trả',
          description: 'Tổng tiền lương đã chi',
          meta: '',
          value: DA_TRA()
        },
        ...(!isSalaryPayed
          ? [
              {
                title: 'Còn lại',
                description: 'Số tiền còn phải thanh toán',
                meta: '',
                value: CON_LAI()
              }
            ]
          : [])
      ]
    })

    if (data?.CHI_LUONG_TAT_CA?.length > 0) {
      pushSection({
        title: isSalaryPayed ? 'Lịch sử thanh toán lương' : 'Thanh toán lương',
        items: data.CHI_LUONG_TAT_CA.map((item, index) => ({
          title:
            data?.CHI_LUONG_TAT_CA.length > 1
              ? `Lương lần ${index + 1}`
              : 'Trả lương',
          description: item?.Desc || '',
          meta: `${moment(item.CreateDate).format('HH:mm DD/MM/YYYY')} | ${
            item.MethodID === 0
              ? 'Tiền mặt'
              : item.MethodID === 1
              ? 'Chuyển khoản'
              : 'Quẹt thẻ'
          }`,
          value: item.Value || 0
        })),
        total: DA_TRA()
      })
    }

    pushSection({
      title: 'Lương cơ bản',
      items: [
        {
          title: 'Lương chấm công',
          description: `Ngày công thực tế: ${data?.TrackValue?.WorkQty || 0}`,
          meta: '',
          value: attendanceSalary
        },
        {
          title: 'Số công đã chấm',
          value: data?.TrackValue?.WorkQty || 0
        },
        {
          title: 'Đi sớm, về muộn',
          description: '',
          meta: '',
          value:
            (data?.TrackValue?.DI_SOM || 0) + (data?.TrackValue?.VE_MUON || 0)
        },
        {
          title: 'Đi muộn, về sớm',
          description: '',
          meta: '',
          value:
            (data?.TrackValue?.DI_MUON || 0) + (data?.TrackValue?.VE_SOM || 0) >
            0
              ? ((data?.TrackValue?.DI_MUON || 0) +
                  (data?.TrackValue?.VE_SOM || 0)) *
                -1
              : (data?.TrackValue?.DI_MUON || 0) +
                (data?.TrackValue?.VE_SOM || 0)
        },
        {
          title: 'Phụ cấp ngày',
          description: `Mức phụ cấp ngày: ${formatString.formatVND(
            data?.TRO_CAP_NGAY || 0
          )}`,
          meta: '',
          value: dailyAllowance
        },
        {
          title: 'Phụ cấp',
          description: '',
          meta: '',
          value: data?.PHU_CAP || 0
        }
      ],
      total: (data?.LUONG_CO_BAN || 0) + (data?.PHU_CAP || 0)
    })

    pushSection({
      title: `Cộng tiền (${data?.Bonus?.length || 0})`,
      items: (data?.Bonus || []).map(item => ({
        title: item?.CustomType || 'Cộng tiền',
        description: item?.Desc || '',
        meta: `${moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}${
          item.IsPending ? ' | Chưa duyệt' : ''
        }`,
        value: item?.Value || 0
      })),
      total: formatArray.sumTotalKey(data?.Bonus, 'Value')
    })

    pushSection({
      title: `Trừ tiền (${data?.PHAT?.length || 0})`,
      items: (data?.PHAT || []).map(item => ({
        title: item?.Desc || 'Phạt',
        description: item?.CustomType || '',
        meta: moment(item.CreateDate).format('HH:mm DD/MM/YYYY'),
        value: item?.Value || 0
      })),
      total: formatArray.sumTotalKey(data?.PHAT, 'Value')
    })

    pushSection({
      title: `Lương dịch vụ (${CA_DICH_VU.length})`,
      items: CA_DICH_VU.map(item => ({
        title: item?.ProdTitle || '',
        description: [
          item.ConvertTitle || item.Root2Title || item.RootTitle,
          item.Member
            ? `${item.Member.FullName}/${item.Member.MobilePhone}/Buổi DV:${item.OrderServiceID}`
            : '',
          item.IsPending ? 'Chưa duyệt' : '',
          item?.TotalSubFeeSalary > 0
            ? `Phụ phí: ${formatString.formatVND(sumFee(item))}`
            : ''
        ]
          .filter(Boolean)
          .join(' | '),
        meta: moment(item.CreateDate).format('HH:mm DD/MM/YYYY'),
        value: item?.Value || 0
      })),
      total: formatArray.sumTotalKey(
        data?.SalaryServices?.filter(z => {
          return SUM_ALL_PENDING_OR_NOPENDING || !z.IsPending
        }),
        'Value'
      )
    })

    pushSection({
      title: `Hoa hồng bán hàng (${data?.BonusSales?.length || 0})`,
      items: getBonusWrap({
        Items: data?.BonusSales || [],
        Key: 'SourceID'
      }).map(item => {
        const source = getSourceText(item)
        return {
          title: source.orderText || 'Hoa hồng bán hàng',
          description: [
            source.serviceText,
            source.customerText,
            item?.RevenueBonusDesc,
            item?.CustomType,
            item?.IsPending ? 'Chưa duyệt' : '',
            item?.Desc
          ]
            .filter(Boolean)
            .join(' | '),
          meta: moment(item.CreateDate).format('HH:mm DD/MM/YYYY'),
          value: item?.Value || 0
        }
      }),
      total: formatArray.sumTotalKey(data?.BonusSales, 'Value')
    })

    pushSection({
      title: `Tạm ứng (${data?.TAM_UNG?.length || 0})`,
      items: (data?.TAM_UNG || []).map(item => ({
        title: item?.Desc || 'Tạm ứng',
        description: item?.CustomType || '',
        meta: moment(item.CreateDate).format('HH:mm DD/MM/YYYY'),
        value: Math.abs(item?.Value || 0)
      })),
      total: Math.abs(formatArray.sumTotalKey(data?.TAM_UNG, 'Value'))
    })

    pushSection({
      title: `Hoàn ứng (${data?.THU_HOAN_UNG?.length || 0})`,
      items: (data?.THU_HOAN_UNG || []).map(item => ({
        title: item?.Desc || 'Hoàn ứng',
        description: item?.CustomType || '',
        meta: moment(item.CreateDate).format('HH:mm DD/MM/YYYY'),
        value: item?.Value || 0
      })),
      total: formatArray.sumTotalKey(
        data?.THU_HOAN_UNG?.filter(x => x.RelNow),
        'Value'
      )
    })

    pushSection({
      title: `Doanh số (${data?.DOANH_SO?.length || 0})`,
      items: getSalesWrap(data?.DOANH_SO || []).map(item => ({
        title: `Đơn hàng #${item.OrderID}`,
        description: item.ProdTitle || '',
        meta: moment(item.CreateDate).format('HH:mm DD/MM/YYYY'),
        value: item?.Value || 0
      })),
      total: formatArray.sumTotalKey(data?.DOANH_SO, 'Value')
    })

    if (!data?.CHI_LUONG || data?.CHI_LUONG.length === 0) {
      const kpiItems = []

      if (
        !GlobalConfig?.Admin?.kpi2 &&
        data?.THUONG_HOA_HONG_DOANH_SO?.Value &&
        data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList
      ) {
        data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList.forEach(item => {
          kpiItems.push({
            title: `KPI doanh số - ${item?.Type === 0 ? 'Chung' : item?.Type}`,
            description: `Tổng: ${formatString.formatVND(
              item?.TotalValue || 0
            )}`,
            meta: `${formatString.formatVND(
              item?.From || 0
            )} - ${formatString.formatVND(item?.To || 0)} / ${
              item?.Bonus > 100
                ? formatString.formatVND(item?.Bonus || 0)
                : `${item?.Bonus || 0}%`
            }`,
            value: item?.Value || 0
          })
        })
      }

      if (
        GlobalConfig?.Admin?.kpi2 &&
        data?.Kpi2Result?.Config &&
        data?.Kpi2Result?.ItemList
      ) {
        data?.Kpi2Result?.ItemList.forEach(item => {
          kpiItems.push({
            title: item?.Dieukien || 'KPI',
            description: item?.CachTinh || '',
            meta: '',
            value: item?.BonusValue || 0
          })
        })
      }

      if (data?.KpiTourResult) {
        kpiItems.push({
          title: 'KPI Tour',
          description:
            data?.KpiTourResult?.KpiTour?.Condts?.map(
              k => `${k.From} - ${k.To}: ${k.CalValue}`
            ).join(', ') || '',
          meta: '',
          value: data?.KpiTourResult?.Value || 0
        })
      }

      pushSection({
        title: 'KPI doanh số - KPI tour',
        items: kpiItems,
        total: SumTotalKPI()
      })
    }

    ExcelHepers.dataToExcel(
      `bang-luong-nhan-vien-${data?.User?.FullName || ''}-${moment(
        filters.Mon
      ).format('MM-YYYY')}`,
      (sheet, workbook) => {
        workbook.suspendPaint()
        workbook.suspendEvent()

        const totalColumn = 4
        const totalRow = response.length

        sheet.setArray(0, 0, response)

        sheet.getRange(0, 0, totalRow, totalColumn).font('11pt Arial')
        sheet.getRange(0, 0, totalRow, totalColumn).wordWrap(true)
        sheet
          .getRange(0, 0, totalRow, totalColumn)
          .vAlign(window.GC.Spread.Sheets.VerticalAlign.center)

        const border = new window.GC.Spread.Sheets.LineBorder()
        border.color = '#D0D5DD'
        border.style = window.GC.Spread.Sheets.LineStyle.thin
        sheet.getRange(0, 0, totalRow, totalColumn).borderBottom(border)

        titleRows.forEach(rowIndex => {
          sheet.addSpan(rowIndex, 0, 1, totalColumn)
          sheet.getRange(rowIndex, 0, 1, totalColumn).backColor('#DDEBF7')
          sheet.getRange(rowIndex, 0, 1, totalColumn).font('bold 16pt Arial')
          sheet
            .getRange(rowIndex, 0, 1, totalColumn)
            .hAlign(window.GC.Spread.Sheets.HorizontalAlign.center)
        })

        infoRows.forEach(rowIndex => {
          sheet.getRange(rowIndex, 0, 1, totalColumn).backColor('#F8FAFC')
        })

        sectionRows.forEach(rowIndex => {
          sheet.addSpan(rowIndex, 0, 1, totalColumn)
          sheet.getRange(rowIndex, 0, 1, totalColumn).backColor('#FFF3BF')
          sheet.getRange(rowIndex, 0, 1, totalColumn).font('bold 12pt Arial')
        })

        totalRows.forEach(rowIndex => {
          sheet.getRange(rowIndex, 0, 1, totalColumn).backColor('#FEF3C7')
          sheet.getRange(rowIndex, 0, 1, totalColumn).font('bold 11pt Arial')
        })

        spacerRows.forEach(rowIndex => {
          sheet.getRange(rowIndex, 0, 1, totalColumn).backColor('#FFFFFF')
        })

        moneyRows.forEach(rowIndex => {
          sheet.setFormatter(rowIndex, 3, '#,##0')
        })

        sheet
          .getRange(0, 3, totalRow, 1)
          .hAlign(window.GC.Spread.Sheets.HorizontalAlign.right)
        sheet
          .getRange(0, 2, totalRow, 1)
          .hAlign(window.GC.Spread.Sheets.HorizontalAlign.center)

        sheet.setColumnWidth(0, 220)
        sheet.setColumnWidth(1, 420)
        sheet.setColumnWidth(2, 220)
        sheet.setColumnWidth(3, 160)

        for (let rowIndex = 0; rowIndex < totalRow; rowIndex++) {
          sheet.autoFitRow(rowIndex)
        }

        window.top?.toastr?.remove()
        workbook.resumePaint()
        workbook.resumeEvent()
      }
    )
  }

  const onExport = () => {
    if (!data || isExcel) return

    setIsExcel(true)

    setTimeout(() => {
      try {
        exportEmpPayrollTable()
      } finally {
        setIsExcel(false)
      }
    }, 0)
  }

  return (
    <div>
      <form
        className="flex items-end gap-4 p-4 bg-white rounded"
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
                StockRoles={csluong_bangluong.StockRolesAll}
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
          <div className="flex items-center justify-between mb-px">
            <div className="mb-px text-gray-700 font-number">Nhân viên</div>
            <div
              className="flex gap-1.5 text-sm text-gray-500 cursor-pointer font-light"
              onClick={() => setSkipStatus(!skipStatus)}
            >
              Hiện nhân viên đã nghỉ
              <Switch
                checked={skipStatus}
                onChange={e => {
                  setSkipStatus(e)
                }}
                className={clsx(
                  'relative inline-flex h-[17px] w-[32px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2  focus-visible:ring-white/75',
                  skipStatus ? 'bg-primary' : 'bg-[#d3d3d3]'
                )}
              >
                <span className="sr-only">Use setting</span>
                <span
                  aria-hidden="true"
                  className={clsx(
                    'pointer-events-none inline-block h-[13px] w-[13px] transform rounded-full bg-white shadow-lg ring-0 top-0 transition duration-200 ease-in-out',
                    skipStatus ? 'translate-x-[15px]' : 'translate-x-0'
                  )}
                />
              </Switch>
            </div>
          </div>

          <Controller
            name="UserID"
            control={control}
            render={({ field: { ref, ...field }, fieldState }) => (
              <SelectUserParams
                isClearable
                StockID={StockID || ''}
                params={{
                  cmd: 'user',
                  crstockid: StockID,
                  rightSegs: 'ketoan_hcns|ReadApp|csluong_bangluong',
                  skipStatus: skipStatus, //skipStatus
                  own: 1,
                  _type: 'query'
                }}
                keyResolver={skipStatus}
                placeholder="Chọn nhân viên"
                value={field.value}
                onChange={val => {
                  field.onChange(val)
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
        <div className="shrink-0">
          <Button
            disabled={!UserID || !Mon || isFetching}
            loading={isFetching}
            type="submit"
            className="min-w-[124px] relative flex items-center h-12 px-4 font-medium text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
          >
            Hiển thị
          </Button>
        </div>
      </form>

      {data && (
        <div className="flex gap-4 mt-4">
          <div className="w-[370px]">
            <div
              ref={summaryRef}
              className="sticky flex flex-col bg-white rounded-lg top-4"
            >
              <div className="flex items-center gap-4 px-4 py-3.5 rounded-t-lg bg-primarylight">
                <div className="w-14">
                  <div className="aspect-square overflow-hidden bg-[#f9fafc] rounded-full relative border-[2px] border-white">
                    <svg
                      className="absolute w-16 h-16 -left-1.5 text-[#6a7282]"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                        clipRule="evenodd"
                      ></path>
                    </svg>
                  </div>
                </div>
                <div className="font-number">
                  <div className="mb-px font-semibold capitalize">
                    {data?.User?.FullName}
                  </div>
                  <div>{moment(filters.Mon).format('MM/YYYY')}</div>
                </div>
              </div>
              <div className="p-4 overflow-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent scrollbar-thumb-rounded">
                {GlobalConfig?.Admin?.bang_luong_nang_cao && (
                  <>
                    <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                      <div className="text-gray-800">Loại hợp đồng</div>
                      <div className="font-medium">{data?.User?.Address}</div>
                    </div>
                    <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                      <div className="text-gray-800">Tình trạng</div>
                      <div className="font-medium">
                        {getValueConfig(
                          data?.UserSalaryConfig || [],
                          'WORKING_STATUS',
                          ''
                        ) === 0
                          ? 'Đã nghỉ'
                          : 'Hoạt động'}
                      </div>
                    </div>
                  </>
                )}
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="text-gray-800">Lương dự kiến</div>
                  <div className="font-medium">
                    {formatString.formatVND(LUONG_DU_KIEN())}
                  </div>
                </div>
                {GlobalConfig?.Admin?.bang_luong_nang_cao && (
                  <>
                    <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                      <div className="text-gray-800">BHXH (10.5%)</div>
                      <div className="font-medium">
                        {formatString.formatVND(data?.DONG_BHXH)}
                      </div>
                    </div>
                    <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                      <div className="text-gray-800">Giảm trừ gia cảnh</div>
                      <div className="font-medium">
                        {formatString.formatVND(data?.GIAM_TRU_GIA_CANH)}
                      </div>
                    </div>
                    <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                      <div className="text-gray-800">Thu nhập chịu thuế</div>
                      <div className="font-medium">
                        {formatString.formatVND(data?.THU_NHAP_CHIU_THUE)}
                      </div>
                    </div>
                    <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                      <div className="text-gray-800">Thuế thu nhập cá nhân</div>
                      <div className="font-medium">
                        {formatString.formatVND(data?.THUE_THU_NHAP_CA_NHAN)}
                      </div>
                    </div>
                    <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                      <div className="text-gray-800">Lương thực nhận</div>
                      <div className="font-medium">
                        {formatString.formatVND(
                          LUONG_DU_KIEN() -
                            (data?.DONG_BHXH || 0) -
                            (data?.THUE_THU_NHAP_CA_NHAN || 0)
                        )}
                      </div>
                    </div>
                  </>
                )}
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="text-gray-800">Giữ lương</div>
                  <div className="font-medium">
                    {formatString.formatVND(GIU_LUONG())}
                  </div>
                </div>
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="text-gray-800">Đã tạm ứng</div>
                  <div className="font-medium">
                    {formatString.formatVND(Math.abs(data?.TON_TAM_UNG))}
                  </div>
                </div>
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="flex gap-1 text-gray-800">
                    {isSalaryPayed ? 'Đã thanh toán lương' : 'Đã trả'}

                    {data?.CHI_LUONG_TAT_CA.length > 0 && (
                      <>
                        ({data?.CHI_LUONG_TAT_CA.length})
                        <Tooltip
                          showArrow={false}
                          overlayClassName=""
                          placement="right"
                          trigger={['click', 'hover']}
                          overlay={
                            <div className="px-4 py-3.5 bg-white rounded dark:bg-dark-light shadow-lg dark:text-graydark-800 max-w-[320px] w-[320px]">
                              {data?.CHI_LUONG_TAT_CA &&
                                data?.CHI_LUONG_TAT_CA.map((item, index) => (
                                  <div
                                    className="flex justify-between pb-3 mb-3 border-b last:pb-0 last:mb-0 last:border-0 font-number border-separator"
                                    key={index}
                                  >
                                    <div>
                                      <div>
                                        <div className="font-medium">
                                          {moment(item.CreateDate).format(
                                            'HH:mm DD/MM/YYYY'
                                          )}
                                        </div>
                                        <div className="italic text-gray-700">
                                          PTTT:
                                          <span className="pl-1">
                                            {item.MethodID === 0 && 'Tiền mặt'}
                                            {item.MethodID === 1 &&
                                              'Chuyển khoản'}
                                            {item.MethodID === 2 && 'Quyẹt thẻ'}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="font-semibold text-black">
                                      {formatString.formatVND(item.Value)}
                                    </div>
                                  </div>
                                ))}
                            </div>
                          }
                          align={{
                            offset: [9, 0]
                          }}
                        >
                          <InformationCircleIcon className="w-5 text-warning" />
                        </Tooltip>
                      </>
                    )}
                  </div>

                  <div
                    className={clsx(
                      isSalaryPayed
                        ? 'text-[17px] font-semibold'
                        : 'font-medium'
                    )}
                  >
                    {formatString.formatVND(DA_TRA())}
                  </div>
                </div>
              </div>
              {!isSalaryPayed && (
                <div className="flex items-end justify-between px-4 font-number bg-primarylight py-3.5">
                  <div className="text-gray-800">Còn lại</div>
                  <div className="text-[17px] font-semibold">
                    {formatString.formatVND(CON_LAI())}
                  </div>
                </div>
              )}

              <div className="px-4 py-3.5 flex gap-2">
                <PickerPay
                  GIU_LUONG={GIU_LUONG()}
                  TON_TAM_UNG={Math.abs(data?.TON_TAM_UNG)}
                  LUONG={CON_LAI()}
                  UserID={data?.User?.ID}
                  Mon={filters.Mon}
                  SUM_ALL_PENDING_OR_NOPENDING={SUM_ALL_PENDING_OR_NOPENDING}
                >
                  {({ open }) => (
                    <Button
                      className="flex-1 h-12 font-medium text-white rounded bg-primary hover:bg-primaryhv disabled:opacity-60"
                      type="button"
                      disabled={isSalaryPayed}
                      onClick={open}
                    >
                      {isSalaryPayed
                        ? 'Đã thanh toán lương'
                        : 'Thanh toán lương'}
                    </Button>
                  )}
                </PickerPay>
                <button
                  className="flex items-center justify-center w-12 h-12 border rounded border-[#d5d7da] hover:bg-gray-100 disabled:opacity-50"
                  type="button"
                  onClick={onExport}
                  disabled={isFetching || Order.isFetching || isExcel}
                >
                  {isFetching || Order.isFetching || isExcel ? (
                    <div role="status">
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
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-6 h-6 text-green-700"
                    >
                      <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
                      <path d="M15 2v5h5" />
                      <rect x="7" y="11" width="10" height="6" rx="1" />
                      <path d="M7 14h10M12 11v6" />
                      <path d="M8 7l3 3M11 7l-3 3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-col flex-1 min-w-0 gap-4" id="EmpPayroll">
            {/* {data?.CHI_LUONG && data?.CHI_LUONG.length > 0 ? (
              <div className="bg-white rounded">
                <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                  {isSalaryPayed
                    ? 'Hoàn tất thanh toán lương'
                    : 'Đã thanh toán một phần'}
                </div>
                <div>
                  {data?.CHI_LUONG_TAT_CA?.map((item, index) => (
                    <div className="flex justify-between border-b border-dashed border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                      <div className="flex-1 min-w-0 px-4 py-3">
                        {data?.CHI_LUONG_TAT_CA.length > 1 ? (
                          <div className="font-medium">
                            Lương lần {index + 1}
                          </div>
                        ) : (
                          <div className="font-medium">Trả lương</div>
                        )}

                        <div>
                          Ngày trả:{' '}
                          {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}.
                          PTTT:{' '}
                          {item.MethodID === 0 ? 'Tiền mặt' : 'Chuyển khoản'}
                        </div>
                        <div className="italic text-gray-700">
                          Ghi chú : {item.Desc}
                        </div>
                      </div>
                      <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold">
                        {formatString.formatVND(item.Value)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <></>
            )} */}

            {/* <></> */}
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="flex py-3 font-semibold text-center uppercase border-b border-separator text-warning justify-center gap-1.5">
                Lương cơ bản
                <Tooltip
                  showArrow={false}
                  overlayClassName=""
                  placement="top"
                  trigger={['click', 'hover']}
                  overlay={
                    <div className="px-4 py-4 bg-white rounded dark:bg-dark-light shadow-lg text-gray-700 dark:text-graydark-800 max-w-[350px] w-[350px]">
                      <div className="mb-4 font-medium text-black uppercase">
                        Chính sách theo cài đặt
                      </div>
                      <div className="flex justify-between pb-3 mb-3 border-b last:pb-0 last:mb-0 last:border-0 font-number border-separator">
                        <div className="flex-1 min-w-0 text-left">
                          Lương cơ bản
                        </div>
                        <div className="font-medium text-black w-[160px] text-right">
                          {formatString.formatVND(data?.LUONG_CO_BAN_THANG)}
                        </div>
                      </div>
                      <div className="flex justify-between pb-3 mb-3 border-b last:pb-0 last:mb-0 last:border-0 font-number border-separator">
                        <div className="flex-1 min-w-0 text-left">
                          Ngày công
                        </div>
                        <div className="font-medium text-black w-[160px] text-right">
                          {formatString.formatVND(data?.NGAY_CONG)}
                        </div>
                      </div>
                      <div className="flex justify-between pb-3 mb-3 border-b last:pb-0 last:mb-0 last:border-0 font-number border-separator">
                        <div className="flex-1 min-w-0 text-left">
                          Lương ngày công
                        </div>
                        <div className="font-medium text-black w-[160px] text-right">
                          {formatString.formatVND(data?.NGAY_LUONG_CO_BAN)}
                        </div>
                      </div>
                    </div>
                  }
                  align={{
                    offset: [9, 0]
                  }}
                >
                  <div className="cursor-pointer">
                    <InformationCircleIcon className="w-5 text-warning" />
                  </div>
                </Tooltip>
              </div>
              <div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Lương chấm công
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(attendanceSalary)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Số công đã chấm
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {data?.TrackValue?.WorkQty || 0}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex items-center flex-1 min-w-0 gap-1 px-4 py-3 text-gray-800">
                    Đi sớm, Về muộn
                    <AttendanceDetails
                      title="Đi sớm, Về muộn"
                      totalLabel="Tổng cộng"
                      trackValue={data?.TrackValue}
                      groups={[
                        { key: 'DI_SOM', title: 'Đi sớm' },
                        { key: 'VE_MUON', title: 'Về muộn' }
                      ]}
                    />
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(
                      data?.TrackValue?.DI_SOM + data?.TrackValue?.VE_MUON
                    )}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex items-center flex-1 min-w-0 gap-1 px-4 py-3 text-gray-800">
                    Đi muộn, Về sớm
                    <AttendanceDetails
                      title="Đi muộn, Về sớm"
                      totalLabel="Tổng trừ"
                      trackValue={data?.TrackValue}
                      groups={[
                        { key: 'DI_MUON', title: 'Đi muộn' },
                        { key: 'VE_SOM', title: 'Về sớm' }
                      ]}
                    />
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {data?.TrackValue?.DI_MUON + data?.TrackValue?.VE_SOM > 0
                      ? formatString.formatVND(
                          (data?.TrackValue?.DI_MUON +
                            data?.TrackValue?.VE_SOM) *
                            -1
                        )
                      : formatString.formatVND(
                          data?.TrackValue?.DI_MUON + data?.TrackValue?.VE_SOM
                        )}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Phụ cấp ngày
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(dailyAllowance)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Phụ cấp
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.PHU_CAP)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                  <div className="px-4 py-3 font-semibold text-gray-800 uppercase">
                    Tổng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                    {formatString.formatVND(data?.LUONG_CO_BAN + data?.PHU_CAP)}
                  </div>
                </div>
              </div>
            </div>
            {/* <></> */}
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Cộng tiền ({data?.Bonus?.length})
              </div>
              {data?.Bonus &&
                data?.Bonus.map((item, index) => (
                  <div
                    className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                    key={index}
                  >
                    <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                      <div>
                        {item?.CustomType && <div>{item?.CustomType}</div>}
                        {item?.Desc && <div>{item?.Desc}</div>}
                        {item.IsPending && <div>Chưa duyệt</div>}
                      </div>
                    </div>
                    <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                      {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}
                    </div>
                    <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-number font-medium">
                      {formatString.formatVND(item?.Value)}
                    </div>
                  </div>
                ))}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 font-semibold text-gray-800 uppercase">
                  Tổng
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(
                    formatArray.sumTotalKey(data?.Bonus, 'Value')
                  )}
                </div>
              </div>
            </div>
            {/* <></> */}
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Trừ tiền ({data?.PHAT?.length})
              </div>
              {data?.PHAT &&
                data?.PHAT.map((item, index) => (
                  <div
                    className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                    key={index}
                  >
                    <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                      <div>
                        {item?.Desc}
                        {item?.CustomType && <div>{item?.CustomType}</div>}
                      </div>
                    </div>
                    <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                      {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}
                    </div>
                    <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-number font-medium">
                      {formatString.formatVND(item?.Value)}
                    </div>
                  </div>
                ))}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 font-semibold text-gray-800 uppercase">
                  Tổng
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(
                    formatArray.sumTotalKey(data?.PHAT, 'Value')
                  )}
                </div>
              </div>
            </div>
            {/* <></> */}
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Lương dịch vụ ({CA_DICH_VU.length})
              </div>
              <div>
                {(() => {
                  let TotalTourSalaryRatio = (CA_DICH_VU || []).reduce(
                    (accumulator, currentItem) => {
                      return (
                        accumulator + Number(currentItem?.TourSalaryRatio || 0)
                      )
                    },
                    0
                  )
                  return (
                    <>
                      {CA_DICH_VU.map((item, index) => (
                        <div
                          className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                          key={index}
                        >
                          <div className="flex-1 min-w-0 px-4 py-3 font-number">
                            <div className="text-[14px] text-gray-600">
                              {item?.OrderServiceID ? (
                                <>
                                  Dịch vụ : #{item.OrderServiceID} -{' '}
                                  {item?.Member?.FullName || '--'} -{' '}
                                  {item?.Member?.MobilePhone || '--'}
                                </>
                              ) : (
                                <>
                                  Ngày{' '}
                                  {moment(item.CreateDate).format('DD/MM/YYYY')}{' '}
                                  - Lớp #{item?.ClassID}
                                </>
                              )}
                            </div>
                            <div className="mt-px">
                              <div className="flex gap-1.5">
                                {item.ProdTitle || item?.MethodTitle}
                                {item.Desc || item?.OrderServiceID ? (
                                  <Tooltip
                                    showArrow={false}
                                    overlayClassName=""
                                    placement="top"
                                    trigger={['hover']}
                                    overlay={
                                      <div className="px-4 py-4 bg-white rounded dark:bg-dark-light shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] w-[300px] font-number">
                                        <div className="font-medium">
                                          {item.ConvertTitle ||
                                            item.Root2Title ||
                                            item.RootTitle}
                                        </div>
                                        {item.Desc && (
                                          <div className="italic">
                                            {item.Desc}
                                          </div>
                                        )}
                                      </div>
                                    }
                                    align={{
                                      offset: [9, 0]
                                    }}
                                  >
                                    <div className="cursor-pointer">
                                      <InformationCircleIcon className="w-5 text-warning" />
                                    </div>
                                  </Tooltip>
                                ) : (
                                  <></>
                                )}
                              </div>
                            </div>
                            <div className="mt-1 italic">
                              {item.IsPending && <div>Chưa duyệt</div>}
                            </div>
                          </div>
                          <div className="border-l border-separator w-[200px] px-4 py-3 font-number flex items-center">
                            {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}
                          </div>
                          {TotalTourSalaryRatio > 0 && (
                            <div className="border-l border-separator w-[100px] px-4 py-3 font-number flex items-center justify-center">
                              {item.TourSalaryRatio || ''}
                            </div>
                          )}
                          <div className="border-l border-separator w-[250px] text-right px-4 flex items-end justify-center flex-col font-medium">
                            <div>{formatString.formatVND(item.Value)}</div>
                            {item?.TotalSubFeeSalary > 0 && (
                              <div className="text-sm text-gray-900">
                                (PP) {formatString.formatVND(sumFee(item))}
                              </div>
                            )}
                            {/* Hiện danh sách phụ phí từ getFee */}
                          </div>
                        </div>
                      ))}
                      <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                        <div className="flex-1 px-4 py-3 font-medium text-gray-800 uppercase">
                          Tổng
                        </div>
                        {TotalTourSalaryRatio > 0 && (
                          <div className="border-l border-separator w-[100px] px-4 py-3 font-number flex items-center justify-center font-semibold">
                            {TotalTourSalaryRatio}
                          </div>
                        )}

                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                          {formatString.formatVND(
                            formatArray.sumTotalKey(
                              data?.SalaryServices?.filter(z => {
                                return (
                                  SUM_ALL_PENDING_OR_NOPENDING || !z.IsPending
                                )
                              }),
                              'Value'
                            )
                          )}
                        </div>
                      </div>
                    </>
                  )
                })()}
              </div>
            </div>
            {/* <></> */}
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="relative py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Hoa hồng bán hàng ({data?.BonusSales?.length})
                <Switch
                  checked={isSwitch}
                  onChange={val => {
                    setIsSwitch(val)
                  }}
                  as={Fragment}
                >
                  {({ checked }) => (
                    <button
                      className={clsx(
                        'absolute right-4 inline-flex h-6 w-11 items-center rounded-full transition shadow-lg',
                        checked ? 'bg-primary' : 'bg-gray-300'
                      )}
                    >
                      <span className="sr-only">Enable notifications</span>
                      <span
                        className={clsx(
                          'inline-block h-[18px] w-[18px] transform rounded-full bg-white transition',
                          checked ? 'translate-x-[23px]' : 'translate-x-[3px]'
                        )}
                      />
                    </button>
                  )}
                </Switch>
              </div>
              {getBonusWrap({
                Items: data?.BonusSales || [],
                Key: 'SourceID'
              }).map((item, index) => {
                const description = String(item.Desc || '')
                const parts = description.split(';')
                const descriptions = parts[0].includes('Kpi nhân viên')
                  ? parts
                      .slice(1)
                      .map(line => line.trim())
                      .filter(line => {
                        const value = Number(
                          line.split('=').pop().replace(/,/g, '')
                        )
                        return (
                          line.includes('=') &&
                          Number.isFinite(value) &&
                          value !== 0
                        )
                      })
                  : description
                  ? [description]
                  : []
                return (
                  <div
                    className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                    key={index}
                  >
                    <div className="flex-1 min-w-0 px-4 py-3 font-number">
                      <div>
                        {item.SourceID ? (
                          <>
                            {Order?.isFetching && <div>Đang tải ...</div>}
                            {!Order?.isFetching && (
                              <div>{getSourceID(item)}</div>
                            )}
                          </>
                        ) : (
                          <></>
                        )}
                        {item?.RevenueBonusDesc && (
                          <div>{item?.RevenueBonusDesc}</div>
                        )}
                        {item?.CustomType && <div>{item?.CustomType}</div>}
                        {item?.IsPending && <div>Chưa duyệt</div>}
                      </div>
                    </div>

                    <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center gap-1.5">
                      {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}
                      {descriptions.length > 0 && (
                        <Tooltip
                          overlayClassName="text-white dark:text-dark-light"
                          placement="top"
                          trigger={['hover']}
                          overlay={
                            <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] font-number">
                              {descriptions.map((line, i) => (
                                <div
                                  className="mb-1 break-words whitespace-pre-wrap"
                                  key={i}
                                >
                                  {line}
                                </div>
                              ))}
                            </div>
                          }
                          align={{
                            offset: [9, 0]
                          }}
                        >
                          <div className="cursor-pointer">
                            <InformationCircleIcon className="w-5 text-warning" />
                          </div>
                        </Tooltip>
                      )}
                    </div>

                    <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                      {formatString.formatVND(item?.Value)}
                    </div>
                  </div>
                )
              })}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 font-semibold text-gray-800 uppercase">
                  Tổng
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(
                    formatArray.sumTotalKey(data?.BonusSales, 'Value')
                  )}
                </div>
              </div>
            </div>
            {/* <></> */}
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Tạm ứng ({data?.TAM_UNG?.length})
              </div>
              <div>
                {data?.TAM_UNG &&
                  data?.TAM_UNG.map((item, index) => (
                    <div
                      className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                      key={index}
                    >
                      <div className="flex-1 min-w-0 px-4 py-3 font-number">
                        {item.Desc}
                        {item?.CustomType && <div>{item?.CustomType}</div>}
                      </div>
                      <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                        {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}
                      </div>
                      <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                        {formatString.formatVND(Math.abs(item?.Value))}
                      </div>
                    </div>
                  ))}
                <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                  <div className="px-4 py-3 font-semibold text-gray-800 uppercase">
                    Tổng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                    {formatString.formatVND(
                      Math.abs(formatArray.sumTotalKey(data?.TAM_UNG, 'Value'))
                    )}
                  </div>
                </div>
              </div>
            </div>
            {/* <></> */}
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Hoàn ứng ({data?.THU_HOAN_UNG?.length})
              </div>
              <div>
                {data?.THU_HOAN_UNG &&
                  data?.THU_HOAN_UNG.map((item, index) => (
                    <div
                      className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                      key={index}
                    >
                      <div className="flex-1 min-w-0 px-4 py-3 font-number">
                        {item.Desc}
                        {item?.CustomType && <div>{item?.CustomType}</div>}
                      </div>
                      <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                        {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}
                      </div>
                      <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                        {formatString.formatVND(item?.Value)}
                      </div>
                    </div>
                  ))}
                <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                  <div className="px-4 py-3 font-semibold text-gray-800 uppercase">
                    Tổng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                    {formatString.formatVND(
                      formatArray.sumTotalKey(
                        data?.THU_HOAN_UNG?.filter(x => x.RelNow),
                        'Value'
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
            {/* <></> */}
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="relative py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Doanh số ({data?.DOANH_SO?.length})
                <Switch
                  checked={isSwitchSales}
                  onChange={val => {
                    setIsSwitchSales(val)
                  }}
                  as={Fragment}
                >
                  {({ checked }) => (
                    <button
                      className={clsx(
                        'absolute right-4 inline-flex h-6 w-11 items-center rounded-full transition shadow-lg',
                        checked ? 'bg-primary' : 'bg-gray-300'
                      )}
                    >
                      <span className="sr-only">Enable notifications</span>
                      <span
                        className={clsx(
                          'inline-block h-[18px] w-[18px] transform rounded-full bg-white transition',
                          checked ? 'translate-x-[23px]' : 'translate-x-[3px]'
                        )}
                      />
                    </button>
                  )}
                </Switch>
              </div>

              <div>
                {data?.DOANH_SO &&
                  getSalesWrap(data?.DOANH_SO || []).map((item, index) => (
                    <div
                      className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                      key={index}
                    >
                      <div className="flex-1 min-w-0 px-4 py-3 font-number">
                        <div className="text-[14px] text-gray-600">
                          Đơn hàng : #{item.OrderID} -{' '}
                          {item?.SenderName || '--'} -{' '}
                          {item?.SenderPhone || '--'}
                        </div>
                        <div className="mt-px">{item.ProdTitle}</div>
                      </div>

                      <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                        {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}
                      </div>
                      <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                        {formatString.formatVND(item?.Value)}
                      </div>
                    </div>
                  ))}
                <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                  <div className="px-4 py-3 font-semibold text-gray-800 uppercase">
                    Tổng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                    {formatString.formatVND(
                      formatArray.sumTotalKey(data?.DOANH_SO, 'Value')
                    )}
                  </div>
                </div>
              </div>
            </div>
            {/* <></> */}
            {(!data?.CHI_LUONG || data?.CHI_LUONG.length === 0) && (
              <div className="overflow-hidden bg-white rounded-lg shadow">
                <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                  KPI doanh số - KPI tour
                </div>
                <div>
                  {!GlobalConfig?.Admin?.kpi2 &&
                    data?.THUONG_HOA_HONG_DOANH_SO?.Value &&
                    data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList &&
                    data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList?.filter(
                      x => x?.Value
                    ).map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 font-number">
                          <div className="mb-1">
                            Loại: {item?.Type === 0 ? 'Chung' : item?.Type}
                            /Tổng: {formatString.formatVND(item?.TotalValue)}
                          </div>
                          <div className="italic text-gray-700">
                            {formatString.formatVND(item?.From)} -{' '}
                            {formatString.formatVND(item?.To)}/
                            {item?.Bonus > 100
                              ? formatString.formatVND(item?.Bonus)
                              : item?.Bonus + '%'}
                          </div>
                        </div>
                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                          {formatString.formatVND(item?.Value)}
                        </div>
                      </div>
                    ))}

                  {GlobalConfig?.Admin?.kpi2 &&
                    data?.Kpi2Result?.Config &&
                    data?.Kpi2Result?.ItemList &&
                    data?.Kpi2Result?.ItemList?.filter(x => x?.BonusValue).map(
                      (item, index) => (
                        <div
                          className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                          key={index}
                        >
                          <div className="flex-1 min-w-0 px-4 py-3 font-number">
                            <div className="mb-1">{item?.Dieukien}</div>
                            <div className="italic text-gray-700">
                              {item?.CachTinh}
                            </div>
                          </div>
                          <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                            {formatString.formatVND(item?.BonusValue)}
                          </div>
                        </div>
                      )
                    )}

                  {data?.KpiTourResult &&
                    [data?.KpiTourResult]
                      .filter(x => x?.Value)
                      .map((item, index) => (
                        <div
                          className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                          key={index}
                        >
                          <div className="flex-1 min-w-0 px-4 py-3 font-number">
                            <div className="mb-1">KPI Tour</div>
                            <div className="italic text-gray-700">
                              {item?.KpiTour?.Condts &&
                                item?.KpiTour?.Condts.map((k, i) => (
                                  <span key={i}>
                                    {i === 0 ? '' : ','}
                                    {k.From} - {k.To}: {k.CalValue}
                                  </span>
                                ))}
                            </div>
                          </div>
                          <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                            {formatString.formatVND(item?.Value)}
                          </div>
                        </div>
                      ))}
                </div>
                <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                  <div className="px-4 py-3 font-semibold text-gray-800 uppercase">
                    Tổng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                    {formatString.formatVND(SumTotalKPI())}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default EmployeePayroll
