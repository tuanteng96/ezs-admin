import React, { lazy } from 'react'
import { Route, Routes } from 'react-router'
import SuspensedView from 'src/app/routing/SuspensedView'

const ManagementClients = lazy(() => import('./pages/Clients'))

function ManagementPage(props) {
  return (
    <Routes>
      <Route>
        <Route
          index
          element={
            <SuspensedView>
              <ManagementClients />
            </SuspensedView>
          }
        />
        <Route
          path="clients"
          element={
            <SuspensedView>
              <ManagementClients />
            </SuspensedView>
          }
        />
      </Route>
    </Routes>
  )
}

export default ManagementPage
