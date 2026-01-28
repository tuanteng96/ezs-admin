import {
  AdjustmentsVerticalIcon,
  CheckIcon,
  EllipsisVerticalIcon
} from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import React, { useMemo, useRef, useState } from 'react'
import PromotionsAPI from 'src/_ezs/api/promotions.api'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { PickerAddEdit, PickerFilter } from './components'
import { Button } from 'src/_ezs/partials/button'
import Tooltip from 'rc-tooltip'
import { formatString } from 'src/_ezs/utils/formatString'
import Text from 'react-texty'
import moment from 'moment'
import Swal from 'sweetalert2'
import { toast } from 'react-toastify'
import clsx from 'clsx'

const ActionMenu = ({ rowData, onDelete }) => {
  const openPickerRef = useRef(null)
  const openPickerXRef = useRef(null)

  return (
    <div className="flex justify-center w-full">
      <PickerAddEdit rowData={rowData}>
        {({ open }) => {
          openPickerRef.current = open
          return null
        }}
      </PickerAddEdit>
      <PickerAddEdit rowData={{ ...rowData, Copy: true }}>
        {({ open }) => {
          openPickerXRef.current = open
          return null
        }}
      </PickerAddEdit>
      <Tooltip
        //visible={true}
        showArrow={false}
        overlayClassName=""
        placement="top"
        trigger={['click']}
        overlay={
          <div className="border-[#e5e5e5] border bg-white shadow-lg rounded-lg py-2.5 min-w-[160px]">
            <div
              className="w-full px-4 py-2.5 text-sm text-left hover:bg-[#f2f2f7] transition cursor-pointer"
              onClick={() => {
                openPickerRef.current && openPickerRef.current()
              }}
            >
              Chỉnh sửa
            </div>

            {rowData?.MemberID ? (
              <div
                className="w-full px-4 py-2.5 text-sm text-left hover:bg-[#f2f2f7] transition cursor-pointer"
                onClick={() => {
                  openPickerXRef.current && openPickerXRef.current()
                }}
              >
                Nhân bản
              </div>
            ) : (
              <></>
            )}

            <div
              className="w-full px-4 py-2.5 text-sm text-left hover:bg-[#f2f2f7] transition text-danger cursor-pointer"
              onClick={() => {
                onDelete(rowData)
              }}
            >
              Xoá
            </div>
          </div>
        }
        align={{
          offset: [9, 0]
        }}
      >
        <div className="flex items-center justify-center transition rounded-full cursor-pointer border-[#d3d3d3] border w-11 h-11 font-medium hover:bg-[#f5f5f5]">
          <EllipsisVerticalIcon className="w-6" />
        </div>
      </Tooltip>
    </div>
  )
}

