import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { createContext, useContext, useEffect, useState } from 'react'
import InvoiceAPI from '../api/invoice.api'
import ConfigAPI from '../api/config'
import { useLocation } from 'react-router'
import { useAuth } from '../core/Auth'

const LayoutContext = createContext()

const useLayout = () => {
  return useContext(LayoutContext)
}

const LayoutProvider = ({ children }) => {
  let { pathname } = useLocation()

  const { CrStocks } = useAuth()

  const [loadingContent, setLoadingContent] = useState(false)
  const [LayoutIframe, setLayoutIframe] = useState(
    window?.top?.token || ['/massage/checkin', '/checkin'].includes(pathname)
  )

  const [InvoiceConfig, setInvoiceConfig] = useState(null)

  useEffect(() => {
    if (['/massage/checkin', '/checkin'].includes(pathname)) {
      setLayoutIframe(true)
    }
  }, [pathname])

  const updateLoadingContent = loading => {
    setLoadingContent(loading)
  }

  const globalConfigQuery = useQuery({
    queryKey: ['GlobalConfig'],
    queryFn: async () => {
      let { data } = await axios.get(
        `${
          !process.env.NODE_ENV || process.env.NODE_ENV === 'development'
            ? process.env.REACT_APP_API_URL
            : window.location.origin
        }/brand/global/Global.json?` + new Date().getTime()
      )

      let { data: template } = await axios.get(
        data?.APP?.Home?.Slidernail
          ? `${
              !process.env.NODE_ENV || process.env.NODE_ENV === 'development'
                ? process.env.REACT_APP_API_URL
                : window.location.origin
            }/AdminCp/Controls/Noti2/NotiTemplateNail.json`
          : `${
              !process.env.NODE_ENV || process.env.NODE_ENV === 'development'
                ? process.env.REACT_APP_API_URL
                : window.location.origin
            }/AdminCp/Controls/Noti2/NotiTemplate.json`
      )
      return {
        ...data,
        ...template
      }
    }
  })

  useQuery({
    queryKey: ['InvoiceConfigENV', CrStocks],
    queryFn: async () => {
      let { data } = await InvoiceAPI.getENV()
      let Config = await ConfigAPI.getName('hoadonconfig')

      let newInvoiceTypes = []

      if (Config?.data?.data && Config?.data?.data.length > 0) {
        let { Value } = Config?.data?.data[0]
        if (Value) {
          let newValue = JSON.parse(Value)
          newInvoiceTypes = newValue
        }
      }

      if (data?.ENV) {
        newInvoiceTypes = newInvoiceTypes.map(config => {
          let obj = { ...config }

          for (const property in data?.ENV) {
            if (property.includes(config.Code)) {
              if (obj.StockIDs === '-1') {
                if (property.startsWith('INVOICE_')) {
                  obj[property] = data?.ENV[property]
                }
              } else {
                const prefix = property.substring(
                  0,
                  property.indexOf('_INVOICE_')
                )
                if (prefix && prefix === obj.StockIDs.split(',').join('_')) {
                  obj[property] = data?.ENV[property]
                }
              }
            }

            if (config.Code === 'HDMISA') {
              if (property === 'INVOICE_APPID') {
                config['INVOICE_APPID_HDMISA'] = data?.ENV['INVOICE_APPID']
              }
              if (property === 'INVOICE_TAXCODE') {
                config['INVOICE_TAXCODE_HDMISA'] = data?.ENV['INVOICE_TAXCODE']
              }
              if (property === 'INVOICE_USERNAME') {
                config['INVOICE_USERNAME_HDMISA'] =
                  data?.ENV['INVOICE_USERNAME']
              }
              if (property === 'INVOICE_PASSWORD') {
                config['INVOICE_PASSWORD_HDMISA'] =
                  data?.ENV['INVOICE_PASSWORD']
              }
            }
          }
          return obj
        })
      }

      if (newInvoiceTypes.every(item => !('StockIDs' in item))) {
        if (newInvoiceTypes.some(x => x.isActive)) {
          newInvoiceTypes = newInvoiceTypes
            .filter(x => x.isActive)
            .map(x => ({
              ...x,
              StockIDs: '-1'
            }))
        } else {
          newInvoiceTypes = newInvoiceTypes.slice(0, 1).map(x => ({
            ...x,
            StockIDs: '-1'
          }))
        }
      }

      let newENV = { ...data?.ENV }

      //Xoá KEY cũ
      if (newENV.INVOICE_APPID) {
        delete newENV.INVOICE_APPID
      }
      if (newENV.INVOICE_TAXCODE) {
        delete newENV.INVOICE_TAXCODE
      }
      if (newENV.INVOICE_USERNAME) {
        delete newENV.INVOICE_USERNAME
      }
      if (newENV.INVOICE_PASSWORD) {
        delete newENV.INVOICE_PASSWORD
      }

      if (
        data?.ENV?.INVOICE_TAXCODE &&
        data?.ENV?.INVOICE_USERNAME &&
        data?.ENV?.INVOICE_PASSWORD &&
        data?.ENV?.INVOICE_APPID
      ) {
        await InvoiceAPI.saveENV({
          ENV: newENV
        })
      }
      //Xoá KEY cũ

      const InvoiceActive =
        newInvoiceTypes.find(item => {
          const stockIds = item.StockIDs.split(',')

          return stockIds.includes(String(CrStocks?.ID))
        }) || newInvoiceTypes.find(item => item.StockIDs === '-1')

      return {
        ENV: newENV,
        InvoiceTypes: newInvoiceTypes,
        InvoiceActive
      }
    },
    onSuccess: data => {
      setInvoiceConfig(data)
      if (data?.InvoiceActive) {
        window.InvoiceActive = data?.InvoiceActive
        window.ApiInvoice = data?.InvoiceActive?.isDemo
          ? data?.InvoiceActive?.TestUrl
          : data?.InvoiceActive?.BaseUrl
      }
    }
  })

  return (
    <LayoutContext.Provider
      value={{
        loadingContent,
        updateLoadingContent,
        LayoutIframe,
        GlobalConfig: globalConfigQuery.data ?? null,
        isGlobalConfigLoading: globalConfigQuery.isLoading,
        InvoiceConfig
      }}
    >
      {children}
    </LayoutContext.Provider>
  )
}

export { LayoutProvider, useLayout }
