import axios from 'axios'
import { toast } from 'react-toastify'
import { getLocalStorage, storeLocalStorage } from './localStorage'

let invoiceTokenCache = getLocalStorage('v1tk_invoiceSAAS') || ''

export const setInvoiceTokenSAAS = token => {
  invoiceTokenCache = token || ''
  storeLocalStorage(invoiceTokenCache, 'v1tk_invoiceSAAS')
}

const getInvoiceToken = () => invoiceTokenCache

class HttpInvoiceSAAS {
  constructor() {
    this.accessToken = window?.top?.token || getLocalStorage('access_token')
    this.accessTokenInvoice = getLocalStorage('v1tk_invoiceSAAS') || ''

    this.reloadCount = 1
    this.instance = axios.create({
      baseURL:
        !process.env.NODE_ENV || process.env.NODE_ENV === 'development'
          ? process.env.REACT_APP_API_URL
          : '',
      timeout: 50000,
      headers: {
        'content-type': 'application/json'
      },
      withCredentials: true
    })
    this.instance.interceptors.request.use(
      config => {
        if (this.accessToken) {
          config.headers.Authorization = 'Bearer ' + this.accessToken
        }

        const invoiceToken = getInvoiceToken()

        if (invoiceToken) {
          let newData = config.data ? JSON.parse(config.data) : {}
          newData['headers']['Authorization'] = invoiceToken

          config.data = newData
        }
        return config
      },
      error => {
        return Promise.reject(error)
      }
    )
    // Add response interceptor
    this.instance.interceptors.response.use(
      async ({ data, config, ...response }) => {
        if (data?.error && this.reloadCount < 3) {
          this.reloadCount = this.reloadCount + 1
          const originalRequest = config
          let newData = originalRequest.data
            ? JSON.parse(originalRequest.data)
            : {}

          let username = '{INVOICE_USER_HDVNPTSAAS}'
          let password = '{INVOICE_PASSWORD_HDVNPTSAAS}'

          if (
            window.InvoiceActive?.StockIDs &&
            window.InvoiceActive?.StockIDs !== '-1'
          ) {
            let prefix = window.InvoiceActive?.StockIDs.split(',').join('_')
            username = `{${prefix}_INVOICE_USER_HDVNPTSAAS}`
            password = `{${prefix}_INVOICE_PASSWORD_HDVNPTSAAS}`
          }

          let rs = await axios.post(
            (!process.env.NODE_ENV || process.env.NODE_ENV === 'development'
              ? process.env.REACT_APP_API_URL
              : '') + '/api/v3/UrlAction@invoke',
            {
              url: window.ApiInvoice + '/admin-api/api/v1/saas/auth',
              headers: {},
              param: {},
              method: 'POST',
              include: 'ENV',
              body: {
                username,
                password
              },
              resultType: 'json'
            },
            {
              headers: {
                Authorization: 'Bearer ' + this.accessToken
              }
            }
          )

          const newInvoiceToken = rs?.data?.result?.data?.access_token || ''
          if (newInvoiceToken) {
            // update cache + localStorage
            setInvoiceTokenSAAS(newInvoiceToken)

            newData['headers']['Authorization'] = 'Bearer ' + newInvoiceToken
          }

          let response = await this.instance({
            ...originalRequest,
            data: JSON.stringify(newData)
          })
          return response
        } else {
          this.reloadCount = 1
          return {
            data
          }
        }
      },
      error => {
        toast.error(error.message)
        return Promise.reject(error)
      }
    )
  }
}

const httpInvoiceSAAS = new HttpInvoiceSAAS().instance
export default httpInvoiceSAAS
