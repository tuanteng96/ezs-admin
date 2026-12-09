import { InformationCircleIcon } from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import moment from 'moment'
import Tooltip from 'rc-tooltip'
import React, { useState } from 'react'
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
import { Switch } from '@headlessui/react'
import WorksheetAPI from 'src/_ezs/api/workshee.api'
import { DatetimeHelpers } from 'src/_ezs/utils/DatetimeHelpers'
import {
  AttendanceDetails,
  LeaveDeductionTooltip,
  OvertimeOffDetails,
  PickerPay
} from './components'
import SettingsAPI from 'src/_ezs/api/settings.api'

registerLocale('vi', vi)

// let NGUONG_TNCN = [
//   {
//     Min: 0,
//     Max: 10000000,
//     Value: 0,
//     PercentDifference: 5
//   },
//   {
//     Min: 10000000,
//     Max: 30000000,
//     Value: 500000,
//     PercentDifference: 10
//   },
//   {
//     Min: 30000000,
//     Max: 60000000,
//     Value: 2500000,
//     PercentDifference: 20
//   },
//   {
//     Min: 60000000,
//     Max: 100000000,
//     Value: 8500000,
//     PercentDifference: 30
//   },
//   {
//     Min: 100000000,
//     Value: 20500000,
//     PercentDifference: 35
//   }
// ]

