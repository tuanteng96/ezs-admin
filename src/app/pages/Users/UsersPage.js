import React, { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { RoleAccess } from 'src/_ezs/layout/RoleAccess'
import SuspensedView from 'src/app/routing/SuspensedView'

const Home = lazy(() => import('./pages/Home'))
const RewardPenalty = lazy(() => import('./pages/RewardPenalty'))
const SalarySettings = lazy(() => import('./pages/SalarySettings'))

function UsersPage(props) {
  const { usrmng, thuong_phat, csluong_bangluong } = useRoles([
    'usrmng',
    'thuong_phat',
    'csluong_bangluong'
  ])
  return (
    <Routes>
      <Route element={<RoleAccess roles={usrmng?.hasRight} />}>
        <Route
          index
          element={
            <SuspensedView>
              <Home />
            </SuspensedView>
          }
        />
      </Route>
      <Route element={<RoleAccess roles={thuong_phat?.hasRight} />}>
        <Route
          path="reward-penalty"
          element={
            <SuspensedView>
              <RewardPenalty />
            </SuspensedView>
          }
        />
      </Route>
      <Route element={<RoleAccess roles={csluong_bangluong?.hasRight} />}>
        <Route
          path="salary-settings"
          element={
            <SuspensedView>
              <SalarySettings />
            </SuspensedView>
          }
        />
      </Route>
    </Routes>
  )
}

export default UsersPage
