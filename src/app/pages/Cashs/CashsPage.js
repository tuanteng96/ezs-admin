import React from 'react'

import { CashsProvider } from './CashsContext'
import { CashComponent, SidebarCash } from './components'

function CashsPage(props) {
  return (
    <CashsProvider>
      <div className="flex h-full">
        <SidebarCash />
        <CashComponent />
      </div>
    </CashsProvider>
  )
}

export default CashsPage
