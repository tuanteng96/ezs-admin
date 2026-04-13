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
        if (
          data?.errorType === 'response' &&
          data?.error &&
          !data?.result?.errorCode
        ) {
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
            data?.result?.errorCode === 'TokenExpiredCode') &&
          this.reloadCount < 3
        ) {
          this.reloadCount = this.reloadCount + 1

          const originalRequest = config
          let newData = originalRequest.data
            ? JSON.parse(originalRequest.data)
            : {}

          let rs = await axios.post(
            (!process.env.NODE_ENV || process.env.NODE_ENV === 'development'
              ? process.env.REACT_APP_API_URL
              : '') + '/api/v3/UrlAction@invoke',
            {
              url: window.ApiInvoice + '/auth/token',
              headers: {
                'Content-Type': 'application/json'
              },
              param: {},
              method: 'POST',
              include: 'ENV',
              body: {
                appid: '{INVOICE_APPID_HDMISA}',
                taxcode: '{INVOICE_TAXCODE_HDMISA}',
                username: '{INVOICE_USERNAME_HDMISA}',
                password: '{INVOICE_PASSWORD_HDMISA}'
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
