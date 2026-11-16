import { ChevronDownIcon } from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import moment from 'moment'
import Tooltip from 'rc-tooltip'
import React, { useState } from 'react'
import UsersAPI from 'src/_ezs/api/users.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { SelectStocks } from 'src/_ezs/partials/select'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { formatString } from 'src/_ezs/utils/formatString'
import { PickerHoldList, PickerHoldSalary } from './components'
import { PickerProvider } from 'src/_ezs/partials/picker'
import Swal from 'sweetalert2'
import { toast } from 'react-toastify'
import { useRoles } from 'src/_ezs/hooks/useRoles'

function SalaryHold(props) {
  const { CrStocks } = useAuth()

  const { csluong_bangluong } = useRoles(['csluong_bangluong'])

  let [filters, setFilters] = useState({
    StockID: CrStocks?.ID
  })

  let { isLoading, data, refetch } = useQuery({
    queryKey: ['SalaryHold', filters],
    queryFn: async () => {
      let { data } = await UsersAPI.keepSalary({ StockID: filters.StockID })
      return data && data.length > 0 ? data[0] : null
    },
    keepPreviousData: true
  })

  const getDateExpected = data => {
    if (
      data.TG_Giu &&
      data.TG_Giu > 0 &&
      data.Da_giu &&
      data.Da_giu.length > 0
    ) {
      const { TG_Giu, Da_giu } = data
      // Thời gian giữ : TG_Giu
      // Đã giữ : Da_giu.length
      return moment(Da_giu[Da_giu.length - 1].Rel, 'MM/YYYY')
        .add(TG_Giu - Da_giu.length, 'month')
        .format('MM-YYYY')
    }
    return 'Không'
  }

  const paySalaryMutation = useMutation({
    mutationFn: body => UsersAPI.payKeepSalary(body)
  })

  const onPayHeldSalary = item => {
    const handleSubmit = async method => {
      let dataPost = {
        UserID: item.User.ID,
        Value: formatArray.sumTotalKey(item.Da_giu, 'Value'),
        StockID: filters.StockID,
        MethodID: method,
        Desc: 'Trả giữ lương'
      }
      let data = await paySalaryMutation.mutateAsync(dataPost)
      await refetch()
      return { method, data: data }
    }

    Swal.fire({
      customClass: {
        confirmButton: '!bg-primary',
        denyButton: '!bg-primary'
      },
      title: 'Trả giữ lương',
      html: `Bạn có muốn thực hiện chi trả khoản lương đang giữ của nhân viên <span class="font-semibold">${
        item?.User?.FullName
      }</span> với số tiền <span class="font-semibold font-number">${formatString.formatVND(
        formatArray.sumTotalKey(item.Da_giu, 'Value')
      )}</span> không? Vui lòng chọn phương thức thanh toán bên dưới.`,
      icon: 'warning',
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: 'Tiền mặt',
      denyButtonText: 'Chuyển khoản',
      cancelButtonText: 'Đóng',
      //reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => handleSubmit('1'),
      preDeny: async () => handleSubmit('2'),
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed || result.isDenied) {
        if (!result?.value?.data?.error) {
          toast.success(
            `Trả giữ lương thành công (${
              result?.value?.method === '1' ? 'Tiền mặt' : 'Chuyển khoản'
            }).`
          )
        } else {
          toast.error('Xảy ra lỗi không xác định.')
        }
      }
    })
  }

  let HeldTotal = data?.Users
    ? formatArray.sumTotalKey(
        data?.Users.map(o => ({
          da_giu_total: formatArray.sumTotalKey(o.Da_giu, 'Value')
        })),
        'da_giu_total'
      )
    : 0
  let PaidTotal = data?.Users
    ? formatArray.sumTotalKey(
        data?.Users.map(o => ({
          da_tra_total: formatArray.sumTotalKey(o.Da_tra, 'Value')
        })),
        'da_tra_total'
      )
    : 0

  return (
    <div className="mb-5 bg-white border rounded-lg border-separator last:mb-0">
      <div className="flex items-center justify-between px-5 py-4 border-b border-separator">
        <div>
          <div className="text-xl font-bold">Danh sách nhân viên</div>
          <div className="flex gap-1 font-number">
            <div>Đã giữ ({formatString.formatVND(HeldTotal)})</div>
            <div className="px-1.5">/</div>
            <div>Đã trả ({formatString.formatVND(PaidTotal)})</div>
            <div className="px-1.5">/</div>
            <div>Còn lại ({formatString.formatVND(HeldTotal - PaidTotal)})</div>
          </div>
        </div>
        <div className="flex gap-3">
          <SelectStocks
            StockRoles={csluong_bangluong.StockRolesAll}
            value={filters.StockID}
            onChange={val => {
              setFilters(prevState => ({
                ...prevState,
                StockID: val?.value
              }))
            }}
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
        </div>
      </div>
      <div className="px-5 py-5">
        <div className="w-full">
          <div className="overflow-x-auto border border-[#eee] relative h-full rounded-lg">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-[#f8f8f8] z-[10] border-b border-b-[#eee]">
                <tr>
                  <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px] bg-[#f8f8f8] sticky left-0">
                    Tên nhân viên
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                    Giữ lương
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                    Thời gian giữ
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                    Đã giữ được
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                    Tổng tiền giữ
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                    Dự kiến trả
                  </th>
                  <th className="py-3.5 px-4 font-semibold min-w-[145px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px] text-center sticky right-0 bg-[#f8f8f8] border-l border-l-[#eee]">
                    #
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"
                    >
                      <div className="flex items-center gap-3">
                        <div role="status">
                          <svg
                            aria-hidden="true"
                            className="text-gray-300 w-7 animate-spin fill-primary"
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

                        <div>Đang tải dữ liệu ...</div>
                      </div>
                    </td>
                  </tr>
                )}
                {!isLoading && (
                  <>
                    {data?.Users && data?.Users.length > 0 && (
                      <>
                        {data?.Users &&
                          data?.Users.map((item, index) => (
                            <tr key={index}>
                              <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-medium sticky left-0">
                                {item?.User?.FullName}
                              </td>
                              <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 text-gray-800">
                                {!item.Giu_luong
                                  ? 'Không cài đặt'
                                  : item.Giu_luong > 100
                                  ? formatString.formatVND(item.Giu_luong)
                                  : `${item.Giu_luong}%`}
                              </td>
                              <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 text-gray-800">
                                {item.Da_tra &&
                                item.Da_tra.length > 0 &&
                                formatArray.sumTotalKey(
                                  item.Da_giu,
                                  'Value'
                                ) ===
                                  formatArray.sumTotalKey(item.Da_tra, 'Value')
                                  ? 'Đã trả'
                                  : item.TG_Giu === null
                                  ? 'Không cài đặt'
                                  : `${item.TG_Giu} tháng`}
                              </td>
                              <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 text-gray-800">
                                {item.Da_tra &&
                                item.Da_tra.length > 0 &&
                                formatArray.sumTotalKey(
                                  item.Da_giu,
                                  'Value'
                                ) ===
                                  formatArray.sumTotalKey(item.Da_tra, 'Value')
                                  ? 'Đã trả'
                                  : item.Da_giu
                                  ? `${item.Da_giu.length} tháng`
                                  : 'Không cài đặt'}
                              </td>
                              <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 text-gray-800">
                                {item.Da_tra &&
                                item.Da_tra.length > 0 &&
                                formatArray.sumTotalKey(
                                  item.Da_giu,
                                  'Value'
                                ) ===
                                  formatArray.sumTotalKey(item.Da_tra, 'Value')
                                  ? 'Đã trả'
                                  : item.Da_giu
                                  ? formatString.formatVND(
                                      formatArray.sumTotalKey(
                                        item.Da_giu,
                                        'Value'
                                      )
                                    )
                                  : 'Không cài đặt'}
                              </td>
                              <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 text-gray-800">
                                {item.Da_tra &&
                                item.Da_tra.length > 0 &&
                                formatArray.sumTotalKey(
                                  item.Da_giu,
                                  'Value'
                                ) ===
                                  formatArray.sumTotalKey(item.Da_tra, 'Value')
                                  ? 'Đã trả'
                                  : item.Da_giu
                                  ? getDateExpected(item)
                                  : 'Không cài đặt'}
                              </td>

                              <td className="py-3.5 px-4 bg-white min-w-[145px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 text-gray-800 sticky right-0 border-l border-l-[#eee]">
                                <div className="flex justify-center">
                                  <PickerProvider keys={['hold', 'HoldSalary']}>
                                    {pickers => (
                                      <>
                                        <PickerHoldList
                                          rowData={item}
                                          Items={item?.Da_giu || []}
                                        >
                                          {({ open }) => {
                                            pickers.bind('hold', open)
                                            return null
                                          }}
                                        </PickerHoldList>
                                        <PickerHoldSalary
                                          User={item}
                                          StockID={filters.StockID}
                                        >
                                          {({ open }) => {
                                            pickers.bind('HoldSalary', open)
                                            return null
                                          }}
                                        </PickerHoldSalary>
                                        <Tooltip
                                          //visible={true}
                                          showArrow={false}
                                          overlayClassName=""
                                          placement="topRight"
                                          trigger={['click']}
                                          overlay={
                                            <div className="border-[#e5e5e5] border bg-white shadow-lg rounded-lg py-2.5">
                                              {item.Da_giu &&
                                                item.Da_giu.length > 0 && (
                                                  <div
                                                    onClick={() => {
                                                      pickers.open('hold')
                                                    }}
                                                    className="w-full text-[15px] flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                                                  >
                                                    Xem chi tiết
                                                  </div>
                                                )}
                                              {formatArray.sumTotalKey(
                                                item.Da_giu,
                                                'Value'
                                              ) !==
                                                formatArray.sumTotalKey(
                                                  item.Da_tra,
                                                  'Value'
                                                ) && (
                                                <div
                                                  onClick={() => {
                                                    onPayHeldSalary(item)
                                                  }}
                                                  className="w-full text-[15px] flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                                                >
                                                  Trả giữ lương
                                                </div>
                                              )}

                                              <div
                                                onClick={() => {
                                                  pickers.open('HoldSalary')
                                                }}
                                                className="w-full text-[15px] flex items-center px-4 py-2.5 hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-white"
                                              >
                                                Tạo giữ lương
                                              </div>
                                            </div>
                                          }
                                          align={{
                                            offset: [9, 0]
                                          }}
                                        >
                                          <button
                                            disabled={
                                              !item?.Giu_luong ||
                                              (item.Da_tra &&
                                                item.Da_tra.length > 0 &&
                                                formatArray.sumTotalKey(
                                                  item.Da_giu,
                                                  'Value'
                                                ) ===
                                                  formatArray.sumTotalKey(
                                                    item.Da_tra,
                                                    'Value'
                                                  ))
                                            }
                                            type="button"
                                            className="flex items-center h-8 px-3 text-[13px] font-medium text-white rounded cursor-pointer bg-primary font-number hover:bg-primaryhv transition-bg gap-1.5 w-[110px] disabled:opacity-45"
                                          >
                                            Thực hiện
                                            <ChevronDownIcon className="w-4" />
                                          </button>
                                        </Tooltip>
                                      </>
                                    )}
                                  </PickerProvider>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </>
                    )}
                    {(!data?.Users || data?.Users.length === 0) && (
                      <tr>
                        <td colSpan={7}>
                          <div className="text-center h-[77px] flex items-center justify-center">
                            Không có nhân viên.
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SalaryHold
