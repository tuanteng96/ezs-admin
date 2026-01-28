import {
  AdjustmentsVerticalIcon,
  EllipsisVerticalIcon
} from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import moment from 'moment'
import React, { useMemo, useRef, useState } from 'react'
import PromotionsAPI from 'src/_ezs/api/promotions.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { Button } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import Text from 'react-texty'
import Swal from 'sweetalert2'
import { toast } from 'react-toastify'
import { PickerAddEdit, PickerFilter } from './components'
import Tooltip from 'rc-tooltip'

const ActionMenu = ({ rowData, onDelete }) => {
  const openPickerRef = useRef(null)

  return (
    <div className="flex justify-center w-full">
      <PickerAddEdit rowData={rowData}>
        {({ open }) => {
          openPickerRef.current = open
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
          <div className="border-[#e5e5e5] border bg-white shadow-lg rounded-lg py-2.5">
            <div
              className="w-full px-4 py-2.5 text-sm text-left hover:bg-[#f2f2f7] transition cursor-pointer"
              onClick={() => {
                openPickerRef.current && openPickerRef.current()
              }}
            >
              Chỉnh sửa chương trình
            </div>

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

function Campaigns(props) {
  let { CrStocks } = useAuth()

  let [filters, setFilters] = useState({
    cmd: 'get',
    Pi: 1,
    Ps: 30,
    StockID: CrStocks?.ID,
    Key: '',
    Type: '',
    From: null,
    To: null,
    sort: '[CreateDate] desc',
    ProdID: '',
    IsPublic: '1',
    TypeApply: '1'
  })

  const { data, isLoading, isPreviousData, refetch } = useQuery({
    queryKey: ['ListCampaigns', filters],
    queryFn: async () => {
      let From = '' //moment(filters.From).format('YYYY-MM-DD')
      let To = '' //filters.To ? moment(filters.To).format('YYYY-MM-DD')
      let Valid = ''
      let IsPublic = ''

      if (filters.IsPublic === '1') {
        IsPublic = true
      }
      if (filters.IsPublic === '2') {
        IsPublic = false
      }

      if (filters?.TypeApply) {
        if (filters?.TypeApply === '1') {
          // Đang khả dụng
          Valid = 1
        }
        if (filters?.TypeApply === '2') {
          From = moment().add('1', 'days').format('YYYY-MM-DD')
          To = moment().add('1', 'years').format('YYYY-MM-DD')
        }
        if (filters?.TypeApply === '3') {
          From = moment().subtract('10', 'years').format('YYYY-MM-DD')
          To = moment().subtract('1', 'days').format('YYYY-MM-DD')
        }
      }

      let { data } = await PromotionsAPI.getListCampaigns({
        cmd: 'get',
        Pi: filters.Pi,
        Ps: filters.Ps,
        '(filter)key': filters.Key,
        '(filter)StockID': filters.StockID,
        '(filter)type': filters.Type?.value || '',
        '(filter)from': From,
        '(filter)to': To,
        '(filter)ProdID': filters.ProdID?.value || '',
        '(filter)IsPublic': IsPublic,
        '(filter)Valid': Valid,
        sort: filters.sort
      })
      return data?.data
    },
    keepPreviousData: true
  })

  const columns = useMemo(
    () => [
      {
        key: 'Title',
        title: 'Tên chương trình',
        dataKey: 'Title',
        width: 250,
        sortable: false,
        frozen: 'left',
        className: 'font-semibold !font-number'
      },
      {
        key: 'CateTexts',
        title: 'Danh mục áp dụng',
        dataKey: 'CateTexts',
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          return (
            <Text
              tooltipMaxWidth={280}
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                whiteSpace: 'normal',
                wordBreak: 'break-word'
              }}
            >
              {[
                ...new Set(
                  rowData.Items?.map(x =>
                    x.CateTexts ? x.CateTexts : 'Tất cả'
                  )
                    .join(', ')
                    .split(',')
                    .map(s => s.trim())
                )
              ].join(', ')}
            </Text>
          )
        },
        width: 250,
        sortable: false
      },
      {
        key: 'ProdTexts',
        title: 'Sản phẩm áp dụng',
        dataKey: 'ProdTexts',
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          return (
            <Text
              tooltipMaxWidth={280}
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                whiteSpace: 'normal',
                wordBreak: 'break-word'
              }}
            >
              {[
                ...new Set(
                  rowData.Items?.map(x =>
                    x.ProdTexts ? x.ProdTexts : 'Tất cả'
                  )
                    .join(', ')
                    .split(',')
                    .map(s => s.trim())
                )
              ].join(', ')}
            </Text>
          )
        },
        width: 250,
        sortable: false
      },
      {
        key: 'Type',
        title: 'Loại',
        dataKey: 'Type',
        width: 200,
        sortable: false,
        className: '!font-number',
        cellRenderer: ({ rowData }) => (
          <div className="flex flex-col w-full gap-px">
            {[
              rowData?.Items?.some(x => x.Name === 'KM_GIA')
                ? 'Khuyến mại giá'
                : null,
              rowData?.Items?.some(x => x.Name === 'KM_TANG_BUOI')
                ? 'Tặng buổi'
                : null
            ]
              .filter(x => x)
              .map((x, i) => (
                <div key={i}>{x}</div>
              ))}
          </div>
        )
      },
      {
        key: 'FromDate',
        title: 'Thời gian áp dụng',
        dataKey: 'FromDate',
        className: '!font-number',
        cellRenderer: ({ rowData }) => (
          <>
            <div>
              {moment(rowData.FromDate, 'YYYY-MM-DD HH:mm').format('YYYY') !==
                '2000' &&
              moment(rowData.ToDate, 'YYYY-MM-DD HH:mm').format('YYYY') !==
                '2099' ? (
                <>
                  <div>
                    Từ ngày :
                    <span className="pl-1 italic">
                      {moment(rowData.FromDate, 'YYYY-MM-DD HH:mm').format(
                        'YYYY'
                      ) !== '2000'
                        ? moment(rowData.FromDate).format('HH:mm DD/MM/YYYY')
                        : 'Không giới hạn'}
                    </span>
                  </div>
                  <div>
                    Đến ngày :
                    <span className="pl-1 italic">
                      {moment(rowData.ToDate, 'YYYY-MM-DD HH:mm').format(
                        'YYYY'
                      ) !== '2099'
                        ? moment(rowData.ToDate).format('HH:mm DD/MM/YYYY')
                        : 'Không giới hạn'}
                    </span>
                  </div>
                </>
              ) : (
                <div className="italic">Không giới hạn</div>
              )}
            </div>
          </>
        ),
        width: 260,
        sortable: false
      },
      {
        key: 'MGTexts',
        title: 'Nhóm KH áp dụng',
        dataKey: 'MGTexts',
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          return (
            <Text
              tooltipMaxWidth={280}
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                whiteSpace: 'normal',
                wordBreak: 'break-word'
              }}
            >
              {[
                ...new Set(
                  rowData.Items?.map(x => (x.MGTexts ? x.MGTexts : 'Tất cả'))
                    .join(', ')
                    .split(',')
                    .map(s => s.trim())
                )
              ].join(', ')}
            </Text>
          )
        },
        width: 250,
        sortable: false
      },
      {
        key: 'StockTexts',
        title: 'Cơ sở áp dụng',
        dataKey: 'StockTexts',
        className: '!font-number',
        cellRenderer: ({ rowData }) => {
          return (
            <Text
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                whiteSpace: 'normal',
                wordBreak: 'break-word'
              }}
              tooltipMaxWidth={280}
            >
              {[
                ...new Set(
                  rowData.Items?.map(x =>
                    x.StockTexts ? x.StockTexts : 'Tất cả'
                  )
                    .join(', ')
                    .split(',')
                    .map(s => s.trim())
                )
              ].join(', ')}
            </Text>
          )
        },
        width: 250,
        sortable: false
      },
      {
        key: 'IsPublic',
        title: 'Trạng thái',
        dataKey: 'IsPublic',
        className: '!font-number font-medium',
        width: 160,
        cellRenderer: ({ rowData }) =>
          rowData.IsPublic ? (
            <span className="text-success">Công khai</span>
          ) : (
            <span className="text-danger">Ẩn</span>
          ),
        sortable: false
      },
      {
        key: 'Action',
        title: '#',
        dataKey: 'Action',
        width: 80,
        headerClassName: 'justify-center',
        cellRenderer: ({ rowData }) => (
          <ActionMenu rowData={rowData} onDelete={onDelete} />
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
    mutationFn: body => PromotionsAPI.deleteCampaigns(body)
  })

  const onDelete = item => {
    Swal.fire({
      customClass: {
        confirmButton: '!bg-danger'
      },
      title: 'Xác nhận xóa ?',
      html: `Bạn chắc chắn muốn thực hiện xóa chương trình <b class="text-danger">${item.Title}</b> ?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xóa ngay',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        var bodyFormData = new FormData()
        bodyFormData.append('ID', item.ID)
        const data = await deleteMutation.mutateAsync(bodyFormData)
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

  return (
    <div className="relative h-full bg-white dark:bg-dark-app">
      <div className="flex flex-col h-full px-8 pt-8 pb-5 mx-auto max-w-7xl">
        <div className="flex items-end justify-between mb-5">
          <div>
            <div className="text-3xl font-bold dark:text-white">
              <span>Chương trình khuyến mại</span>
            </div>
            <div className="mt-1.5">
              Quản lý thêm mới, chỉnh sửa & xoá khuyến mại
            </div>
          </div>
          <div className="flex gap-2">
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
          rowHeight={90}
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

export default Campaigns
