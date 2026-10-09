import { ChevronRightIcon } from '@heroicons/react/24/outline'
import React from 'react'
import { Outlet } from 'react-router'
import { Link } from 'react-router-dom'

function ManagementOrders(props) {
  return (
    <div className="flex flex-col w-full h-full min-w-0 min-h-0 sm:p-5 p-4 max-w-[1920px] mx-auto font-number">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 shrink-0 sm:mb-5">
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
                    Đơn hàng
                  </span>
                </div>
              </li>
            </ol>
          </nav>
        </div>
      </div>
      <div className="flex flex-1 min-w-0 min-h-0">
        <Outlet />
      </div>
    </div>
  )
}

export default ManagementOrders
