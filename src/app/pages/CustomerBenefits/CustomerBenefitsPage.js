import React, { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import SuspensedView from 'src/app/routing/SuspensedView'

const GroupsPage = lazy(() => import('./pages/Groups'))
const AffiliatePage = lazy(() => import('./pages/Affiliate'))
const LoyaltyPage = lazy(() => import('./pages/Loyalty'))
const OthersPage = lazy(() => import('./pages/Others'))

function CustomerBenefitsPage(props) {
  return (
    <>
      <Routes>
        <Route index element={<Navigate to="groups" />} />

        <Route
          path="groups"
          element={
            <SuspensedView>
              <GroupsPage />
            </SuspensedView>
          }
        />
        <Route
          path="affiliate"
          element={
            <SuspensedView>
              <AffiliatePage />
            </SuspensedView>
          }
        />
        <Route
          path="loyalty"
          element={
            <SuspensedView>
              <LoyaltyPage />
            </SuspensedView>
          }
        />
        <Route
          path="others"
          element={
            <SuspensedView>
              <OthersPage />
            </SuspensedView>
          }
        />

        <Route path="*" element={<Navigate to="groups" />} />
      </Routes>
    </>
  )
}

export default CustomerBenefitsPage
