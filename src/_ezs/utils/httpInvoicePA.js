import axios from 'axios'
import { toast } from 'react-toastify'
import { getLocalStorage, storeLocalStorage } from './localStorage'

let invoiceTokenCache = getLocalStorage('v1tk_invoicePA') || ''

export const setInvoiceTokenPA = token => {
  invoiceTokenCache = token || ''
  storeLocalStorage(invoiceTokenCache, 'v1tk_invoicePA')
}

const getInvoiceToken = () => invoiceTokenCache

class HttpInvoicePA {
  constructor() {
    this.accessToken = window?.top?.token || getLocalStorage('access_token')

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
          newData['headers']['Authorization'] = 'Bearer ' + invoiceToken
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
        if (
          (data?.error ||
            data?.result?.error ||
            data?.result?.status === 404) &&
          this.reloadCount < 3
        ) {
          this.reloadCount = this.reloadCount + 1
          const originalRequest = config
          let newData = originalRequest.data
            ? JSON.parse(originalRequest.data)
            : {}

          let client_id = '{INVOICE_APPID_HDPAVN}'
          let client_secret = '{INVOICE_SECRET_HDPAVN}'

          if (
            window.InvoiceActive?.StockIDs &&
            window.InvoiceActive?.StockIDs !== '-1'
          ) {
            let prefix = window.InvoiceActive?.StockIDs.split(',').join('_')
            client_id = `{${prefix}_INVOICE_APPID_HDPAVN}`
            client_secret = `{${prefix}_INVOICE_SECRET_HDPAVN}`
          }

          let rs = await axios.post(
            (!process.env.NODE_ENV || process.env.NODE_ENV === 'development'
              ? process.env.REACT_APP_API_URL
              : '') + '/api/v3/UrlAction@invoke',
            {
              url: window.ApiInvoice + '/oauth/token',
              headers: {
                'Content-Type': 'application/json'
              },
              param: {},
              method: 'POST',
              include: 'ENV',
              body: {
                client_id,
                client_secret,
                grant_type: 'client_credentials',
                scope: 'create-invoice invoice-lookup'
              },
              resultType: 'json'
            },
            {
              headers: {
                Authorization: 'Bearer ' + this.accessToken
              }
            }
          )

          const newInvoiceToken = rs?.data?.result?.access_token || ''
          if (newInvoiceToken) {
            // update cache + localStorage
            setInvoiceTokenPA(newInvoiceToken)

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

const httpInvoicePA = new HttpInvoicePA().instance
export default httpInvoicePA
