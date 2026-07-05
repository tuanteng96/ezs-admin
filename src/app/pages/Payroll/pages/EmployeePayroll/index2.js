import { InformationCircleIcon } from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import moment from 'moment'
import Tooltip from 'rc-tooltip'
import React, { Fragment, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import UsersAPI from 'src/_ezs/api/users.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { Button } from 'src/_ezs/partials/button'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { SelectStocks, SelectUserParams } from 'src/_ezs/partials/select'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { formatString } from 'src/_ezs/utils/formatString'
import { registerLocale } from 'react-datepicker'
import { vi } from 'date-fns/locale'
import OrdersAPI from 'src/_ezs/api/orders'
import { Switch } from '@headlessui/react'

registerLocale('vi', vi)

function getPercentValue(ranges, value) {
  const item = ranges.find(([from, to]) => {
    if (from === null) return value >= to
    if (to === null) return value >= from

    return value >= from && value < to
  })
  if (!item)
    return {
      from: 0,
      to: 0,
      percent: 0,
      amount: 0
    }

  const [from, to, percent] = item

  return {
    from,
    to,
    percent,
    amount: Math.floor((value * percent) / 100)
  }
}

function EmployeePayroll2(props) {
  const { CrStocks } = useAuth()
  const { csluong_bangluong } = useRoles(['csluong_bangluong'])

  let [filters, setFilters] = useState({
    StockID: CrStocks?.ID,
    UserID: '',
    Mon: new Date(),
    chamcongthang: 1
  })
  let [skipStatus, setSkipStatus] = useState(false)
  let [isSwitch, setIsSwitch] = useState(true)
  let [isSwitchSales, setIsSwitchSales] = useState(true)

  const { control, handleSubmit, watch } = useForm({
    defaultValues: filters
  })

  let { data, isFetching } = useQuery({
    queryKey: ['EmployeePayroll2', filters],
    queryFn: async () => {
      let { data } = await UsersAPI.userSalary({
        cmd: 'salary',
        userid: filters.UserID?.value,
        mon: moment(filters.Mon).format('MM/YYYY')
      })

      let newObj = { ...(data?.data || {}) }

      let LUONG_BHXH = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'LUONG_DONG_BH'
      })

      newObj['DOANH_SO_THANG'] = formatArray.sumTotalKey(
        newObj?.DOANH_SO,
        'Value'
      )

      newObj['TIEN_THAO_TAC'] = formatArray.sumTotalKey(
        newObj?.SalaryServices,
        'Value'
      )

      newObj['KPI_HOA_HONG'] =
        (newObj?.Kpi2Result?.Value || 0) + (newObj?.KpiTourResult?.Value || 0)

      newObj['HOA_HONG'] = formatArray.sumTotalKey(newObj?.BonusSales, 'Value')

      newObj['GIAM_TRU_GIA_CANH'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'GIAM_TRU_GIA_CANH'
      })

      newObj['BAC'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'BAC'
      })

      newObj['CHI_TIEU_THAO_TAC'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'CHI_TIEU_THAO_TAC'
      })

      newObj['CHI_TIEU_THANG'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'CHI_TIEU_THANG'
      })

      newObj['LUONG_CB'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'LUONG'
      })

      newObj['LUONG_DONG_BH'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'LUONG_DONG_BH'
      })

      newObj['TI_LE_DONG_BH'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'TI_LE_DONG_BH'
      })

      newObj['LUONG_THEO_NANG_LUC'] =
        newObj['LUONG_CB'] - newObj['LUONG_DONG_BH']
      if (newObj['LUONG_THEO_NANG_LUC'] < 0) {
        newObj['LUONG_THEO_NANG_LUC'] = 0
      }

      let TY_LE_KPI = (newObj?.DOANH_SO_THANG / newObj['CHI_TIEU_THANG']) * 100

      if (TY_LE_KPI >= 50) {
        newObj['LUONG_THEO_NANG_LUC_KPI'] = newObj['LUONG_THEO_NANG_LUC']
      } else {
        newObj['LUONG_THEO_NANG_LUC_KPI'] = Math.floor(
          (newObj['LUONG_THEO_NANG_LUC'] * TY_LE_KPI) / 100
        )
      }

      let TourSalaryRatio = formatArray.sumTotalKey(
        newObj?.SalaryServices,
        'TourSalaryRatio'
      )

      newObj['KPI_1'] = 0
      newObj['KPI_2'] = 0
      newObj['KPI_3'] = 0
      newObj['PHAN_TRAM_DOANH_SO'] = 0

      if (newObj?.User?.Address === 'Kỹ thuật viên') {
        if (TourSalaryRatio >= newObj?.CHI_TIEU_THAO_TAC) {
          let TI_LE_KTV = newObj.DOANH_SO_THANG / newObj?.CHI_TIEU_THANG
          if (TI_LE_KTV >= 1 && TI_LE_KTV < 1.2) {
            newObj['KPI_1'] = 500000
          }
          if (TI_LE_KTV >= 1.2 && TI_LE_KTV < 1.5) {
            newObj['KPI_2'] = 1000000
          }
          if (TI_LE_KTV >= 1.5) {
            newObj['KPI_3'] = 2000000
          }
        }

        newObj['PHAN_TRAM_DOANH_SO'] = getPercentValue(
          [
            [30000000, 35000000, 3],
            [35000000, 40000000, 3.3],
            [40000000, 45000000, 3.5],
            [45000000, 50000000, 3.8],
            [50000000, 55000000, 4.0],
            [55000000, 60000000, 4.4],
            [null, 60000000, 5]
          ],
          newObj.DOANH_SO_THANG
        ).amount
      }

      if (newObj?.User?.Address === 'Chủ quán') {
        newObj['PHAN_TRAM_DOANH_SO'] = getPercentValue(
          [
            [150000000, 180000000, 1],
            [180000000, 210000000, 1.5],
            [210000000, 240000000, 2],
            [240000000, 270000000, 2.5],
            [270000000, 300000000, 2.8],
            [300000000, 400000000, 3],
            [null, 400000000, 3.5]
          ],
          newObj?.SumOrderItemUserStock || 0
        ).amount
      }

      if (newObj?.User?.Address === 'Cửa hàng trưởng') {
        newObj['PHAN_TRAM_DOANH_SO'] = getPercentValue(
          [
            [150000000, 200000000, 1],
            [200000000, 250000000, 1.5],
            [250000000, 300000000, 2],
            [300000000, 400000000, 3],
            [400000000, 500000000, 4],
            [500000000, 600000000, 5],
            [null, 600000000, 6]
          ],
          newObj?.SumOrderItemUserStock || 0
        ).amount
      }

      newObj['TONG_LUONG_CHAM_CONG'] =
        Math.floor(
          ((newObj['LUONG_DONG_BH'] + newObj['LUONG_THEO_NANG_LUC_KPI']) / 27) *
            newObj?.TrackValue?.WorkQty
        ) || 0

      newObj['TONG_TANG_CA_THEM_GIO'] = Math.floor(
        newObj?.TrackValue?.DI_SOM + newObj?.TrackValue?.VE_MUON
      )

      newObj['THUONG_PHU_CAP'] =
        newObj?.Bonus_CustomeType?.['Thưởng phụ cấp'] || 0

      newObj['KPI_1'] = newObj?.Bonus_CustomeType?.['Thưởng kpi1'] || 0

      newObj['KPI_4'] = newObj?.Bonus_CustomeType?.['Thưởng kpi4'] || 0 || 0

      newObj['KPI_5'] = newObj?.Bonus_CustomeType?.['Thưởng kpi5'] || 0

      newObj['KPI_6'] = newObj?.Bonus_CustomeType?.['Thưởng kpi6'] || 0

      newObj['TONG_THU_NHAP'] =
        (newObj?.TONG_LUONG_CHAM_CONG || 0) +
        (newObj?.TONG_TANG_CA_THEM_GIO || 0) +
        (newObj?.THUONG_PHU_CAP || 0) +
        (newObj?.TIEN_THAO_TAC || 0) +
        (newObj?.HOA_HONG || 0) +
        (newObj?.PHAN_TRAM_DOANH_SO || 0) +
        (newObj?.KPI_1 || 0) +
        (newObj?.KPI_2 || 0) +
        (newObj?.KPI_3 || 0) +
        (newObj?.KPI_4 || 0) +
        (newObj?.KPI_5 || 0) +
        (newObj?.KPI_6 || 0)

      newObj['PHAT_DI_TRE_VE_SOM'] = Math.round(
        newObj?.TrackValue.DI_MUON + newObj?.TrackValue.VE_SOM
      )

      newObj['DONG_PHUC'] = newObj?.PHAT_CustomeType?.['Đồng phục'] || 0

      newObj['TONG_LUONG_CO_SO_PHAI_CHI'] =
        (newObj?.TONG_THU_NHAP || 0) -
        (newObj?.PHAT_DI_TRE_VE_SOM || 0) -
        (newObj?.DONG_PHUC || 0)

      newObj['PHAT_VI_PHAM_QUY_CHE'] =
        newObj?.PHAT_CustomeType?.['Phạt vi phạm'] || 0

      newObj['PHAT_HINH_TUONG'] =
        newObj?.PHAT_CustomeType?.['Phạt hình tượng'] || 0

      newObj['GIU_LUONG'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'GIU_LUONG'
      })

      newObj['TAM_UNGs'] = newObj.TAM_UNG || []
      newObj['TAM_UNG'] = Math.abs(
        formatArray.sumTotalKey(newObj?.TAM_UNG, 'Value')
      )

      newObj['TIEN_BANG'] = newObj?.PHAT_CustomeType?.['Tiền bằng'] || 0

      newObj['TONG_LUONG_SAU_PHAT'] =
        (newObj['TONG_LUONG_CO_SO_PHAI_CHI'] || 0) -
        newObj['PHAT_VI_PHAM_QUY_CHE'] -
        newObj['PHAT_HINH_TUONG'] -
        newObj['GIU_LUONG'] -
        newObj['TAM_UNG'] -
        newObj['TIEN_BANG']

      newObj['TIEN_TRA_BHXH'] = Math.floor(
        ((LUONG_BHXH || 0) * (newObj['TI_LE_DONG_BH'] || 0)) / 100
      )

      newObj['THUE_TNCN'] =
        newObj?.PHAT_CustomeType?.['Thuế thu nhập cá nhân'] || 0

      newObj['KHAC'] = newObj?.PHAT_CustomeType?.['Khác'] || 0

      newObj['PHAI_TRA_NHAN_VIEN'] =
        newObj['TONG_LUONG_SAU_PHAT'] -
        newObj['TIEN_TRA_BHXH'] -
        newObj['THUE_TNCN'] -
        newObj['KHAC']

      return newObj
    },
    keepPreviousData: true,
    enabled: Boolean(filters.UserID && filters.Mon)
  })

  const getValueByName = ({ Items, Name }) => {
    if (!Items || Items.length === 0 || !Name) return 0
    let index = Items.findIndex(x => x.Name === Name)
    return index > -1 ? Items[index].Value : 0
  }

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
            cmd: 'orderitem'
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

      return rs
    },
    keepPreviousData: true,
    enabled: Boolean(data?.BonusSales && data?.BonusSales.length > 0)
  })

  const onSubmit = values => {
    setFilters({
      ...values,
      timeStamp: new Date().getTime()
    })
  }

  let { StockID, UserID, Mon } = watch()

  let sumFee = z => {
    if (!data) return 0
    var t = 0
    data?.SalaryServices?.forEach(function (x) {
      t += x.ID !== z.ID && x.OrderServiceID === z.OrderServiceID ? x.Value : 0
    })
    return t
  }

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
      let SubSources = Order?.data?.SubSourceIDs?.filter(
        x => x?.source?.OrderID === item.SourceID
      )
      text = SubSources.map(x => x?.text).join(', ')
    }

    return (
      <div>
        <div>Đơn hàng : #{SubSource?.source?.OrderID}</div>
        <div className="mt-1 italic text-gray-700">
          SP: {text} - KH: {SubSource?.suffix}
        </div>
      </div>
    )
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
            <div className="sticky bg-white rounded-lg top-4">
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
              <div className="p-4">
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="text-gray-800">Ví trí</div>
                  <div className="font-medium">
                    {data?.User?.Address || 'Chưa có'}
                  </div>
                </div>
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="text-gray-800">Bậc</div>
                  <div className="font-medium">{data?.BAC}</div>
                </div>
              </div>
              <div className="flex items-end justify-between px-4 font-number bg-primarylight py-3.5">
                <div className="text-gray-800">Phải trả nhân viên</div>
                <div className="text-[17px] font-semibold">
                  {formatString.formatVND(data?.PHAI_TRA_NHAN_VIEN)}
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col flex-1 min-w-0 gap-4" id="EmpPayroll">
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div>
                <div className="uppercase font-semibold bg-gray-50 text-sm text-gray-600 flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-4">Hạng mục</div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end">
                    Giá trị
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Chỉ tiêu thao tác
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatArray.sumTotalKey(
                      data?.SalaryServices,
                      'TourSalaryRatio'
                    ) > 0 && (
                      <>
                        {formatArray.sumTotalKey(
                          data?.SalaryServices,
                          'TourSalaryRatio'
                        )}
                      </>
                    )}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Hệ số TOUR
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(
                      data?.TrackValue?.DI_SOM + data?.TrackValue?.VE_MUON
                    )}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Chỉ tiêu tháng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {data?.CHI_TIEU_THANG}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Lương thoả thuận
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.LUONG_CB)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    LCB
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.LUONG_DONG_BH)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Lương theo năng lực
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.LUONG_THEO_NANG_LUC)}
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
                        <div>
                          Đơn hàng : #{item.OrderID} -{' '}
                          {item?.Desc || 'Doanh số'}
                        </div>
                        <div className="mt-px italic text-gray-700">
                          {item.ProdTitle}
                        </div>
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
                  <div className="px-4 py-3 text-gray-800">Tổng doanh số</div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                    {formatString.formatVND(
                      formatArray.sumTotalKey(data?.DOANH_SO, 'Value')
                    )}
                  </div>
                </div>
              </div>
            </div>
            {/* <></> */}

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Số công
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {data?.TrackValue?.WorkQty}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Lương theo năng lực
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.LUONG_THEO_NANG_LUC_KPI)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Tổng lương chấm công
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {data?.TONG_LUONG_CHAM_CONG}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Tổng tăng ca, thêm giờ
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TONG_TANG_CA_THEM_GIO)}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Thưởng / Phụ cấp
              </div>
              {(() => {
                let BonusItems =
                  data?.Bonus &&
                  data?.Bonus.filter(x =>
                    x?.CustomType?.includes('Thưởng phụ cấp')
                  )
                return (
                  <>
                    {BonusItems.map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                          {item.Desc || 'Thưởng'}
                        </div>
                        <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                          {moment(item.CreateDate).format('HH:mm DD/MM/YYYY')}
                        </div>
                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-number font-medium">
                          {formatString.formatVND(item?.Value)}
                        </div>
                      </div>
                    ))}
                  </>
                )
              })()}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 text-gray-800">
                  Tổng thưởng / Phụ cấp
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.THUONG_PHU_CAP)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Tiền thao tác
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
                            <div>
                              <div className="flex gap-1.5">
                                {item.ProdTitle}
                                <Tooltip
                                  showArrow={false}
                                  overlayClassName=""
                                  placement="top"
                                  trigger={['hover']}
                                  overlay={
                                    <div className="px-4 py-4 bg-white rounded dark:bg-dark-light shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] w-[300px] font-number">
                                      <div>#{item.ID}</div>
                                      <div>
                                        {item.ConvertTitle ||
                                          item.Root2Title ||
                                          item.RootTitle}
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
                            </div>
                            <div className="mt-1 italic">
                              {item.Member && (
                                <div className="text-gray-700">
                                  {item.Member.FullName}/
                                  {item.Member.MobilePhone}
                                  /Buổi dv:
                                  {item.OrderServiceID}
                                </div>
                              )}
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
                        <div className="flex-1 px-4 py-3 text-gray-800">
                          Tổng tiền thao tác
                        </div>
                        {TotalTourSalaryRatio > 0 && (
                          <div className="border-l border-separator w-[100px] px-4 py-3 font-number flex items-center justify-center font-semibold">
                            {TotalTourSalaryRatio}
                          </div>
                        )}

                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                          {formatString.formatVND(data?.TIEN_THAO_TAC)}
                        </div>
                      </div>
                    </>
                  )
                })()}
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="relative py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Hoa hồng sản phẩm ({data?.BonusSales?.length})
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
              }).map((item, index) => (
                <div
                  className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                  key={index}
                >
                  <div className="flex-1 min-w-0 px-4 py-3 font-number">
                    <div>
                      {item.SourceID ? (
                        <>
                          {Order?.isFetching && <div>Đang tải ...</div>}
                          {!Order?.isFetching && <div>{getSourceID(item)}</div>}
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
                    {item?.Desc && (
                      <Tooltip
                        overlayClassName="text-white dark:text-dark-light"
                        placement="top"
                        trigger={['hover']}
                        overlay={
                          <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] font-number">
                            {item?.Desc?.split(';').map((line, i) => (
                              <div className="mb-1" key={i}>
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
              ))}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 text-gray-800">
                  Tổng hoa hồng sản phẩm
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.HOA_HONG)}
                </div>
              </div>
            </div>
            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                % doanh số
              </div>

              <div>
                {data?.THUONG_HOA_HONG_DOANH_SO?.Value &&
                data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList?.length > 0 ? (
                  data?.THUONG_HOA_HONG_DOANH_SO?.ApplyList.map(
                    (item, index) => (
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
                    )
                  )
                ) : (
                  <></>
                )}

                {data?.Kpi2Result?.Config &&
                data?.Kpi2Result?.ItemList &&
                data?.Kpi2Result?.ItemList.length > 0 ? (
                  data?.Kpi2Result?.ItemList.map((item, index) => (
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
                  ))
                ) : (
                  <></>
                )}

                {data?.KpiTourResult &&
                  [data?.KpiTourResult].map((item, index) => (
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
                <div className="px-4 py-3 text-gray-800">Tổng % doanh số</div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.PHAN_TRAM_DOANH_SO)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    KPI 1
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.KPI_1)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    KPI 2
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.KPI_2)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    KPI 3
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.KPI_3)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    KPI 4
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.KPI_4)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    KPI 5
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.KPI_5)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    KPI 6
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.KPI_6)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Tổng thu nhập
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TONG_THU_NHAP)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Phạt đi trễ, về sớm
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.PHAT_DI_TRE_VE_SOM)}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Đồng phục
              </div>
              {(() => {
                let BonusItems =
                  data?.PHAT &&
                  data?.PHAT.filter(x => x?.CustomType?.includes('Đồng phục'))
                return (
                  <>
                    {BonusItems.map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                          {[item.Desc, item.CustomType]
                            .filter(x => x)
                            .join(', ')}
                        </div>
                        <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                          {moment(item.CreateDate).format('llll')}
                        </div>
                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-number font-medium">
                          {formatString.formatVND(item?.Value)}
                        </div>
                      </div>
                    ))}
                  </>
                )
              })()}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 text-gray-800">
                  Tổng phạt đồng phục
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.DONG_PHUC)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Tổng lương cơ sở phải chi
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TONG_LUONG_CO_SO_PHAI_CHI)}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Phạt vi phạm quy định chế tài
              </div>
              {(() => {
                let BonusItems =
                  data?.PHAT &&
                  data?.PHAT.filter(x =>
                    x?.CustomType?.includes('Phạt vi phạm')
                  )
                return (
                  <>
                    {BonusItems.map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                          {[item.Desc, item.CustomType]
                            .filter(x => x)
                            .join(', ')}
                        </div>
                        <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                          {moment(item.CreateDate).format('llll')}
                        </div>
                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-number font-medium">
                          {formatString.formatVND(item?.Value)}
                        </div>
                      </div>
                    ))}
                  </>
                )
              })()}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 text-gray-800">
                  Tổng phạt vi phạm quy định chế tài
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.PHAT_VI_PHAM_QUY_CHE)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Phạt hình tượng
              </div>
              {(() => {
                let BonusItems =
                  data?.PHAT &&
                  data?.PHAT.filter(x =>
                    x?.CustomType?.includes('Phạt hình tượng')
                  )
                return (
                  <>
                    {BonusItems.map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                          {[item.Desc, item.CustomType]
                            .filter(x => x)
                            .join(', ')}
                        </div>
                        <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                          {moment(item.CreateDate).format('llll')}
                        </div>
                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-number font-medium">
                          {formatString.formatVND(item?.Value)}
                        </div>
                      </div>
                    ))}
                  </>
                )
              })()}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 text-gray-800">
                  Tổng phạt hình tượng
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.PHAT_HINH_TUONG)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Giữ lương
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.GIU_LUONG)}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Tạm ứng
              </div>
              <div>
                {data?.TAM_UNG && data?.TAM_UNG?.length > 0 ? (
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
                  ))
                ) : (
                  <></>
                )}
                <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                  <div className="px-4 py-3 text-gray-800">Tổng</div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                    {formatString.formatVND(
                      Math.abs(formatArray.sumTotalKey(data?.TAM_UNG, 'Value'))
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Tiền bằng
              </div>
              {(() => {
                let BonusItems =
                  data?.PHAT &&
                  data?.PHAT.filter(x => x?.CustomType?.includes('Tiền bằng'))
                return (
                  <>
                    {BonusItems.map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                          {[item.Desc, item.CustomType]
                            .filter(x => x)
                            .join(', ')}
                        </div>
                        <div className="border-l border-separator w-[250px] px-4 py-3 font-number flex items-center">
                          {moment(item.CreateDate).format('llll')}
                        </div>
                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-number font-medium">
                          {formatString.formatVND(item?.Value)}
                        </div>
                      </div>
                    ))}
                  </>
                )
              })()}
              <div className="flex justify-between border-b border-separator bg-warninglight last:border-0 font-number">
                <div className="px-4 py-3 text-gray-800">Tổng tiền bằng</div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.TIEN_BANG)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Tổng lương sau phạt
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TONG_LUONG_SAU_PHAT)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    BHXH 10.5%
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TIEN_TRA_BHXH)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Thuế TNCN
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.THUE_TNCN)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Khác
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.KHAC)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-base font-semibold text-gray-800">
                    Phải trả nhân viên
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-lg">
                    {formatString.formatVND(data?.PHAI_TRA_NHAN_VIEN)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EmployeePayroll2
