import React, { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import SuspensedView from 'src/app/routing/SuspensedView'

// const ClientList = lazy(() => import('./pages/Home'))
const ClientAddEdit = lazy(() => import('./pages/AddEdit'))
const ClientViews = lazy(() => import('./pages/Views'))
const ClientViewWalletMoney = lazy(() => import('./pages/ViewWalletMoney'))
const ViewPay = lazy(() => import('./pages/ViewPay'))
const ViewOrders = lazy(() => import('./pages/ViewOrders'))
const ViewOrderDetail = lazy(() => import('./pages/ViewOrderDetail'))
const ViewDiaryHistory = lazy(() => import('./pages/ViewDiaryHistory'))
const SettingsPoint = lazy(() => import('./pages/SettingsPoint'))
const Reminder = lazy(() => import('./pages/Reminder'))
const TagsOrder = lazy(() => import('./pages/TagsOrder'))

function ClientsPage(props) {
  return (
    <>
      <Routes>
        <Route index element={<Navigate to="/calendar" />} />
        {/* <Route
          path="lists"
          element={
            <SuspensedView>
              <ClientList />
            </SuspensedView>
          }
        /> */}
        <Route
          path="add"
          element={
            <SuspensedView>
              <ClientAddEdit />
            </SuspensedView>
          }
        />
        <Route
          path="edit/:id"
          element={
            <SuspensedView>
              <ClientAddEdit />
            </SuspensedView>
          }
        />
        <Route
          path=":id"
          element={
            <SuspensedView>
              <ClientViews />
            </SuspensedView>
          }
        >
          <Route
            path="wallet-moneycard"
            element={
              <SuspensedView>
                <ClientViewWalletMoney />
              </SuspensedView>
            }
          />
          <Route
            path="pay"
            element={
              <SuspensedView>
                <ViewPay />
              </SuspensedView>
            }
          />
          <Route
            path="orders"
            element={
              <SuspensedView>
                <ViewOrders />
              </SuspensedView>
            }
          />
          <Route
            path="order/:orderId"
            element={
              <SuspensedView>
                <ViewOrderDetail />
              </SuspensedView>
            }
          />
          <Route
            path="diary-history"
            element={
              <SuspensedView>
                <ViewDiaryHistory />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="settings-point"
          element={
            <SuspensedView>
              <SettingsPoint />
            </SuspensedView>
          }
        />
        <Route
          path="remainder"
          element={
            <SuspensedView>
              <Reminder />
            </SuspensedView>
          }
        />
        <Route
          path="tags-order"
          element={
            <SuspensedView>
              <TagsOrder />
            </SuspensedView>
          }
        />
        <Route path="*" element={<Navigate to="/calendar" />} />
      </Routes>
    </>
  )
}

export default ClientsPage
