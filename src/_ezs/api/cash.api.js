import http from '../utils/http'

const CashAPI = {
  listCashs: params =>
    http.get(`/api/v3/cash`, {
      params
    }),
  addEditCashs: data => http.post(`/api/v3/cash?cmd=save`, data),
  deleteCashs: data => http.post(`/api/v3/cash?cmd=delete`, data),
  withSourceCashs: data => http.post(`/api/v3/cash?cmd=get_with_source`, data),
  IndexOrderCash: data => http.post(`/api/v3/cash?cmd=IndexOrderCash`, data),
  getWithSource: data => http.post(`/api/v3/cash?cmd=get_with_source`, data),
  getDetailCash: CashID =>
    http.get(`/services/detail.aspx?cmd=cash_detail&cashid=${CashID}`),
  getMemberCashWallet: MemberID =>
    http.get(`/services/detail.aspx?cmd=member&memberid=${MemberID}`),
  getCashIE: data => http.post(`/api/v3/Whouse3@GetId`, JSON.stringify(data)),
  addCashs25: data => http.post(`/api/v3/cash25@Insert`, JSON.stringify(data))
}

export default CashAPI
