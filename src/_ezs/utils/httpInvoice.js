import axios from 'axios'
import { toast } from 'react-toastify'
import { getLocalStorage, storeLocalStorage } from './localStorage'

let invoiceTokenCache = getLocalStorage('v1tk_invoice') || ''

export const setInvoiceToken = token => {
  invoiceTokenCache = token || ''
  storeLocalStorage(invoiceTokenCache, 'v1tk_invoice')
}

const getInvoiceToken = () => invoiceTokenCache

class HttpInvoice {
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
        if (data?.error && !data?.result?.errorCode) {
          let errorResponse = data?.error ? JSON.parse(data.error) : null
          if (
            errorResponse?.errorCode === 'ValidationTokenCode' ||
            errorResponse?.errorCode === 'UnAuthorize' ||
            errorResponse?.errorCode === 'TokenExpiredCode'
          ) {
            data.result = {
              ...(data?.result || {}),
              ...errorResponse
            }
          }
        }

        if (
          (data?.result?.errorCode === 'ValidationTokenCode' ||
            data?.result?.errorCode === 'UnAuthorize' ||
            data?.result?.errorCode === 'TokenExpiredCode' ||
            !data?.data?.include) &&
          this.reloadCount < 3
        ) {
          this.reloadCount = this.reloadCount + 1

          const originalRequest = config
          let newData = originalRequest.data
            ? JSON.parse(originalRequest.data)
            : {}

          let appid = '{INVOICE_APPID_HDMISA}'
          let taxcode = '{INVOICE_TAXCODE_HDMISA}'
          let username = '{INVOICE_USERNAME_HDMISA}'
          let password = '{INVOICE_PASSWORD_HDMISA}'
          let ClientID = '[INVOICE_CLIENTID_HDMISA]'
          let ClientSecret = '[INVOICE_CLIENTSECRET_HDMISA]'

          if (
            window.InvoiceActive?.StockIDs &&
            window.InvoiceActive?.StockIDs !== '-1'
          ) {
            let prefix = window.InvoiceActive?.StockIDs.split(',').join('_')
            appid = `{${prefix}_INVOICE_APPID_HDMISA}`
            taxcode = `{${prefix}_INVOICE_TAXCODE_HDMISA}`
            username = `{${prefix}_INVOICE_USERNAME_HDMISA}`
            password = `{${prefix}_INVOICE_PASSWORD_HDMISA}`
            ClientID = `[${prefix}_INVOICE_CLIENTID_HDMISA]`
            ClientSecret = `[${prefix}_INVOICE_CLIENTSECRET_HDMISA]`
          }

          let rs = await axios.post(
            (!process.env.NODE_ENV || process.env.NODE_ENV === 'development'
              ? process.env.REACT_APP_API_URL
              : '') + '/api/v3/UrlAction@invoke',
            {
              url: window.ApiInvoice + '/invoice/token',
              headers: {
                'Content-Type': 'application/json',
                ClientID,
                ClientSecret
              },
              param: {},
              method: 'POST',
              include: 'ENV',
              body: {
                appid,
                taxcode,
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

          const newInvoiceToken = rs?.data?.result?.data || ''
          if (newInvoiceToken) {
            // update cache + localStorage
            setInvoiceToken(newInvoiceToken)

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

const httpInvoice = new HttpInvoice().instance
export default httpInvoice
