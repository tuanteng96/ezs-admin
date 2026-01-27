import React, { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import SuspensedView from 'src/app/routing/SuspensedView'

const Campaigns = lazy(() => import('./pages/Campaigns'))
const Vouchers = lazy(() => import('./pages/Vouchers'))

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
        {/* <Route path="*" element={<Navigate to="/calendar" />} /> */}
      </Routes>
    </>
  )
}

export default PromotionsPage
