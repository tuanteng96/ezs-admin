import React, { useMemo } from 'react'
import { TextClamp } from 'src/_ezs/partials/tooltip'
import moment from 'moment'
import { CheckCircleIcon, MinusCircleIcon } from '@heroicons/react/24/solid'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import TaskRowActions from './TaskRowActions'

const types = { CUNG_LAM: 'Phối hợp', VIEC_RIENG: 'Độc lập' }
const statuses = { CONG_KHAI: 'Đang áp dụng', NHAP: 'Chưa áp dụng' }
const getDetails = value => {
  try {
    const details =
      typeof value === 'string' ? JSON.parse(value || '[]') : value
    return Array.isArray(details) ? details : []
  } catch {
    return []
  }
}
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
        width: 310,
        flexGrow: 1,
        cellRenderer: ({ rowData }) => {
          const details = getDetails(rowData.DetailJSON)
          const completed = details.filter(
            item => item?.Status === 'completed'
          ).length
          const isCompleted = details.length > 0 && completed === details.length
          return (
            <div className="w-full min-w-0 font-number">
              <div className="flex items-center gap-2 min-w-0">
                <TextClamp
                  text={rowData.Title || ''}
                  lines={1}
                  className="!w-auto min-w-0 font-semibold"
                />
                <span
                  role="img"
                  aria-label={statuses[rowData.Status] || rowData.Status || '—'}
                  title={statuses[rowData.Status] || rowData.Status || '—'}
                  className="shrink-0"
                >
                  {rowData.Status === 'CONG_KHAI' ? (
                    <CheckCircleIcon
                      className="w-4 h-4 text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <MinusCircleIcon
                      className="w-4 h-4 text-gray-400"
                      aria-hidden="true"
                    />
                  )}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span
                  className={`inline-block px-2.5 py-1 text-xs font-medium rounded ${
                    rowData.Type === 'VIEC_RIENG'
                      ? 'bg-infolight text-info'
                      : 'bg-primarylight text-primary dark:bg-dark-primarylight'
                  }`}
                >
                  {types[rowData.Type] || rowData.Type || '—'}
                </span>
                {isAssigned && rowData.Status === 'CONG_KHAI' && (
                  <span
                    className={`inline-block px-2.5 py-1 text-xs font-medium rounded ${
                      isCompleted
                        ? 'bg-successlight text-success dark:bg-dark-successlight'
                        : 'bg-warninglight text-warning'
                    }`}
                  >
                    {isCompleted
                      ? 'Hoàn thành'
                      : `Đang thực hiện (${completed}/${details.length})`}
                    {isCompleted &&
                      rowData.DoneTime &&
                      moment(rowData.DoneTime).isValid() && (
                        <> · {dateLabel(rowData.DoneTime, true)}</>
                      )}
                  </span>
                )}
              </div>
            </div>
          )
        }
      },
      {
        key: 'Date',
        headerClassName: '!font-number',
        title: 'Thời gian',
        width: isAssigned ? 180 : 140,
        cellRenderer: ({ rowData }) => (
          <div className="w-full min-w-0 text-sm font-number">
            <div>
              {dateLabel(rowData.FromDate, isAssigned)}
              {!(
                rowData.FromDate &&
                rowData.ToDate &&
                moment(rowData.FromDate).isSame(rowData.ToDate, 'day')
              ) && (
                <span className="block mt-1">
                  {dateLabel(rowData.ToDate, isAssigned)}
                </span>
              )}
            </div>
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
          const details = getDetails(rowData.DetailJSON)
          const content = details
            .map(item => item?.Title)
            .filter(Boolean)
            .join(', ')
          return <TextClamp text={content} lines={3} />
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
          return <TextClamp text={content} lines={3} />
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
