import React, { lazy, useEffect, useRef } from 'react'
import { ProdsLayout } from './ProdsLayout'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import SuspensedView from 'src/app/routing/SuspensedView'

const ProductsPage = lazy(() => import('./pages/Products'))
const ServicesPage = lazy(() => import('./pages/Services'))
const MaterialsPage = lazy(() => import('./pages/Materials'))
const FeesPage = lazy(() => import('./pages/Fees'))
const MoneyCardPage = lazy(() => import('./pages/MoneyCard'))

function ProdsPage(props) {
  const { updateLoadingContent } = useLayout()

  useEffect(() => {
    updateLoadingContent(true)

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const { pathname } = useLocation()
  const isFirstLoadRef = useRef(true)

  const params = new URLSearchParams(window.top.location.search)

  const page = params.get('page')

  let defaultPath = ''

  if (page) {
    defaultPath = page
  }

  const redirectPath = defaultPath
  const catalogueRedirectPath = redirectPath ? `/prods/${redirectPath}` : null

  if (isFirstLoadRef.current && page && pathname !== catalogueRedirectPath) {
    isFirstLoadRef.current = false
    return <Navigate to={catalogueRedirectPath} replace />
  }

  isFirstLoadRef.current = false

  return (
    <Routes>
      <Route element={<ProdsLayout />}>
        <Route index element={<Navigate to="san-pham/794" />} />
        <Route
          path="san-pham/:CateID"
          element={
            <SuspensedView>
              <ProductsPage />
            </SuspensedView>
          }
        >
          <Route
            path=":CateSubID"
            element={
              <SuspensedView>
                <ProductsPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="dich-vu/:CateID"
          element={
            <SuspensedView>
              <ServicesPage />
            </SuspensedView>
          }
        >
          <Route
            path=":CateSubID"
            element={
              <SuspensedView>
                <ServicesPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="the-tien/:CateID"
          element={
            <SuspensedView>
              <MoneyCardPage />
            </SuspensedView>
          }
        >
          <Route
            path=":CateSubID"
            element={
              <SuspensedView>
                <MoneyCardPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="phu-phi/:CateID"
          element={
            <SuspensedView>
              <FeesPage />
            </SuspensedView>
          }
        >
          <Route
            path=":CateSubID"
            element={
              <SuspensedView>
                <FeesPage />
              </SuspensedView>
            }
          />
        </Route>
        <Route
          path="nvl/:CateID"
          element={
            <SuspensedView>
              <MaterialsPage />
            </SuspensedView>
          }
        >
          <Route
            path=":CateSubID"
            element={
              <SuspensedView>
                <MaterialsPage />
              </SuspensedView>
            }
          />
        </Route>
      </Route>
    </Routes>
  )
}

export default ProdsPage
