import React, { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { RoleAccess } from 'src/_ezs/layout/RoleAccess'
import SuspensedView from 'src/app/routing/SuspensedView'

const Home = lazy(() => import('./pages/Home'))
const ShiftWork = lazy(() => import('./pages/ShiftWork'))
const ShiftWorkPreview = lazy(() => import('./pages/ShiftWorkPreview'))
const ExtraSalary = lazy(() => import('./pages/ExtraSalary'))
const SalesKPI = lazy(() => import('./pages/SalesKPI'))
const TourKPIConfig = lazy(() => import('./pages/TourKPIConfig'))
const PointVoucher = lazy(() => import('./pages/PointVoucher'))
const StarExchange = lazy(() => import('./pages/StarExchange'))
const SalesKPIClassify = lazy(() => import('./pages/SalesKPI/SalesKPIClassify'))
const BusinessEstablishment = lazy(() =>
  import('./pages/BusinessEstablishment')
)
const OrderCommissionBonus = lazy(() => import('./pages/OrderCommissionBonus'))
const ConfigurationGlobal = lazy(() => import('./pages/ConfigurationGlobal'))

function SettingsPage(props) {
  const { kpi_doanhso, kho, kpi_luongtour } = useRoles([
    'kpi_doanhso',
    'kho',
    'kpi_luongtour'
  ])
  return (
    <Routes>
      <Route
        index
        element={
          <SuspensedView>
            <Home />
          </SuspensedView>
        }
      />
      <Route
        path="shift-work/:month"
        element={
          <SuspensedView>
            <ShiftWorkPreview />
          </SuspensedView>
        }
      />
      <Route
        path="shift-work"
        element={
          <SuspensedView>
            <ShiftWork />
          </SuspensedView>
        }
      />
      <Route
        path="extra-salary"
        element={
          <SuspensedView>
            <ExtraSalary />
          </SuspensedView>
        }
      />
      <Route
        path="point-voucher"
        element={
          <SuspensedView>
            <PointVoucher />
          </SuspensedView>
        }
      />

      <Route
        path="star-exchange"
        element={
          <SuspensedView>
            <StarExchange />
          </SuspensedView>
        }
      />
      <Route element={<RoleAccess roles={kpi_doanhso.hasRight} />}>
        <Route
          path="sales-kpi"
          element={
            <SuspensedView>
              <SalesKPI />
            </SuspensedView>
          }
        >
          <Route
            path="classify"
            element={
              <SuspensedView>
                <SalesKPIClassify />
              </SuspensedView>
            }
          />
        </Route>
      </Route>
      <Route element={<RoleAccess roles={kpi_luongtour.hasRight} />}>
        <Route
          path="tour-kpi-config"
          element={
            <SuspensedView>
              <TourKPIConfig />
            </SuspensedView>
          }
        ></Route>
      </Route>

      <Route element={<RoleAccess roles={kho.hasRight} />}>
        <Route
          path="business-establishment"
          element={
            <SuspensedView>
              <BusinessEstablishment />
            </SuspensedView>
          }
        />
      </Route>
      <Route
        path="order-commission-bonus"
        element={
          <SuspensedView>
            <OrderCommissionBonus />
          </SuspensedView>
        }
      />
      <Route
        path="configuration-global"
        element={
          <SuspensedView>
            <ConfigurationGlobal />
          </SuspensedView>
        }
      />
    </Routes>
  )
}

export default SettingsPage