function EmployeePayroll3(props) {
  const { CrStocks, Stocks } = useAuth()
  const { csluong_bangluong } = useRoles(['csluong_bangluong'])

  let [filters, setFilters] = useState({
    StockID: CrStocks?.ID,
    UserID: '',
    Mon: new Date(),
    chamcongthang: 1
  })
  let [skipStatus, setSkipStatus] = useState(false)

  const { control, handleSubmit, watch } = useForm({
    defaultValues: filters
  })

  let { data, isFetching } = useQuery({
    queryKey: ['EmployeePayroll', filters],
    queryFn: async () => {
      let { data } = await UsersAPI.userSalary({
        cmd: 'salary',
        userid: filters.UserID?.value,
        mon: moment(filters.Mon).format('MM/YYYY')
      })

      let { data: workmonths } = await WorksheetAPI.getAllWorkSheet({
        From: moment(filters.Mon).startOf('month').format('DD/MM/YYYY'),
        StockID: filters.StockID,
        To: moment(filters.Mon).endOf('month').format('DD/MM/YYYY'),
        key: '',
        UserID: filters.UserID?.value || ''
      })

      let { data: rsRoster } = await SettingsAPI.getRoster({
        pi: 1,
        filter: {
          Mon: moment(filters.Mon).startOf('month').format('YYYY-MM'),
          Status: '',
          StockID: filters.StockID
        }
      })

      let UsersRoster = null

      if (rsRoster?.items && rsRoster?.items.length > 0) {
        if (
          rsRoster?.items[0]?.Status &&
          rsRoster?.items[0]?.Data?.Users?.length > 0
        ) {
          UsersRoster = rsRoster?.items[0]?.Data?.Users
        }
      }

      let WorkOfMonth = Object.values(
        (workmonths?.list || []).reduce((acc, item) => {
          if (!acc[item.UserID]) {
            acc[item.UserID] = {
              ...item,
              Dates: []
            }
          }

          item.Dates?.forEach(dateItem => {
            const index = acc[item.UserID].Dates.findIndex(
              x => x.Date === dateItem.Date
            )

            if (index === -1) {
              acc[item.UserID].Dates.push(dateItem)
            } else {
              const oldItem = acc[item.UserID].Dates[index]

              // Ưu tiên item có WorkTrack
              if (!oldItem.WorkTrack && dateItem.WorkTrack) {
                acc[item.UserID].Dates[index] = dateItem
              }
            }
          })

          return acc
        }, {})
      )

      if (WorkOfMonth && WorkOfMonth.length > 0) {
        WorkOfMonth = WorkOfMonth[0]
      } else {
        WorkOfMonth = null
      }

      let newObj = {
        ...(data?.data || {}),
        TrackValue: data?.data?.TrackValue
          ? {
              ...data?.data?.TrackValue,
              List: data?.data?.TrackValue?.List
                ? data?.data?.TrackValue?.List?.sort(
                    (x, y) =>
                      moment(x.CheckIn).valueOf() - moment(y.CheckIn).valueOf()
                  )
                : []
            }
          : null,
        Rosters:
          UsersRoster?.find(k => k.UserID === data?.data?.User?.ID)?.Dates || []
      }

      let WorksListRatio = newObj?.TrackValue?.List || []

      let WorksList = WorksListRatio.map(item => {
        const info = item?.Info
        const ratio = Number(info?.Ratio?.ratio)
        if (!Number.isFinite(ratio) || ratio <= 0) return item

        const divideValues = (values, keys) => {
          const result = { ...values }
          for (const key of keys) {
            if (values[key]) {
              result[key] = {
                ...values[key],
                Value: Number(values[key].Value || 0) / ratio
              }
            }
          }
          return result
        }

        const newInfo = divideValues(info, ['WorkToday', 'DI_MUON', 'DI_SOM'])
        if (info.CheckOut) {
          newInfo.CheckOut = divideValues(info.CheckOut, ['VE_MUON', 'VE_SOM'])
        }

        return { ...item, Info: newInfo }
      }).filter(
        item =>
          !(
            item?.Info?.WorkToday?.Title?.includes('CTV:') ||
            item?.Info?.WorkToday?.value?.includes('CTV-THEO-GIO') ||
            item?.Info?.WorkToday?.SubTitle?.includes('CTV:') ||
            item?.Info?.WorkToday?.label?.includes('CTV:')
          )
      )

      newObj.TrackValue ??= {}
      newObj.TrackValue['DI_MUON_DS'] = WorksList.filter(
        x => typeof x?.Info?.['DI_MUON']?.Value !== 'undefined'
      )
      newObj.TrackValue['DI_SOM_DS'] = WorksList.filter(
        x => typeof x?.Info?.['DI_SOM']?.Value !== 'undefined'
      )
      newObj.TrackValue['VE_MUON_DS'] = WorksList.filter(
        x => typeof x?.Info?.CheckOut?.['VE_MUON']?.Value !== 'undefined'
      )
      newObj.TrackValue['VE_SOM_DS'] = WorksList.filter(
        x => typeof x?.Info?.CheckOut?.['VE_SOM']?.Value !== 'undefined'
      )

      const sumTrackValue = key =>
        (newObj.TrackValue?.[`${key}_DS`] || []).reduce((sum, item) => {
          const info = key.startsWith('VE_') ? item?.Info?.CheckOut : item?.Info
          return sum + Math.abs(Number(info?.[key]?.Value || 0))
        }, 0)

      newObj.TrackValue['DI_MUON'] = sumTrackValue('DI_MUON')
      newObj.TrackValue['VE_SOM'] = sumTrackValue('VE_SOM')
      newObj.TrackValue['DI_SOM'] = sumTrackValue('DI_SOM')
      newObj.TrackValue['VE_MUON'] = sumTrackValue('VE_MUON')

      newObj['DI_MUON_VE_SOM'] =
        newObj.TrackValue['DI_MUON'] + newObj.TrackValue['VE_SOM']
      newObj['DI_SOM_VE_MUON'] =
        newObj.TrackValue['DI_SOM'] + newObj.TrackValue['VE_MUON']

      newObj['LUONG_CB'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'LUONG'
      })

      newObj['THUONG_HIEU_SUAT'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'PHU_CAP_TIEN_AN'
      })

      newObj['TOI_DA_UNG_LUONG'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'TOI_DA_UNG_LUONG'
      })

      newObj['PHU_CAP_THANG'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'PHU_CAP'
      })

      newObj['NGAY_NGHI_CO_DINH'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'NGAY_NGHI_CO_DINH',
        Key: 'ValueText'
      })

      newObj['WorkTrackDates'] = DatetimeHelpers.splitWorkTrackDates(
        WorkOfMonth?.Dates,
        null, // dayoff
        true,
        newObj?.Rosters
          ? newObj.Rosters.filter(
              x => !x?.WorkShiftType || x?.WorkShiftType.length === 0
            )
          : []
      )

      newObj['TI_LE_DONG_BH'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'TI_LE_DONG_BH'
      })

      newObj['LICH_NGHI_CO_DINH'] = DatetimeHelpers.countWeekdaysInMonth(
        moment(newObj.From, 'YYYY-MM-DD').format('MM/YYYY'),
        newObj['NGAY_NGHI_CO_DINH']
      )

      newObj['NGAY_KY_HOP_DONG'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'NGAY_KY_HOP_DONG'
      })

      let NGAY_CONG = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'NGAY_CONG'
      })

      newObj['NGAY_CONG_THANG'] = NGAY_CONG || 26

      // newObj['NGAY_CONG_THANG'] =
      //   moment(newObj.From, 'YYYY-MM-DD').daysInMonth() -
      //   newObj['LICH_NGHI_CO_DINH']

      newObj['LUONG_NGAY_CONG'] =
        Math.floor(newObj['LUONG_CB'] / newObj['NGAY_CONG_THANG'] / 10) * 10

      newObj['LUONG_TOUR'] = formatArray.sumTotalKey(
        newObj?.SalaryServices,
        'Value'
      )

      newObj['THUONG_DOANH_SO'] =
        newObj?.Bonus_CustomeType?.['Thưởng doanh số'] || 0

      newObj['THUONG_DOANH_SO_DS'] = newObj?.Bonus
        ? newObj?.Bonus.filter(x => x?.CustomType === 'Thưởng doanh số')
        : []

      newObj['THUONG_KHAC'] = newObj?.Bonus_CustomeType?.['Thưởng khác'] || 0

      newObj['THUONG_KHAC_DS'] = newObj?.Bonus
        ? newObj?.Bonus.filter(x => x?.CustomType === 'Thưởng khác')
        : []

      newObj['PHAT_KHAC'] = newObj?.PHAT_CustomeType?.['Phạt khác'] || 0

      newObj['PHAT_KHAC_DS'] = newObj?.Bonus
        ? newObj?.Bonus.filter(x => x?.CustomType === 'Phạt khác')
        : []

      newObj['LUONG_BHXH'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'LUONG_NOP_BHXH'
      })

      newObj['TIEN_TRA_BHXH'] = Math.floor(
        (Number(newObj['LUONG_BHXH'] || 0) * 10.5) / 100
      )

      newObj['GIAM_TRU_GIA_CANH'] = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'GIAM_TRU_GIA_CANH'
      })

      newObj['NGHI_TRU_LUONG'] = 0
      newObj['NGHI_TRU_LUONG_NOT_PHEP'] = 0

      if (newObj?.WorkTrackDates) {
        newObj['NGHI_TRU_LUONG'] =
          (newObj?.WorkTrackDates?.weekdayLeave?.length || 0) *
            newObj['LUONG_NGAY_CONG'] +
          (newObj?.WorkTrackDates?.weekendLeave?.length || 0) *
            newObj['LUONG_NGAY_CONG'] *
            2 +
          (newObj?.WorkTrackDates?.weekdayPermittedLeave?.length || 0) *
            newObj['LUONG_NGAY_CONG'] +
          (newObj?.WorkTrackDates?.weekendPermittedLeave?.length || 0) *
            newObj['LUONG_NGAY_CONG']

        newObj['NGHI_TRU_LUONG_NOT_PHEP'] =
          (newObj?.WorkTrackDates?.weekdayNoLeave?.length || 0) *
            newObj['LUONG_NGAY_CONG'] *
            2 +
          (newObj?.WorkTrackDates?.weekendNoLeave?.length || 0) *
            newObj['LUONG_NGAY_CONG'] *
            4
      }

      let TOTAL_TIME_CTV = DatetimeHelpers.getTotalWorkingMinutes(
        newObj?.TrackValue?.CTV || []
      )

      newObj['TANG_CA_OFF'] = 0
      newObj['LUONG_GIO_TANG_CA_OFF'] = 0

      if (newObj?.User?.WorkTimeSetting) {
        let WorkTimeSetting = JSON.parse(newObj?.User?.WorkTimeSetting)
        if (Number(WorkTimeSetting?.SalaryHours) > 0) {
          newObj['LUONG_GIO_TANG_CA_OFF'] = Number(WorkTimeSetting.SalaryHours)
          newObj['TANG_CA_OFF'] =
            (((TOTAL_TIME_CTV / 60) * WorkTimeSetting?.SalaryHours) / 1.5) * 2
        }
      }

      newObj['TANG_CA_LE_DS'] = newObj?.TrackValue?.List
        ? newObj.TrackValue.List.filter(x => x?.Info?.Ratio).map(item => ({
            ...item,
            HolidayOvertimeValue: 0
          }))
        : []

      newObj['TANG_CA_LE'] = 0

      for (let item of newObj['TANG_CA_LE_DS']) {
        const Ratio = Number(item?.Info?.Ratio?.ratio)
        if (Number.isFinite(Ratio) && Ratio > 0) {
          let WorkTodayValue = Number(item?.Info?.WorkToday?.Value || 0)
          if (
            item?.Info?.WorkToday?.Title?.includes('CTV:') ||
            item?.Info?.WorkToday?.value?.includes('CTV-THEO-GIO') ||
            item?.Info?.WorkToday?.SubTitle?.includes('CTV:') ||
            item?.Info?.WorkToday?.label?.includes('CTV:')
          ) {
            // const checkIn = moment(item.CheckIn)
            // const checkOut = moment(item.CheckOut)

            // const hours = checkOut.diff(checkIn, 'minutes') / 60
            // const hourlySalary = newObj['LUONG_GIO_TANG_CA_OFF'] || 0
            // // Ca CTV đã được tính ở TANG_CA_OFF (hệ số 2 / 1.5),
            // // nên chỉ cộng phần chênh để tổng ca = giờ * lương giờ * Ratio
            // const offAmount = ((hours * hourlySalary) / 1.5) * 2

            // item.HolidayOvertimeValue = hours * hourlySalary * Ratio - offAmount
          } else {
            item.HolidayOvertimeValue =
              (WorkTodayValue - WorkTodayValue / Ratio) *
              newObj['LUONG_NGAY_CONG']

            // if (item?.Info?.['DI_SOM']?.Value) {
            //   const value = Number(item.Info['DI_SOM'].Value)
            //   item.HolidayOvertimeValue += value - value / Ratio
            // }
            // if (item?.Info?.CheckOut?.['VE_MUON']?.Value) {
            //   const value = Number(item.Info.CheckOut['VE_MUON'].Value)
            //   item.HolidayOvertimeValue += value - value / Ratio
            // }
          }

          newObj['TANG_CA_LE'] += item.HolidayOvertimeValue
        }
      }

      newObj['X2'] =
        newObj['LUONG_CB'] +
        newObj['PHU_CAP_THANG'] -
        ((newObj['DI_MUON_VE_SOM'] || 0) +
          (newObj['NGHI_TRU_LUONG_NOT_PHEP'] || 0) +
          (newObj['NGHI_TRU_LUONG'] || 0)) +
        ((newObj['DI_SOM_VE_MUON'] || 0) +
          (newObj['TANG_CA_OFF'] || 0) +
          (newObj['TANG_CA_LE'] || 0)) +
        newObj['LUONG_TOUR'] +
        newObj['THUONG_HIEU_SUAT'] +
        newObj['THUONG_DOANH_SO'] +
        newObj['THUONG_KHAC'] -
        newObj['PHAT_KHAC']

      newObj['TONG_THU_NHAP'] = newObj['X2']

      newObj['THUC_NHAN'] = newObj['X2'] - newObj['TIEN_TRA_BHXH']

      newObj['LUONG_CHIU_THUE_TNCN'] =
        newObj['TONG_THU_NHAP'] -
        newObj['TIEN_TRA_BHXH'] -
        newObj['GIAM_TRU_GIA_CANH'] -
        15500000

      newObj['LUONG_CHIU_THUE_TNCN'] =
        newObj['LUONG_CHIU_THUE_TNCN'] > 0 ? newObj['LUONG_CHIU_THUE_TNCN'] : 0

      let THUE_TNCN = getValueByName({
        Items: newObj?.UserSalaryConfig,
        Name: 'THUE_TNCN'
      })

      // const NGUONG_TNCN_CURRENT = NGUONG_TNCN.find(
      //   item =>
      //     newObj['LUONG_CHIU_THUE_TNCN'] > item.Min &&
      //     (item.Max ? newObj['LUONG_CHIU_THUE_TNCN'] <= item.Max : true)
      // )

      // if (NGUONG_TNCN_CURRENT) {
      //   THUE_TNCN =
      //     NGUONG_TNCN_CURRENT.Value +
      //     (newObj['LUONG_CHIU_THUE_TNCN'] - NGUONG_TNCN_CURRENT.Min) *
      //       (NGUONG_TNCN_CURRENT.PercentDifference / 100)
      // }

      newObj['THUE_TNCN'] = THUE_TNCN

      newObj['TONG_LUONG_THUC_NHAN'] = newObj['THUC_NHAN'] - newObj['THUE_TNCN']

      newObj['TAM_UNG'] =
        formatArray.sumTotalKey(newObj?.CHI_LUONG_TAT_CA, 'Value') || 0

      newObj['CON_LAI'] = newObj['TONG_LUONG_THUC_NHAN'] - newObj['TAM_UNG']

      return newObj
    },
    keepPreviousData: true,
    enabled: Boolean(filters.UserID && filters.Mon)
  })

  const getValueByName = ({ Items, Name, Key = 'Value' }) => {
    if (!Items || Items.length === 0 || !Name) return 0
    let index = Items.findIndex(x => x.Name === Name)
    return index > -1 ? Items[index][Key] : 0
  }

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

  let isSalaryPayed = data?.CHI_LUONG_TAT_CA?.some(x => x.IsSalaryEndPay)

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
                  <div className="text-gray-800">Mã nhân viên</div>
                  <div className="font-medium">
                    {data?.User?.YahooID || 'Chưa có'}
                  </div>
                </div>
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="text-gray-800">Chức danh</div>
                  <div className="font-medium">
                    {data?.User?.Address || 'Chưa có'}
                  </div>
                </div>
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="text-gray-800">Mã địa điểm</div>
                  <div className="font-medium">
                    {Stocks?.find(x => x.ID === data?.User?.StockID)?.Title ||
                      'Chưa có'}
                  </div>
                </div>
                <div className="flex justify-between pb-3 mb-3 border-b font-number last:mb-0 last:pb-0 last:border-0 border-b-separator">
                  <div className="flex gap-1 text-gray-800">
                    {isSalaryPayed ? 'Đã thanh toán lương' : 'Đã tạm ứng'}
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
                  <div className="font-medium">
                    {formatString.formatVND(data?.TAM_UNG)}
                  </div>
                </div>
              </div>
              {!isSalaryPayed && (
                <div className="flex items-end justify-between px-4 font-number bg-primarylight py-3.5">
                  <div className="text-gray-800">Còn lại</div>
                  <div className="text-[17px] font-semibold">
                    {formatString.formatVND(data?.CON_LAI)}
                  </div>
                </div>
              )}
              <div className="px-4 py-3.5 flex gap-2">
                <PickerPay
                  AN_HOAN_UNG={true}
                  TON_TAM_UNG={0}
                  LUONG={data?.CON_LAI}
                  UserID={data?.User?.ID}
                  Mon={filters.Mon}
                  SUM_ALL_PENDING_OR_NOPENDING={true}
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
                {/* <button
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
              </button> */}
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
                    Lịch nghỉ cố định
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {data?.LICH_NGHI_CO_DINH}
                    {data?.NGAY_NGHI_CO_DINH ? (
                      <span className="pl-1">({data?.NGAY_NGHI_CO_DINH})</span>
                    ) : (
                      <></>
                    )}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Ngày công tháng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {data?.NGAY_CONG_THANG}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Lương ngày công
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.LUONG_NGAY_CONG)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Lương cơ bản
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.LUONG_CB)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Phụ cấp
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.PHU_CAP_THANG)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex items-center flex-1 min-w-0 gap-1 px-4 py-3 text-gray-800">
                    Đi muộn, về sớm
                    <AttendanceDetails
                      title="Đi muộn, về sớm"
                      totalLabel="Tổng trừ"
                      trackValue={data?.TrackValue}
                      groups={[
                        { key: 'DI_MUON', title: 'Đi muộn' },
                        { key: 'VE_SOM', title: 'Về sớm' }
                      ]}
                    />
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.DI_MUON_VE_SOM)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex items-center flex-1 min-w-0 gap-1 px-4 py-3 text-gray-800">
                    Đi sớm, về muộn
                    <AttendanceDetails
                      title="Đi sớm, về muộn"
                      totalLabel="Tổng cộng"
                      trackValue={data?.TrackValue}
                      groups={[
                        { key: 'DI_SOM', title: 'Đi sớm' },
                        { key: 'VE_MUON', title: 'Về muộn' }
                      ]}
                    />
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.DI_SOM_VE_MUON)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex items-center flex-1 min-w-0 gap-1 px-4 py-3 text-gray-800">
                    Tăng ca OFF
                    <OvertimeOffDetails
                      items={data?.TrackValue?.CTV || []}
                      hourlySalary={data?.LUONG_GIO_TANG_CA_OFF || 0}
                      total={data?.TANG_CA_OFF || 0}
                    />
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TANG_CA_OFF)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex items-center flex-1 min-w-0 gap-1 px-4 py-3 text-gray-800">
                    Tăng ca lễ
                    <AttendanceDetails
                      title="Tăng ca lễ"
                      totalLabel="Tổng cộng"
                      trackValue={data}
                      groups={[{ key: 'TANG_CA_LE', title: 'Tăng ca lễ' }]}
                    />
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TANG_CA_LE)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex items-center flex-1 min-w-0 gap-1 px-4 py-3 text-gray-800">
                    Nghỉ trừ lương có phép
                    <LeaveDeductionTooltip
                      title="Nghỉ trừ lương có phép"
                      dailySalary={data?.LUONG_NGAY_CONG}
                      total={data?.NGHI_TRU_LUONG}
                      groups={[
                        {
                          title: 'Nghỉ thường — ngày thường (T2–T6)',
                          dates: data?.WorkTrackDates?.weekdayLeave || [],
                          multiplier: 1
                        },
                        {
                          title: 'Nghỉ thường — cuối tuần (T7, CN)',
                          dates: data?.WorkTrackDates?.weekendLeave || [],
                          multiplier: 2
                        },
                        {
                          title: 'Nghỉ có phép — ngày thường (T2–T6)',
                          dates:
                            data?.WorkTrackDates?.weekdayPermittedLeave || [],
                          multiplier: 1
                        },
                        {
                          title: 'Nghỉ có phép — cuối tuần (T7, CN)',
                          dates:
                            data?.WorkTrackDates?.weekendPermittedLeave || [],
                          multiplier: 1
                        }
                      ]}
                    />
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.NGHI_TRU_LUONG)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex items-center flex-1 min-w-0 gap-1 px-4 py-3 text-gray-800">
                    Nghỉ trừ lương không phép
                    <LeaveDeductionTooltip
                      title="Nghỉ trừ lương không phép"
                      dailySalary={data?.LUONG_NGAY_CONG}
                      total={data?.NGHI_TRU_LUONG_NOT_PHEP}
                      groups={[
                        {
                          title: 'Ngày thường (T2–T6)',
                          dates: data?.WorkTrackDates?.weekdayNoLeave || [],
                          multiplier: 2
                        },
                        {
                          title: 'Cuối tuần (T7, CN)',
                          dates: data?.WorkTrackDates?.weekendNoLeave || [],
                          multiplier: 4
                        }
                      ]}
                    />
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.NGHI_TRU_LUONG_NOT_PHEP)}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Lương TOUR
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
                          Tổng lương Tour
                        </div>
                        {TotalTourSalaryRatio > 0 && (
                          <div className="border-l border-separator w-[100px] px-4 py-3 font-number flex items-center justify-center font-semibold">
                            {TotalTourSalaryRatio}
                          </div>
                        )}

                        <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                          {formatString.formatVND(data?.LUONG_TOUR)}
                        </div>
                      </div>
                    </>
                  )
                })()}
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Thưởng doanh số
              </div>
              {(() => {
                let BonusItems =
                  data?.Bonus &&
                  data?.Bonus.filter(x =>
                    x?.CustomType?.includes('Thưởng doanh số')
                  )
                return (
                  <>
                    {BonusItems.map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                          {item.Desc || 'Thưởng doanh số'}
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
                  Tổng thưởng doanh số
                </div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.THUONG_DOANH_SO)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Thưởng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.THUONG_HIEU_SUAT)}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Thưởng khác
              </div>
              {(() => {
                let BonusItems =
                  data?.Bonus &&
                  data?.Bonus.filter(x =>
                    x?.CustomType?.includes('Thưởng khác')
                  )
                return (
                  <>
                    {BonusItems.map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                          {item.Desc || 'Thưởng khác'}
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
                <div className="px-4 py-3 text-gray-800">Tổng thưởng khác</div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.THUONG_KHAC)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div className="py-3 font-semibold text-center uppercase border-b border-separator text-warning">
                Phạt khác
              </div>
              {(() => {
                let BonusItems =
                  data?.PHAT &&
                  data?.PHAT.filter(x => x?.CustomType?.includes('Phạt khác'))
                return (
                  <>
                    {BonusItems.map((item, index) => (
                      <div
                        className="flex justify-between border-b border-separator last:border-0 hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out"
                        key={index}
                      >
                        <div className="flex-1 min-w-0 px-4 py-3 text-gray-800 font-number">
                          {item.Desc || 'Phạt'}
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
                <div className="px-4 py-3 text-gray-800">Tổng phạt khác</div>
                <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-base">
                  {formatString.formatVND(data?.PHAT_KHAC)}
                </div>
              </div>
            </div>

            <div className="overflow-hidden bg-white rounded-lg shadow">
              <div>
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
                    Lương BHXH
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.LUONG_BHXH)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Người lao động đóng 10.5%
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TIEN_TRA_BHXH)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Thực nhận
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.THUC_NHAN)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Giảm trừ gia cảnh
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.GIAM_TRU_GIA_CANH)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Lương chịu thuế TNCN
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.LUONG_CHIU_THUE_TNCN)}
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
                    Tổng lương thực nhận
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TONG_LUONG_THUC_NHAN)}
                  </div>
                </div>
                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-gray-800">
                    Đã tạm ứng
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-medium">
                    {formatString.formatVND(data?.TAM_UNG)}
                  </div>
                </div>

                <div className="flex justify-between border-b border-separator last:border-0 font-number hover:bg-[#f6f6f6] transition-colors duration-200 ease-in-out">
                  <div className="flex-1 min-w-0 px-4 py-3 text-base font-semibold text-gray-800">
                    Còn lại
                  </div>
                  <div className="border-l border-separator w-[250px] text-right px-4 flex items-center justify-end font-semibold text-lg">
                    {formatString.formatVND(data?.CON_LAI)}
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

export default EmployeePayroll3
