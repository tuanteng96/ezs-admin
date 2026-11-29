export function getWarehouseScalePdfLink(other) {
  return String(other ?? '').match(
    /\[CAN_KHO_PDF\](\/upload\/image\/(?:[\w-]+\/)+[\w.-]+\.pdf)\[\/CAN_KHO_PDF\]/i
  )?.[1]
}
