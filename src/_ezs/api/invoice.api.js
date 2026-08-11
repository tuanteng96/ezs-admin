import http from 'src/_ezs/utils/http'
import httpInvoice from '../utils/httpInvoice'
import httpInvoicePA from '../utils/httpInvoicePA'
import httpInvoiceSAAS from '../utils/httpInvoiceSAAS'

const InvoiceAPI = {
  urlActionBase: body =>
    http.post(`/api/v3/UrlAction@invoke`, JSON.stringify(body)),
  urlAction: body =>
    httpInvoice.post(`/api/v3/UrlAction@invoke`, JSON.stringify(body)),
  urlActionPA: body =>
    httpInvoicePA.post(`/api/v3/UrlAction@invoke`, JSON.stringify(body)),
  urlActionSAAS: body =>
    httpInvoiceSAAS.post(`/api/v3/UrlAction@invoke`, JSON.stringify(body)),
  getList: ({ osInvoice = '', ...body }) =>
    http.post(
      `/api/v3/order23@GetInvoice?osInvoice=${osInvoice}`,
      JSON.stringify(body)
    ),
  updateInvoiceIDs: body =>
    http.post(
      `/api/v3/order23@SetInvoice?osInvoice=${body.osInvoice}`,
      JSON.stringify(body)
    ),
  createRefId: body =>
    http.post(
      `/api/v3/order23@CreateInvoice?osInvoice=${body.osInvoice}`,
      JSON.stringify(body)
    ),
  getENV: () => http.get('/api/v3/BrandGlobal@ENVGET'),
  saveENV: body => http.post('/api/v3/BrandGlobal@ENVSAVE', body), // {ENV: {value}}
  orderCompany: body => http.post('/api/v3/Order23@InvoiceInfo', body)
}

export default InvoiceAPI
