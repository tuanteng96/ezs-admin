import React, { useMemo } from 'react'
import { TextClamp } from 'src/_ezs/partials/tooltip'
import moment from 'moment'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import TaskRowActions from './TaskRowActions'

const types = { CUNG_LAM: 'Cùng làm', VIEC_RIENG: 'Việc riêng' }
const statuses = { CONG_KHAI: 'Đang áp dụng', NHAP: 'Chưa áp dụng' }
const dateLabel = (value, withTime = false) =>
  value && moment(value).isValid()
    ? moment(value).format(withTime ? 'DD/MM/YYYY HH:mm' : 'DD/MM/YYYY')
    : '—'

export default function TaskTable({
  rows,
  loading,
  error,
  onLoadMore,
  title,
  isAssigned = false
}) {
  const columns = useMemo(
    () => [
      {
        key: 'Title',
        headerClassName: '!font-number',
        dataKey: 'Title',
        title,
        width: 300,
        flexGrow: 1,
        cellRenderer: ({ rowData }) => (
          <div className="w-full min-w-0 font-number">
            <TextClamp
              text={rowData.Title || ''}
              lines={1}
              className="font-semibold"
            />
            <span
              className={`inline-block px-2.5 py-1 mt-1 text-xs font-medium rounded ${
                rowData.Status === 'CONG_KHAI'
                  ? 'bg-successlight text-success dark:bg-dark-successlight'
                  : 'bg-gray-100 text-gray-700 dark:bg-dark-light dark:text-dark-muted'
              }`}
            >
              {statuses[rowData.Status] || rowData.Status || '—'}
            </span>
          </div>
        )
      },
      {
        key: 'Date',
        headerClassName: '!font-number',
        title: 'Thời gian / Loại',
        width: isAssigned ? 300 : 230,
        cellRenderer: ({ rowData }) => (
          <div className="w-full min-w-0 text-sm font-number">
            <div>
              {dateLabel(rowData.FromDate, isAssigned)} –{' '}
              {dateLabel(rowData.ToDate, isAssigned)}
            </div>
            <span
              className={`inline-block px-2.5 py-1 mt-1 text-xs font-medium rounded ${
                rowData.Type === 'VIEC_RIENG'
                  ? 'bg-infolight text-info'
                  : 'bg-primarylight text-primary dark:bg-dark-primarylight'
              }`}
            >
              {types[rowData.Type] || rowData.Type || '—'}
            </span>
          </div>
        )
      },
      {
        key: 'DetailJSON',
        headerClassName: '!font-number',
        dataKey: 'DetailJSON',
        title: 'Công việc',
        width: 300,
        flexShrink: 0,
        cellRenderer: ({ rowData }) => {
          let details = []
          try {
            const value =
              typeof rowData.DetailJSON === 'string'
                ? JSON.parse(rowData.DetailJSON || '[]')
                : rowData.DetailJSON
            if (Array.isArray(value)) details = value
          } catch {}
          const content = details
            .map(item => item?.Title)
            .filter(Boolean)
            .join(', ')
          return <TextClamp text={content} lines={2} />
        }
      },
      {
        key: 'ReceiverUsers',
        headerClassName: '!font-number',
        dataKey: 'ReceiverUsers',
        title: 'Nhân viên',
        width: 250,
        flexShrink: 0,
        cellRenderer: ({ rowData }) => {
          const content = rowData?.ReceiverUsers
            ? rowData?.ReceiverUsers.map(item => item?.FullName)
                .filter(Boolean)
                .join(', ')
            : ''
          return <TextClamp text={content} lines={2} />
        }
      },
      {
        key: 'Tags',
        headerClassName: '!font-number',
        dataKey: 'Tags',
        title: 'Phân loại',
        width: 250,
        flexShrink: 0,
        cellRenderer: ({ rowData }) => (
          <span className="truncate font-number" title={rowData.Tags || ''}>
            {rowData.Tags || '—'}
          </span>
        )
      },
      {
        key: 'Action',
        title: 'Lựa chọn',
        headerClassName: '!font-number justify-center',
        width: 160,
        flexShrink: 0,
        frozen: 'right',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <TaskRowActions data={rowData} isAssigned={isAssigned} />
          </div>
        )
      }
    ],
    [title, isAssigned]
  )

  return (
    <ReactBaseTable
      wrapClassName="grow min-h-0 basetable-no-border font-number"
      rowKey="ID"
      columns={columns}
      data={rows}
      rowHeight={96}
      loading={loading}
      emptyRenderer={() =>
        !error && (
          <div className="flex items-center justify-center h-full font-number text-muted">
            Không có dữ liệu
          </div>
        )
      }
      onEndReachedThreshold={100}
      onEndReached={onLoadMore}
    />
  )
}
