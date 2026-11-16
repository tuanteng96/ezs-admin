import { useId } from 'react'
import { useAuth } from '../core/Auth'
import { formatArray } from '../utils/formatArray'

//let KeyChanges = ['ReadApp', 'pos_mng']

const hasRolesAuth = data => {
  let newHasRoles = []
  if (data && data?.groups) {
    newHasRoles = data.groups.map(x => ({
      ...x,
      name: x.group + useId(),
      children: x.rights
        ? x.rights.map(r => ({
            ...r,
            name:
              r?.subs && r?.subs.length > 0 ? `${r.name}-${useId()}` : r.name, // + useId()
            children: r?.subs
              ? r?.subs.map(v => ({
                  ...v,
                  name: v.name
                }))
              : null
          }))
        : []
    }))
  }

  return { hasRoles: newHasRoles }
}

const getHasRole = (Roles, CrStocks) => {
  let hasRight = Roles?.hasRight || false
  let StockRoles = Roles?.stocksList
    ? Roles?.stocksList.map(x => ({ ...x, label: x.Title, value: x.ID }))
    : []

  if (hasRight && !Roles.IsAllStock) {
    hasRight = StockRoles.some(x => x.ID === CrStocks.ID)
  }

  if (Roles.name === 'DelApp' && typeof Roles.hasRight === 'undefined') {
    hasRight = false
  }

  return {
    hasRight,
    StockRoles,
    StockRolesAll: Roles?.IsAllStock
      ? [{ label: 'Hệ thống', value: 0 }, ...StockRoles]
      : StockRoles,
    StockRolesSystem: Roles?.IsAllStock
      ? [
          {
            label: 'Cơ sở tổng (Công ty)',
            value: 778,
            Title: 'Cơ sở tổng (Công ty)',
            ID: 778
          },
          ...StockRoles
        ]
      : StockRoles,
    IsStocks: Roles?.IsAllStock || false
  }
}

export const useRoles = nameRoles => {
  const isMultiple = Array.isArray(nameRoles)
  const { auth, CrStocks } = useAuth()
  let result = {}
  const { hasRoles } = hasRolesAuth(auth?.rightTree)

  if (!isMultiple) {
    const hasRolesItem = formatArray.findNodeByName(hasRoles, nameRoles)
    if (hasRolesItem) {
      result[nameRoles] = { ...getHasRole(hasRolesItem, CrStocks) }
    } else {
      result[nameRoles] = { hasRight: false, StockRoles: [] }
    }
  } else {
    for (let key of nameRoles) {
      const hasRolesItem = formatArray.findNodeByName(hasRoles, key)
      if (hasRolesItem) {
        result[key] = { ...getHasRole(hasRolesItem, CrStocks) }
      } else {
        result[key] = {
          hasRight: false,
          StockRoles: []
        }
      }
    }
  }
  return result
}
