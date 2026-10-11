import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import moment from 'moment'
import React, { useRef } from 'react'
import { Outlet } from 'react-router'
import { Link, NavLink, useLocation } from 'react-router-dom'
import MembersAPI from 'src/_ezs/api/members.api'
import { useAuth } from 'src/_ezs/core/Auth'

function ManagementClients(props) {
  const { CrStocks } = useAuth()
  const location = useLocation()
  const defaultForce = false
  const forceRef = useRef(defaultForce)
  const searchParams = new URLSearchParams(location.search)
  const isDebtView =
    searchParams.get('TypeAdvanced') === '4' &&
    searchParams.get('OrderAmountsPayableFrom') === '1' &&
    searchParams.get('OrderAmountsPayableTo') === '1000000000'
  const isClientsView = location.pathname.endsWith('/clients') && !isDebtView

  const fetchBirthdays = async (force = defaultForce) => {
    const { data } = await MembersAPI.memberBirthday({
      StockID: CrStocks?.ID,
      force
    })

    return data?.data
      ? data?.data.filter(
          x =>
            x.BirthDate &&
            moment(x.BirthDate).format('DD-MM') === moment().format('DD-MM')
        )
      : []
  }

  const BirthdaysQuery = useQuery({
    queryKey: ['MembersBirthday', { StockID: CrStocks?.ID }],
    queryFn: () => fetchBirthdays(forceRef.current)
  })
  const { data: Birthdays } = BirthdaysQuery

  const refetchBirthdays = async (force = defaultForce) => {
    forceRef.current = force

    try {
      return await BirthdaysQuery.refetch()
    } finally {
      forceRef.current = defaultForce
    }
  }

  window.top.refetchBirthdays = refetchBirthdays

  return (
    <div className="flex flex-col w-full h-full min-w-0 min-h-0 sm:p-5 p-4 max-w-[1920px] mx-auto font-number">
      <div className="flex flex-col gap-4 mb-4 shrink-0 xl:flex-row xl:items-center xl:justify-between xl:mb-5">
        <div>
          <nav className="flex" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-2">
              <li className="inline-flex items-center">
                <Link
                  to=""
                  className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-blue-600 dark:text-gray-400 dark:hover:text-white"
                >
                  Quản lý
                </Link>
              </li>
              <li>
                <div className="flex items-center">
                  <ChevronRightIcon className="w-3.5 text-muted2" />
                  <span className="ml-1 text-sm font-medium md:ml-2 dark:text-white">
                    Khách hàng
                  </span>
                </div>
              </li>
            </ol>
          </nav>
        </div>
        <div className="flex items-center w-full min-w-0 gap-2 pb-1 overflow-x-auto xl:w-auto font-number">
          <NavLink
            to=""
            end
            className={() =>
              clsx(
                'inline-flex items-center shrink-0 min-h-[44px] gap-2 px-3.5 py-2 whitespace-nowrap text-sm text-slate-700 border border-[#e2e8f0] rounded-lg hover:bg-slate-50 transition shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                isClientsView ? 'font-semibold bg-white' : 'text-gray-800'
              )
            }
          >
            Khách hàng
          </NavLink>

          <NavLink
            to="debt-schedule"
            className={({ isActive }) =>
              clsx(
                'inline-flex items-center shrink-0 min-h-[44px] gap-2 px-3.5 py-2 whitespace-nowrap text-sm text-slate-700 border border-[#e2e8f0] rounded-lg hover:bg-slate-50 transition shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                isActive ? 'bg-white font-semibold' : 'text-gray-800'
              )
            }
          >
            Lịch hẹn thanh toán
          </NavLink>
          <NavLink
            to={{
              pathname: '/management/clients',
              search:
                '?TypeAdvanced=4&OrderAmountsPayableFrom=1&OrderAmountsPayableTo=1000000000'
            }}
            className={() =>
              clsx(
                'inline-flex items-center shrink-0 min-h-[44px] gap-2 px-3.5 py-2 whitespace-nowrap text-sm text-slate-700 border border-[#e2e8f0] rounded-lg hover:bg-slate-50 transition shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                isDebtView ? 'font-semibold bg-white' : 'text-gray-800'
              )
            }
          >
            Công nợ
          </NavLink>
          <NavLink
            to="treatment-cards"
            className={({ isActive }) =>
              clsx(
                'inline-flex items-center shrink-0 min-h-[44px] gap-2 px-3.5 py-2 whitespace-nowrap text-sm text-slate-700 border border-[#e2e8f0] rounded-lg hover:bg-slate-50 transition shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                isActive ? 'bg-white font-semibold' : 'text-gray-800'
              )
            }
          >
            Thẻ liệu trình
          </NavLink>
          <NavLink
            to="money-cards"
            className={({ isActive }) =>
              clsx(
                'inline-flex items-center shrink-0 min-h-[44px] gap-2 px-3.5 py-2 whitespace-nowrap text-sm text-slate-700 border border-[#e2e8f0] rounded-lg hover:bg-slate-50 transition shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                isActive ? 'bg-white font-semibold' : 'text-gray-800'
              )
            }
          >
            Thẻ tiền
          </NavLink>
          <NavLink
            to="customer-notes"
            className={({ isActive }) =>
              clsx(
                'inline-flex items-center shrink-0 min-h-[44px] gap-2 px-3.5 py-2 whitespace-nowrap text-sm text-slate-700 border border-[#e2e8f0] rounded-lg hover:bg-slate-50 transition shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                isActive ? 'bg-white font-semibold' : 'text-gray-800'
              )
            }
          >
            Ghi chú
          </NavLink>
          <NavLink
            onClick={() => {
              refetchBirthdays(true)
              window?.top?.mbirth_open?.()
            }}
            className={({ isActive }) =>
              clsx(
                'inline-flex items-center shrink-0 min-h-[44px] gap-2 px-3.5 py-2 whitespace-nowrap text-sm text-slate-700 border border-[#e2e8f0] rounded-lg hover:bg-slate-50 transition shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]'
              )
            }
          >
            Sinh nhật
            {Birthdays?.length > 0 && (
              <div className="ml-2 px-1.5 pt-px text-[11px] leading-4 rounded-lg text-white font-number bg-danger font-bold border border-white">
                {Birthdays?.length}
              </div>
            )}
          </NavLink>
        </div>
      </div>
      <div className="flex flex-1 min-w-0 min-h-0">
        <Outlet />
      </div>
    </div>
  )
}

export default ManagementClients
