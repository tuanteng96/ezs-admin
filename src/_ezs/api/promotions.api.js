import { formatObject } from '../utils/formatObject'
import http from '../utils/http'

const PromotionsAPI = {
  getListCampaigns: body =>
    http.post(`/api/v3/pp22?${formatObject.toQueryString(body)}`),
  getPromotionSetupId: body => http.post(`/api/v3/pp22?cmd=getids`, body),
  addEditCampaigns: body => http.post(`/api/v3/pp22?cmd=save`, body),
  deleteCampaigns: body => http.post(`/api/v3/pp22?cmd=delete`, body),
  getListVouchers: body =>
    http.post(`/api/v3/voucher?${formatObject.toQueryString(body)}`),
  getVouchersSetupId: body => http.post(`/api/v3/pp22?cmd=getids`, body),
  addEditVouchers: body => http.post(`/api/v3/voucher?cmd=save`, body),
  deleteVouchers: body => http.post(`/api/v3/voucher?cmd=delete`, body),
  setGroupVouchers: ({ GroupID, VoucherID }) =>
    http.get(
      `/api/v3/voucher?cmd=GroupMember&GroupID=${GroupID}&VoucherID=${VoucherID}`
    ),
  downloadVouchers: body =>
    http.get(`/api/v3/voucherExcel?${formatObject.toQueryString(body)}`)
}

export default PromotionsAPI
