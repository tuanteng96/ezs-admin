import React, { lazy } from 'react'
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom'
import { MasterLayout } from 'src/_ezs/layout/MasterLayout'
import SuspensedView from './SuspensedView'
import { RoleAccess } from 'src/_ezs/layout/RoleAccess'
import { useRoles } from 'src/_ezs/hooks/useRoles'

const CashsPage = lazy(() => import('../pages/Cashs'))
const ManagementPage = lazy(() => import('../pages/Management'))
const CustomerBenefitsPage = lazy(() => import('../pages/CustomerBenefits'))
const ProfilePage = lazy(() => import('../pages/Profile'))
const DashboardPage = lazy(() => import('../pages/Dashboard'))
const CalendarPage = lazy(() => import('../pages/Calendar'))
const BannersPage = lazy(() => import('../pages/Banners'))
const PostsPage = lazy(() => import('../pages/Posts'))
const UsersPage = lazy(() => import('../pages/Users'))
const MassagePage = lazy(() => import('../pages/Massage'))
const CheckinPage = lazy(() => import('../pages/Checkin'))
const ClientsPage = lazy(() => import('../pages/Clients'))
const AppointmentsPage = lazy(() => import('../pages/Appointments'))
const CataloguePage = lazy(() => import('../pages/Catalogue'))
const ProdsPage = lazy(() => import('../pages/Prods'))
const PayrollPage = lazy(() => import('../pages/Payroll'))
const NotificationsPage = lazy(() => import('../pages/Notifications'))
const SettingsPage = lazy(() => import('../pages/Settings'))
const ElectronicInvoicePage = lazy(() => import('../pages/ElectronicInvoice'))
const PromotionsPage = lazy(() => import('../pages/Promotions'))
const SearchPage = lazy(() => import('../pages/Search'))
const UnauthorizedPage = lazy(() => import('../pages/Unauthorized'))
const TasksPage = lazy(() => import('../pages/Tasks'))
const SocialChatPage = lazy(() => import('../pages/SocialChat'))

function PrivateRoutes(props) {
  const [searchParams] = useSearchParams()
  const {
    pos_mng,
    notification,
    thu_chi,
    tong_hop,
    ReadApp_type,
    ReadCate,
    csluong_bangluong,
    promotion_member,
    promotion,
    usertodo_usertodo
  } = useRoles([
    'pos_mng',
    'notification',
    'thu_chi',
    'tong_hop',
    'ReadApp_type',
    'ReadCate',
    'csluong_bangluong',
    'promotion_member',
    'promotion',
    'usertodo_usertodo'
  ])

  return (
    <Routes>
      <Route element={<MasterLayout />}>
        <Route
          path="auth/*"
          element={<Navigate to={searchParams.get('prev') || '/dashboard'} />}
        />
        <Route element={<RoleAccess roles={usertodo_usertodo.hasRight} />}>
          <Route
            path="tasks/*"
            element={
              <SuspensedView>
                <TasksPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="social-chat"
          element={
            <SuspensedView>
              <SocialChatPage />
            </SuspensedView>
          }
        />
        <Route
          path="profile"
          element={
            <SuspensedView>
              <ProfilePage />
            </SuspensedView>
          }
        />

        <Route
          path="dashboard"
          element={
            <SuspensedView>
              <DashboardPage />
            </SuspensedView>
          }
        />

        <Route element={<RoleAccess roles={pos_mng.hasRight} />}>
          <Route
            path="management/*"
            element={
              <SuspensedView>
                <ManagementPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route element={<RoleAccess roles={pos_mng.hasRight} />}>
          <Route
            path="calendar/*"
            element={
              <SuspensedView>
                <CalendarPage />
              </SuspensedView>
            }
          />
        </Route>

        <Route
          path="clients/*"
          element={
            <SuspensedView>
              <ClientsPage />
            </SuspensedView>
          }
        />
        <Route
          path="users/*"
          element={
            <SuspensedView>
              <UsersPage />
            </SuspensedView>
          }
        />
        <Route element={<RoleAccess roles={csluong_bangluong.hasRight} />}>
          <Route
            path="payroll/*"
            element={
              <SuspensedView>
                <PayrollPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route element={<RoleAccess roles={promotion_member?.hasRight} />}>
          <Route
            path="customer-benefits/*"
            element={
              <SuspensedView>
                <CustomerBenefitsPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="massage/*"
          element={
            <SuspensedView>
              <MassagePage />
            </SuspensedView>
          }
        />

        <Route
          path="checkin/*"
          element={
            <SuspensedView>
              <CheckinPage />
            </SuspensedView>
          }
        />

        <Route element={<RoleAccess roles={pos_mng.hasRight} />}>
          <Route
            path="appointments/*"
            element={
              <SuspensedView>
                <AppointmentsPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route path="banners/*" element={<BannersPage />} />
        <Route path="posts/*" element={<PostsPage />} />
        <Route path="catalogue/*" element={<CataloguePage />} />
        <Route
          element={<RoleAccess roles={thu_chi.hasRight || tong_hop.hasRight} />}
        >
          <Route path="cashs/*" element={<CashsPage />} />
        </Route>
        <Route element={<RoleAccess roles={promotion.hasRight} />}>
          <Route path="promotions/*" element={<PromotionsPage />} />
        </Route>

        <Route
          element={
            <RoleAccess roles={ReadCate?.hasRight || ReadApp_type?.hasRight} />
          }
        >
          <Route path="prods/*" element={<ProdsPage />} />
        </Route>

        <Route element={<RoleAccess roles={thu_chi.hasRight} />}>
          <Route
            path="electronic-invoice/*"
            element={<ElectronicInvoicePage />}
          />
        </Route>

        <Route element={<RoleAccess roles={notification.hasRight} />}>
          <Route
            path="notifications/*"
            element={
              <SuspensedView>
                <NotificationsPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="settings/*"
          element={
            <SuspensedView>
              <SettingsPage />
            </SuspensedView>
          }
        />
        <Route
          path="search"
          element={
            <SuspensedView>
              <SearchPage />
            </SuspensedView>
          }
        />
        <Route
          path="unauthorized"
          element={
            <SuspensedView>
              <UnauthorizedPage />
            </SuspensedView>
          }
        />
      </Route>
    </Routes>
  )
}

export default PrivateRoutes
