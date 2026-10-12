function summarizeServices(services, ownerID) {
  return services.reduce(
    (totals, service) => {
      totals.total += 1
      if (Number(service.IsPending) === 1) {
        totals.deleted += 1
      } else if (
        service.MemberID &&
        ownerID &&
        Number(service.MemberID) !== Number(ownerID)
      ) {
        totals.transferred += 1
      } else if (service.Status === 'done') {
        totals.used += 1
      } else {
        totals.remaining += 1
      }
      return totals
    },
    { total: 0, used: 0, deleted: 0, transferred: 0, remaining: 0 }
  )
}

export function getTreatmentCardDetails(services = [], memberID, senderID) {
  const items = services.filter(service => service.MemberID === memberID)
  const groups = new Map()

  for (const service of services) {
    if (service.MemberID === memberID) continue
    let member = service.MemberInfo
    if (typeof member === 'string') {
      try {
        member = JSON.parse(member)
      } catch {
        member = null
      }
    }
    const id = Number(member?.ID || service.MemberID)
    if (!id) continue
    if (!groups.has(id)) groups.set(id, { ID: id, FullName: '', services: [] })
    const group = groups.get(id)
    if (member?.FullName) group.FullName = member.FullName
    group.services.push(service)
  }

  return {
    items,
    summary: summarizeServices(items, senderID),
    otherMembers: Array.from(groups.values(), group => ({
      ID: group.ID,
      FullName: group.FullName,
      summary: summarizeServices(group.services, group.ID)
    }))
  }
}
