import React, { useState } from 'react'
import clsx from 'clsx'
import { Link } from 'react-router-dom'
import { CalendarDaysIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import { SelectStocks } from 'src/_ezs/partials/select'
import { useMutation, useQuery } from '@tanstack/react-query'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { useAuth } from 'src/_ezs/core/Auth'
import moment from 'moment'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { registerLocale } from 'react-datepicker'
import { vi } from 'date-fns/locale'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { LoadingComponentFull } from 'src/_ezs/layout/components/loading/LoadingComponentFull'
import Select from 'react-select'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import { toast } from 'react-toastify'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { useRoles } from 'src/_ezs/hooks/useRoles'

registerLocale('vi', vi)

let OptionsWorks = [
  {
    label: 'Ngày nghỉ',
    value: 'NGAY_NGHI'
  },
  {
    label: 'Ngày công',
    value: 'NGAY_CONG'
  }
]

let OptionsStatus = [
  {
    label: 'Hoạt động',
    value: 1
  },
  {
    label: 'Đã nghỉ',
    value: 0
  }
]

// let OptionsAllowance = [
//   {
//     label: 'Tháng',
//     value: 'THEO_THANG'
//   },
//   {
//     label: 'Ngày',
//     value: 'THEO_NGAY'
//   }
// ]

function SalarySettings(props) {
  const { CrStocks, auth } = useAuth()
  const { GlobalConfig } = useLayout()
  const showTargets =
    GlobalConfig?.Admin?.bang_luong_nang_cao ||
    GlobalConfig?.Admin?.queen_chinhsachluongchitiet

  const { csluong_bangluong } = useRoles(['csluong_bangluong'])

  let [filters, setFilters] = useState({
    StockID: CrStocks?.ID,
    Mon: new Date()
  })

  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      Users: [],
      Mon: new Date()
    }
  })

  const { fields } = useFieldArray({
    control,
    name: 'Users'
  })

  let { isLoading, refetch, isFetching, data } = useQuery({
    queryKey: ['SalarySettings', filters],
    queryFn: async () => {
      let { data } = await SettingsAPI.getSalarySettings({
        StockID: filters.StockID,
        Mon: moment(filters.Mon).format('MM/YYYY')
      })

      let SettingUsers = []
      if (data?.data) {
        let { users, lst } = {
          ...data?.data,
          users: data?.data?.users || [],
          lst: data?.data?.lst || []
        }
        SettingUsers = [...(users || [])]
          .map(x => ({
            ...x,
            Setting: {
              LUONG: 0,
              PHU_CAP: 0,
              GIU_LUONG: 0,
              SO_THANG_GIU_LUONG: 0,
              TRO_CAP_NGAY: 0,
              PHU_CAP_CHUYEN_CAN: 0,
              DK_PHU_CAP_CHUYEN_CAN: 0,
              BAC: '',
              CHI_TIEU_THAO_TAC: '',
              CHI_TIEU_THANG: '',
              LUONG_DONG_BH: '',
              PHU_CAP_TIEN_AN: 0,
              LUONG_NOP_BHXH: 0,
              GIAM_TRU_GIA_CANH: 0,
              NGAY_NGHI: 0,
              NGAY_CONG: 0,
              CHECK_WORK_TYPE: 'NGAY_NGHI',
              CHECK_ALLOWANCE_TYPE: 'THEO_THANG',
              WORKING_STATUS: 1
            }
          }))
          .map(x => {
            let obj = { ...x }
            let ItemsConfig = lst.filter(k => k.UserID === x.ID)
            if (ItemsConfig && ItemsConfig.length > 0) {
              for (let config of ItemsConfig) {
                // if (
                //   config.Name === 'NGAY_NGHI_CO_DINH' ||
                //   config.Name === 'NGAY_KY_HOP_DONG'
                // ) {
                //   obj.Setting[config.Name] = config.ValueText
                // } else if (config.Name === 'WORKING_STATUS') {
                //   obj.Setting[config.Name] = config.ValueText || '1'
                // } else {
                //   obj.Setting[config.Name] = config.Value
                // }

                if (config.ValueText) {
                  if (config.Name === 'WORKING_STATUS') {
                    obj.Setting[config.Name] = config.Value
                  } else {
                    obj.Setting[config.Name] = config.ValueText
                  }
                } else {
                  obj.Setting[config.Name] = config.Value
                }

                if (config.Name === 'NGAY_CONG' && config.Value > 0) {
                  obj.Setting.CHECK_WORK_TYPE = 'NGAY_CONG'
                }
                if (config.Name === 'PHU_CAP_NGAY' && config.Value > 0) {
                  obj.Setting.CHECK_ALLOWANCE_TYPE = 'THEO_NGAY'
                }

                if (!obj?.lastMon) {
                  obj.lastMon = `${
                    config?.Mon < 10 ? '0' + config?.Mon : config?.Mon
                  }/${config?.Year}`
                }
              }
            }
            return obj
          })
      }

      return {
        ...data?.data,
        SettingUsers,
        Mon: filters.Mon,
        levels: data?.data?.levels
          ? data?.data?.levels.map(x => ({
              label: x,
              value: x
            }))
          : []
      }
    },
    onSuccess: rs => {
      reset({
        Mon: rs.Mon,
        Users: rs?.SettingUsers
      })
    },
    keepPreviousData: true
  })

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.saveSalarySettings(body)
      await refetch()
      return rs
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      Users: values?.Users
        ? values?.Users.map(user => {
            let newUser = { ...user }
            if (newUser?.Setting?.CHECK_WORK_TYPE === 'NGAY_CONG') {
              newUser.Setting['NGAY_NGHI'] = ''
            } else {
              newUser.Setting['NGAY_CONG'] = ''
            }
            return newUser
          })
        : []
    }

    let levels = []
    let gr = []
    let data = []
    for (let item of newValues.Users) {
      levels.push({
        ID: item.ID,
        Level: item.Level
      })

      for (const property in item.Setting) {
        if (!property.includes('CHECK_')) {
          let obj = {
            id: item.ID,
            StockID: filters.StockID
          }
          obj[property] = item.Setting[property] || ''

          data.push(obj)
        }
      }
    }

    var bodyFormData = new FormData()
    bodyFormData.append('data', JSON.stringify(data))
    bodyFormData.append('levels', JSON.stringify(levels))
    bodyFormData.append('gr', JSON.stringify(gr))
    bodyFormData.append('mon', moment(newValues.Mon).format('MM/YYYY'))

    updateMutation.mutate(bodyFormData, {
      onSuccess: rs => {
        if (rs?.data?.error) {
          toast.error(rs?.data?.error || 'Xảy ra lỗi.')
        } else {
          toast.success('Cập nhật thành công.')
        }
      }
    })
  }

  let { Users } = watch()

  return (
    <div
      className={clsx('w-full bg-site-app dark:bg-dark-app min-h-full px-4')}
    >
      <form
        className="max-w-screen-xl py-8 m-auto 2xl:max-w-screen-2xl"
        onSubmit={handleSubmit(onSubmit)}
        autoComplete="off"
      >
        <div className="flex items-end justify-between mb-8">
          <div>
            <nav className="flex mb-1" aria-label="Breadcrumb">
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
                      Cấu hình lương
                    </span>
                  </div>
                </li>
              </ol>
            </nav>
            <div className="text-3xl font-extrabold dark:text-white">
              Cài đặt cấu hình lương
            </div>
          </div>
        </div>
        <div>
          <div className="mb-5 bg-white border rounded-lg border-separator last:mb-0">
            <div className="flex items-center justify-between px-5 py-4 border-b border-separator">
              <div className="text-xl font-extrabold ">Danh sách nhân viên</div>
              <div className="flex gap-3">
                <SelectStocks
                  StockRoles={csluong_bangluong?.StockRolesAll || []}
                  value={filters.StockID}
                  onChange={val =>
                    setFilters(prevState => ({
                      ...prevState,
                      StockID: val?.value !== '' ? val?.value : ''
                    }))
                  }
                  className="select-control w-[350px]"
                  menuPosition="fixed"
                  styles={{
                    menuPortal: base => ({
                      ...base,
                      zIndex: 9999
                    })
                  }}
                  menuPortalTarget={document.body}
                />
                <div className="w-[150px] relative">
                  <InputDatePicker
                    placeholderText="Chọn tháng"
                    autoComplete="off"
                    onChange={e => {
                      setFilters(prevState => ({
                        ...prevState,
                        Mon: e
                      }))
                    }}
                    selected={filters.Mon}
                    showMonthYearPicker
                    showFourColumnMonthYearPicker
                    dateFormat="MM/yyyy"
                    locale="vi"
                  />
                  <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-500 pointer-events-none">
                    <CalendarDaysIcon className="w-6" />
                  </div>
                </div>
              </div>
            </div>
            <div className="relative px-5 py-5">
              <div className="w-full">
                <div className="relative min-h-[calc(100vh-15rem)] max-h-[calc(100vh-15rem)] overflow-auto rounded-lg border border-[#eee] [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-[110] [&_thead_th]:bg-[#f8f8f8]">
                  <table className="min-w-full border-separate border-spacing-0 font-number">
                    <thead className="sticky top-0 z-[110] bg-[#f8f8f8] border-b border-b-[#eee]">
                      <tr>
                        <th className="py-3.5 px-4 font-semibold text-center min-w-[70px] max-w-[70px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px] z-[200]">
                          STT
                        </th>
                        <th className="sticky left-0 !z-[200] bg-[#f8f8f8] py-3.5 px-4 font-semibold text-left min-w-[300px] max-w-[300px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Họ tên
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[280px] max-w-[280px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Cấp bậc
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          {GlobalConfig?.Admin?.queen_chinhsachluongchitiet
                            ? 'Lương thoả thuận'
                            : 'Lương cơ bản'}
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Tính tổng công theo
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Phụ cấp tháng
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[180px] max-w-[180px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Trợ cấp ngày
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Giữ lương
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Số tháng giữ lương
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Trạng thái
                        </th>
                        {GlobalConfig?.Admin?.bang_luong_nang_cao && (
                          <>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Lương BHXH
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Giảm trừ gia cảnh
                            </th>
                          </>
                        )}

                        {(GlobalConfig?.Admin?.chinhsachluongchitiet ||
                          GlobalConfig?.Admin?.Nola_chinhsachluongchitiet) && (
                          <>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Phụ cấp chuyên cần
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[250px] max-w-[250px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              DK Phụ cấp chuyên cần
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Thưởng hiệu suất
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Lương nộp BHXH
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Giảm trừ gia cảnh
                            </th>
                          </>
                        )}

                        {GlobalConfig?.Admin?.Nola_chinhsachluongchitiet && (
                          <>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[220px] max-w-[220px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Thuế thu nhập cá nhân
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Ngày nghỉ cố định
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Tối đa ứng lương
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Ngày ký hợp đồng
                            </th>
                          </>
                        )}

                        {GlobalConfig?.Admin?.queen_chinhsachluongchitiet && (
                          <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                            Bậc
                          </th>
                        )}

                        {showTargets && (
                          <>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Chỉ tiêu thao tác
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Chỉ tiêu tháng
                            </th>
                          </>
                        )}

                        {GlobalConfig?.Admin?.queen_chinhsachluongchitiet && (
                          <>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[220px] max-w-[220px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Lương cơ bản
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[220px] max-w-[220px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Lương nộp BHXH
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[220px] max-w-[220px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              % đóng bảo hiểm
                            </th>
                          </>
                        )}
                        {GlobalConfig?.Admin?.chinhsachluongchitiet && (
                          <>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Phạt A
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Phạt B
                            </th>
                            <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                              Phạt C
                            </th>
                          </>
                        )}
                      </tr>
                    </thead>

                    <tbody className="bg-white divide-y divide-gray-200">
                      {fields &&
                        fields.map((item, index) => (
                          <tr key={item.id}>
                            <td className="py-3.5 px-4 text-center font-medium bg-[#f8f8f8] max-w-[70px] min-w-[70px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              {index + 1}
                            </td>
                            <td className="sticky left-0 z-[100] py-3.5 px-4 bg-[#f8f8f8] max-w-[300px] min-w-[300px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <div>
                                <div className="font-semibold">
                                  {item.FullName}
                                </div>
                                {item.RoleLetters ? (
                                  <div>({item.RoleLetters.join(',')})</div>
                                ) : (
                                  <></>
                                )}
                                <div className="text-[13px] font-light text-muted2">
                                  {item.lastMon
                                    ? `Áp dụng từ 01/${item.lastMon}`
                                    : 'Chưa cài đặt'}
                                </div>
                                <div>{item.YahooID}</div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[280px] min-w-[280px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`Users[${index}].Level`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <Select
                                    isClearable
                                    className="select-control"
                                    classNamePrefix="select"
                                    options={data?.levels || []}
                                    value={
                                      data?.levels
                                        ? data?.levels.filter(
                                            x => x.value === field.value
                                          )
                                        : null
                                    }
                                    onChange={val =>
                                      field.onChange(val?.value || '')
                                    }
                                    placeholder="Chọn cấp bậc"
                                    noOptionsMessage={() => 'Không có dữ liệu'}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={{
                                      menuPortal: base => ({
                                        ...base,
                                        zIndex: 9999
                                      })
                                    }}
                                  />
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`Users[${index}].Setting.LUONG`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <InputNumber
                                    thousandSeparator={true}
                                    value={field.value}
                                    placeholder="Nhập số tiền"
                                    onValueChange={val =>
                                      field.onChange(
                                        typeof val.floatValue === 'undefined'
                                          ? val?.value
                                          : val.floatValue
                                      )
                                    }
                                    allowNegative={false}
                                    isAllowed={({ floatValue }) =>
                                      floatValue === undefined ||
                                      floatValue >= 0
                                    }
                                  />
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[280px] min-w-[280px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <div className="flex gap-2">
                                <div className="w-[150px]">
                                  <Controller
                                    name={`Users[${index}].Setting.CHECK_WORK_TYPE`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Select
                                        className="select-control"
                                        classNamePrefix="select"
                                        options={OptionsWorks || []}
                                        value={OptionsWorks.filter(
                                          x => x.value === field.value
                                        )}
                                        onChange={val => {
                                          field.onChange(val?.value || '')

                                          setValue(
                                            `Users[${index}].Setting.NGAY_NGHI`,
                                            0
                                          )
                                          setValue(
                                            `Users[${index}].Setting.NGAY_CONG`,
                                            0
                                          )
                                        }}
                                        placeholder="Chọn loại"
                                        noOptionsMessage={() =>
                                          'Không có dữ liệu'
                                        }
                                        menuPortalTarget={document.body}
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                                <div className="flex-1">
                                  {Users[index]?.Setting?.CHECK_WORK_TYPE ===
                                    'NGAY_NGHI' && (
                                    <Controller
                                      name={`Users[${index}].Setting.NGAY_NGHI`}
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <InputNumber
                                          thousandSeparator={false}
                                          value={field.value}
                                          placeholder="Số ngày"
                                          onValueChange={val =>
                                            field.onChange(
                                              typeof val.floatValue ===
                                                'undefined'
                                                ? val?.value
                                                : val.floatValue
                                            )
                                          }
                                          allowNegative={false}
                                          isAllowed={({ floatValue }) =>
                                            floatValue === undefined ||
                                            floatValue >= 0
                                          }
                                        />
                                      )}
                                    />
                                  )}
                                  {Users[index]?.Setting?.CHECK_WORK_TYPE ===
                                    'NGAY_CONG' && (
                                    <Controller
                                      name={`Users[${index}].Setting.NGAY_CONG`}
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <InputNumber
                                          thousandSeparator={false}
                                          value={field.value}
                                          placeholder="Số ngày"
                                          onValueChange={val =>
                                            field.onChange(
                                              typeof val.floatValue ===
                                                'undefined'
                                                ? val?.value
                                                : val.floatValue
                                            )
                                          }
                                          allowNegative={false}
                                          isAllowed={({ floatValue }) =>
                                            floatValue === undefined ||
                                            floatValue >= 0
                                          }
                                        />
                                      )}
                                    />
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`Users[${index}].Setting.PHU_CAP`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <InputNumber
                                    thousandSeparator={true}
                                    value={field.value}
                                    placeholder="Số tiền"
                                    onValueChange={val =>
                                      field.onChange(
                                        typeof val.floatValue === 'undefined'
                                          ? val?.value
                                          : val.floatValue
                                      )
                                    }
                                    allowNegative={false}
                                    isAllowed={({ floatValue }) =>
                                      floatValue === undefined ||
                                      floatValue >= 0
                                    }
                                  />
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[180px] min-w-[180px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`Users[${index}].Setting.TRO_CAP_NGAY`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <InputNumber
                                    thousandSeparator={true}
                                    value={field.value}
                                    placeholder="Nhập số tiền"
                                    onValueChange={val =>
                                      field.onChange(
                                        typeof val.floatValue === 'undefined'
                                          ? val?.value
                                          : val.floatValue
                                      )
                                    }
                                    allowNegative={false}
                                    isAllowed={({ floatValue }) =>
                                      floatValue === undefined ||
                                      floatValue >= 0
                                    }
                                  />
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`Users[${index}].Setting.GIU_LUONG`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      thousandSeparator={true}
                                      value={field.value}
                                      placeholder="% hoặc tiền"
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val?.value
                                            : val.floatValue
                                        )
                                      }
                                      allowNegative={false}
                                      isAllowed={({ floatValue }) =>
                                        floatValue === undefined ||
                                        floatValue >= 0
                                      }
                                    />
                                    <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-800 pointer-events-none">
                                      {field.value > 100 ? 'đ' : '%'}
                                    </div>
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`Users[${index}].Setting.SO_THANG_GIU_LUONG`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <InputNumber
                                    thousandSeparator={false}
                                    value={field.value}
                                    placeholder="Nhập số tháng"
                                    onValueChange={val =>
                                      field.onChange(
                                        typeof val.floatValue === 'undefined'
                                          ? val?.value
                                          : val.floatValue
                                      )
                                    }
                                    allowNegative={false}
                                    isAllowed={({ floatValue }) =>
                                      floatValue === undefined ||
                                      floatValue >= 0
                                    }
                                  />
                                )}
                              />
                            </td>
                            <td className='className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"'>
                              <Controller
                                name={`Users[${index}].Setting.WORKING_STATUS`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <Select
                                    className="select-control"
                                    classNamePrefix="select"
                                    options={OptionsStatus || []}
                                    value={OptionsStatus.filter(
                                      x => x.value === field.value
                                    )}
                                    onChange={val =>
                                      field.onChange(
                                        val?.value >= 0 ? val?.value : ''
                                      )
                                    }
                                    placeholder="Chọn"
                                    noOptionsMessage={() => 'Không có dữ liệu'}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={{
                                      menuPortal: base => ({
                                        ...base,
                                        zIndex: 9999
                                      })
                                    }}
                                  />
                                )}
                              />
                            </td>

                            {GlobalConfig?.Admin?.bang_luong_nang_cao && (
                              <>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.LUONG_NOP_BHXH`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.GIAM_TRU_GIA_CANH`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                              </>
                            )}

                            {(GlobalConfig?.Admin?.chinhsachluongchitiet ||
                              GlobalConfig?.Admin
                                ?.Nola_chinhsachluongchitiet) && (
                              <>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.PHU_CAP_CHUYEN_CAN`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.DK_PHU_CAP_CHUYEN_CAN`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.PHU_CAP_TIEN_AN`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.LUONG_NOP_BHXH`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.GIAM_TRU_GIA_CANH`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                              </>
                            )}

                            {GlobalConfig?.Admin
                              ?.Nola_chinhsachluongchitiet && (
                              <>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.THUE_TNCN`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.NGAY_NGHI_CO_DINH`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Input
                                        {...field}
                                        value={field.value}
                                        placeholder="Nhập số ngày"
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.TOI_DA_UNG_LUONG`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.NGAY_KY_HOP_DONG`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Input
                                        {...field}
                                        value={field.value}
                                        placeholder="Nhập (MM.YYYY)"
                                      />
                                    )}
                                  />
                                </td>
                              </>
                            )}
                            {GlobalConfig?.Admin
                              ?.queen_chinhsachluongchitiet && (
                              <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                <Controller
                                  name={`Users[${index}].Setting.BAC`}
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputNumber
                                      thousandSeparator={true}
                                      value={field.value}
                                      placeholder="Nhập bậc"
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val?.value
                                            : val.floatValue
                                        )
                                      }
                                      allowNegative={false}
                                      isAllowed={({ floatValue }) =>
                                        floatValue === undefined ||
                                        floatValue >= 0
                                      }
                                    />
                                  )}
                                />
                              </td>
                            )}

                            {showTargets && (
                              <>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.CHI_TIEU_THAO_TAC`}
                                    control={control}
                                    render={({ field }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        name={field.name}
                                        aria-label="Chỉ tiêu thao tác"
                                        placeholder="Nhập chỉ tiêu"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.CHI_TIEU_THANG`}
                                    control={control}
                                    render={({ field }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        name={field.name}
                                        aria-label="Chỉ tiêu tháng"
                                        placeholder="Nhập chỉ tiêu tháng"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                              </>
                            )}

                            {GlobalConfig?.Admin
                              ?.queen_chinhsachluongchitiet && (
                              <>
                                <td className="py-3.5 px-4 bg-white max-w-[220px] min-w-[220px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.LUONG_DONG_BH`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập lương cơ bản"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[220px] min-w-[220px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.LUONG_NOP_BHXH`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập số tiền"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[220px] min-w-[220px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.TI_LE_DONG_BH`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={true}
                                        value={field.value}
                                        placeholder="Nhập % đóng BH"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                              </>
                            )}
                            {GlobalConfig?.Admin?.chinhsachluongchitiet && (
                              <>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.PHAT_A`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={false}
                                        value={field.value}
                                        placeholder="Nhập số lần"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.PHAT_B`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={false}
                                        value={field.value}
                                        placeholder="Nhập số lần"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                                <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                                  <Controller
                                    name={`Users[${index}].Setting.PHAT_C`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={false}
                                        value={field.value}
                                        placeholder="Nhập số lần"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue ===
                                              'undefined'
                                              ? val?.value
                                              : val.floatValue
                                          )
                                        }
                                        allowNegative={false}
                                        isAllowed={({ floatValue }) =>
                                          floatValue === undefined ||
                                          floatValue >= 0
                                        }
                                      />
                                    )}
                                  />
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <LoadingComponentFull
                bgClassName="bg-white/[.8] !z-[101]"
                loading={!updateMutation.isLoading && (isLoading || isFetching)}
              />
            </div>

            <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-separator">
              <Controller
                name="Mon"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <div className="w-[150px] relative">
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
                      disabled={isLoading || isFetching}
                    />
                    <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-500 pointer-events-none">
                      <CalendarDaysIcon className="w-6" />
                    </div>
                  </div>
                )}
              />
              <Button
                type="submit"
                loading={updateMutation.isLoading}
                disabled={isLoading || isFetching || updateMutation.isLoading}
                className={clsx(
                  'relative flex items-center justify-center h-12 px-4 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70'
                )}
              >
                Cập nhật
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}

export default SalarySettings
