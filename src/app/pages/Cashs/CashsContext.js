import {
  BanknotesIcon,
  ClipboardIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline'
import React, { createContext, useContext, useState } from 'react'
import { useRoles } from 'src/_ezs/hooks/useRoles'

export const CASH_TAGS = [
  {
    Title: 'Tất cả thu - chi',
    Type: 'ALL',
    Icon: () => <ClipboardIcon className="w-5" />
  },
  {
    Title: 'Thu',
    Type: 'THU',
    Icon: () => <BanknotesIcon className="w-5" />,
    Options: [
      {
        ID: 2041,
        Title: 'THU',
        label: 'Thu',
        value: 2041,
        isAdd: true
        //hiddenSidebar: true
      },
      {
        ID: 2037,
        Title: 'THU_NAP_VI',
        label: 'Thu nạp ví',
        value: 2037,
        isAdd: false
      },
      {
        ID: 2034,
        Title: 'THU_BAN_HANG',
        label: 'Thu bán hàng',
        value: 2034,
        isAdd: false
      },
      {
        ID: 2058,
        Title: 'THU_GIU_LUONG',
        label: 'Thu giữ lương',
        value: 2058,
        isAdd: false,
        advanced: true
      },
      {
        ID: 2044,
        Title: 'THU_HOAN_UNG',
        label: 'Thu hoàn ứng',
        value: 2044,
        isAdd: true,
        advanced: true
      },
      {
        ID: 2042,
        Title: 'THU_XUAT_KHO',
        label: 'Thu xuất kho',
        value: 2042,
        isAdd: false,
        advanced: true
      }
    ]
  },
  {
    Title: 'Chi',
    Type: 'CHI',
    Icon: () => <CurrencyDollarIcon className="w-5" />,
    Options: [
      {
        ID: 2049,
        Title: 'CHI',
        label: 'Chi',
        value: 2049,
        isAdd: true
        //hiddenSidebar: true
      },
      {
        ID: 2038,
        Title: 'CHI_TRA_VI',
        label: 'Chi trả ví',
        value: 2038,
        isAdd: false
      },
      {
        ID: 2052,
        Title: 'CHI_TAM_UNG',
        label: 'Chi tạm ứng',
        value: 2052,
        isAdd: true
      },
      {
        ID: 2059,
        Title: 'CHI_GIU_LUONG',
        label: 'Chi giữ lương',
        value: 2059,
        isAdd: false,
        advanced: true
      },
      {
        ID: 2040,
        Title: 'CHI_LUONG',
        label: 'Chi lương',
        value: 2040,
        isAdd: false,
        advanced: true
      },
      {
        ID: 2050,
        Title: 'CHI_NHAP_KHO',
        label: 'Chi nhập kho',
        value: 2050,
        isAdd: false,
        advanced: true
      }
    ]
  }
]

const CashsContext = createContext(null)

function CashsProvider({ children }) {
  const { tong_hop } = useRoles(['tong_hop'])

  const [TagCash, setTagCash] = useState(
    tong_hop?.hasRight
      ? CASH_TAGS
      : CASH_TAGS.map(x => {
          let obj = { ...x }
          if (!x?.Options) return obj
          obj.Options = obj.Options.filter(x => !x?.advanced)
          return obj
        })
  )
  const [active, setActive] = useState(CASH_TAGS[0] || null)

  return (
    <CashsContext.Provider
      value={{
        TagCash,
        setTagCash,
        active,
        setActive
      }}
    >
      {children}
    </CashsContext.Provider>
  )
}

function useCashs() {
  const context = useContext(CashsContext)

  if (!context) {
    throw new Error('useCashs must be used within CashsProvider')
  }

  return context
}

export { CashsProvider, useCashs }
