import { formatObject } from '../utils/formatObject'
import http from '../utils/http'

const OrdersAPI = {
  orderSearch: ({ Pi, Ps, Key = '' }) =>
    http.get(
      `/services/preview.aspx?cmd=search_order&key=${Key}&typeSearch=sell&ps=${Ps}&pi=${Pi}&searchId=4&IsOnlineNewOrder=0&From=&To=&StaffID=0&StockID=0&zero=0`
    ),
  orderDetail: ({ ID }) => http.get(`/api/v3/order23@get?orderid=${ID}`),
  orderDonate: ({ OrderID }) =>
    http.get(`/api/v3/orderAdmin?cmd=Order_gift23&OrderID=${OrderID}`),
  orderEndPay: ({ OrderID }) =>
    http.get(`/api/v3/orderAdmin?cmd=Order_endpay&OrderID=${OrderID}`),
  orderGetCOD: body =>
    http.post(`/api/v3/shipcode@getorder`, JSON.stringify(body)),
  orderUpdateCOD: body => http.post(`/api/v3/shipcode@update`, body),
  orderChangeMember: body => http.post(`/api/v3/OrderAdmin@changeMember`, body),
  orderFinish: body =>
    http.post(`/api/v3/Order23@finish`, JSON.stringify(body)),
  orderCancel: body =>
    http.post(`/services/preview.aspx?cmd=ORDER_CANCEL`, body),
  orderDelete: body =>
    http.post(`/api/v3/Order23@delete`, JSON.stringify(body)),

  postOrderItemBonus: data => {
    return http.post(`/api/v3/orderbonus?cmd=calc`, JSON.stringify(data))
  },
  changeCashOrderBonus: data => {
    return http.post(`/api/v3/SysAdminTools@cash`, JSON.stringify(data))
  },
  changeCashOrderDsBonus: data => {
    return http.post(
      `/api/v3/SysAdminTools@Orderitemuser`,
      JSON.stringify(data)
    )
  },
  invoiceInfo: data =>
    http.post(`/api/v3/Order23@InvoiceInfo`, JSON.stringify(data)),
  getOrderSalary: ({ data, query }) =>
    http.post(`/api/gl/select2?${formatObject.toQueryString(query)}`, data)
}

export default OrdersAPI
