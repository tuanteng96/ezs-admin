import axios from 'axios'
import { toast } from 'react-toastify'
import { getLocalStorage, storeLocalStorage } from './localStorage'

let invoiceTokenCache = getLocalStorage('v1tk_invoice') || ''
let invoiceTokenWebCache = getLocalStorage('v1tk_web_invoice') || ''

export const setInvoiceToken = token => {
  invoiceTokenCache = token || ''
  storeLocalStorage(invoiceTokenCache, 'v1tk_invoice')
}

export const setInvoiceWebToken = token => {
  invoiceTokenWebCache = token || ''
  storeLocalStorage(invoiceTokenWebCache, 'v1tk_web_invoice')
}

const getInvoiceToken = () => invoiceTokenCache

const getInvoiceTokenWeb = () => invoiceTokenWebCache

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

        if (config.data.includes('/invoiceweb')) {
          const invoiceToken = getInvoiceTokenWeb()

          if (invoiceToken) {
            let hasToken = true
            let invoiceTokenSplit = invoiceToken.split('-][-')
            if (invoiceTokenSplit.length <= 1) {
              hasToken = false
            } else {
              const key = Object.keys(window?.InvoiceActive || {}).find(k =>
                k.includes('INVOICE_TAXCODE_HDMISA')
              )
              if (key !== invoiceTokenSplit[1]) {
                hasToken = false
              }
            }

            if (hasToken) {
              let newData = config.data ? JSON.parse(config.data) : {}
              newData['headers']['Authorization'] =
                'Bearer ' + invoiceTokenSplit[0]
              config.data = newData
            }
          }
        } else {
          const invoiceToken = getInvoiceToken()

          if (invoiceToken) {
            let hasToken = true
            let invoiceTokenSplit = invoiceToken.split('-][-')
            if (invoiceTokenSplit.length <= 1) {
              hasToken = false
            } else {
              const key = Object.keys(window?.InvoiceActive || {}).find(k =>
                k.includes('INVOICE_TAXCODE_HDMISA')
              )
              if (key !== invoiceTokenSplit[1]) {
                hasToken = false
              }
            }

            if (hasToken) {
              let newData = config.data ? JSON.parse(config.data) : {}
              newData['headers']['Authorization'] =
                'Bearer ' + invoiceTokenSplit[0]
              config.data = newData
            }
          }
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
        if (data?.error && !data?.result?.ErrorCode) {
          let errorResponse = data?.error ? JSON.parse(data.error) : null
          if (
            errorResponse?.ErrorCode === 'ValidationTokenCode' ||
            errorResponse?.ErrorCode === 'UnAuthorize' ||
            errorResponse?.ErrorCode === 'TokenExpiredCode' ||
            errorResponse.ErrorCode === 'SystemError' ||
            errorResponse?.Error === 'ValidationTokenCode' ||
            errorResponse?.Error === 'UnAuthorize' ||
            errorResponse?.Error === 'TokenExpiredCode' ||
            errorResponse.Error === 'SystemError'
          ) {
            data.result = {
              ...(data?.result || {}),
              ...errorResponse
            }
          }
        }

        if (
          (data?.result?.Error === 'ValidationTokenCode' ||
            data?.result?.Error === 'UnAuthorize' ||
            data?.result?.Error === 'TokenExpiredCode' ||
            data?.result?.Error === 'SystemError' ||
            data?.result?.ErrorCode === 'ValidationTokenCode' ||
            data?.result?.ErrorCode === 'UnAuthorize' ||
            data?.result?.ErrorCode === 'TokenExpiredCode' ||
            data?.result?.ErrorCode === 'SystemError') &&
          this.reloadCount < 3
        ) {
          this.reloadCount = this.reloadCount + 1

          const originalRequest = config
          let newData = originalRequest.data
            ? JSON.parse(originalRequest.data)
            : {}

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

            taxcode = `{${prefix}_INVOICE_TAXCODE_HDMISA}`
            username = `{${prefix}_INVOICE_USERNAME_HDMISA}`
            password = `{${prefix}_INVOICE_PASSWORD_HDMISA}`
            ClientID = `[${prefix}_INVOICE_CLIENTID_HDMISA]`
            ClientSecret = `[${prefix}_INVOICE_CLIENTSECRET_HDMISA]`
          }

          let isWebToken = newData.url.includes('/invoiceweb')

          let rs = await axios.post(
            (!process.env.NODE_ENV || process.env.NODE_ENV === 'development'
              ? process.env.REACT_APP_API_URL
              : '') + '/api/v3/UrlAction@invoke',
            {
              url:
                window.ApiInvoice +
                (isWebToken ? '/invoiceweb/token' : '/invoice/token'),
              headers: {
                'Content-Type': 'application/json',
                ClientID,
                ClientSecret
              },
              param: {},
              method: 'POST',
              include: 'ENV',
              body: {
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

          if (isWebToken) {
            let rsWebToken = rs?.data?.result?.Data
              ? JSON.parse(rs?.data?.result?.Data)
              : null
            const newInvoiceToken = rsWebToken?.access_token || ''
            if (newInvoiceToken) {
              // update cache + localStorage
              setInvoiceWebToken(newInvoiceToken + '-][-' + taxcode)

              newData['headers']['Authorization'] = 'Bearer ' + newInvoiceToken
            }
          } else {
            const newInvoiceToken = rs?.data?.result?.Data || ''
            if (newInvoiceToken) {
              // update cache + localStorage
              setInvoiceToken(newInvoiceToken + '-][-' + taxcode)

              newData['headers']['Authorization'] = 'Bearer ' + newInvoiceToken
            }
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
