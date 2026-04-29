import React, { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import SuspensedView from 'src/app/routing/SuspensedView'

const Campaigns = lazy(() => import('./pages/Campaigns'))
const Vouchers = lazy(() => import('./pages/Vouchers'))
const Minigames = lazy(() => import('./pages/Minigames'))

function PromotionsPage(props) {
  return (
    <>
      <Routes>
        {/* <Route index element={<Navigate to="/calendar" />} /> */}
        <Route
          path="campaigns"
          element={
            <SuspensedView>
              <Campaigns />
            </SuspensedView>
          }
        />
        <Route
          path="vouchers"
          element={
            <SuspensedView>
              <Vouchers />
            </SuspensedView>
          }
        />
        <Route
          path="minigames"
          element={
            <SuspensedView>
              <Minigames />
            </SuspensedView>
          }
        />
        {/* <Route path="*" element={<Navigate to="/calendar" />} /> */}
      </Routes>
    </>
  )
}

export default PromotionsPage
