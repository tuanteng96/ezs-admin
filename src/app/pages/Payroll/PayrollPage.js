import { ChevronRightIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'
import React, { lazy } from 'react'
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation
} from 'react-router-dom'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import SuspensedView from 'src/app/routing/SuspensedView'

const EmployeePayroll = lazy(() => import('./pages/EmployeePayroll'))
const EmployeePayroll2 = lazy(() => import('./pages/EmployeePayroll/index2.js'))
const EmployeePayroll3 = lazy(() => import('./pages/EmployeePayroll/index3.js'))
const PayrollReports = lazy(() => import('./pages/PayrollReports'))
const SalaryHold = lazy(() => import('./pages/SalaryHold'))

function PayrollPage(props) {
  const { GlobalConfig } = useLayout()
  let { pathname } = useLocation()

  let Title = 'Bảng lương nhân viên'

  if (pathname === '/payroll/salary-hold') {
    Title = 'Giữ lương nhân viên'
  }
  if (pathname === '/payroll/reports') {
    Title = 'Báo cáo lương'
  }

  return (
    <div
      className={clsx('w-full bg-site-app dark:bg-dark-app min-h-full px-4')}
    >
      <div className="max-w-screen-xl py-8 m-auto 2xl:max-w-screen-2xl">
        <div className="flex items-end justify-between mb-8">
          <div>
            <nav className="flex mb-2" aria-label="Breadcrumb">
              <ol className="inline-flex items-center space-x-1 md:space-x-2">
                <li className="inline-flex items-center">
                  <Link
                    to=""
                    className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-blue-600 dark:text-gray-400 dark:hover:text-white"
                  >
                    Nhân viên
                  </Link>
                </li>
                <li>
                  <div className="flex items-center">
                    <ChevronRightIcon className="w-3.5 text-muted2" />
                    <span className="ml-1 text-sm font-medium md:ml-2 dark:text-white">
                      Bảng lương
                    </span>
                  </div>
                </li>
              </ol>
            </nav>
            <div className="text-3xl font-extrabold dark:text-white">
              {Title}
            </div>
          </div>
          <div className="flex items-center gap-2 font-number">
            <NavLink
              to="employees"
              className={({ isActive }) =>
                clsx(
                  'rounded h-12 px-4 flex items-center hover:bg-primary hover:text-white transition-all font-medium shadow',
                  isActive ? 'bg-primary text-white' : 'bg-white text-gray-800'
                )
              }
            >
              Bảng lương
            </NavLink>
            <NavLink
              to="salary-hold"
              className={({ isActive }) =>
                clsx(
                  'rounded h-12 px-4 flex items-center hover:bg-primary hover:text-white transition-all font-medium shadow',
                  isActive ? 'bg-primary text-white' : 'bg-white text-gray-800'
                )
              }
            >
              Giữ lương
            </NavLink>
            <NavLink
              to="reports"
              className={({ isActive }) =>
                clsx(
                  'rounded h-12 px-4 flex items-center hover:bg-primary hover:text-white transition-all font-medium shadow',
                  isActive ? 'bg-primary text-white' : 'bg-white text-gray-800'
                )
              }
            >
              Báo cáo
            </NavLink>
          </div>
        </div>
        <Routes>
          <Route index element={<Navigate to="employees" />} />
          <Route
            path="employees"
            element={
              <SuspensedView>
                {!GlobalConfig?.Admin?.Nola_chinhsachluongchitiet ? (
                  <EmployeePayroll3 />
                ) : GlobalConfig?.Admin?.queen_chinhsachluongchitiet ? (
                  <EmployeePayroll2 />
                ) : (
                  <EmployeePayroll />
                )}
              </SuspensedView>
            }
          />
          <Route
            path="reports"
            element={
              <SuspensedView>
                <PayrollReports />
              </SuspensedView>
            }
          />
          <Route
            path="salary-hold"
            element={
              <SuspensedView>
                <SalaryHold />
              </SuspensedView>
            }
          />
        </Routes>
      </div>
    </div>
  )
}

export default PayrollPage
