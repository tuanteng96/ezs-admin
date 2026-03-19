import React, { useState, useEffect } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { SelectStocks } from 'src/_ezs/partials/select'
import { useAuth } from 'src/_ezs/core/Auth'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import moment from 'moment'
import { registerLocale } from 'react-datepicker'
import { vi } from 'date-fns/locale'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import WorksheetAPI from 'src/_ezs/api/workshee.api'
import UsersAPI from 'src/_ezs/api/users.api'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { toast } from 'react-toastify'
import ExcelHepers from 'src/_ezs/utils/ExcelHepers'

registerLocale('vi', vi)

function PickerExportExcel({ children, Mon }) {
  const { CrStocks, Stocks, StockRights } = useAuth()

  const { GlobalConfig } = useLayout()

  const { adminTools_byStock } = useRoles(['adminTools_byStock'])

  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      StockID: [CrStocks],
      Mon: moment(Mon, 'MM-YYYY').toDate()
    }
  })

  useEffect(() => {
    if (visible) {
      reset({
        StockID: [CrStocks],
        Mon: moment(Mon, 'MM-YYYY').toDate()
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const onHide = () => {
    setVisible(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  let getStocksByID = ID => (Stocks || []).find(x => x.ID === ID) || {}

  const SumTotalWorkTrackHours = WorkTrack => {
    if (!WorkTrack || WorkTrack.length === 0) return 0
    let totalMinutes = WorkTrack.reduce((acc, item) => {
      const checkIn = moment(item.CheckIn)
      const checkOut = moment(item.CheckOut)

      const diffMinutes = checkOut.diff(checkIn, 'minutes')
      return acc + diffMinutes
    }, 0)

    const hours = Math.floor(totalMinutes / 60)
    //const minutes = totalMinutes % 60

    return hours
  }

  const normalizeColor = color => {
    if (!color) return ''
    const value = String(color).trim()
    if (!value) return ''
    return value.startsWith('#') ? value : `#${value}`
  }

  const getWorkShiftColors = workShiftType => {
    if (!Array.isArray(workShiftType)) return []
    const colors = workShiftType
      .map(item => normalizeColor(item?.Color))
      .filter(Boolean)

    return [...new Set(colors)]
  }

  const hasDoOrAllShift = workShiftType => {
    return (
      Array.isArray(workShiftType) &&
      workShiftType.some(x => x?.Symbol === 'DO' || x?.Symbol === 'ALL')
    )
  }

  const getShiftCellLinearGradient = colors => {
    if (!Array.isArray(colors) || colors.length <= 1) return null
    const count = Math.min(colors.length, 3)
    const widthPercent = 100 / count
    const stops = colors
      .slice(0, count)
      .map((color, idx) => {
        const start = idx * widthPercent
        const end = (idx + 1) * widthPercent
        return `${color} ${start.toFixed(6)}% ${end.toFixed(6)}%`
      })
      .join(', ')

    return `linear-gradient(to right, ${stops})`
  }

  const onSubmit = async ({ StockID, Mon }) => {
    setLoading(true)
    let StocksRoles = Array.isArray(StockID) ? StockID : []
    if (!StockID || StockID.length === 0) {
      StocksRoles = StockRights
    }
    let toastId = null

    let data = []

    try {
      for (let i = 0; i < StocksRoles.length; i++) {
        let CrStockID = StocksRoles[i]
        const msg = `Tải dữ liệu ${CrStockID?.Title} (${i + 1}/${
          StocksRoles.length
        })`
        if (toastId) {
          toast.update(toastId, {
            render: msg,
            isLoading: true
          })
        } else {
          toastId = toast.loading(msg, {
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
        }

        const { data: Rosters } = await SettingsAPI.getRoster({
          pi: 1,
          filter: {
            Status: '',
            Mon: moment(Mon).format('YYYY-MM'),
            StockID: CrStockID?.ID
          }
        })
        let UsersRs = null
        if (!GlobalConfig?.Admin?.roster_nv_dv) {
          const { data: Users } = await UsersAPI.listFull({
            StockID: CrStockID?.ID
          })
          UsersRs = Users
        } else {
          const { data: Users } = await UsersAPI.listService({
            StockID: CrStockID?.ID
          })
          UsersRs = Users
        }

        let rs = []

        if (Rosters?.items && Rosters?.items.length > 0) {
          let data = Rosters?.items[0]
          let Users = UsersRs?.data || []

          let newUser = [...(data?.Data?.Users || [])]
          for (let user of Users) {
            let index = newUser.findIndex(x => user.id === x.UserID)
            if (index > -1) {
              newUser[index].UserName = user.text
            }
          }

          newUser = newUser
            .map(x => {
              let newObj = {
                ...x,
                PositionIndex: x?.UserStockID === x?.StockID ? 0 : 1
              }
              let index = Users.findIndex(o => o.id === x.UserID)

              if (index === -1) newObj['isDelete'] = true
              else {
                newObj['isDelete'] = false
              }
              return newObj
            })
            .sort((a, b) => a.PositionIndex - b.PositionIndex)
            .filter(
              x =>
                x.Dates &&
                x.Dates.some(o => o.WorkShiftType && o.WorkShiftType.length > 0)
            )

          rs = newUser
        }

        if (rs && rs.length > 0) {
          let { data: Worksheet } = await WorksheetAPI.getAllWorkSheet({
            From: moment(Mon).startOf('month').format('DD/MM/YYYY'),
            To: moment(Mon).endOf('month').format('DD/MM/YYYY'),
            key: '',
            UserIDs: rs.map(x => x.UserID).join(',')
          })

          if (Worksheet.list && Worksheet.list.length > 0) {
            for (let m of Worksheet.list) {
              let index = rs.findIndex(x => x.UserID === m.UserID)
              if (index > -1 && m.Dates && m.Dates.length > 0) {
                rs[index].Dates = rs[index].Dates.map(date => {
                  let newObj = { ...date }
                  let indexDate = m.Dates.findIndex(
                    x =>
                      moment(x.Date).format('DD-MM-YYYY') ===
                      moment(date.Date).format('DD-MM-YYYY')
                  )
                  if (indexDate > -1 && m.Dates[indexDate].WorkTrack) {
                    if (
                      m.Dates[indexDate]?.WorkTrack?.StockID === CrStockID?.ID
                    ) {
                      if (newObj.WorkTrack) {
                        newObj.WorkTrack = [
                          ...newObj.WorkTrack,
                          m.Dates[indexDate].WorkTrack
                        ]
                      } else {
                        newObj.WorkTrack = [m.Dates[indexDate].WorkTrack]
                      }
                    }
                  }
                  return newObj
                })
              }
            }
          }
        }

        data = [...data, ...rs]
      }

      toast.update(toastId, {
        render: `Đang nhập dữ liệu Excel ...`,
        isLoading: true
      })

      let Dates =
        data && data.length > 0
          ? data[0].Dates.map(x =>
              moment(x.Date, 'YYYY-MM-DD').format('ddd[,] DD/MM')
            )
          : []
      const WeekendDateIndexes =
        data && data.length > 0 && data[0].Dates
          ? data[0].Dates.map((x, idx) =>
              moment(x.Date).day() === 0 || moment(x.Date).day() === 6
                ? idx + 5
                : -1
            ).filter(idx => idx > -1)
          : []

      ExcelHepers.dataToExcel(
        'ca-roster-' + moment(Mon).format('MM/YYYY'),
        (sheet, workbook) => {
          workbook.suspendPaint()
          workbook.suspendEvent()
          let Head = [
            'CƠ SỞ',
            'ID NHÂN VIÊN',
            'TÊN NHÂN VIÊN',
            'CƠ SỞ NHÂN VIÊN',
            'LOẠI',
            ...Dates,
            'TỔNG CỘNG'
          ]
          const totalColumnIndex = Head.length - 1

          let Response = [Head]
          const redCellPositions = []
          const shiftColorCellPositions = []
          let currentRow = 3

          for (let item of data) {
            let StockRoster = getStocksByID(item.StockID)
            let StockUserRoster = getStocksByID(item.UserStockID)
            const itemDates = item?.Dates || []

            for (let i of [1, 2, 3]) {
              let newArray = [
                StockRoster.Title,
                item.UserID,
                item.UserName,
                StockUserRoster.Title,
                `Loại ${i}`
              ]

              for (
                let dateIndex = 0;
                dateIndex < itemDates.length;
                dateIndex++
              ) {
                let d = itemDates[dateIndex]
                const shiftColors = getWorkShiftColors(d?.WorkShiftType)
                const isDoOrAll = hasDoOrAllShift(d?.WorkShiftType)

                if (d?.WorkShiftType && isDoOrAll) {
                  redCellPositions.push([currentRow, 5 + dateIndex])
                } else if (shiftColors.length > 0) {
                  shiftColorCellPositions.push([
                    currentRow,
                    5 + dateIndex,
                    shiftColors
                  ])
                }

                if (i === 1) {
                  newArray.push(
                    d?.WorkShiftType && d?.WorkShiftType.length > 0
                      ? d?.WorkShiftType?.filter(x => x?.Symbol)
                          .map(x => x.Symbol)
                          .join(', ')
                      : ''
                  )
                }
                if (i === 2) {
                  newArray.push(
                    d?.WorkShiftType && d?.WorkShiftType.length > 0
                      ? d?.WorkShiftType?.map(x =>
                          Number(x?.Hours || 0)
                        ).reduce((acc, curr) => acc + curr, 0)
                      : ''
                  )
                }
                if (i === 3) {
                  newArray.push(SumTotalWorkTrackHours(d?.WorkTrack || []))
                }
              }

              if (i === 3) {
                let SumTotal = itemDates
                  .map(date =>
                    date?.WorkShiftType && date?.WorkShiftType.length > 0
                      ? date?.WorkShiftType?.map(x =>
                          Number(x?.Hours || 0)
                        ).reduce((acc, curr) => acc + curr, 0)
                      : 0
                  )
                  .reduce((acc, curr) => acc + curr, 0)
                newArray.push(SumTotal)
              } else {
                newArray.push('')
              }

              Response.push(newArray)
              currentRow++
            }
          }

          let TotalRow = Response.length
          let TotalColumn = Head.length

          sheet.setArray(2, 0, Response)
          const activeSheet = workbook.getActiveSheet()

          redCellPositions.forEach(([r, c]) => {
            activeSheet.getCell(r, c).backColor('#ff0000')
          })

          shiftColorCellPositions.forEach(([r, c, colors]) => {
            const uniqueColors = [...new Set(colors.filter(Boolean))]
            if (uniqueColors.length === 1) {
              activeSheet.getCell(r, c).backColor(uniqueColors[0])
              return
            }

            const cell = activeSheet.getCell(r, c)
            const styleFn = cell?.style
            const gradient = getShiftCellLinearGradient(uniqueColors)

            if (typeof styleFn === 'function' && gradient) {
              try {
                styleFn.call(cell, {
                  background: gradient,
                  backColor: uniqueColors[0]
                })
                return
              } catch (error) {
                // Fallback for environments that do not support background gradient for cell style.
                console.warn(
                  '[PickerExportExcel] Không thể tô nền gradient, dùng fallback màu đầu tiên.',
                  error
                )
              }
            }

            if (uniqueColors.length > 0) {
              cell.backColor(uniqueColors[0])
            }
          })

          //title
          activeSheet
            .getCell(0, 0)
            .value(`CA ROSTER ${moment(Mon).format('MM/YYYY')}`)
          activeSheet.getCell(0, 0).font('18pt Arial')

          activeSheet.getRange(2, 0, 1, TotalColumn).font('12pt Arial')
          activeSheet.getRange(2, 0, 1, TotalColumn).backColor('#E7E9EB')
          WeekendDateIndexes.forEach(colIndex => {
            activeSheet.getCell(2, colIndex).backColor('#a0ffaf')
          })
          activeSheet.getCell(2, totalColumnIndex).backColor('#a0ffaf')
          if (TotalRow > 1) {
            activeSheet
              .getRange(2, totalColumnIndex, TotalRow, 1)
              .backColor('#a0ffaf')
          }
          //border
          var border = new window.GC.Spread.Sheets.LineBorder()
          border.color = '#000'
          border.style = window.GC.Spread.Sheets.LineStyle.thin
          activeSheet.getRange(2, 0, TotalRow, TotalColumn).borderLeft(border)
          activeSheet.getRange(2, 0, TotalRow, TotalColumn).borderRight(border)
          activeSheet.getRange(2, 0, TotalRow, TotalColumn).borderBottom(border)
          activeSheet.getRange(2, 0, TotalRow, TotalColumn).borderTop(border)
          //filter
          var cellrange = new window.GC.Spread.Sheets.Range(
            3,
            0,
            1,
            TotalColumn
          )
          var hideRowFilter = new window.GC.Spread.Sheets.Filter.HideRowFilter(
            cellrange
          )
          activeSheet.rowFilter(hideRowFilter)

          //format number
          workbook
            .getActiveSheet()
            .getCell(2, 0)
            .hAlign(window.GC.Spread.Sheets.HorizontalAlign.center)

          // Align content for columns > 4 (except header)
          if (TotalRow > 1 && TotalColumn > 4) {
            workbook
              .getActiveSheet()
              .getRange(3, 4, TotalRow - 1, TotalColumn - 4)
              .hAlign(window.GC.Spread.Sheets.HorizontalAlign.right)
          }

          //auto fit width and height
          workbook.getActiveSheet().autoFitRow(TotalRow + 2)
          workbook.getActiveSheet().autoFitRow(0)

          workbook
            .getActiveSheet()
            .setColumnWidth(
              0,
              400.0,
              window.GC.Spread.Sheets.SheetArea.viewport
            )

          for (let i = 1; i < TotalColumn; i++) {
            workbook.getActiveSheet().autoFitColumn(i)
          }

          //   for (let i = 0; i <= TotalRow; i++) {
          //     workbook.getActiveSheet().setFormatter(i + 3, 4, '#,#')
          //   }

          //Finish
          workbook.resumePaint()
          workbook.resumeEvent()
        },
        {
          rowCount: 5000,
          columnCount: 50
        }
      )
    } catch (error) {
      if (toastId) {
        toast.update(toastId, {
          render: 'Đã có lỗi khi xuất dữ liệu.',
          isLoading: false,
          type: 'error',
          autoClose: 2500
        })
        toastId = null
      }
      setLoading(false)
      return
    } finally {
      if (toastId) {
        toast.dismiss(toastId)
        toastId = null
      }
      setLoading(false)
    }
  }

  const handleSubmitWithoutPropagation = e => {
    e.preventDefault()
    e.stopPropagation()
    handleSubmit(onSubmit)(e)
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      <AnimatePresence>
        {visible && (
          <FloatingPortal root={document.body}>
            <form
              onSubmit={handleSubmitWithoutPropagation}
              className="fixed inset-0 flex items-center justify-center z-[1003]"
              autoComplete="off"
              onKeyDown={e => {
                if (e.key === 'Enter') e.preventDefault()
              }}
            >
              <m.div
                className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
                transition={{ duration: 0.18, ease: 'easeInOut' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onHide}
              ></m.div>
              <m.div
                className="absolute flex flex-col justify-center max-h-full py-8 px-4 sm:px-0 w-[450px]"
                transition={{ duration: 0.22, ease: 'easeInOut' }}
                initial={{ opacity: 0, y: '16px' }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: '16px' }}
              >
                <div className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                  <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                    <div className="text-2xl font-bold">Tải xuống Excel</div>
                    <div
                      className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-8" />
                    </div>
                  </div>
                  <div className="p-5 overflow-auto grow">
                    <div className="mb-4 last:mb-0">
                      <div className="mb-1 text-[14px]">Cơ sở</div>
                      <div>
                        <Controller
                          name={`StockID`}
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <SelectStocks
                              StockRoles={StockRights}
                              isMulti
                              value={field.value}
                              onChange={val => field.onChange(val)}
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
                    </div>
                    <div className="mb-4 last:mb-0">
                      <div className="mb-1 text-[14px]">Tháng</div>
                      <div>
                        <Controller
                          name="Mon"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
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
                    </div>
                  </div>
                  <div className="flex justify-between p-5 border-t border-separator dark:border-dark-separator">
                    <div className="flex justify-end w-full">
                      <Button
                        onClick={onHide}
                        type="button"
                        className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                      >
                        Đóng
                      </Button>
                      <Button
                        loading={loading}
                        disabled={loading}
                        type="submit"
                        className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        Thực hiện
                      </Button>
                    </div>
                  </div>
                </div>
              </m.div>
            </form>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerExportExcel
