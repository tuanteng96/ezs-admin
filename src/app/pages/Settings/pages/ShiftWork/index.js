import React, { memo, useEffect, useRef, useState } from 'react'
import { Button } from 'src/_ezs/partials/button'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { registerLocale } from 'react-datepicker'
import Select from 'react-select'
import vi from 'date-fns/locale/vi'
import {
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  ExclamationTriangleIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import SettingsAPI from 'src/_ezs/api/settings.api'
import moment from 'moment'
import UsersAPI from 'src/_ezs/api/users.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { SelectUserShifts2 } from 'src/_ezs/partials/select'
import { LoadingComponentFull } from 'src/_ezs/layout/components/loading/LoadingComponentFull'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import Swal from 'sweetalert2'
import { PickerAddStaff } from './components'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import Tooltip from 'rc-tooltip'
import ConfigAPI from 'src/_ezs/api/config'
import clsx from 'clsx'
import { InputDatePickerInline } from 'src/_ezs/partials/forms'

registerLocale('vi', vi)

let Options = [
  { label: 'Đang xây dựng', value: '1' },
  { label: 'Chờ duyệt', value: '2' },
  { label: 'Đã duyệt', value: '3' }
]

function getDaysOfMonthFromDate(dateObj) {
  const date = moment(dateObj)

  // Xác định ngày đầu và cuối tháng
  const startOfMonth = date.clone().startOf('month')
  const endOfMonth = date.clone().endOf('month')

  const days = []
  let day = startOfMonth.clone()

  while (day.isSameOrBefore(endOfMonth)) {
    days.push({
      Date: day.toDate(),
      WorkShiftType: null
    }) // Format theo DD-MM-YYYY
    day.add(1, 'day')
  }

  return days
}

const QuickShiftTypeTooltip = ({ User, onChange }) => {
  let [selected, setSelected] = useState([])
  let [visible, setVisible] = useState(false)
  const wrapperRef = useRef(null)
  const overlayClassName = 'quick-shift-tooltip-' + User?.id

  useEffect(() => {
    if (!visible) {
      setSelected([])
      return undefined
    }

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

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const { data, isLoading } = useQuery({
    queryKey: [overlayClassName, User?.ID, visible],
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('calamviecconfig')
      let { data: configs } = await SettingsAPI.getSalarySettings2({
        userStockID: User.UserStockID,
        mon: moment(User.Dates[0].Date).format('MM/YYYY'),
        UserID: User?.UserID
      })
      let result = []
      let rs = []
      let NGAY_NGHI_CO_DINH = ''

      if (data.data && data.data.length > 0) {
        if (data.data[0].Value) {
          let p = JSON.parse(data.data[0].Value)
          result = p.map(x => ({ ...x, value: x.ID, label: x.Name }))

          let index = result.findIndex(x =>
            x.Name.toLowerCase().includes('roster')
          )
          if (index > -1) {
            rs =
              result[index].Options && result[index].Options.length > 0
                ? result[index].Options.map(x => ({
                    ...x,
                    label: x.Title,
                    value: x.Title
                  }))
                : []
          }
        }
      }

      if (configs?.data?.lst && configs?.data?.lst.length > 0) {
        NGAY_NGHI_CO_DINH =
          configs?.data?.lst.find(
            x => x.UserID === User?.UserID && x.Name === 'NGAY_NGHI_CO_DINH'
          )?.ValueText || ''
      }

      return {
        WorksShift: rs || [],
        NGAY_NGHI_CO_DINH
      }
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
          <div className="font-number border-[#e5e5e5] border bg-white shadow-lg rounded-lg py-2 max-w-[250px] w-[250px] max-h-[200px] overflow-auto">
            {isLoading && <div className="px-4 py-2.5">Đang tải ...</div>}
            {!isLoading && (
              <>
                {data?.WorksShift && data?.WorksShift.length > 0 && (
                  <>
                    {data?.WorksShift.map((item, index) => (
                      <div
                        key={index}
                        className={clsx(
                          'group w-full font-medium text-sm flex items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-[#f2f2f7] transition cursor-pointer hover:text-primary',
                          selected.some(x => x.value === item.value) &&
                            'text-primary bg-[#f2f2f7]'
                        )}
                        onClick={() => {
                          let newSelected = selected.some(
                            x => x.value === item.value
                          )
                            ? selected.filter(x => x.value !== item.value)
                            : [...selected, item]
                          setSelected(newSelected)

                          onChange({
                            WorksShift: newSelected,
                            NGAY_NGHI_CO_DINH: data?.NGAY_NGHI_CO_DINH || ''
                          })
                        }}
                        style={{
                          color: item.Color || '#000'
                        }}
                      >
                        {item?.Title}
                        {selected.some(x => x.value === item.value) && (
                          <CheckIcon className="w-5 text-primary" />
                        )}
                      </div>
                    ))}
                  </>
                )}
                {(!data?.WorksShift || data?.WorksShift.length === 0) && (
                  <div className="px-4 py-2.5">Chưa có loại ca làm việc.</div>
                )}
              </>
            )}
          </div>
        }
      >
        <div
          onClick={() => setVisible(prev => !prev)}
          className="flex items-center gap-1.5 my-1 text-sm font-normal cursor-pointer font-number text-primary"
        >
          Chọn nhanh loại ca <ChevronDownIcon className="w-3.5" />
        </div>
      </Tooltip>
    </div>
  )
}

const EmployeeRow = memo(({ field, control, index, remove, setValue }) => {
  let { Stocks } = useAuth()
  const getStockByName = StocksID => {
    let index = Stocks && Stocks.findIndex(x => x.ID === StocksID)
    return index > -1 ? Stocks[index].Title : 'Cơ sở hệ thống'
  }
  return (
    <tr>
      <td className="sticky left-0 px-4 py-4 text-sm z-[999] font-medium bg-white max-w-[250px] min-w-[250px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
        <div>{field.UserName}</div>
        <QuickShiftTypeTooltip
          User={field}
          onChange={({ WorksShift, NGAY_NGHI_CO_DINH }) => {
            const daysOff = (NGAY_NGHI_CO_DINH || '')
              .split('.')
              .map(day => day.trim().toUpperCase())
            const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

            field.Dates.forEach((date, i) => {
              const isDayOff = daysOff.includes(
                weekdays[moment(date.Date).day()]
              )
              setValue(
                `Data.Users[${index}].Dates[${i}].WorkShiftType`,
                isDayOff ? '' : WorksShift,
                { shouldDirty: true, shouldValidate: true }
              )
            })
          }}
        />
        {!field.isDelete && field.StockID !== field.UserStockID && (
          <div className="mt-1 text-[13px] font-light text-danger flex gap-2 italic">
            Khác điểm : {getStockByName(field.UserStockID)}
          </div>
        )}

        {(field.isDelete ||
          field.isChangeStock ||
          field.StockID !== field.UserStockID) && (
          <>
            <div className="mt-1 text-[13px] font-light text-warning flex gap-2 italic">
              <ExclamationTriangleIcon className="w-5" />
              Đã xoá hoặc chuyển cơ sở !
            </div>

            <div
              className="text-danger text-[12px] mt-1 cursor-pointer"
              onClick={() => remove(index)}
            >
              [Loại bỏ]
            </div>
          </>
        )}
      </td>
      {field.Dates.map((date, i) => (
        <td
          className="px-4 py-4 text-sm text-gray-700 min-w-[300px] max-w-[300px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"
          key={i}
        >
          <Controller
            control={control}
            name={`Data.Users[${index}].Dates[${i}].WorkShiftType`}
            render={({ field: f }) => (
              <SelectUserShifts2
                isMulti
                isClearable
                value={f.value}
                onChange={val => f.onChange(val)}
                className="select-control"
                menuPosition="fixed"
                menuPortalTarget={document.body}
                placeholder="Chọn loại ca"
              />
            )}
          />
        </td>
      ))}
    </tr>
  )
})

function getWorkRanges(works) {
  const events = []

  works.forEach(w => {
    events.push({
      time: moment(w.TimeFrom, 'HH:mm'),
      delta: 1
    })

    events.push({
      time: moment(w.TimeTo, 'HH:mm'),
      delta: -1
    })
  })

  // sort theo time
  events.sort((a, b) => {
    if (!a.time.isSame(b.time)) {
      return a.time.diff(b.time)
    }
    return b.delta - a.delta // start trước end
  })

  let result = []
  let current = 0

  for (let i = 0; i < events.length - 1; i++) {
    current += events[i].delta

    const start = events[i].time
    const end = events[i + 1].time

    if (!start.isSame(end) && current > 0) {
      result.push({
        TimeFrom: start.format('HH:mm'),
        TimeTo: end.format('HH:mm'),
        MaxBook: current
      })
    }
  }

  return result
}

function ShiftWork(props) {
  const { CrStocks, auth } = useAuth()
  const { GlobalConfig } = useLayout()
  const containerRef = useRef(null)
  const isFirstLoadRef = useRef(true)

  const params = new URLSearchParams(window.top.location.search)
  const event = params.get('event')

  let [filters, setFilters] = useState({
    Mon: moment().toDate()
  })

  const hasRoster =
    auth?.Groups &&
    auth?.Groups.some(x => x.Title.toUpperCase().includes('ROSTER'))

  const { cong_ca } = useRoles(['cong_ca'])

  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      ID: 0,
      Data: {
        Users: Array(5)
          .fill()
          .map(x => ({
            Dates: getDaysOfMonthFromDate(filters.Mon),
            UserID: '',
            UserName: '',
            UserStockID: '',
            StockID: ''
          }))
      },
      Status: 1,
      Desc: '',
      Title: '',
      CreateDate: '', //2025-09-18
      Mon: '',
      StockID: CrStocks?.ID
    }
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'Data.Users'
  })

  useEffect(() => {
    containerRef.current?.scrollTo({
      top: 0,
      behavior: 'smooth' // mượt mà
    })
  }, [containerRef, filters.Mon, CrStocks])

  const { isLoading, refetch, data, isFetching } = useQuery({
    queryKey: ['ShiftWork', { Mon: filters.Mon, CrStocks, GlobalConfig }],
    queryFn: async () => {
      const data = await SettingsAPI.getRoster({
        pi: 1,
        ps: 500,
        filter: {
          Status: '',
          Mon: moment(filters.Mon).format('YYYY-MM'),
          StockID: CrStocks?.ID
        }
      })

      let Users = null
      if (!GlobalConfig?.Admin?.roster_nv_dv) {
        const { data: UsersRs } = await UsersAPI.listFull({
          StockID: CrStocks?.ID
        })
        Users = UsersRs
      } else {
        const { data: UsersRs } = await UsersAPI.listService({
          StockID: CrStocks?.ID
        })
        Users = UsersRs
      }

      return {
        data: data?.data?.items.length > 0 ? data?.data?.items[0] : null,
        Users: Users?.data
          ? Users?.data
              .map(x => ({
                ...x,
                source: {
                  FullName: x.source.FullName,
                  StockID: x.source.StockID,
                  ID: x.source.ID,
                  DeviceIDs: x.source.DeviceIDs
                }
              }))
              .filter(x => x.groupid === x.source.StockID)
          : [],
        Lists: Users?.data
          ? Users?.data.map(x => ({
              ...x,
              source: {
                FullName: x.source.FullName,
                StockID: x.source.StockID,
                ID: x.source.ID,
                DeviceIDs: x.source.DeviceIDs
              }
            }))
          : [],
        UsersStocks: Users?.data
          ? Users?.data
              .map(x => ({
                ...x,
                label: x.text,
                value: x.id,
                source: {
                  FullName: x.source.FullName,
                  StockID: x.source.StockID,
                  ID: x.source.ID,
                  DeviceIDs: x.source.DeviceIDs
                }
              }))
              .filter(x => x.groupid !== x.source.StockID)
          : []
      }
    },
    onSuccess: ({ data, Users, Lists }) => {
      if (data) {
        let newUser = [...(data?.Data?.Users || [])]
        for (let user of Users) {
          let index = newUser.findIndex(x => user.id === x.UserID)
          if (index > -1) {
            newUser[index].UserName = user.text
          } else {
            newUser.unshift({
              Dates: getDaysOfMonthFromDate(filters.Mon),
              UserID: user.id,
              UserName: user.text,
              UserStockID: user.source.StockID,
              StockID: user.groupid
            })
          }
        }

        newUser = newUser
          .map(x => {
            let newObj = {
              ...x,
              PositionIndex: x?.UserStockID === x?.StockID ? 0 : 1
            }

            let hasChangeStock = Users.findIndex(o => o.id === x.UserID)
            newObj.isChangeStock = hasChangeStock === -1 ? true : false

            let index = Lists.findIndex(o => o.id === x.UserID)

            if (index === -1) newObj['isDelete'] = true
            else {
              newObj['isDelete'] = false
            }
            return newObj
          })
          .sort((a, b) => a.PositionIndex - b.PositionIndex)

        const seen = new Set()

        newUser = newUser.filter(item => {
          if (seen.has(item.UserID)) return false
          seen.add(item.UserID)
          return true
        })

        reset({
          ...data,
          Data: {
            ...data.Data,
            Users: newUser
          }
        })

        if (
          data?.Status === 3 &&
          event === 'roster' &&
          data?.Mon === moment().format('YYYY-MM')
        ) {
          isFirstLoadRef.current = false
          window?.top?.RosterPreviewModal?.(
            moment(filters.Mon).format('MM-YYYY')
          )
        }
      } else {
        reset({
          ID: 0,
          Data: {
            Users:
              Users && Users.length > 0
                ? Users.map(x => ({
                    Dates: getDaysOfMonthFromDate(filters.Mon),
                    UserID: x.id,
                    UserName: x.text,
                    UserStockID: x.source.StockID,
                    StockID: x.groupid
                  }))
                : []
          },
          Status: 1,
          Desc: '',
          Title: '',
          CreateDate: new Date(), //2025-09-18
          Mon: moment(filters.Mon).format('YYYY-MM'),
          StockID: CrStocks?.ID
        })
      }
    },
    enabled: Boolean(CrStocks?.ID)
  })

  const addUpdateMutation = useMutation({
    mutationFn: async body => {
      let { data } = await SettingsAPI.addEditRoster(body)
      await refetch()
      return data
    }
  })

  const deleteMutation = useMutation({
    mutationFn: async body => {
      let { data } = await SettingsAPI.deleteRoster(body)
      await refetch()
      return data
    }
  })

  const updateOnlineMutation = useMutation({
    mutationFn: async body => {
      const { data } = await SettingsAPI.getRoster({
        pi: 1,
        ps: 500,
        filter: {
          Status: '',
          Mon: moment(filters.Mon).format('YYYY-MM'),
          StockID: CrStocks?.ID
        }
      })
      const { data: Configs } = await SettingsAPI.getMemberBookConfig({
        pi: 1,
        ps: 1000,
        From: moment(filters.Mon).startOf('month').format('YYYY-MM-DD'),
        StockID: CrStocks?.ID,
        To: moment(filters.Mon).endOf('month').format('YYYY-MM-DD')
      })

      const { data: UsersRs } = await UsersAPI.listService({
        StockID: CrStocks?.ID
      })
      const Items = data?.items
        ? data?.items
            ?.reduce((acc, item) => {
              item.Data?.Users?.filter(
                x => UsersRs?.data.findIndex(k => k.id === x.UserID) > -1
              ).forEach(user => {
                user.Dates.forEach(d => {
                  const found = acc.find(x => x.Date === d.Date)

                  const userData = {
                    ...user,
                    UserID: user.UserID,
                    UserName: user.UserName,
                    WorkShiftType: d.WorkShiftType
                  }

                  if (found) {
                    found.Users.push(userData)
                  } else {
                    acc.push({
                      Date: d.Date,
                      Users: [userData],
                      StockID: item.StockID
                    })
                  }
                })
              })

              return acc
            }, [])
            .map(day => ({
              ...day,
              Works: day?.Users?.flatMap(x => x?.WorkShiftType || []) || []
            }))
            .map(x => ({
              ...x,
              WorksMax: getWorkRanges(x?.Works || [])
            }))
        : []

      let rsPush = []
      let rsDeletes = Configs?.list ? Configs?.list.map(x => x.ID) : null

      for (let date of Items) {
        if (date?.WorksMax && date?.WorksMax.length > 0) {
          for (let work of date?.WorksMax) {
            rsPush.push({
              CreateDate: date.Date,
              ID: '',
              StockID: date.StockID,
              Config: {
                MaxBook: work.MaxBook,
                from: moment(
                  `${date.Date} ${work.TimeFrom}`,
                  'YYYY-MM-DD HH:mm'
                ).format('YYYY-MM-DD HH:mm'),
                to: moment(
                  `${date.Date} ${work.TimeTo}`,
                  'YYYY-MM-DD HH:mm'
                ).format('YYYY-MM-DD HH:mm')
              }
            })
          }
        }
      }

      if (rsDeletes && rsDeletes.length > 0) {
        await SettingsAPI.deleteMemberBookConfig({ delete: rsDeletes })
      }

      let rs = await SettingsAPI.addEditBookConfig({ arr: rsPush })

      return rs
    }
  })

  const cloneMutation = useMutation({
    mutationFn: async payload => {
      const currentMon = payload?.Mon
      const currentStock = CrStocks
      const currentConfig = GlobalConfig

      // 1. Gọi API lấy Roster
      const rosterRes = await SettingsAPI.getRoster({
        pi: 1,
        ps: 500,
        filter: {
          Status: '',
          Mon: moment(currentMon).format('YYYY-MM'),
          StockID: currentStock?.ID
        }
      })
      const rawData =
        rosterRes?.data?.items?.length > 0 ? rosterRes?.data?.items[0] : null

      // 2. Gọi API lấy danh sách Users
      let UsersRs = null
      if (!currentConfig?.Admin?.roster_nv_dv) {
        const res = await UsersAPI.listFull({ StockID: currentStock?.ID })
        UsersRs = res?.data
      } else {
        const res = await UsersAPI.listService({ StockID: currentStock?.ID })
        UsersRs = res?.data
      }

      // 3. Chuẩn hóa danh sách Users & Lists
      const rawUsers = UsersRs?.data ? UsersRs.data : []

      const Users = rawUsers
        .map(x => ({
          ...x,
          source: {
            FullName: x.source.FullName,
            StockID: x.source.StockID,
            ID: x.source.ID,
            DeviceIDs: x.source.DeviceIDs
          }
        }))
        .filter(x => x.groupid === x.source.StockID)

      const Lists = rawUsers.map(x => ({
        ...x,
        source: {
          FullName: x.source.FullName,
          StockID: x.source.StockID,
          ID: x.source.ID,
          DeviceIDs: x.source.DeviceIDs
        }
      }))

      // 4. Xử lý logic tạo ra object kết quả cho `reset`
      if (rawData) {
        let newUser = [...(rawData?.Data?.Users || [])]

        for (let user of Users) {
          let index = newUser.findIndex(x => user.id === x.UserID)
          if (index > -1) {
            newUser[index].UserName = user.text
          } else {
            newUser.unshift({
              Dates: getDaysOfMonthFromDate(currentMon),
              UserID: user.id,
              UserName: user.text,
              UserStockID: user.source.StockID,
              StockID: user.groupid
            })
          }
        }

        newUser = newUser
          .map(x => {
            let newObj = {
              ...x,
              PositionIndex: x?.UserStockID === x?.StockID ? 0 : 1
            }

            let hasChangeStock = Users.findIndex(o => o.id === x.UserID)
            newObj.isChangeStock = hasChangeStock === -1 ? true : false

            let index = Lists.findIndex(o => o.id === x.UserID)

            newObj['isDelete'] = index === -1
            return newObj
          })
          .sort((a, b) => a.PositionIndex - b.PositionIndex)

        const seen = new Set()
        newUser = newUser.filter(item => {
          if (seen.has(item.UserID)) return false
          seen.add(item.UserID)
          return true
        })

        // Trả về object reset hoàn chỉnh khi có dữ liệu Roster
        return {
          ...rawData,
          Data: {
            ...rawData.Data,
            Users: newUser
          }
        }
      } else {
        // Trả về object reset mặc định khi không có dữ liệu Roster
        return {
          ID: 0,
          Data: {
            Users:
              Users && Users.length > 0
                ? Users.map(x => ({
                    Dates: getDaysOfMonthFromDate(currentMon),
                    UserID: x.id,
                    UserName: x.text,
                    UserStockID: x.source.StockID,
                    StockID: x.groupid
                  }))
                : []
          },
          Status: 1,
          Desc: '',
          Title: '',
          CreateDate: new Date(),
          Mon: moment(currentMon).format('YYYY-MM'),
          StockID: currentStock?.ID
        }
      }
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      CreateDate: values?.CreateDate
        ? moment(values?.CreateDate).format('YYYY-MM-DD HH:mm')
        : moment().format('YYYY-MM-DD HH:mm'),
      Data: {
        ...values.Data,

        Users: values.Data?.Users?.map(x => ({
          ...x,
          Dates: x.Dates.map((o, k) => ({
            ...o,
            Date: moment(values.Mon, 'YYYY-MM')
              .startOf('month')
              .add(k, 'day')
              .format('YYYY-MM-DD')
            //Date: moment(o.Date).format('YYYY-MM-DD')
          }))
        }))
      }
    }

    addUpdateMutation.mutate(
      {
        edit: [newValues]
      },
      {
        onSuccess: data => {
          if (data && data.lst && data.lst.length > 0) {
            window?.top?.toastr?.success('', 'Lưu thay đổi thành công.', {
              timeOut: 800
            })
          } else {
            window?.top?.toastr?.error(
              '',
              data?.error || 'Lỗi chưa được xác định.',
              {
                timeOut: 800
              }
            )
          }
        }
      }
    )
  }

  const onDelete = () => {
    let { ID } = watch()
    let dataPost = {
      delete: [ID]
    }

    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: 'Bạn chắc chắn muốn xoá',
      html: `Bạn muốn xóa toàn bộ cài đặt lịch làm việc ${moment(
        filters.Mon
      ).format('MM-YYYY')} ? Hành động này không thể được hoàn tác.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Đóng',
      reverseButtons: false,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await deleteMutation.mutateAsync(dataPost)
        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      window?.top?.toastr?.success('', 'Xoá thành công.', {
        timeOut: 800
      })
    })
  }

  const onUpdateOnline = async () => {
    Swal.fire({
      customClass: {
        confirmButton: 'bg-success'
      },
      title: 'Xác nhận đồng bộ ?',
      html: `Bạn chắc chắn muốn đồng bộ kiểm soát đặt lịch ?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await updateOnlineMutation.mutateAsync({})
        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        window?.top?.toastr?.success('', 'Đồng bộ thành công.', {
          timeOut: 800
        })
      }
    })
  }

  const onCloneShiftWork = e => {
    Swal.fire({
      customClass: {
        confirmButton: 'bg-success'
      },
      title: 'Xác nhận sao chép ?',
      html: `Bạn chắc chắn muốn sao chép dữ liệu cài đặt có sẳn tại tháng ${moment(
        e
      ).format('MM-YYYY')}? Dữ liệu chỉ sao chép và chưa được lưu.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await cloneMutation.mutateAsync({
          Mon: e
        })
        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        reset({
          ...result?.value,
          ID: data?.data?.ID || 0,
          StockID: CrStocks?.ID,
          CreateDate: null,
          Status: 1,
          Mon: filters.Mon ? moment(filters.Mon).format('YYYY-MM') : '',
          Data: {
            ...result?.value?.Data,
            Users: result?.value?.Data?.Users?.map(x => ({
              ...x,
              Dates: getDaysOfMonthFromDate(filters.Mon).map((day, index) => ({
                ...x.Dates?.[index],
                Date: day.Date,
                WorkShiftType: x.Dates?.[index]?.WorkShiftType ?? null
              }))
            }))
          }
        })
        window?.top?.toastr?.success('', 'Sao chép thành công.', {
          timeOut: 800
        })
      }
    })
  }

  return (
    <div className="relative h-full bg-white dark:bg-dark-app">
      <LoadingComponentFull
        bgClassName="bg-white/40 z-[10000]"
        loading={isLoading || isFetching}
      />
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col h-full gap-5 px-5 pt-5 pb-5 mx-auto"
        autoComplete="off"
      >
        <div className="flex justify-between">
          <div className="relative">
            <InputDatePicker
              placeholderText="Chọn tháng"
              autoComplete="off"
              onChange={e => {
                window?.top?.setModalTitle &&
                  window?.top?.setModalTitle(
                    `Cài đặt lịch làm việc tháng ${moment(e).format('MM/YYYY')}`
                  )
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
            <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-600 pointer-events-none">
              <CalendarDaysIcon className="w-6" />
            </div>
          </div>
          <InputDatePickerInline
            className="relative flex items-center h-12 px-4 transition bg-gray-100 rounded hover:bg-gray-200"
            iconClassName="w-5 transition ml-2"
            // value={field.value}
            // selected={field.value}
            showMonthYearPicker
            showFourColumnMonthYearPicker
            dateFormat="MM/yyyy"
            locale="vi"
            placeholderText="Sao chép từ tháng khác"
            onChange={(e, close) => {
              onCloneShiftWork(e)
              close()
            }}
            placement="bottom-start"
            filterDate={date =>
              !moment(date).isSame(moment(filters.Mon), 'month')
            }
          />
        </div>
        <div
          className="overflow-x-auto border border-[#eee] relative grow"
          ref={containerRef}
        >
          <table className="min-w-full border-separate border-spacing-0">
            <thead
              className="sticky top-0 bg-[#f8f8f8] z-[1000] border-b border-b-[#eee]"
              style={{
                boxShadow: '0 10px 30px 0 rgba(82, 63, 105, .08)'
              }}
            >
              {fields && fields.length > 0 && (
                <>
                  {fields.slice(0, 1).map((user, index) => (
                    <tr key={index}>
                      <th className="sticky left-0 px-4 py-3 text-sm font-semibold text-left z-[1000] max-w-[250px] min-w-[250px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 bg-[#f8f8f8] h-[50px] uppercase">
                        <div className="flex items-center justify-between">
                          <div>Họ tên nhân viên</div>
                          <PickerAddStaff
                            options={data?.UsersStocks || []}
                            onChange={val => {
                              if (val && val.length > 0) {
                                for (let user of val) {
                                  append({
                                    Dates: getDaysOfMonthFromDate(filters.Mon),
                                    UserID: user.id,
                                    UserName: user.text,
                                    UserStockID: user.source.StockID,
                                    StockID: user.groupid
                                  })
                                }
                              }
                            }}
                          >
                            {({ open }) => (
                              <div
                                className="cursor-pointer text-primary"
                                onClick={open}
                              >
                                <PlusIcon className="w-5" />
                              </div>
                            )}
                          </PickerAddStaff>
                        </div>
                      </th>
                      {user.Dates.map((date, i) => (
                        <th
                          className="capitalize px-4 py-3 font-semibold text-left min-w-[300px] max-w-[300px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 h-[50px] font-number text-sm"
                          key={i}
                        >
                          {moment(date.Date).format('dddd, DD-MM-YYYY')}
                        </th>
                      ))}
                    </tr>
                  ))}
                </>
              )}
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {fields && fields.length > 0 && (
                <>
                  {fields.map((user, index) => (
                    <EmployeeRow
                      key={user.id}
                      field={user}
                      index={index}
                      control={control}
                      remove={remove}
                      setValue={setValue}
                    />
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-end justify-between">
          <div className="flex gap-2.5">
            {data?.data?.ID && (
              <>
                <Button
                  disabled={isLoading}
                  loading={isLoading}
                  type="button"
                  className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-primary hover:bg-primary focus:outline-none focus:shadow-none disabled:opacity-70"
                  onClick={() => {
                    window?.top?.RosterPreviewModal?.(
                      moment(filters.Mon).format('MM-YYYY')
                    )
                  }}
                >
                  Lịch dự kiến & chấm công thực tế
                </Button>
                {data?.data?.Status && Number(data?.data?.Status) === 3 && (
                  <Button
                    disabled={updateOnlineMutation.isLoading}
                    loading={updateOnlineMutation.isLoading}
                    type="button"
                    className="relative flex items-center h-12 px-4 text-white transition bg-gray-700 rounded shadow-lg hover:bg-gray-800 focus:outline-none focus:shadow-none disabled:opacity-70"
                    onClick={onUpdateOnline}
                  >
                    Đồng bộ đặt lịch online
                  </Button>
                )}
              </>
            )}
          </div>
          <div className="flex gap-2.5">
            <Controller
              name="Status"
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <Select
                  isDisabled={
                    !cong_ca?.hasRight &&
                    !hasRoster &&
                    Number(data?.data?.Status || 1) !== 1
                  }
                  isClearable={false}
                  className="select-control min-w-[220px]"
                  onChange={val => field.onChange(val?.value)}
                  value={
                    field.value
                      ? Options.find(
                          x => Number(field.value) === Number(x.value)
                        )
                      : null
                  }
                  classNamePrefix="select"
                  options={
                    cong_ca?.hasRight || hasRoster
                      ? Options || []
                      : (Options || []).filter(x => Number(x.value) !== 3)
                  }
                  placeholder="Chọn trạng thái"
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
            {(cong_ca?.hasRight || hasRoster
              ? cong_ca?.hasRight || hasRoster
              : Number(data?.data?.Status || 1) === 1) && (
              <>
                <Button
                  disabled={addUpdateMutation.isLoading || isLoading}
                  loading={addUpdateMutation.isLoading || isLoading}
                  type="submit"
                  className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
                >
                  Lưu thay đổi
                </Button>
                {data?.data?.ID ? (
                  <Button
                    onClick={onDelete}
                    disabled={deleteMutation.isLoading || isLoading}
                    loading={deleteMutation.isLoading || isLoading}
                    type="button"
                    className="relative flex items-center w-12 h-12 text-white transition rounded shadow-lg bg-danger hover:bg-dangerhv focus:outline-none focus:shadow-none disabled:opacity-70"
                  >
                    <TrashIcon className="w-6" />
                  </Button>
                ) : (
                  <></>
                )}
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}

export default ShiftWork
