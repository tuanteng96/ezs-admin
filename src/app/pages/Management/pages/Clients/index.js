import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import moment from 'moment'
import React, { useRef } from 'react'
import { Outlet } from 'react-router'
import { Link, NavLink } from 'react-router-dom'
import MembersAPI from 'src/_ezs/api/members.api'
import { useAuth } from 'src/_ezs/core/Auth'

function ManagementClients(props) {
  const { CrStocks } = useAuth()
  const defaultForce = false
  const forceRef = useRef(defaultForce)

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
    <div className="flex flex-col h-full min-h-0 sm:p-5 p-4 max-w-[1920px] mx-auto font-number">
      <div className="flex items-end justify-between mb-8">
        <div>
          <nav className="flex mb-2" aria-label="Breadcrumb">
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
          <div className="text-3xl font-extrabold dark:text-white">
            Danh sách khách hàng
          </div>
        </div>
        <div className="flex items-center gap-2 font-number">
          <NavLink
            to=""
            className={({ isActive }) =>
              clsx(
                'rounded h-12 px-4 flex items-center hover:bg-primary hover:text-white transition-all font-medium shadow',
                isActive ? 'bg-primary text-white' : 'bg-white text-gray-800'
              )
            }
          >
            Khách hàng
          </NavLink>
          <NavLink
            onClick={() => {
              refetchBirthdays(true)
              window?.top?.mbirth_open?.()
            }}
            className={({ isActive }) =>
              clsx(
                'rounded h-12 px-4 flex items-center hover:bg-primary hover:text-white transition-all font-medium shadow bg-white text-gray-800'
              )
            }
          >
            Sinh nhật hôm nay
            {Birthdays?.length > 0 && (
              <div className="ml-2 px-1.5 pt-px text-[11px] leading-4 rounded-lg text-white font-number bg-danger font-bold border border-white">
                {Birthdays?.length}
              </div>
            )}
          </NavLink>
        </div>
      </div>
      <div className="flex flex-1 min-h-0">
        <Outlet />
      </div>
    </div>
  )
}

export default ManagementClients
