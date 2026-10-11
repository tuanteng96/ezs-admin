import React, { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import SuspensedView from 'src/app/routing/SuspensedView'

const ManagementClients = lazy(() => import('./pages/Clients'))
const ClientsHome = lazy(() => import('./pages/Clients/pages/Home'))
const DebtPaymentSchedule = lazy(() =>
  import('./pages/Clients/pages/DebtPaymentSchedule')
)
const CustomerNotes = lazy(() => import('./pages/Clients/pages/CustomerNotes'))
const TreatmentCards = lazy(() =>
  import('./pages/Clients/pages/TreatmentCards')
)

const MoneyCards = lazy(() => import('./pages/Clients/pages/MoneyCards'))

const ManagementOrders = lazy(() => import('./pages/Orders'))
const OrdersHome = lazy(() => import('./pages/Orders/pages/Home'))

function ManagementPage(props) {
  return (
    <Routes>
      <Route>
        <Route index element={<Navigate to="clients" />} />
        <Route
          path="clients"
          element={
            <SuspensedView>
              <ManagementClients />
            </SuspensedView>
          }
        >
          <Route
            index
            element={
              <SuspensedView>
                <ClientsHome />
              </SuspensedView>
            }
          />
          <Route
            path="debt-schedule"
            element={
              <SuspensedView>
                <DebtPaymentSchedule />
              </SuspensedView>
            }
          />
          <Route
            path="treatment-cards"
            element={
              <SuspensedView>
                <TreatmentCards />
              </SuspensedView>
            }
          />
          <Route
            path="money-cards"
            element={
              <SuspensedView>
                <MoneyCards />
              </SuspensedView>
            }
          />
          <Route
            path="customer-notes"
            element={
              <SuspensedView>
                <CustomerNotes />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="orders"
          element={
            <SuspensedView>
              <ManagementOrders />
            </SuspensedView>
          }
        >
          <Route
            index
            element={
              <SuspensedView>
                <OrdersHome />
              </SuspensedView>
            }
          />
        </Route>
      </Route>
    </Routes>
  )
}

export default ManagementPage
