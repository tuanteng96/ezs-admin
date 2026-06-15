import React, { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import SuspensedView from 'src/app/routing/SuspensedView'

const ManagementClients = lazy(() => import('./pages/Clients'))
const ClientsHome = lazy(() => import('./pages/Clients/pages/Home'))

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
        </Route>
      </Route>
    </Routes>
  )
}

export default ManagementPage