function Vouchers(props) {
  let [filters, setFilters] = useState({
    Pi: 1,
    Ps: 30,
    NUse: '1',
    ForMemberID: '',
    VoucherCampaignID: '',
    key: '',
    ForMemberGroupID: ''
  })

  const { data, isLoading, isPreviousData, refetch } = useQuery({
    queryKey: ['ListVouchers', filters],
    queryFn: async () => {
      let { data } = await PromotionsAPI.getListVouchers({
        cmd: 'get',
        '(filter)NUse': filters.NUse,
        '(filter)ForMemberID': filters.ForMemberID?.value || '',
        '(filter)VoucherCampaignID': filters.VoucherCampaignID?.value || '',
        '(filter)key': filters.key,
        '(filter)ForMemberGroupID': filters.ForMemberGroupID?.value || '',
        Pi: filters.Pi,
        Ps: filters.Ps
      })
      return data?.data
    },
    keepPreviousData: true
  })

  const columns = useMemo(
    () => [
      {
        key: 'Code',
        title: 'Mã',
        dataKey: 'Code',
        width: 160,
        sortable: false,
        className: 'font-semibold !font-number',
        frozen: 'left'
      },
      {
        key: 'Discount',
        title: 'Discount',
        dataKey: 'Discount',
        cellRenderer: ({ rowData }) => (
          <div className="flex flex-col w-full gap-px">
            <div className="font-semibold font-number">
              {rowData.Discount > 100
                ? `${formatString.formatVND(rowData.Discount)}`
                : `${rowData.Discount}%`}
            </div>
            {rowData.Campaign &&
            rowData.Campaign.ID &&
            rowData.Campaign.IsCreated &&
            rowData.ValueType === 2 ? (
              <div className="italic font-number">(Đồng giá)</div>
            ) : (
              <></>
            )}
            {rowData.MetaPerc ? (
              <div className="text-[13px]">
                AFF
                <span className="pl-1 font-number">
                  {rowData.MetaPerc > 100
                    ? `${formatString.formatVND(rowData.MetaPerc)}`
                    : `${rowData.MetaPerc}%`}
                </span>
              </div>
            ) : (
              <></>
            )}
          </div>
        ),
        width: 200,
        sortable: false
      },
      {
        key: 'vInfo',
        title: 'Thông tin sử dụng',
        dataKey: 'vInfo',
        cellRenderer: ({ rowData }) => {
          return (
            <div className="flex flex-col gap-1 font-number">
              <div>
                Được dùng tối đa :
                <span className="pl-1 italic">
                  {rowData.NMax > -1
                    ? `${rowData.NMax} (lần)`
                    : 'Không giới hạn'}
                </span>
              </div>
              <div>
                Mỗi KH được dùng :
                <span className="pl-1 italic">
                  {rowData.MemberUseMax > -1
                    ? `${rowData.MemberUseMax || 0} (lần)`
                    : 'Không giới hạn'}
                </span>
              </div>
              <div>
                Số lần đã sử dụng :
                <span className="pl-1 italic">{rowData.NUse} (lần)</span>
              </div>
            </div>
          )
        },
        width: 300,
        sortable: false
      },
      {
        key: 'vDate',
        title: 'Thời gian sử dụng',
        dataKey: 'vDate',
        cellRenderer: ({ rowData }) => {
          return (
            <div className="flex flex-col gap-1 font-number">
              {rowData.EndDate ? (
                <>
                  <div>
                    Từ ngày :
                    <span className="pl-1 italic">
                      {moment(rowData.BeginDate).format('HH:mm DD/MM/YYYY')}
                    </span>
                  </div>
                  <div>
                    Đến ngày :
                    <span className="pl-1 italic">
                      {moment(rowData.EndDate).format('HH:mm DD/MM/YYYY')}
                    </span>
                  </div>
                </>
              ) : (
                <div className="italic">Không giới hạn</div>
              )}
            </div>
          )
        },
        width: 300,
        sortable: false
      },
      {
        key: 'maxApply',
        title: 'Giới hạn áp dụng',
        dataKey: 'maxApply',
        cellRenderer: ({ rowData }) => {
          return (
            <div className="flex flex-col w-full gap-1 font-number">
              {rowData.OrderItemQtyMax ? (
                <div>
                  Giới hạn mỗi SP/DV :
                  <span className="pl-1 italic">{rowData.OrderItemQtyMax}</span>
                </div>
              ) : (
                <></>
              )}
              {rowData.OrderItemQtyMin ? (
                <div>
                  Mua tối thiểu :
                  <span className="pl-1 italic">{rowData.OrderItemQtyMin}</span>
                </div>
              ) : (
                <></>
              )}
              {rowData.OrderQtyMax ? (
                <div>
                  SL áp dụng cho đơn :
                  <span className="pl-1 italic">{rowData.OrderQtyMax}</span>
                </div>
              ) : (
                <></>
              )}
              <div className="italic">
                <Text
                  tooltipMaxWidth={280}
                  className="block w-full overflow-hidden text-ellipsis whitespace-nowrap"
                >
                  {[
                    rowData?.DenyDay
                      ? `Loại trừ ngày (${rowData?.DenyDay})`
                      : null,
                    rowData?.DenyHour
                      ? `Loại trừ giờ (${rowData?.DenyHour})`
                      : null
                  ]
                    .filter(x => x)
                    .join(',')}
                </Text>
              </div>
            </div>
          )
        },
        width: 300,
        sortable: false
      },
      {
        key: 'vApply',
        title: 'Đối tượng áp dụng',
        dataKey: 'vApply',
        cellRenderer: ({ rowData }) => {
          return (
            <div className="flex flex-col w-full gap-1 font-number">
              {rowData.ForCatesText ? (
                <div>
                  Danh mục :
                  <Text
                    tooltipMaxWidth={280}
                    className="flex-1 inline-block pl-1 italic truncate align-bottom"
                  >
                    {rowData.ForCatesText}
                  </Text>
                </div>
              ) : (
                <></>
              )}
              {rowData.ForProdsText ? (
                <div className="flex">
                  SP/DV :
                  <Text
                    tooltipMaxWidth={280}
                    className="flex-1 inline-block pl-1 italic truncate align-bottom"
                  >
                    {rowData.ForProdsText}
                  </Text>
                </div>
              ) : (
                <></>
              )}
              {rowData?.Member ? (
                <div className="flex">
                  Khách hàng :
                  <Text
                    tooltipMaxWidth={280}
                    className="flex-1 inline-block pl-1 italic truncate align-bottom"
                  >
                    {rowData?.Member?.FullName} (#{rowData?.Member?.ID})
                  </Text>
                </div>
              ) : (
                <></>
              )}
              {rowData?.MemberGroup ? (
                <>
                  <div className="flex">
                    Nhóm KH :
                    <Text
                      tooltipMaxWidth={280}
                      className="flex-1 inline-block pl-1 italic truncate align-bottom"
                    >
                      {rowData?.MemberGroup?.Title}
                    </Text>
                  </div>
                  <div>
                    <div
                      className="inline-flex items-center gap-2 cursor-pointer"
                      onClick={() => SetGroupMember(rowData)}
                    >
                      <div
                        className={clsx(
                          'w-[22px] h-[22px] border rounded relative flex items-center justify-center',
                          !(rowData?.MemberGroup?.CurrentVoucherID > 0)
                            ? 'border-primary bg-primary'
                            : 'border-[#d3d3d3]'
                        )}
                      >
                        <CheckIcon
                          className={clsx(
                            'w-5 text-white',
                            !(rowData?.MemberGroup?.CurrentVoucherID > 0)
                              ? 'opacity-100'
                              : 'opacity-0'
                          )}
                        />
                      </div>
                      <div className="flex-1">
                        <div className="italic font-number">
                          Mặc định cho nhóm
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <></>
              )}
            </div>
          )
        },
        width: 300,
        sortable: false
      },
      {
        key: 'Campaign',
        title: 'Chiến dịch',
        dataKey: 'Campaign',
        cellRenderer: ({ rowData }) => {
          if (
            !rowData?.Campaign ||
            (rowData?.Campaign && !rowData?.Campaign?.ID)
          )
            return <></>
          var countCampaign = {}
          var s = ''
          if (rowData.CampaignIndex) {
            s = rowData.CampaignIndex
          } else if (rowData.Campaign) {
            if (!countCampaign[rowData.Campaign.ID])
              countCampaign[rowData.Campaign.ID] = 1
            else countCampaign[rowData.Campaign.ID]++
            s =
              '(' +
              countCampaign[rowData.Campaign.ID] +
              '/' +
              rowData.Campaign.TotalCreated +
              ')'
          }

          return (
            <div className="w-full font-number">
              {rowData?.Campaign?.Title} {s}
            </div>
          )
        },
        width: 250,
        sortable: false
      },
      {
        key: 'Action',
        title: 'Khác',
        dataKey: 'Action',
        width: 80,
        headerClassName: 'justify-center',
        cellRenderer: ({ rowData }) => (
          <ActionMenu onDelete={onDelete} rowData={rowData} />
        ),
        sortable: false,
        headerClassNames: 'center',
        frozen: 'right'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const deleteMutation = useMutation({
    mutationFn: body => PromotionsAPI.deleteVouchers(body)
  })

  const setGroupMutation = useMutation({
    mutationFn: body => PromotionsAPI.setGroupVouchers(body)
  })

  const downloadMutation = useMutation({
    mutationFn: body => PromotionsAPI.downloadVouchers(body)
  })

  const onDelete = item => {
    Swal.fire({
      title: 'Xác nhận xóa?',
      html: `
  Bạn chắc chắn muốn xóa mã 
  <b class="text-danger">${item.Title}</b>
  ${
    item?.Campaign?.Title
      ? `và chiến dịch <b class="text-danger">${item.Campaign.Title}</b>`
      : ''
  }?
`,
      icon: 'warning',

      showCancelButton: true,
      showDenyButton: true,
      showConfirmButton: item?.Campaign?.Title,

      confirmButtonText: 'Xóa mã & chiến dịch',
      denyButtonText: 'Xoá mã',
      cancelButtonText: 'Đóng',

      showLoaderOnConfirm: true,
      showLoaderOnDeny: true,

      customClass: {
        confirmButton: '!bg-danger',
        denyButton: '!bg-danger'
      },

      preConfirm: async () => {
        const bodyFormData = new FormData()
        bodyFormData.append('ID', item.ID)
        bodyFormData.append('DeleteAllCamp', item?.Campaign?.ID) // ✅ xóa cả chiến dịch

        const data = await deleteMutation.mutateAsync(bodyFormData)
        await refetch()
        return data
      },

      preDeny: async () => {
        const bodyFormData = new FormData()
        bodyFormData.append('ID', item.ID)
        bodyFormData.append('DeleteAllCamp', '0') // ✅ chỉ xóa mã

        const data = await deleteMutation.mutateAsync(bodyFormData)
        await refetch()
        return data
      },

      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        if (result?.value?.data?.error) {
          toast.error(result?.value?.data?.error || 'Lỗi không xác định.')
        } else {
          toast.success('Đã xóa mã và chiến dịch.')
        }
      } else if (result.isDenied) {
        if (result?.value?.data?.error) {
          toast.error(result?.value?.data?.error || 'Lỗi không xác định.')
        } else {
          toast.success('Đã xóa mã.')
        }
      }
    })
  }

  const SetGroupMember = rowData => {
    Swal.fire({
      title:
        rowData?.MemberGroup?.CurrentVoucherID > 0
          ? 'Xác nhận bỏ mặc định?'
          : 'Xác nhận đặt mặc định?',
      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Xác nhận',
      cancelButtonText: 'Đóng',

      showLoaderOnConfirm: true,

      customClass: {
        confirmButton: '!bg-primary'
      },

      preConfirm: async () => {
        const data = await setGroupMutation.mutateAsync({
          GroupID: rowData.ForMemberGroupID,
          VoucherID: !(rowData?.MemberGroup?.CurrentVoucherID > 0)
            ? rowData.ID
            : 0
        })
        await refetch()
        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        if (result?.value?.data?.error) {
          toast.error(result?.value?.data?.error || 'Lỗi không xác định.')
        } else {
          toast.success('Đã cập nhật.')
        }
      }
    })
  }

  const downloadExcel = () => {
    downloadMutation.mutate(
      {
        cmd: 'get',
        '(filter)NUse': filters.NUse,
        '(filter)ForMemberID': filters.ForMemberID?.value || '',
        '(filter)VoucherCampaignID': filters.VoucherCampaignID?.value || '',
        '(filter)key': filters.key,
        '(filter)ForMemberGroupID': filters.ForMemberGroupID?.value || '',
        Pi: filters.Pi,
        Ps: filters.Ps
      },
      {
        onSuccess: rs => {
          if (rs?.data?.data?.excelPath) {
            const a = document.createElement('a')
            a.href = rs?.data?.data?.excelPath
            a.download = ''
            a.rel = 'noopener'
            document.body.appendChild(a)
            a.click()
            a.remove()
          } else {
            toast.error('Lỗi không xác định.')
          }
        }
      }
    )
  }

  return (
    <div className="relative h-full bg-white dark:bg-dark-app">
      <div className="flex flex-col h-full px-8 pt-8 pb-5 mx-auto max-w-7xl">
        <div className="flex items-end justify-between mb-5">
          <div>
            <div className="text-3xl font-bold dark:text-white">
              <span>Mã giảm giá</span>
            </div>
            <div className="mt-1.5">
              Quản lý thêm mới, chỉnh sửa & xoá mã giảm giá
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              colorSpiner="text-primary"
              loading={downloadMutation.isLoading}
              disabled={downloadMutation.isLoading}
              hideText={downloadMutation.isLoading}
              onClick={downloadExcel}
              type="button"
              className="flex items-center justify-center w-12 h-12 bg-gray-100 border rounded text-primary border-light dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <g transform="translate(-1.5 0)">
                  {/* File */}
                  <path d="M14 2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z" />
                  <path d="M14 2v5h5" />

                  {/* Download arrow (centered) */}
                  <path d="M12 9v7" />
                  <path d="M9.5 13.5L12 16l2.5-2.5" />
                  <path d="M9 19h6" />
                </g>
              </svg>
            </Button>
            <PickerFilter
              initialValues={filters}
              onChange={val =>
                setFilters(prevState => ({
                  ...prevState,
                  ...val,
                  timeStamp: new Date().getTime()
                }))
              }
            >
              {({ open }) => (
                <Button
                  onClick={open}
                  type="button"
                  className="flex items-center justify-center w-12 h-12 text-gray-900 border rounded bg-light border-light dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary"
                >
                  <AdjustmentsVerticalIcon className="w-7" />
                </Button>
              )}
            </PickerFilter>
            <PickerAddEdit>
              {({ open }) => (
                <Button
                  onClick={open}
                  type="button"
                  className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
                >
                  Thêm mới
                </Button>
              )}
            </PickerAddEdit>
          </div>
        </div>
        <ReactBaseTable
          pagination
          wrapClassName="grow"
          rowKey="ID"
          columns={columns}
          data={data?.list || []}
          rowHeight={120}
          emptyRenderer={() =>
            !isLoading && (
              <div className="flex items-center justify-center h-full">
                Không có dữ liệu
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
        />
      </div>
    </div>
  )
}

export default Vouchers
