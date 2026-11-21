import React, { useState } from 'react'
import {
  ChevronRightIcon,
  ChevronDownIcon,
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  Cog6ToothIcon,
  AdjustmentsVerticalIcon
} from '@heroicons/react/24/outline'
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import ToDoAPI from 'src/_ezs/api/todo.api'
import PickerTaskTags from './components/PickerTaskTags'
import PickerTaskPlan from './components/PickerTaskPlan'
import PickerTaskWork from './components/PickerTaskWork'
import Tooltip from 'rc-tooltip'
import PickerTaskFilter, {
  getToDoMonthRange
} from './components/PickerTaskFilter'
import TaskTable from './components/TaskTable'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { useAuth } from 'src/_ezs/core/Auth'

function TaskList({ title, isAssigned = false, filter, setFilter }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const filters = {
    FromDate: filter.FromDate,
    ToDate: filter.ToDate,
    Pi: filter.Pi,
    Ps: filter.Ps
  }
  const extraKeys = isAssigned
    ? ['Title', 'StockID', 'Tags', 'ReceiverUserIDs', 'Status']
    : ['Title', 'StockID', 'Tags', 'ReceiverUserIDs']
  for (const key of extraKeys) {
    if (filter[key]) filters[key] = filter[key]
  }

  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    isError,
    hasNextPage,
    fetchNextPage,
    refetch
  } = useInfiniteQuery({
    queryKey: [
      'ToDoList',
      isAssigned ? 'ToDoList' : 'TodoSchedulerList',
      filters
    ],
    queryFn: async ({ pageParam = filters.Pi }) => {
      const { FromDate, ToDate, ...otherFilters } = filters
      const dateFilter = isAssigned
        ? { FromDate: `>=${FromDate}`, ToDate: `<=${ToDate}` }
        : { 'FromDate,ToDate': `<>${FromDate},${ToDate}` }
      const body = {
        ...otherFilters,
        ...dateFilter,
        Pi: pageParam
      }
      for (const key of ['ReceiverUserIDs', 'Tags', 'Title']) {
        if (body[key]) body[key] = `~${body[key]}`
      }
      const result = await (isAssigned ? ToDoAPI.list : ToDoAPI.schedulerList)(
        body
      )
      if (result?.data?.error) throw new Error(result.data.error)
      return result?.data || null
    },
    getNextPageParam: formatArray.getNextPageParam
  })
  const rows = formatArray.useInfiniteQuery(data?.pages, 'lst')

  return (
    <section className="flex flex-col w-full h-full min-h-0 bg-white dark:bg-dark-aside">
      <div className="flex flex-col w-full h-full min-w-0 min-h-0 px-8 pt-8 pb-5 mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5 shrink-0">
          <div>
            <nav aria-label="Breadcrumb" className="mb-1">
              <ol className="flex flex-wrap items-center gap-2 text-sm font-medium">
                <li>
                  <Link
                    to="/dashboard"
                    className="text-gray-700 transition hover:text-primary dark:text-dark-muted"
                  >
                    Phần mềm
                  </Link>
                </li>
                <li className="flex items-center gap-2">
                  <ChevronRightIcon
                    className="w-3.5 h-3.5 text-muted2"
                    aria-hidden="true"
                  />
                  <span>Quản lý giao việc</span>
                </li>
              </ol>
            </nav>
            <h1 className="text-2xl font-extrabold sm:text-3xl dark:text-white">
              {title}
            </h1>
          </div>
          <PickerTaskPlan>
            {({ open: openPlan }) => (
              <PickerTaskWork>
                {({ open: openWork }) => (
                  <Tooltip
                    showArrow={false}
                    overlayClassName=""
                    placement="bottomRight"
                    trigger={['click']}
                    visible={menuOpen}
                    onVisibleChange={setMenuOpen}
                    align={{ offset: [0, 0] }}
                    overlay={
                      <div
                        role="menu"
                        aria-label="Thêm mới"
                        onKeyDown={event => {
                          if (event.key === 'Escape') setMenuOpen(false)
                        }}
                        className="w-[190px] py-2 bg-white border-0 rounded shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow"
                      >
                        {[
                          {
                            value: 'plans',
                            label: 'Kế hoạch',
                            Icon: CalendarDaysIcon
                          },
                          {
                            value: 'assigned',
                            label: 'Công việc',
                            Icon: ClipboardDocumentListIcon
                          }
                        ].map(({ value, label, Icon }) => (
                          <button
                            key={value}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false)
                              if (value === 'plans') openPlan()
                              else openWork()
                            }}
                            className="flex items-center w-full gap-3 px-4 py-3 text-[15px] text-left transition font-number hover:bg-light hover:text-primary focus:bg-light focus:text-primary dark:text-dark-muted dark:hover:bg-dark-light dark:focus:bg-dark-light"
                          >
                            <Icon
                              className="w-5 h-5 text-gray-400"
                              aria-hidden="true"
                            />
                            {label}
                          </button>
                        ))}
                      </div>
                    }
                  >
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                      onKeyDown={event => {
                        if (event.key === 'Escape') setMenuOpen(false)
                      }}
                      className="relative flex items-center h-12 px-2.5 mb-1 md:px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                    >
                      Thêm mới
                      <ChevronDownIcon
                        className="w-5 h-5 ml-2 -mr-1"
                        aria-hidden="true"
                      />
                    </button>
                  </Tooltip>
                )}
              </PickerTaskWork>
            )}
          </PickerTaskPlan>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 shrink-0 bg-[#f8f8fb] dark:bg-dark-light">
          <nav
            aria-label="Quản lý giao việc"
            className="flex w-full max-w-full -space-x-px overflow-x-auto rounded-lg shadow-sm sm:w-auto sm:shrink-0"
          >
            {[
              { path: '/tasks/assigned', title: 'Công việc đã giao' },
              { path: '/tasks/plans', title: 'Kế hoạch công việc' }
            ].map(item => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `relative flex flex-none items-center justify-center min-h-[44px] whitespace-nowrap px-3 text-sm text-center font-medium font-number border first:rounded-l-lg last:rounded-r-lg transition focus-visible:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    isActive
                      ? 'z-10 border-primary bg-primary text-white'
                      : 'border-[#d3d3d3] bg-white text-gray-700 hover:text-primary dark:bg-dark-aside dark:text-dark-muted dark:border-dark-separator'
                  }`
                }
              >
                {item.title}
              </NavLink>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <PickerTaskFilter
              isAssigned={isAssigned}
              filters={filters}
              receiverUsers={filter.ReceiverUsers}
              fromDate={filters.FromDate}
              toDate={filters.ToDate}
              onApply={range => {
                setFilter(current => ({ ...current, ...range, Pi: 1 }))
                if (
                  range.FromDate === filters.FromDate &&
                  range.ToDate === filters.ToDate &&
                  extraKeys.every(
                    key => (range[key] || '') === (filters[key] || '')
                  ) &&
                  filters.Pi === 1
                )
                  refetch()
              }}
            >
              {({ open }) => (
                <button
                  type="button"
                  onClick={open}
                  className="flex items-center justify-center gap-2 px-4 text-sm font-medium transition bg-white border border-[#d3d3d3] rounded-lg shadow-sm font-number dark:bg-dark-aside dark:border-dark-separator h-11 hover:bg-gray-100 dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  Bộ lọc
                  <AdjustmentsVerticalIcon
                    className="w-5 h-5"
                    aria-hidden="true"
                  />
                </button>
              )}
            </PickerTaskFilter>
            <PickerTaskTags>
              {({ open }) => (
                <button
                  type="button"
                  aria-label="Cài đặt phân loại"
                  onClick={open}
                  className="flex items-center justify-center gap-2 w-11 text-sm font-medium transition bg-white border border-[#d3d3d3] rounded-lg shadow-sm font-number dark:bg-dark-aside dark:border-dark-separator h-11 hover:bg-gray-100 dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <Cog6ToothIcon className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </PickerTaskTags>
          </div>
        </div>
        <TaskTable
          isAssigned={isAssigned}
          title={
            title === 'Kế hoạch công việc' ? 'Tên kế hoạch' : 'Tên công việc'
          }
          rows={rows}
          loading={isLoading}
          error={isError}
          onLoadMore={() => {
            if (hasNextPage && !isFetching)
              fetchNextPage({ cancelRefetch: false })
          }}
        />
        {isFetchingNextPage && (
          <div
            role="status"
            className="py-2 text-sm text-center text-gray-600 font-number dark:text-dark-muted shrink-0"
          >
            Đang tải thêm...
          </div>
        )}
      </div>
    </section>
  )
}

export default function TasksPage() {
  const { CrStocks } = useAuth() || {}
  const [assignedFilter, setAssignedFilter] = useState(() => ({
    ...getToDoMonthRange(),
    StockID: CrStocks?.ID,
    Pi: 1,
    Ps: 20
  }))
  const [planFilter, setPlanFilter] = useState(() => ({
    ...getToDoMonthRange(),
    StockID: CrStocks?.ID,
    Pi: 1,
    Ps: 20
  }))
  return (
    <Routes>
      <Route index element={<Navigate to="assigned" replace />} />
      <Route
        path="assigned"
        element={
          <TaskList
            key="assigned"
            title="Công việc đã giao"
            isAssigned
            filter={assignedFilter}
            setFilter={setAssignedFilter}
          />
        }
      />
      <Route
        path="plans"
        element={
          <TaskList
            key="plans"
            title="Kế hoạch công việc"
            filter={planFilter}
            setFilter={setPlanFilter}
          />
        }
      />
    </Routes>
  )
}
