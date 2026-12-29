import {
  AdjustmentsVerticalIcon,
  BuildingOffice2Icon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import { chunk, uniqueId } from 'lodash-es'
import moment from 'moment'
import React, { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import InvoiceAPI from 'src/_ezs/api/invoice.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { Button } from 'src/_ezs/partials/button'
import { Checkbox } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { SelectStocks } from 'src/_ezs/partials/select'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import ExcelHepers from 'src/_ezs/utils/ExcelHepers'
import { formatArray } from 'src/_ezs/utils/formatArray'
import { formatString } from 'src/_ezs/utils/formatString'
import { PickerCompany, PickerFilter, PickerSettings } from './components'
// import Tooltip from 'rc-tooltip'
import SparkMD5 from 'spark-md5'
import Swal from 'sweetalert2'
import clsx from 'clsx'
import { GuidHelpers } from 'src/_ezs/utils/GuidHelpers'

window.toastId = null

const formatRowRenderer = arr => {
  let newArray = []
  if (!arr || arr.length === 0) return newArray
  for (let [o, lst] of arr.entries()) {
    if (lst?.Items) {
      for (let [k, item] of lst?.Items.entries()) {
        const newObj = {
          ...item,
          ...lst,
          rowIndex: o,
          Ids: uniqueId(),
          Origin: true,
          rowSpanIndex: k
        }
        if (k !== 0) {
          delete newObj.Items
          newObj.Origin = false
        }
        newArray.push(newObj)
      }
    } else {
      newArray.push({
        ...lst,
        Origin: false,
        Ids: uniqueId()
      })
    }
  }
  return newArray
}

const getVATRateName = VAT => {
  if (Number(VAT) === -2) {
    return 'KKKNT'
  }
  if (Number(VAT) === -1) {
    return 'KCT'
  }
  if ([0, 5, 8, 10].includes(Number(VAT))) {
    return `${VAT}%`
  }
  return `KHAC:${VAT}%`
}

const getVATRateMISA = VAT => {
  if (Number(VAT) === -1) {
    return -1
  }
  if (Number(VAT) === -2) {
    return -3
  }
  return VAT
}

function ElectronicInvoice(props) {
  const { CrStocks, auth } = useAuth()
  const { GlobalConfig, InvoiceConfig } = useLayout()

  const [filters, setFilters] = useState({
    StockID: [CrStocks],
    From: new Date(), //'2025-01-17'
    To: new Date(), //'2025-01-17'
    Type: '', //XUAT,CHUA_XUAT
    Invoice: '',
    osInvoice: '',
    key: '',
    Pi: 1,
    Ps: 20
  })

  const { thu_chi, tong_hop, adminTools_byStock } = useRoles([
    'thu_chi',
    'tong_hop',
    'adminTools_byStock'
  ])

  const [selected, setSelected] = useState([])
  const [replacedSelected, setReplacedSelected] = useState([])

  let prefix = InvoiceConfig?.InvoiceActive?.StockIDs
    ? InvoiceConfig?.InvoiceActive?.StockIDs.split(',').join('_')
    : ''

  const { data, isLoading, isPreviousData, refetch } = useQuery({
    queryKey: ['ListInvoices', filters],
    queryFn: async () => {
      let { data } = await InvoiceAPI.getList({
        ...filters,
        osInvoice: filters?.osInvoice || '',
        From: moment(filters.From).format('YYYY-MM-DD'), //'2025-01-17'
        To: moment(filters.To).format('YYYY-MM-DD'), //'2025-01-17'
        StockID:
          filters.StockID && filters.StockID.length > 0
            ? filters.StockID.map(x => x.value)
            : thu_chi?.IsStocks
            ? []
            : thu_chi?.StockRoles?.map(x => x.value),
        key: filters?.key ? filters.key.map(x => x.value).toString() : ''
      })
      return data
        ? {
            ...data,
            lst:
              data?.lst && data?.lst.length > 0
                ? formatRowRenderer(
                    data?.lst.map(item => ({
                      ...item,
                      Items: item.Items
                        ? item.Items.filter(x => {
                            const ProdCombo = x.ProdCombo
                              ? JSON.parse(x.ProdCombo)
                              : null

                            if (
                              ProdCombo &&
                              ProdCombo.length > 0 &&
                              ProdCombo[0].IsNail
                            ) {
                              return !ProdCombo[0].qty
                            }

                            return true
                          })
                        : []
                    }))
                  )
                : []
          }
        : null
    },
    keepPreviousData: true
  })

  const invoiceMutationBase = useMutation({
    mutationFn: body => InvoiceAPI.urlActionBase(body)
  })

  const invoiceMutation = useMutation({
    mutationFn: body => InvoiceAPI.urlAction(body)
  })

  const invoiceMutationPA = useMutation({
    mutationFn: body => InvoiceAPI.urlActionPA(body)
  })

  const invoiceMutationSAAS = useMutation({
    mutationFn: body => InvoiceAPI.urlActionSAAS(body)
  })

  const invoiceRefIDMutation = useMutation({
    mutationFn: body => InvoiceAPI.createRefId(body)
  })

  const getProdTitle = Title => {
    if (GlobalConfig?.Admin?.hddt?.replaceProdTitle)
      return Title.replace(/\(.*?\)/g, '')
    return Title
  }

  const getRefID = ({ RefIds, ID, CDate, InvoiceName }) => {
    if (!RefIds || RefIds.length === 0) return null

    let index = RefIds.findIndex(
      x =>
        x.OrderID === ID &&
        moment(x.Date, 'YYYY-MM-DD').format('DD-MM-YYYY') === CDate
    )
    if (index === -1) return null

    let InvoiceID = RefIds[index].NewInvoiceID || null

    if (!InvoiceID && RefIds[index].InvoiceIDs.length > 0) {
      if (
        RefIds[index].InvoiceIDs[0]?.InvoiceID &&
        RefIds[index].InvoiceIDs[0]?.Status !== 'done'
      ) {
        const invoice = RefIds[index].InvoiceIDs[0]?.InvoiceID

        if (invoice) {
          const arr = invoice.split(';')
          if (InvoiceName === 'HDPAVN' || InvoiceName === 'HDFAST') {
            InvoiceID = arr.length > 1 ? arr[4] : invoice
          } else {
            InvoiceID = arr.length > 1 ? arr[3] : invoice
          }
        }
      }
    }

    return InvoiceID || ''
  }

  const updateInvoiceWithRetry = async (updatePost, maxRetry = 3) => {
    let attempt = 0
    let rsSuccess

    while (attempt < maxRetry) {
      try {
        rsSuccess = await InvoiceAPI.updateInvoiceIDs({
          ...updatePost,
          osInvoice: filters?.osInvoice || ''
        })

        if (rsSuccess?.data?.n) {
          return rsSuccess
        }
      } catch (err) {
        console.error(`Lỗi lần ${attempt + 1}:`, err)
      }

      attempt++
    }
    return rsSuccess
  }

  const updateInvoiceMutation = useMutation({
    mutationFn: async body => {
      let selecteds = []

      if (selected && selected.length > 0) {
        selecteds = selected || []
      } else {
        let rs = await InvoiceAPI.getList({
          ...filters,
          StockID:
            filters.StockID && filters.StockID.length > 0
              ? filters.StockID.map(x => x.value)
              : thu_chi?.IsStocks
              ? []
              : thu_chi?.StockRoles?.map(x => x.value),
          From: moment(filters.From).format('YYYY-MM-DD'),
          To: moment(filters.To).format('YYYY-MM-DD'),
          Ps: data.Total
        })
        selecteds = rs?.data?.lst || []
      }

      let newLst = selecteds
        .filter(
          x =>
            x.Items &&
            x.Items.length > 0 &&
            (!filters.osInvoice ? x.CK || x.QT || x.TM : true) &&
            !x.Items.some(o => Number(o.VAT) === -3)
        )
        .map(group => ({
          ...group,
          Items: group.Items.flatMap(item => {
            if (item.TTDB > 0) {
              let TONG = item.Thanh_toanVAT / (1 + item.TTDB / 100)
              TONG = Math.round((TONG + Number.EPSILON) * 10) / 10
              let TONG_TTDB = item.Thanh_toanVAT - TONG
              return [
                {
                  ...item,
                  Thanh_toanVAT: TONG
                },
                {
                  ...item,
                  ProdTitle: 'Thuế tiêu thụ đặc biệt',
                  isClone: true,
                  Thanh_toanVAT: TONG_TTDB
                }
              ]
            }
            return [item]
          })
        }))

      let newRs = []
      let newErs = []

      if (InvoiceConfig?.InvoiceActive?.Code === 'HDPAVN') {
        for (let i = 0; i < newLst.length; i++) {
          const bill = newLst[i]
          const toastId = toast.loading(`Đang xuất hoá đơn #${bill.ID} ...`, {
            icon: (
              <div className="absolute left-4 top-2/4 -translate-y-2/4">
                <svg
                  aria-hidden="true"
                  className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600"
                  viewBox="0 0 100 101"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                    fill="currentColor"
                  />
                  <path
                    d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                    fill="currentFill"
                  />
                </svg>
              </div>
            )
          })

          let RefIds = await invoiceRefIDMutation.mutateAsync({
            lst: [
              {
                OrderID: bill.ID,
                Date: moment(bill.CDate).format('YYYY-MM-DD')
              }
            ],
            invoiceNumberID: true,
            osInvoice: filters?.osInvoice || ''
          })

          let newItems = []
          let dataPost = null
          if (InvoiceConfig?.InvoiceActive?.init_invoice === 'HDBHMTT') {
            newItems = bill.Items.map((x, i) => {
              return {
                feature: 1,
                code: x.ProdCode,
                name: getProdTitle(x.ProdTitle),
                unit: x.StockUnit || '',
                quantity: x.Qty,
                price: x.Thanh_toanVAT / x.Qty,
                detailTotal: x.Thanh_toanVAT,
                detailDiscount: '',
                detailDiscountAmount: '',
                detailAmount: x.Thanh_toanVAT
              }
            })

            dataPost = {
              init_invoice: InvoiceConfig?.InvoiceActive?.init_invoice || 'Lỗi',
              action: 'create',
              id_attr: '',
              reference_id: '',
              id_partner: getRefID({
                ID: bill.ID,
                RefIds: RefIds?.data || [],
                CDate: moment(bill.CDate).format('DD-MM-YYYY'),
                InvoiceName: 'HDPAVN'
              }),
              invoice_type: '',
              name: InvoiceConfig?.InvoiceActive?.name || 'Lỗi',
              serial: InvoiceConfig?.InvoiceActive?.InvSeries,
              date_export: moment().format('YYYY-MM-DD'),
              customer: {
                cus_name: '',
                cus_buyer:
                  GlobalConfig?.Admin?.hddt?.SenderName || bill.SenderName,
                cus_tax_code: '',
                cus_address: bill?.SenderAddress || '',
                cus_phone:
                  bill.SenderPhone && bill.SenderPhone.startsWith('0000')
                    ? ''
                    : bill.SenderPhone,
                cus_email: '',
                cus_email_cc: '',
                cus_citizen_identity: '',
                cus_bank_no: '',
                cus_bank_name: '',
                cus_budget_code: '',
                cus_passport: ''
              },
              payment_type: '3', // Tiền mặt / chuyển khoản
              discount: 0,
              discount_amount: 0,
              detail: newItems.map(x => ({
                ...x,
                price: formatString.formatVND(x.price, ','),
                detailTotal: formatString.formatVND(x.detailTotal, ','),
                detailAmount: formatString.formatVND(x.detailAmount, ',')
              })),
              total: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailTotal'),
                ','
              ),
              amount: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailAmount'),
                ','
              ),
              amount_in_words: window.to_vietnamese(
                formatArray.sumTotalKey(bill.Items, 'Thanh_toanVAT')
              ),
              returnXml: InvoiceConfig?.InvoiceActive?.isDraft ? 0 : 1,
              autoSign: InvoiceConfig?.InvoiceActive?.isDraft
                ? 0
                : InvoiceConfig?.InvoiceActive?.SignType,
              currency: 'VND'
            }
          } else {
            newItems = bill.Items.map((x, i) => {
              let PriceVAT =
                x.VAT > 0
                  ? Math.round(x.Thanh_toanVAT / ((100 + x.VAT) / 100))
                  : x.Thanh_toanVAT

              let PriceTotalVAT = x.Thanh_toanVAT - PriceVAT

              let detailVatRate = -3
              if ([-1, -2, 0, 5, 8, 10].includes(x.VAT)) {
                detailVatRate = x.VAT
              }
              return {
                feature: 1,
                code: x.ProdCode,
                name: getProdTitle(x.ProdTitle),
                unit: x.StockUnit || '',
                quantity: x.Qty,
                price: PriceVAT / x.Qty,
                detailTotal: PriceVAT,
                detailVatRate: detailVatRate,
                detailVatRateOther: detailVatRate === -3 ? x.VAT : '',
                detailVatAmount: PriceTotalVAT,
                detailDiscount: '',
                detailDiscountAmount: '',
                detailAmount: x.Thanh_toanVAT
              }
            })

            dataPost = {
              init_invoice: InvoiceConfig?.InvoiceActive?.init_invoice || 'Lỗi',
              action: 'create',
              id_attr: '',
              reference_id: '',
              id_partner: getRefID({
                ID: bill.ID,
                RefIds: RefIds?.data || [],
                CDate: moment(bill.CDate).format('DD-MM-YYYY'),
                InvoiceName: 'HDPAVN'
              }),
              invoice_type: '',
              name: InvoiceConfig?.InvoiceActive?.name || 'Lỗi',
              serial: InvoiceConfig?.InvoiceActive?.InvSeries,
              date_export: moment().format('YYYY-MM-DD'),
              customer: {
                cus_name: '',
                cus_buyer:
                  GlobalConfig?.Admin?.hddt?.SenderName || bill.SenderName,
                cus_tax_code: '',
                cus_address: bill?.SenderAddress || '',
                cus_phone:
                  bill.SenderPhone && bill.SenderPhone.startsWith('0000')
                    ? ''
                    : bill.SenderPhone,
                cus_email: '',
                cus_email_cc: '',
                cus_citizen_identity: '',
                cus_bank_no: '',
                cus_bank_name: '',
                cus_budget_code: '',
                cus_passport: ''
              },
              payment_type: '3', // Tiền mặt / chuyển khoản
              discount: 0,
              discount_amount: 0,
              detail: newItems.map(x => ({
                ...x,
                price: formatString.formatVND(x.price, ','),
                detailTotal: formatString.formatVND(x.detailTotal, ','),
                detailVatAmount: formatString.formatVND(x.detailVatAmount, ','),
                detailAmount: formatString.formatVND(x.detailAmount, ',')
              })),
              total: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailTotal'),
                ','
              ),
              vat_amount: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailVatAmount'),
                ','
              ),
              amount: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailAmount'),
                ','
              ),
              amount_in_words: window.to_vietnamese(
                formatArray.sumTotalKey(bill.Items, 'Thanh_toanVAT')
              ),
              returnXml: InvoiceConfig?.InvoiceActive?.isDraft ? 0 : 1,
              autoSign: InvoiceConfig?.InvoiceActive?.isDraft
                ? 0
                : InvoiceConfig?.InvoiceActive?.SignType,
              currency: 'VND'
            }
          }

          // Thông tin công ty
          if (
            bill?.InvoiceInfo &&
            bill?.InvoiceInfo?.CompanyName &&
            bill?.InvoiceInfo?.CompanyTaxCode
          ) {
            dataPost.customer.cus_name = bill?.InvoiceInfo?.CompanyName
            dataPost.customer.cus_tax_code = bill?.InvoiceInfo?.CompanyTaxCode
            dataPost.customer.cus_email = bill?.InvoiceInfo?.CompanyEmail
            dataPost.customer.cus_address = bill?.InvoiceInfo?.CompanyAddress
          }

          let rsValue = {
            ID: bill.ID,
            InvoiceID: dataPost?.id_partner,
            NewInvoiceID: '' //x.TransactionID + ';' + x.InvNo + ';' + x.InvCode
          }

          let urlPath = '/api/invoice/create-cash-register'
          if (InvoiceConfig?.InvoiceActive?.init_invoice === 'HDBHMTT') {
            urlPath = '/api/invoice/create-bill-of-sale-cash-register'
          }

          let exportInvoice = await invoiceMutationPA.mutateAsync({
            url:
              formatString.getValueENV(
                InvoiceConfig?.InvoiceActive?.TestUrl,
                InvoiceConfig?.InvoiceActive?.BaseUrl,
                InvoiceConfig?.InvoiceActive?.isDemo
              ) + urlPath,
            headers: {
              'Content-Type': 'application/json'
            },
            param: {},
            method: 'POST',
            include: 'ENV',
            body: dataPost,
            resultType: 'json'
          })

          if (exportInvoice?.data?.result?.status === 422) {
          } else if (
            exportInvoice?.data?.result?.status === 400 &&
            exportInvoice?.data?.result?.message === 'Trùng hóa đơn'
          ) {
            let syncInvoice = await invoiceMutationPA.mutateAsync({
              url:
                formatString.getValueENV(
                  InvoiceConfig?.InvoiceActive?.TestUrl,
                  InvoiceConfig?.InvoiceActive?.BaseUrl,
                  InvoiceConfig?.InvoiceActive?.isDemo
                ) + '/api/invoice/sync-data-cash-register',
              headers: {
                'Content-Type': 'application/json'
              },
              param: {},
              method: 'POST',
              include: 'ENV',
              body: {
                id_attr: '',
                id_partner: dataPost?.id_partner,
                type: InvoiceConfig?.InvoiceActive?.init_invoice
              },
              resultType: 'json'
            })
            if (syncInvoice?.data?.result?.data?.lookup_code) {
              let lookupInvoice = await invoiceMutationPA.mutateAsync({
                url:
                  formatString.getValueENV(
                    InvoiceConfig?.InvoiceActive?.TestUrl,
                    InvoiceConfig?.InvoiceActive?.BaseUrl,
                    InvoiceConfig?.InvoiceActive?.isDemo
                  ) + '/api/invoice/lookup',
                headers: {
                  'Content-Type': 'application/json'
                },
                param: {},
                method: 'POST',
                include: 'ENV',
                body: {
                  matracuu: syncInvoice?.data?.result?.data?.lookup_code
                },
                resultType: 'json'
              })

              rsValue.NewInvoiceID =
                syncInvoice?.data?.result?.data?.lookup_code +
                ';' +
                (lookupInvoice?.data?.result?.data?.sohoadon ||
                  syncInvoice?.data?.result?.data?.no) +
                ';' +
                (lookupInvoice?.data?.result?.data?.sohoadon === '00000000'
                  ? 'DRAFT'
                  : syncInvoice?.data?.result?.data?.code_cqt) +
                ';' +
                syncInvoice?.data?.result?.data?.id_attr +
                ';' +
                getRefID({
                  ID: bill.ID,
                  RefIds: RefIds?.data || [],
                  CDate: moment(bill.CDate).format('DD-MM-YYYY'),
                  InvoiceName: 'HDPAVN'
                }) +
                ';' +
                'HDPAVN'
            }
          } else {
            if (exportInvoice?.data?.result?.lookup_code) {
              let syncInvoice = await invoiceMutationPA.mutateAsync({
                url:
                  formatString.getValueENV(
                    InvoiceConfig?.InvoiceActive?.TestUrl,
                    InvoiceConfig?.InvoiceActive?.BaseUrl,
                    InvoiceConfig?.InvoiceActive?.isDemo
                  ) + '/api/invoice/sync-data-cash-register',
                headers: {
                  'Content-Type': 'application/json'
                },
                param: {},
                method: 'POST',
                include: 'ENV',
                body: {
                  init_invoice: InvoiceConfig?.InvoiceActive?.init_invoice,
                  id_attr: exportInvoice?.data?.result?.id_attr,
                  id_partner: ''
                },
                resultType: 'json'
              })
              if (syncInvoice?.data?.result?.data?.lookup_code) {
                let lookupInvoice = await invoiceMutationPA.mutateAsync({
                  url:
                    formatString.getValueENV(
                      InvoiceConfig?.InvoiceActive?.TestUrl,
                      InvoiceConfig?.InvoiceActive?.BaseUrl,
                      InvoiceConfig?.InvoiceActive?.isDemo
                    ) + '/api/invoice/lookup',
                  headers: {
                    'Content-Type': 'application/json'
                  },
                  param: {},
                  method: 'POST',
                  include: 'ENV',
                  body: {
                    matracuu: syncInvoice?.data?.result?.data?.lookup_code
                  },
                  resultType: 'json'
                })
                rsValue.NewInvoiceID =
                  syncInvoice?.data?.result?.data?.lookup_code +
                  ';' +
                  (lookupInvoice?.data?.result?.data?.sohoadon ||
                    syncInvoice?.data?.result?.data?.no) +
                  ';' +
                  (lookupInvoice?.data?.result?.data?.sohoadon === '00000000'
                    ? 'DRAFT'
                    : syncInvoice?.data?.result?.data?.code_cqt) +
                  ';' +
                  syncInvoice?.data?.result?.data?.id_attr +
                  ';' +
                  getRefID({
                    ID: bill.ID,
                    RefIds: RefIds?.data || [],
                    CDate: moment(bill.CDate).format('DD-MM-YYYY'),
                    InvoiceName: 'HDPAVN'
                  }) +
                  ';' +
                  'HDPAVN'
              }
            }
          }

          if (rsValue?.NewInvoiceID && rsValue?.ID && rsValue?.InvoiceID) {
            let updatePost = {
              arr: [rsValue]
            }

            const rsSuccess = await updateInvoiceWithRetry(updatePost, 3)

            if (rsSuccess?.data?.n) {
              toast.update(toastId, {
                render: `Hoá đơn #${bill.ID} xuất thành công 🎉`,
                type: 'success',
                isLoading: false,
                autoClose: 2000,
                icon: false
              })
            } else {
              toast.update(toastId, {
                render: `Hoá đơn #${bill.ID} xuất thành công nhưng chưa được cập nhật. Thực hiện cập nhật lại hoá đơn này`,
                type: 'warning',
                isLoading: false,
                autoClose: 2000,
                icon: false
              })
            }

            newRs.push(rsValue)
          } else {
            toast.update(toastId, {
              render: `Hoá đơn #${bill.ID} xuất không thành công. (Error: ${exportInvoice?.data?.result?.message})`,
              type: 'error',
              isLoading: false,
              autoClose: 2000,
              icon: false
            })

            newErs.push(rsValue)
          }

          if (i < newLst.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 2000))
          }
        }
      } else if (InvoiceConfig?.InvoiceActive?.Code === 'HDMISA') {
        newLst = chunk(newLst, 30)

        for (const list of newLst) {
          let RefIdsPost = list.map(x => {
            let obj = {
              OrderID: x.ID,
              Date: moment(x.CDate).format('YYYY-MM-DD')
            }
            return obj
          })

          let RefIds = await invoiceRefIDMutation.mutateAsync({
            lst: RefIdsPost,
            osInvoice: filters?.osInvoice || ''
          })

          let dataPost = {
            SignType: Number(InvoiceConfig?.InvoiceActive?.SignType) || 5,
            PublishInvoiceData: null,
            InvoiceData: []
          }

          for (let item of list) {
            let TotalOrder = formatArray.sumTotalKey(
              item.Items,
              'Thanh_toanVAT'
            )
            let newItems = item.Items.map((x, i) => {
              let PriceVAT = Math.round(
                x.VAT > 0
                  ? x.Thanh_toanVAT / ((100 + x.VAT) / 100)
                  : x.Thanh_toanVAT
              )
              let PriceTotalVAT = x.Thanh_toanVAT - PriceVAT
              return {
                ItemType: 1,
                LineNumber: i + 1,
                SortOrder: i + 1,
                SortOrderView: i + 1,
                ItemCode: x.ProdCode,
                ItemName: getProdTitle(x.ProdTitle),
                UnitName: x.StockUnit || '',
                Quantity: x.Qty,
                UnitPrice: PriceVAT / x.Qty,
                DiscountRate: 0,
                DiscountAmountOC: 0,
                Amount: PriceVAT,
                AmountOC: PriceVAT,
                AmountWithoutVATOC: PriceVAT,
                AmountWithoutVAT: PriceVAT,
                VATRateName: getVATRateName(x.VAT),
                VATRate: getVATRateMISA(x.VAT),
                VATAmountOC: PriceTotalVAT,
                VATAmount: PriceTotalVAT
              }
            })

            let TotalOrderVAT = formatArray.sumTotalKey(newItems, 'Amount')

            const VATRateNames = [
              ...new Set(newItems.map(item => item.VATRateName))
            ]

            const VAT_ORDER = ['10%', '8%', '5%', '0%', 'KCT', 'KKKNT']

            const sortedVATRateNames = [
              ...VAT_ORDER.filter(x => VATRateNames.includes(x)),
              ...VATRateNames.filter(x => x?.startsWith('KHAC:'))
            ]

            const TaxRateInfo = sortedVATRateNames.map(VATRateName => {
              const items = newItems.filter(x => x.VATRateName === VATRateName)

              return {
                VATRateName,
                AmountWithoutVATOC: formatArray.sumTotalKey(items, 'Amount'),
                VATAmountOC: formatArray.sumTotalKey(items, 'VATAmount')
              }
            })

            let PaymentMethodName = [
              item.Items.some(x => x.TM > 0) && 'TM',
              item.Items.some(x => x.CK > 0) && 'CK',
              item.Items.some(x => x.QT > 0) && 'QT'
            ].filter(Boolean)

            if (PaymentMethodName.length === 1) {
              PaymentMethodName = PaymentMethodName.map(x => {
                let name = ''
                if (x === 'TM') {
                  name = 'Tiền mặt'
                }
                if (x === 'CK') {
                  name = 'Chuyển khoản'
                }
                if (x === 'QT') {
                  name = 'Quẹt thẻ'
                }
                return name
              })
            }

            PaymentMethodName = PaymentMethodName.join('/')

            if (filters.osInvoice === '1') {
              PaymentMethodName = 'TM/CK'
            }

            let obj = {
              RefID: getRefID({
                ID: item.ID,
                RefIds: RefIds?.data || [],
                CDate: moment(item.CDate).format('DD-MM-YYYY'),
                InvoiceName: 'HDMISA'
              }),
              InvSeries: InvoiceConfig?.InvoiceActive?.InvSeries,
              InvDate: moment().format('YYYY-MM-DD'),
              CurrencyCode: 'VND',
              ExchangeRate: 1.0,
              IsTaxReduction43: TaxRateInfo.some(x => x.VATRateName === '8%'),
              PaymentMethodName,
              BuyerLegalName: '',
              BuyerTaxCode: '',
              BuyerAddress: item?.SenderAddress || '',
              BuyerCode: '',
              BuyerPhoneNumber:
                item.SenderPhone && item.SenderPhone.startsWith('0000')
                  ? ''
                  : item.SenderPhone,
              BuyerEmail: '',
              BuyerFullName:
                GlobalConfig?.Admin?.hddt?.SenderName || item.SenderName,
              BuyerIDNumber: item?.GovID || '', //Số định danh cá nhân
              BuyerPassport: '', // Số hộ chiếu
              BuyerBankAccount: '',
              BuyerBankName: '',
              TotalSaleAmountOC: formatArray.sumTotalKey(newItems, 'Amount'),
              TotalSaleAmount: formatArray.sumTotalKey(newItems, 'Amount'),
              TotalAmountWithoutVATOC: TotalOrderVAT,
              TotalAmountWithoutVAT: TotalOrderVAT,
              TotalVATAmountOC: formatArray.sumTotalKey(newItems, 'VATAmount'),
              TotalVATAmount: formatArray.sumTotalKey(newItems, 'VATAmount'),
              TotalDiscountAmountOC: 0,
              TotalDiscountAmount: 0,
              TotalAmountOC: TotalOrder, // tổng tiền thanh toán
              TotalAmount: TotalOrder, // Tổng tiền thanh toán
              TotalAmountInWords: window.to_vietnamese(TotalOrder),
              OriginalInvoiceDetail: newItems,
              TaxRateInfo: TaxRateInfo
            }

            // Thông tin công ty
            if (
              item?.InvoiceInfo &&
              item?.InvoiceInfo?.CompanyName &&
              item?.InvoiceInfo?.CompanyTaxCode
            ) {
              obj.BuyerLegalName = item?.InvoiceInfo?.CompanyName
              obj.BuyerTaxCode = item?.InvoiceInfo?.CompanyTaxCode
              obj.BuyerEmail = item?.InvoiceInfo?.CompanyEmail
              obj.BuyerAddress = item?.InvoiceInfo?.CompanyAddress

              //
              obj.BuyerFullName = ''
            }

            obj.RefID && dataPost.InvoiceData.push(obj)
          }

          let ClientID = `[INVOICE_CLIENTID_HDMISA]`

          if (
            InvoiceConfig?.InvoiceActive?.StockIDs &&
            InvoiceConfig?.InvoiceActive?.StockIDs !== '-1'
          ) {
            ClientID = `[${prefix}_INVOICE_CLIENTID_HDMISA]`
          }

          if (InvoiceConfig?.InvoiceActive?.isDraft) {
            let TaxCode = `[INVOICE_TAXCODE_HDMISA]`

            if (
              InvoiceConfig?.InvoiceActive?.StockIDs &&
              InvoiceConfig?.InvoiceActive?.StockIDs !== '-1'
            ) {
              TaxCode = `[${prefix}_INVOICE_TAXCODE_HDMISA]`
            }
            let newInvoiceData = dataPost.InvoiceData
              ? dataPost.InvoiceData.map(item => {
                  let newItem = {
                    ...item,
                    RefID: GuidHelpers.encode(item.RefID),
                    InvoiceTemplateID:
                      InvoiceConfig?.InvoiceActive?.InvoiceTemplateID,
                    AccountObjectTaxCode: item.BuyerTaxCode,
                    AccountObjectAddress: item.BuyerAddress,
                    CitizenIDNumber: item.BuyerIDNumber,
                    ContactName: item.BuyerFullName,
                    ReceiverMobile: item.BuyerPhoneNumber,
                    InvSeries: InvoiceConfig?.InvoiceActive?.InvSeriesWeb || ''
                  }
                  newItem['InvoiceDetails'] = newItem?.OriginalInvoiceDetail
                    ? newItem?.OriginalInvoiceDetail?.map(x => {
                        let newObj = { ...x }
                        newObj['Description'] = x.ItemName
                        newObj['InventoryItemCode'] = x.ItemCode
                        newObj['InventoryItemType'] = x.ItemType

                        delete newObj.ItemName
                        delete newObj.ItemCode
                        delete newObj.ItemType
                        return newObj
                      })
                    : []
                  delete newItem.OriginalInvoiceDetail
                  return newItem
                })
              : []
            let exportInvoice = await invoiceMutation.mutateAsync({
              url:
                formatString.getValueENV(
                  InvoiceConfig?.InvoiceActive?.TestUrl,
                  InvoiceConfig?.InvoiceActive?.BaseUrl,
                  InvoiceConfig?.InvoiceActive?.isDemo
                ) + '/invoiceweb/insert',
              headers: {
                'Content-Type': 'application/json',
                ClientID,
                TaxCode
              },
              param: {},
              method: 'POST',
              include: 'ENV',
              body: newInvoiceData,
              resultType: 'json'
            })

            let Data = exportInvoice?.data?.result?.Data
              ? JSON.parse(exportInvoice?.data?.result?.Data)
              : null
            let Error = null
            const error = exportInvoice?.data?.result?.Error

            if (error) {
              try {
                Error = JSON.parse(error)
              } catch {
                Error = error
              }
            }

            if (Data && Data.length > 0) {
              Data = Data.map(x => ({
                ...x,
                ID: GuidHelpers.decode(x.RefID)
              }))
            }

            let newPublishInvoiceResult = [
              ...(Data || []),
              ...(
                (Error && Array.isArray(Error) && Error.length > 0 && Error) ||
                []
              )
                .map(x => ({
                  ...x,
                  ID: GuidHelpers.decode(x.RefID)
                }))
                .filter(x => x.ErrorMessage === 'DuplicateRefID')
            ]

            if (newPublishInvoiceResult && newPublishInvoiceResult.length > 0) {
              let updatePost = {
                arr: newPublishInvoiceResult.map(x => ({
                  ID: Number(x.ID.split('-')[0]),
                  InvoiceID: x.ID,
                  NewInvoiceID: `${x.RefID};${x.ID};DRAFT;HDMISA`
                }))
              }

              const rsSuccess = await updateInvoiceWithRetry(updatePost, 3)

              if (rsSuccess?.data?.n) {
                newRs = newPublishInvoiceResult
              } else {
                newErs = newPublishInvoiceResult
              }
            } else {
              newErs.push({
                DescriptionErrorCode:
                  exportInvoice?.data?.result?.ErrorDescription || Error
              })
            }
            let err_time = null
            if (exportInvoice?.data?.error) {
              try {
                err_time = JSON.parse(exportInvoice?.data?.error)
              } catch {
                err_time = error
              }
            }
            if (err_time?.error) {
              newErs.push({
                DescriptionErrorCode: err_time?.error_description
              })
            }
          } else {
            let urlPath = '/invoice/publishing'

            let exportInvoice = await invoiceMutation.mutateAsync({
              url:
                formatString.getValueENV(
                  InvoiceConfig?.InvoiceActive?.TestUrl,
                  InvoiceConfig?.InvoiceActive?.BaseUrl,
                  InvoiceConfig?.InvoiceActive?.isDemo
                ) + urlPath,
              headers: {
                'Content-Type': 'application/json',
                ClientID
              },
              param: {},
              method: 'POST',
              include: 'ENV',
              body: dataPost,
              resultType: 'json'
            })

            if (exportInvoice?.data?.result?.PublishInvoiceResult) {
              let newPublishInvoiceResult = JSON.parse(
                exportInvoice?.data?.result?.PublishInvoiceResult
              )

              let updatePost = {
                arr: newPublishInvoiceResult
                  .filter(
                    x =>
                      (x?.ErrorCode &&
                        x.ErrorCode === 'DuplicateInvoiceRefID') ||
                      !x.ErrorCode
                  )
                  .map(x => ({
                    ID: Number(x.RefID.split('-')[0]),
                    InvoiceID: x.RefID,
                    NewInvoiceID:
                      x.TransactionID +
                      ';' +
                      x.InvNo +
                      ';' +
                      x.InvCode +
                      ';' +
                      x.RefID +
                      ';' +
                      'HDMISA'
                  }))
              }

              const rsSuccess = await updateInvoiceWithRetry(updatePost, 3)

              if (rsSuccess?.data?.n) {
                newRs = [
                  ...newRs,
                  ...newPublishInvoiceResult.filter(
                    x =>
                      (x?.ErrorCode &&
                        x.ErrorCode === 'DuplicateInvoiceRefID') ||
                      !x.ErrorCode
                  )
                ]
              } else {
                newErs = [
                  ...newErs,
                  ...newPublishInvoiceResult.filter(
                    x =>
                      x?.ErrorCode && x?.ErrorCode !== 'DuplicateInvoiceRefID'
                  )
                ]
              }

              if (
                newPublishInvoiceResult.some(
                  x => x?.ErrorCode && x.ErrorCode !== 'DuplicateInvoiceRefID'
                )
              ) {
                newErs = newPublishInvoiceResult.filter(
                  x => x?.ErrorCode && x.ErrorCode !== 'DuplicateInvoiceRefID'
                )
              }
            }
          }
        }
      } else if (InvoiceConfig?.InvoiceActive?.Code === 'HDFAST') {
        const inner = SparkMD5.hash(InvoiceConfig?.InvoiceActive?.Password) // MD5(password)
        const combined = inner + InvoiceConfig?.InvoiceActive?.ClientCode
        const checkSum = SparkMD5.hash(combined)

        let user_fast = `[INVOICE_USER_HDFAST]`

        if (
          InvoiceConfig?.InvoiceActive?.StockIDs &&
          InvoiceConfig?.InvoiceActive?.StockIDs !== '-1'
        ) {
          user_fast = `[${prefix}_INVOICE_USER_HDFAST]`
        }

        for (let i = 0; i < newLst.length; i++) {
          let bill = newLst[i]

          const toastId = toast.loading(`Đang xuất hoá đơn #${bill.ID} ...`, {
            icon: (
              <div className="absolute left-4 top-2/4 -translate-y-2/4">
                <svg
                  aria-hidden="true"
                  className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600"
                  viewBox="0 0 100 101"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                    fill="currentColor"
                  />
                  <path
                    d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                    fill="currentFill"
                  />
                </svg>
              </div>
            )
          })

          let RefIds = await invoiceRefIDMutation.mutateAsync({
            lst: [
              {
                OrderID: bill.ID,
                Date: moment(bill.CDate).format('YYYY-MM-DD')
              }
            ],
            osInvoice: filters?.osInvoice || ''
          })

          let KeyBill = getRefID({
            ID: bill.ID,
            RefIds: RefIds?.data || [],
            CDate: moment(bill.CDate).format('DD-MM-YYYY'),
            InvoiceName: 'HDFAST'
          })

          let Amount = 0
          let TaxAmount = 0
          let TotalAmount = 0

          let newItems = bill.Items.map(x => {
            let PriceVAT =
              x.VAT > 0
                ? Math.round(x.Thanh_toanVAT / ((100 + x.VAT) / 100))
                : x.Thanh_toanVAT

            let PriceTotalVAT = x.Thanh_toanVAT - PriceVAT

            let detailVatRate = -9
            if ([-1, -2, 0, 5, 8, 10].includes(x.VAT)) {
              detailVatRate = x.VAT
            }

            Amount += PriceVAT
            TaxAmount += PriceTotalVAT
            TotalAmount += x.Thanh_toanVAT

            return [
              '1',
              x.ProdCode,
              getProdTitle(x.ProdTitle),
              x.StockUnit || '',
              x.Qty,
              PriceVAT / x.Qty,
              PriceVAT,
              detailVatRate, //  VAT
              PriceTotalVAT // Tổng tiền VAT
            ]
          })

          let masterKey = [
            'Key',
            'InvoiceDate',
            'Buyer',
            'Address',
            'PhoneNumber',
            'Currency',
            'ExchangeRate',
            'Amount',
            'TaxAmount',
            'TotalAmount',
            'AmountInWords',
            'PaymentMethod',
            'HumanName',
            'ReleaseType'
          ]

          let masterValue = [
            KeyBill,
            moment().format('DD/MM/YYYY'),
            GlobalConfig?.Admin?.hddt?.SenderName || bill.SenderName, // Tên KH
            bill?.SenderAddress || '', //Địa chỉ
            bill.SenderPhone && bill.SenderPhone.startsWith('0000')
              ? ''
              : bill.SenderPhone, // Số điện thoại
            'VND',
            1.0,
            formatString.formatNumeric(Amount), // Tổng tiền
            formatString.formatNumeric(TaxAmount), // Tổng tiền thuế
            formatString.formatNumeric(TotalAmount), // Tổng thanh toán
            window.to_vietnamese(TotalAmount),
            'TM/CK',
            auth?.User?.FullName, //  Tên người xuất hoá đơn
            '1' // 1 - Đã trừ chiết khấu, 2 là chưa trừ
          ]

          if (
            bill?.InvoiceInfo &&
            bill?.InvoiceInfo?.CompanyName &&
            bill?.InvoiceInfo?.CompanyTaxCode
          ) {
            masterKey = [
              'Key',
              'InvoiceDate',
              'Buyer',
              'CustomerName',
              'CustomerTaxCode',
              'Address',
              'PhoneNumber',
              'Currency',
              'ExchangeRate',
              'Amount',
              'TaxAmount',
              'TotalAmount',
              'AmountInWords',
              'PaymentMethod',
              'HumanName',
              'ReleaseType'
            ]
            masterValue = [
              KeyBill,
              moment().format('DD/MM/YYYY'),
              GlobalConfig?.Admin?.hddt?.SenderName || bill.SenderName, // Tên KH
              bill?.InvoiceInfo?.CompanyName,
              bill?.InvoiceInfo?.CompanyTaxCode,
              bill?.InvoiceInfo?.CompanyAddress,
              bill.SenderPhone && bill.SenderPhone.startsWith('0000')
                ? ''
                : bill.SenderPhone,
              'VND',
              1.0,
              formatString.formatNumeric(Amount), // Tổng tiền
              formatString.formatNumeric(TaxAmount), // Tổng tiền thuế
              formatString.formatNumeric(TotalAmount), // Tổng thanh toán
              window.to_vietnamese(TotalAmount),
              'TM/CK',
              auth?.User?.FullName, //  Tên người xuất hoá đơn
              '1' // 1 - Đã trừ chiết khấu, 2 là chưa trừ
            ]
          }

          let dataPost = {
            voucherBook: InvoiceConfig?.InvoiceActive?.VoucherBook,
            adjustmentType: 0,
            data: {
              structure: {
                master: masterKey,
                detail: [
                  'ProcessType',
                  'ItemCode',
                  'ItemName',
                  'UOM',
                  'Quantity',
                  'Price',
                  'Amount',
                  'TaxRate',
                  'TaxAmount'
                ]
              },
              invoices: [
                {
                  master: masterValue,
                  detail: newItems
                }
              ]
            }
          }

          let rsValue = {
            ID: bill.ID,
            InvoiceID: KeyBill,
            NewInvoiceID: ''
          }

          let exportInvoice = await invoiceMutationBase.mutateAsync({
            url: formatString.getValueENV(
              InvoiceConfig?.InvoiceActive?.TestUrl,
              InvoiceConfig?.InvoiceActive?.BaseUrl,
              InvoiceConfig?.InvoiceActive?.isDemo
            ),
            headers: {
              'Content-Type': 'text/plain',
              user: user_fast,
              unitcode: InvoiceConfig?.InvoiceActive?.UnitCode,
              checkSum
            },
            param: {
              action: 0,
              method: 7312,
              clientCode: InvoiceConfig?.InvoiceActive?.ClientCode,
              proxyCode: InvoiceConfig?.InvoiceActive?.GroupService
            },
            method: 'POST',
            include: 'ENV',
            body: dataPost,
            resultType: 'json'
          })

          if (exportInvoice?.data?.result?.Success) {
            let rsMessage = JSON.parse(exportInvoice?.data?.result?.Message)

            rsValue.NewInvoiceID =
              rsMessage[0].verificationCode +
              ';' +
              rsMessage[0].invoiceNo +
              ';' +
              rsMessage[0].key +
              ';' +
              rsMessage[0].keySearch +
              ';' +
              KeyBill +
              ';' +
              'HDFAST'

            let updatePost = {
              arr: [rsValue]
            }

            const rsSuccess = await updateInvoiceWithRetry(updatePost, 3)

            if (rsSuccess?.data?.n) {
              toast.update(toastId, {
                render: `Hoá đơn #${bill.ID} xuất thành công 🎉`,
                type: 'success',
                isLoading: false,
                autoClose: 2000,
                icon: false
              })
            } else {
              toast.update(toastId, {
                render: `Hoá đơn #${bill.ID} xuất thành công nhưng chưa được cập nhật. Thực hiện cập nhật lại hoá đơn này`,
                type: 'warning',
                isLoading: false,
                autoClose: 2000,
                icon: false
              })
            }

            newRs.push(rsValue)
          } else {
            toast.update(toastId, {
              render: `Hoá đơn #${bill.ID} xuất không thành công. (Error: ${exportInvoice?.data?.result?.Message})`,
              type: 'error',
              isLoading: false,
              autoClose: 2000,
              icon: false
            })

            newErs.push(rsValue)
          }

          if (i < newLst.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 2000))
          }
        }
      } else if (InvoiceConfig?.InvoiceActive?.Code === 'HDVNPTSAAS') {
        newLst = chunk(newLst, 30)

        for (const list of newLst) {
          const toastId = toast.loading(
            `Đang xuất hoá đơn ${list.map(x => x.ID).join(', ')} ...`,
            {
              icon: (
                <div className="absolute left-4 top-2/4 -translate-y-2/4">
                  <svg
                    aria-hidden="true"
                    className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600"
                    viewBox="0 0 100 101"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                      fill="currentColor"
                    />
                    <path
                      d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                      fill="currentFill"
                    />
                  </svg>
                </div>
              )
            }
          )

          let RefIdsPost = list.map(x => {
            let obj = {
              OrderID: x.ID,
              Date: moment(x.CDate).format('YYYY-MM-DD')
            }
            return obj
          })

          let RefIds = await invoiceRefIDMutation.mutateAsync({
            lst: RefIdsPost,
            osInvoice: filters?.osInvoice || ''
          })

          let dataPost = {
            type_cert: InvoiceConfig?.InvoiceActive?.type_cert,
            serial_number: InvoiceConfig?.InvoiceActive?.serial_number,
            KHMSHDon: Number(InvoiceConfig?.InvoiceActive?.SignType) || 5,
            KHHDon: InvoiceConfig?.InvoiceActive?.InvSeries,
            HDons: []
          }

          for (let item of list) {
            let TotalOrder = formatArray.sumTotalKey(
              item.Items,
              'Thanh_toanVAT'
            )
            let newItems = item.Items.map((x, i) => {
              let PriceVAT = Math.round(
                x.VAT > 0
                  ? x.Thanh_toanVAT / ((100 + x.VAT) / 100)
                  : x.Thanh_toanVAT
              )
              let PriceTotalVAT = x.Thanh_toanVAT - PriceVAT

              let VAT = x.VAT.toString()
              if (Number(x.VAT) === -1) {
                VAT = 'KCT'
              }
              if (x.VAT === -2) {
                VAT = 'KKKNT'
              }

              return {
                STT: i + 1,
                THHDVu: getProdTitle(x.ProdTitle),
                DVTinh: x.StockUnit || '',
                SLuong: x.Qty,
                DGia: PriceVAT / x.Qty,
                TLCKhau: 0,
                STCKhau: 0,
                ThTien: PriceVAT,
                TSuat: VAT,
                TThue: PriceTotalVAT,
                ExtThTienSThue: x.Thanh_toanVAT,
                TChat: '1',
                MHHDVu: x.ProdCode,
                ExtTGTKCThue: 0,
                GThue: false,
                ExtTGThue: 0,
                VATRateName: getVATRateName(x.VAT) // Fake key phân loại
              }
            })

            let TotalOrderVAT = formatArray.sumTotalKey(newItems, 'ThTien')
            let TotalVAT = formatArray.sumTotalKey(newItems, 'TThue')

            let grouped = {}

            newItems.forEach(item => {
              const key = item.TSuat
              if (!grouped[key]) {
                grouped[key] = { TSuat: key, ThTien: 0, TThue: 0 }
              }
              grouped[key].ThTien += item.ThTien
              grouped[key].TThue += item.TThue
            })

            // Chuyển thành mảng
            let TaxRateInfo = Object.values(grouped)

            let obj = {
              Fkey: getRefID({
                ID: item.ID,
                RefIds: RefIds?.data || [],
                CDate: moment(item.CDate).format('DD-MM-YYYY'),
                InvoiceName: 'HDVNPTSAAS'
              }),
              NLap: moment().format('DD/MM/YYYY'),
              NMua: {
                HVTNMHang:
                  GlobalConfig?.Admin?.hddt?.SenderName || item.SenderName,
                Ten: '',
                MST: '',
                MDVQHNSach: null,
                HHNKBTThu: false,
                DDVCHDen: null,
                TGVCHDTu: null,
                TGVCHDDen: null,
                DChi: item?.SenderAddress || '',
                MKHang: '',
                SDThoai:
                  item.SenderPhone && item.SenderPhone.startsWith('0000')
                    ? ''
                    : item.SenderPhone,
                DCTDTu: '',
                STKNHang: '',
                HTTToan: 'TM,CK',
                TNHang: '',
                DVTTe: 'VND',
                TGia: 1,
                HDDCKPTQuan: false,
                HVTNNHang: null,
                CMND: null
              },
              HHDVu: newItems.map(x => {
                let obj = { ...x }
                delete obj.VATRateName
                return obj
              }),
              TToan: {
                TSuat: '',
                TTCKTMai: 0,
                TgTCThue: TotalOrderVAT,
                ExtTgTienPhi: 0,
                TgTThue: TotalVAT,
                TgTTTBSo: TotalOrder,
                TgTTTBChu: window.to_vietnamese(TotalOrder),
                TGTKCThue: 0,
                TGTKhac: 0,
                TgTGThue: 0,
                TLGThue: 0,
                NQSo: null,
                QDoiTgTTTBSo: 0
              },
              THTTLTSuat: TaxRateInfo
            }

            // Thông tin công ty
            if (
              item?.InvoiceInfo &&
              item?.InvoiceInfo?.CompanyName &&
              item?.InvoiceInfo?.CompanyTaxCode
            ) {
              obj.NMua.Ten = item?.InvoiceInfo?.CompanyName
              obj.NMua.MST = item?.InvoiceInfo?.CompanyTaxCode
              obj.NMua.DCTDTu = item?.InvoiceInfo?.CompanyEmail
              obj.NMua.DChi = item?.InvoiceInfo?.CompanyAddress
            }

            obj.Fkey && dataPost.HDons.push(obj)
          }

          let exportInvoice = await invoiceMutationSAAS.mutateAsync({
            url:
              formatString.getValueENV(
                InvoiceConfig?.InvoiceActive?.TestUrl,
                InvoiceConfig?.InvoiceActive?.BaseUrl,
                InvoiceConfig?.InvoiceActive?.isDemo
              ) + '/pos-api/api/v1/saas/posinvoice/create-and-publish',
            headers: {
              'Content-Type': 'application/json',
              'Client-Id': InvoiceConfig?.InvoiceActive?.client_id
            },
            param: {},
            method: 'POST',
            include: 'ENV',
            body: dataPost,
            resultType: 'json'
          })

          if (exportInvoice?.data?.result?.err_code === '0') {
            let newPublishInvoiceResult = exportInvoice?.data?.result?.data

            let updatePost = {
              arr: newPublishInvoiceResult
                .filter(x => x?.step)
                .map(x => ({
                  ID: Number(x.fkey.split('-')[0]),
                  InvoiceID: x.fkey,
                  NewInvoiceID:
                    x.mccqt +
                    ';' +
                    x.shdon +
                    ';' +
                    x.id +
                    ';' +
                    x.fkey +
                    ';' +
                    'HDVNPTSAAS'
                }))
            }

            const rsSuccess = await updateInvoiceWithRetry(updatePost, 3)

            if (rsSuccess?.data?.n) {
              newRs = [
                ...newRs,
                ...newPublishInvoiceResult.filter(x => x?.step)
              ]

              toast.update(toastId, {
                render: `Hoá đơn ${newPublishInvoiceResult
                  .map(x => x.fkey.split('-')[0])
                  .join(', ')} xuất thành công 🎉`,
                type: 'success',
                isLoading: false,
                autoClose: 2000,
                icon: false
              })
            } else {
              newErs = [
                ...newErs,
                ...newPublishInvoiceResult.filter(x => !x?.step)
              ]

              toast.update(toastId, {
                render: `Hoá đơn ${newPublishInvoiceResult
                  .map(x => x.fkey.split('-')[0])
                  .join(
                    ', '
                  )} xuất thành công nhưng chưa được cập nhật. Thực hiện cập nhật lại hoá đơn này`,
                type: 'success',
                isLoading: false,
                autoClose: 2000,
                icon: false
              })
            }
          } else if (exportInvoice?.data?.result?.err_code === '5021') {
            let updateLists = exportInvoice?.data?.result?.data.map(x => x.fkey)
            let arr = []

            for (let i = 0; i < updateLists.length; i++) {
              let updateInvoice = await invoiceMutationSAAS.mutateAsync({
                url:
                  formatString.getValueENV(
                    InvoiceConfig?.InvoiceActive?.TestUrl,
                    InvoiceConfig?.InvoiceActive?.BaseUrl,
                    InvoiceConfig?.InvoiceActive?.isDemo
                  ) + '/pos-api/api/v1/saas/portal/get-pos-by-fkey',
                headers: {
                  'Content-Type': 'application/json',
                  'Client-Id': InvoiceConfig?.InvoiceActive?.client_id
                },
                param: {},
                method: 'POST',
                include: 'ENV',
                body: {
                  fkey: updateLists[i]
                },
                resultType: 'json'
              })

              if (updateInvoice?.data?.result?.err_code === '0') {
                arr.push(updateInvoice?.data?.result?.data)
              }
            }

            if (arr.length > 0) {
              let updatePost = {
                arr: arr.map(x => ({
                  ID: Number(x.fKey.split('-')[0]),
                  InvoiceID: x.fKey,
                  NewInvoiceID:
                    x.mCCQT +
                    ';' +
                    Number(x.sHDon) +
                    ';' +
                    x.id +
                    ';' +
                    x.fKey +
                    ';' +
                    'HDVNPTSAAS'
                }))
              }

              const rsSuccess = await updateInvoiceWithRetry(updatePost, 3)
              if (rsSuccess?.data?.n) {
                newRs = [...newRs, ...arr]
                toast.update(toastId, {
                  render: `Hoá đơn ${arr
                    .map(x => x.fKey.split('-')[0])
                    .join(', ')} xuất thành công 🎉`,
                  type: 'success',
                  isLoading: false,
                  autoClose: 2000,
                  icon: false
                })
              } else {
                toast.update(toastId, {
                  render: `Hoá đơn ${arr
                    .map(x => x.fKey.split('-')[0])
                    .join(
                      ', '
                    )} xuất thành công nhưng chưa được cập nhật. Thực hiện cập nhật lại hoá đơn này`,
                  type: 'success',
                  isLoading: false,
                  autoClose: 2000,
                  icon: false
                })
              }
            } else {
              toast.update(toastId, {
                render: `Lấy thông tin hoá đơn không thành công.`,
                type: 'error',
                isLoading: false,
                autoClose: 2000,
                icon: false
              })
            }
          } else {
            toast.update(toastId, {
              render: `Hoá đơn ${list
                .map(x => x.ID)
                .join(', ')} xuất không thành công. (Error: ${
                exportInvoice?.data?.error ||
                exportInvoice?.data?.result?.message ||
                'Lỗi chưa xác định.'
              })`,
              type: 'error',
              isLoading: false,
              autoClose: 2000,
              icon: false
            })
          }
        }
      }

      await refetch()
      return {
        data: newRs,
        Updated: newRs,
        Errors: newErs,
        TotalUpdate: newRs.length
      }
    }
  })

  const replaceInvoiceMutation = useMutation({
    mutationFn: async body => {
      let selecteds = replacedSelected

      let newLst = selecteds
        .filter(
          x =>
            x.Items &&
            x.Items.length > 0 &&
            (x.CK || x.QT || x.TM) &&
            !x.Items.some(o => Number(o.VAT) === -3)
        )
        .map(group => ({
          ...group,
          Items: group.Items.flatMap(item => {
            if (item.TTDB > 0) {
              let TONG = item.Thanh_toanVAT / (1 + item.TTDB / 100)
              TONG = Math.round((TONG + Number.EPSILON) * 10) / 10
              let TONG_TTDB = item.Thanh_toanVAT - TONG
              return [
                {
                  ...item,
                  Thanh_toanVAT: TONG
                },
                {
                  ...item,
                  ProdTitle: 'Thuế tiêu thụ đặc biệt',
                  isClone: true,
                  Thanh_toanVAT: TONG_TTDB
                }
              ]
            }
            return [item]
          })
        }))

      let newRs = []
      let newErs = []

      if (InvoiceConfig?.InvoiceActive?.Code === 'HDPAVN') {
        for (let i = 0; i < newLst.length; i++) {
          let bill = newLst[i]
          const toastId = toast.loading(
            `Đang replace hoá đơn #${bill.ID} ...`,
            {
              icon: (
                <div className="absolute left-4 top-2/4 -translate-y-2/4">
                  <svg
                    aria-hidden="true"
                    className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600"
                    viewBox="0 0 100 101"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                      fill="currentColor"
                    />
                    <path
                      d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                      fill="currentFill"
                    />
                  </svg>
                </div>
              )
            }
          )

          let RefIds = await invoiceRefIDMutation.mutateAsync({
            lst: [
              {
                OrderID: bill.ID,
                Date: moment(bill.CDate).format('YYYY-MM-DD')
              }
            ],
            invoiceNumberID: true,
            osInvoice: filters?.osInvoice || ''
          })

          let newItems = []
          let dataPost = null
          if (InvoiceConfig?.InvoiceActive?.init_invoice === 'HDBHMTT') {
            newItems = bill.Items.map((x, i) => {
              return {
                feature: 1,
                code: x.ProdCode,
                name: getProdTitle(x.ProdTitle),
                unit: x.StockUnit || '',
                quantity: x.Qty,
                price: x.Thanh_toanVAT / x.Qty,
                detailTotal: x.Thanh_toanVAT,
                detailDiscount: '',
                detailDiscountAmount: '',
                detailAmount: x.Thanh_toanVAT
              }
            })

            dataPost = {
              init_invoice: InvoiceConfig?.InvoiceActive?.init_invoice || 'Lỗi',
              action: 'replace',
              id_attr: '',
              reference_id: '',
              id_partner: getRefID({
                ID: bill.ID,
                RefIds: RefIds?.data || [],
                CDate: moment(bill.CDate).format('DD-MM-YYYY'),
                InvoiceName: 'HDPAVN'
              }),
              invoice_type: '',
              name: InvoiceConfig?.InvoiceActive?.name || 'Lỗi',
              serial: InvoiceConfig?.InvoiceActive?.InvSeries,
              date_export: moment().format('YYYY-MM-DD'),
              customer: {
                cus_name: '',
                cus_buyer:
                  GlobalConfig?.Admin?.hddt?.SenderName || bill.SenderName,
                cus_tax_code: '',
                cus_address: bill?.SenderAddress || '',
                cus_phone:
                  bill.SenderPhone && bill.SenderPhone.startsWith('0000')
                    ? ''
                    : bill.SenderPhone,
                cus_email: '',
                cus_email_cc: '',
                cus_citizen_identity: '',
                cus_bank_no: '',
                cus_bank_name: '',
                cus_budget_code: '',
                cus_passport: ''
              },
              payment_type: '3', // Tiền mặt / chuyển khoản
              discount: 0,
              discount_amount: 0,
              detail: newItems.map(x => ({
                ...x,
                price: formatString.formatVND(x.price, ','),
                detailTotal: formatString.formatVND(x.detailTotal, ','),
                detailAmount: formatString.formatVND(x.detailAmount, ',')
              })),
              total: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailTotal'),
                ','
              ),
              amount: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailAmount'),
                ','
              ),
              amount_in_words: window.to_vietnamese(
                formatArray.sumTotalKey(bill.Items, 'Thanh_toanVAT')
              ),
              returnXml: InvoiceConfig?.InvoiceActive?.isDraft ? 0 : 1,
              autoSign: InvoiceConfig?.InvoiceActive?.isDraft
                ? 0
                : InvoiceConfig?.InvoiceActive?.SignType,
              currency: 'VND'
            }
          } else {
            newItems = bill.Items.map((x, i) => {
              let PriceVAT =
                x.VAT > 0
                  ? Math.round(x.Thanh_toanVAT / ((100 + x.VAT) / 100))
                  : x.Thanh_toanVAT

              let PriceTotalVAT = x.Thanh_toanVAT - PriceVAT

              let detailVatRate = -3
              if ([-1, -2, 0, 5, 8, 10].includes(x.VAT)) {
                detailVatRate = x.VAT
              }
              return {
                feature: 1,
                code: x.ProdCode,
                name: getProdTitle(x.ProdTitle),
                unit: x.StockUnit || '',
                quantity: x.Qty,
                price: PriceVAT / x.Qty,
                detailTotal: PriceVAT,
                detailVatRate: detailVatRate,
                detailVatRateOther: detailVatRate === -3 ? x.VAT : '',
                detailVatAmount: PriceTotalVAT,
                detailDiscount: '',
                detailDiscountAmount: '',
                detailAmount: x.Thanh_toanVAT
              }
            })

            dataPost = {
              init_invoice: InvoiceConfig?.InvoiceActive?.init_invoice || 'Lỗi',
              action: 'replace',
              id_attr: '',
              reference_id: '',
              id_partner: getRefID({
                ID: bill.ID,
                RefIds: RefIds?.data || [],
                CDate: moment(bill.CDate).format('DD-MM-YYYY'),
                InvoiceName: 'HDPAVN'
              }),
              invoice_type: '',
              name: InvoiceConfig?.InvoiceActive?.name || 'Lỗi',
              serial: InvoiceConfig?.InvoiceActive?.InvSeries,
              date_export: moment().format('YYYY-MM-DD'),
              customer: {
                cus_name: '',
                cus_buyer:
                  GlobalConfig?.Admin?.hddt?.SenderName || bill.SenderName,
                cus_tax_code: '',
                cus_address: bill?.SenderAddress || '',
                cus_phone:
                  bill.SenderPhone && bill.SenderPhone.startsWith('0000')
                    ? ''
                    : bill.SenderPhone,
                cus_email: '',
                cus_email_cc: '',
                cus_citizen_identity: '',
                cus_bank_no: '',
                cus_bank_name: '',
                cus_budget_code: '',
                cus_passport: ''
              },
              payment_type: '3', // Tiền mặt / chuyển khoản
              discount: 0,
              discount_amount: 0,
              detail: newItems.map(x => ({
                ...x,
                price: formatString.formatVND(x.price, ','),
                detailTotal: formatString.formatVND(x.detailTotal, ','),
                detailVatAmount: formatString.formatVND(x.detailVatAmount, ','),
                detailAmount: formatString.formatVND(x.detailAmount, ',')
              })),
              total: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailTotal'),
                ','
              ),
              vat_amount: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailVatAmount'),
                ','
              ),
              amount: formatString.formatVND(
                formatArray.sumTotalKey(newItems, 'detailAmount'),
                ','
              ),
              amount_in_words: window.to_vietnamese(
                formatArray.sumTotalKey(bill.Items, 'Thanh_toanVAT')
              ),
              returnXml: InvoiceConfig?.InvoiceActive?.isDraft ? 0 : 1,
              autoSign: InvoiceConfig?.InvoiceActive?.isDraft
                ? 0
                : InvoiceConfig?.InvoiceActive?.SignType,
              currency: 'VND'
            }
          }

          // Thông tin công ty
          if (
            bill?.InvoiceInfo &&
            bill?.InvoiceInfo?.CompanyName &&
            bill?.InvoiceInfo?.CompanyTaxCode
          ) {
            dataPost.customer.cus_name = bill?.InvoiceInfo?.CompanyName
            dataPost.customer.cus_tax_code = bill?.InvoiceInfo?.CompanyTaxCode
            dataPost.customer.cus_email = bill?.InvoiceInfo?.CompanyEmail
            dataPost.customer.cus_address = bill?.InvoiceInfo?.CompanyAddress
          }

          let rsValue = {
            ID: bill.ID,
            InvoiceID: dataPost?.id_partner,
            NewInvoiceID: '' //x.TransactionID + ';' + x.InvNo + ';' + x.InvCode
          }

          let urlPath = '/api/invoice/create-cash-register'
          if (InvoiceConfig?.InvoiceActive?.init_invoice === 'HDBHMTT') {
            urlPath = '/api/invoice/create-bill-of-sale-cash-register'
          }

          let exportInvoice = await invoiceMutationPA.mutateAsync({
            url:
              formatString.getValueENV(
                InvoiceConfig?.InvoiceActive?.TestUrl,
                InvoiceConfig?.InvoiceActive?.BaseUrl,
                InvoiceConfig?.InvoiceActive?.isDemo
              ) + urlPath,
            headers: {
              'Content-Type': 'application/json'
            },
            param: {},
            method: 'POST',
            include: 'ENV',
            body: dataPost,
            resultType: 'json'
          })

          if (exportInvoice?.data?.result?.status === 422) {
          } else if (
            exportInvoice?.data?.result?.status === 400 &&
            exportInvoice?.data?.result?.message === 'Trùng hóa đơn'
          ) {
            let syncInvoice = await invoiceMutationPA.mutateAsync({
              url:
                formatString.getValueENV(
                  InvoiceConfig?.InvoiceActive?.TestUrl,
                  InvoiceConfig?.InvoiceActive?.BaseUrl,
                  InvoiceConfig?.InvoiceActive?.isDemo
                ) + '/api/invoice/sync-data-cash-register',
              headers: {
                'Content-Type': 'application/json'
              },
              param: {},
              method: 'POST',
              include: 'ENV',
              body: {
                id_attr: '',
                id_partner: dataPost?.id_partner,
                type: InvoiceConfig?.InvoiceActive?.init_invoice
              },
              resultType: 'json'
            })
            if (syncInvoice?.data?.result?.data?.lookup_code) {
              let lookupInvoice = await invoiceMutationPA.mutateAsync({
                url:
                  formatString.getValueENV(
                    InvoiceConfig?.InvoiceActive?.TestUrl,
                    InvoiceConfig?.InvoiceActive?.BaseUrl,
                    InvoiceConfig?.InvoiceActive?.isDemo
                  ) + '/api/invoice/lookup',
                headers: {
                  'Content-Type': 'application/json'
                },
                param: {},
                method: 'POST',
                include: 'ENV',
                body: {
                  matracuu: syncInvoice?.data?.result?.data?.lookup_code
                },
                resultType: 'json'
              })
              rsValue.NewInvoiceID =
                syncInvoice?.data?.result?.data?.lookup_code +
                ';' +
                (lookupInvoice?.data?.result?.data?.sohoadon ||
                  syncInvoice?.data?.result?.data?.no) +
                ';' +
                (lookupInvoice?.data?.result?.data?.sohoadon === '00000000'
                  ? 'DRAFT'
                  : syncInvoice?.data?.result?.data?.code_cqt) +
                ';' +
                syncInvoice?.data?.result?.data?.id_attr +
                ';' +
                getRefID({
                  ID: bill.ID,
                  RefIds: RefIds?.data || [],
                  CDate: moment(bill.CDate).format('DD-MM-YYYY'),
                  InvoiceName: 'HDPAVN'
                }) +
                ';' +
                'HDPAVN'
            }
          } else {
            if (exportInvoice?.data?.result?.lookup_code) {
              let syncInvoice = await invoiceMutationPA.mutateAsync({
                url:
                  formatString.getValueENV(
                    InvoiceConfig?.InvoiceActive?.TestUrl,
                    InvoiceConfig?.InvoiceActive?.BaseUrl,
                    InvoiceConfig?.InvoiceActive?.isDemo
                  ) + '/api/invoice/sync-data-cash-register',
                headers: {
                  'Content-Type': 'application/json'
                },
                param: {},
                method: 'POST',
                include: 'ENV',
                body: {
                  init_invoice: InvoiceConfig?.InvoiceActive?.init_invoice,
                  id_attr: exportInvoice?.data?.result?.id_attr,
                  id_partner: ''
                },
                resultType: 'json'
              })
              if (syncInvoice?.data?.result?.data?.lookup_code) {
                let lookupInvoice = await invoiceMutationPA.mutateAsync({
                  url:
                    formatString.getValueENV(
                      InvoiceConfig?.InvoiceActive?.TestUrl,
                      InvoiceConfig?.InvoiceActive?.BaseUrl,
                      InvoiceConfig?.InvoiceActive?.isDemo
                    ) + '/api/invoice/lookup',
                  headers: {
                    'Content-Type': 'application/json'
                  },
                  param: {},
                  method: 'POST',
                  include: 'ENV',
                  body: {
                    matracuu: syncInvoice?.data?.result?.data?.lookup_code
                  },
                  resultType: 'json'
                })
                rsValue.NewInvoiceID =
                  syncInvoice?.data?.result?.data?.lookup_code +
                  ';' +
                  (lookupInvoice?.data?.result?.data?.sohoadon ||
                    syncInvoice?.data?.result?.data?.no) +
                  ';' +
                  (lookupInvoice?.data?.result?.data?.sohoadon === '00000000'
                    ? 'DRAFT'
                    : syncInvoice?.data?.result?.data?.code_cqt) +
                  ';' +
                  syncInvoice?.data?.result?.data?.id_attr +
                  ';' +
                  getRefID({
                    ID: bill.ID,
                    RefIds: RefIds?.data || [],
                    CDate: moment(bill.CDate).format('DD-MM-YYYY'),
                    InvoiceName: 'HDPAVN'
                  }) +
                  ';' +
                  'HDPAVN'
              }
            }
          }

          if (exportInvoice?.data?.result?.lookup_code) {
            if (rsValue?.NewInvoiceID && rsValue?.ID && rsValue?.InvoiceID) {
              let updatePost = {
                arr: [rsValue]
              }

              const rsSuccess = await updateInvoiceWithRetry(updatePost, 3)

              if (rsSuccess?.data?.n) {
                toast.update(toastId, {
                  render: `Hoá đơn #${bill.ID} replace thành công 🎉`,
                  type: 'success',
                  isLoading: false,
                  autoClose: 2000,
                  icon: false
                })
              } else {
                toast.update(toastId, {
                  render: `Hoá đơn #${bill.ID} replace thành công nhưng chưa được cập nhật. Thực hiện cập nhật lại hoá đơn này`,
                  type: 'warning',
                  isLoading: false,
                  autoClose: 2000,
                  icon: false
                })
              }

              newRs.push(rsValue)
            } else {
              toast.update(toastId, {
                render: `Hoá đơn #${bill.ID} replace không thành công. (Error: ${exportInvoice?.data?.result?.message})`,
                type: 'error',
                isLoading: false,
                autoClose: 2000,
                icon: false
              })

              newErs.push(rsValue)
            }
          } else {
            toast.update(toastId, {
              render: `Hoá đơn #${bill.ID} replace không thành công. (Error: ${exportInvoice?.data?.result?.message})`,
              type: 'error',
              isLoading: false,
              autoClose: 2000,
              icon: false
            })

            newErs.push(rsValue)
          }

          if (i < newLst.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 2000))
          }
        }
      }

      await refetch()
      return {
        data: newRs,
        Updated: newRs,
        Errors: newErs,
        TotalUpdate: newRs.length
      }
    }
  })

  const onPreviewInvoice = InvoiceID => {
    if (!InvoiceConfig?.InvoiceActive) {
      toast.error('Vui lòng cài đặt đơn vị xuất hóa đơn điện tử.')
      return
    }
    if (window.toastId) return
    window.toastId = toast.loading(`Đang tải hoá đơn ${InvoiceID} ...`, {
      icon: (
        <div className="absolute left-4 top-2/4 -translate-y-2/4">
          <svg
            aria-hidden="true"
            className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600"
            viewBox="0 0 100 101"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
              fill="currentColor"
            />
            <path
              d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
              fill="currentFill"
            />
          </svg>
        </div>
      )
    })
    if (InvoiceConfig?.InvoiceActive?.Code === 'HDPAVN') {
      invoiceMutationPA.mutate(
        {
          url:
            formatString.getValueENV(
              InvoiceConfig?.InvoiceActive?.TestUrl,
              InvoiceConfig?.InvoiceActive?.BaseUrl,
              InvoiceConfig?.InvoiceActive?.isDemo
            ) + '/api/invoice/lookup',
          headers: {
            'Content-Type': 'application/json'
          },
          param: {},
          method: 'POST',
          include: 'ENV',
          body: {
            matracuu: InvoiceID
          },
          resultType: 'json'
        },
        {
          onSuccess: rs => {
            toast.dismiss()
            window.toastId = null
            if (rs?.data?.result?.hash) {
              window
                .open(
                  formatString.getValueENV(
                    rs?.data?.result?.hash.replaceAll(
                      'https://cpanel.hoadon30s.vn/',
                      'https://cphoadonuat.hoadon30s.vn/'
                    ) + '/view',
                    rs?.data?.result?.hash + '/view',
                    InvoiceConfig?.InvoiceActive?.isDemo
                  ),
                  '_blank'
                )
                .focus()
            } else {
              toast.error('Không thể view hóa đơn.')
            }
          }
        }
      )
    } else if (InvoiceConfig?.InvoiceActive?.Code === 'HDMISA') {
      let ClientID = `[INVOICE_CLIENTID_HDMISA]`

      if (
        InvoiceConfig?.InvoiceActive?.StockIDs &&
        InvoiceConfig?.InvoiceActive?.StockIDs !== '-1'
      ) {
        ClientID = `[${prefix}_INVOICE_CLIENTID_HDMISA]`
      }

      invoiceMutation.mutate(
        {
          url:
            formatString.getValueENV(
              InvoiceConfig?.InvoiceActive?.TestUrl,
              InvoiceConfig?.InvoiceActive?.BaseUrl,
              InvoiceConfig?.InvoiceActive?.isDemo
            ) + '/invoice/publishview',
          headers: {
            'Content-Type': 'application/json',
            ClientID
          },
          param: {},
          method: 'POST',
          include: 'ENV',
          body: [InvoiceID],
          resultType: 'json'
        },
        {
          onSuccess: rs => {
            toast.dismiss()
            window.toastId = null
            if (rs?.data?.result?.Data) {
              window.open(rs?.data?.result?.Data, '_blank').focus()
            } else {
              toast.error('Không thể view hóa đơn.')
            }
          }
        }
      )
    } else if (InvoiceConfig?.InvoiceActive?.Code === 'HDFAST') {
      const inner = SparkMD5.hash(InvoiceConfig?.InvoiceActive?.Password) // MD5(password)
      const combined = inner + InvoiceConfig?.InvoiceActive?.ClientCode
      const checkSum = SparkMD5.hash(combined)

      let user_fast = `[INVOICE_USER_HDFAST]`

      if (
        InvoiceConfig?.InvoiceActive?.StockIDs &&
        InvoiceConfig?.InvoiceActive?.StockIDs !== '-1'
      ) {
        user_fast = `[${prefix}_INVOICE_USER_HDFAST]`
      }

      invoiceMutationBase.mutateAsync(
        {
          url: formatString.getValueENV(
            InvoiceConfig?.InvoiceActive?.TestUrl,
            InvoiceConfig?.InvoiceActive?.BaseUrl,
            InvoiceConfig?.InvoiceActive?.isDemo
          ),
          headers: {
            'Content-Type': 'text/plain',
            user: user_fast,
            unitcode: InvoiceConfig?.InvoiceActive?.UnitCode,
            checkSum
          },
          param: {
            action: 0,
            method: 7380,
            clientCode: InvoiceConfig?.InvoiceActive?.ClientCode,
            proxyCode: InvoiceConfig?.InvoiceActive?.GroupService
          },
          method: 'POST',
          include: 'ENV',
          body: {
            keySearch: InvoiceID
          }
          //resultType: 'json'
        },
        {
          onSuccess: ({ data }) => {
            toast.dismiss()
            window.toastId = null
            if (data?.result) {
              let base64 = data?.result
              const byteCharacters = atob(base64)
              const byteNumbers = new Array(byteCharacters.length)

              for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i)
              }

              const byteArray = new Uint8Array(byteNumbers)
              const blob = new Blob([byteArray], { type: 'application/pdf' })

              const url = URL.createObjectURL(blob)

              window.open(url, '_blank').focus()
            } else {
              toast.error('Không thể view hóa đơn.')
            }
          }
        }
      )
    } else if (InvoiceConfig?.InvoiceActive?.Code === 'HDVNPTSAAS') {
      invoiceMutationSAAS.mutateAsync(
        {
          url:
            formatString.getValueENV(
              InvoiceConfig?.InvoiceActive?.TestUrl,
              InvoiceConfig?.InvoiceActive?.BaseUrl,
              InvoiceConfig?.InvoiceActive?.isDemo
            ) + '/pos-api/api/v1/saas/portal/download-by-fkeys',
          headers: {
            'Content-Type': 'application/json',
            'Client-Id': InvoiceConfig?.InvoiceActive?.client_id
          },
          param: {},
          method: 'POST',
          include: 'ENV',
          body: {
            typeDownload: 3,
            lstFkey: [InvoiceID]
          },
          resultType: 'json'
        },
        {
          onSuccess: ({ data }) => {
            toast.dismiss()
            window.toastId = null
            if (data?.result?.err_code === '0') {
              let base64 = data?.result?.data
              const byteCharacters = atob(base64)
              const byteNumbers = new Array(byteCharacters.length)

              for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i)
              }

              const byteArray = new Uint8Array(byteNumbers)
              const blob = new Blob([byteArray], { type: 'application/pdf' })

              const url = URL.createObjectURL(blob)

              window.open(url, '_blank').focus()
            } else {
              toast.error('Không thể view hóa đơn.')
            }
          }
        }
      )
    }
  }

  const rowRenderer = ({ rowData, rowIndex, cells, columns, isScrolling }) => {
    let indexList = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

    if (filters.osInvoice === '1') {
      indexList = [0, 1, 2, 3, 4, 5, 6, 7]
    }

    if (rowData.rowSpanIndex > 0) {
      indexList.forEach(i => {
        const cell = cells[i]

        // replace nội dung cell bằng rỗng
        cells[i] = React.cloneElement(cell, {
          children: null,
          border: 'none'
        })
      })
    }

    for (let index of indexList) {
      const rowSpan = columns[index].rowSpan({ rowData, rowIndex })
      if (rowSpan > 1) {
        const cell = cells[index]
        const style = {
          ...cell.props.style,
          backgroundColor: 'var(--ezs-element-bg)',
          height: rowSpan * 70 - 1,
          alignSelf: 'flex-start',
          zIndex: 1
        }
        cells[index] = React.cloneElement(cell, { style })
      }
    }
    return cells
  }

  const columns = useMemo(
    () => [
      {
        key: 'ID',
        title: 'ID',
        dataKey: 'ID',
        width: 100,
        sortable: false,
        cellRenderer: ({ rowData }) => rowData?.ID2 || rowData?.ID,
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        className: '!font-number'
      },
      {
        key: 'TM',
        title: 'Tiền mặt',
        dataKey: 'TM',
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData.TM),
        width: 160,
        sortable: false,
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        className: '!font-number',
        hidden: filters.osInvoice === '1'
      },
      {
        key: 'CK',
        title: 'Chuyển khoản',
        dataKey: 'CK',
        width: 160,
        sortable: false,
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData.CK),
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        className: '!font-number',
        hidden: filters.osInvoice === '1'
      },
      {
        key: 'QT',
        title: 'Quẹt thẻ',
        dataKey: 'QT',
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData.QT),
        width: 160,
        sortable: false,
        className: '!font-number',
        hidden: filters.osInvoice === '1'
      },
      {
        key: 'gia_tri',
        title: 'Giá trị',
        dataKey: 'gia_tri',
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        cellRenderer: ({ rowData }) => formatString.formatVND(rowData.TM),
        width: 160,
        sortable: false,
        className: '!font-number',
        hidden: filters.osInvoice !== '1'
      },
      {
        key: 'SenderName',
        title: 'Khách hàng',
        dataKey: 'SenderName',
        cellRenderer: ({ rowData }) =>
          !rowData?.InvoiceInfo ? (
            <div>{rowData?.SenderName}</div>
          ) : (
            <PickerCompany initialValues={rowData}>
              {({ open }) => (
                <div
                  className="flex items-center justify-between w-full cursor-pointer"
                  onClick={open}
                >
                  {rowData?.SenderName} <BuildingOffice2Icon className="w-5" />
                </div>
              )}
            </PickerCompany>
          ),
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        width: 250,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'SenderPhone',
        title: 'Số điện thoại',
        dataKey: 'SenderPhone',
        width: 180,
        sortable: false,
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        className: '!font-number'
      },
      {
        key: 'InvoiceID',
        title: 'Mã hoá đơn',
        dataKey: 'InvoiceID',
        cellRenderer: ({ rowData }) => {
          return (
            <>
              {(!filters.osInvoice
                ? rowData.TM > 0 || rowData.CK > 0 || rowData.QT > 0
                : true) &&
              rowData.Items &&
              rowData.Items.length > 0 &&
              rowData.Items.every(x => Number(x.VAT) !== -3 && x.VAT !== '') ? (
                <>
                  {rowData?.InvoiceIDStatus === 'done' && rowData.InvoiceID ? (
                    <div
                      className={clsx(
                        'w-full font-medium font-number text-center cursor-pointer text-primary line-clamp-2'
                      )}
                      onClick={() => {
                        if (
                          !filters?.StockID ||
                          filters?.StockID.length === 0 ||
                          (filters?.StockID.length === 1 &&
                            !filters?.StockID.some(
                              k => k.ID === CrStocks?.ID
                            )) ||
                          filters?.StockID.length > 1
                        ) {
                          if (
                            InvoiceConfig.InvoiceTypes &&
                            InvoiceConfig.InvoiceTypes.length > 1
                          ) {
                            toast.error(
                              `Do cài đặt hóa đơn theo cơ sở, chỉ có thể xem hoá đơn khi bộ lọc chỉ chứa cơ sở đang thao tác.`,
                              {
                                autoClose: 3000
                              }
                            )
                            return
                          }
                        }

                        const parts = rowData.InvoiceID.split(';')

                        if (
                          parts.includes('DRAFT') &&
                          parts.includes('HDMISA')
                        ) {
                          onUnPreviewInvoice(rowData)
                          return
                        }
                        let InvoiceID = parts[0]

                        if (
                          parts[parts.length - 1] === 'HDFAST' ||
                          parts[parts.length - 1] === 'HDVNPTSAAS'
                        ) {
                          InvoiceID = parts[3]
                        }

                        onPreviewInvoice(InvoiceID)
                      }}
                    >
                      {rowData.InvoiceID.split(';')[0]}
                    </div>
                  ) : (
                    <div className="flex justify-center w-full">
                      <Checkbox
                        onChange={e => {
                          if (
                            !filters?.StockID ||
                            filters?.StockID.length === 0 ||
                            (filters?.StockID.length === 1 &&
                              !filters?.StockID.some(
                                k => k.ID === CrStocks?.ID
                              )) ||
                            filters?.StockID.length > 1
                          ) {
                            if (
                              InvoiceConfig.InvoiceTypes &&
                              InvoiceConfig.InvoiceTypes.length > 1
                            ) {
                              toast.error(
                                `Do cài đặt hóa đơn theo cơ sở, chỉ có thể xuất khi bộ lọc chỉ chứa cơ sở đang thao tác.`,
                                {
                                  autoClose: 3000
                                }
                              )
                              return
                            }
                          }

                          let index = selected.findIndex(
                            x => x.ID === rowData.ID
                          )
                          if (index > -1) {
                            setSelected(prevState =>
                              prevState.filter(x => x.ID !== rowData.ID)
                            )
                          } else {
                            setSelected(prevState => [...prevState, rowData])
                          }
                        }}
                        className="!w-auto"
                        checked={selected.some(x => x.ID === rowData.ID)}
                      />
                    </div>
                  )}
                </>
              ) : (
                <></>
              )}
            </>
          )
        },
        //headerClassName: 'justify-center',
        headerRenderer: () => {
          let isChecked = false
          let Items = data?.lst
            ? data?.lst.filter(
                rowData =>
                  (!filters.osInvoice
                    ? rowData.TM > 0 || rowData.CK > 0 || rowData.QT > 0
                    : true) &&
                  rowData.Items &&
                  rowData.Items.length > 0 &&
                  rowData.Items.every(
                    x => Number(x.VAT) !== -3 && x.VAT !== ''
                  ) &&
                  !(rowData?.InvoiceIDStatus === 'done' && rowData.InvoiceID)
              )
            : []
          if (Items && Items.length > 0) {
            isChecked = Items.every(item =>
              selected.some(s => (s.ID2 || s.ID) === (item.ID2 || item.ID))
            )
          }

          return (
            <div className="flex justify-center w-full">
              {/* <div>MÃ HOÁ ĐƠN</div> */}
              <div>
                <Checkbox
                  onChange={e => {
                    if (
                      !filters?.StockID ||
                      filters?.StockID.length === 0 ||
                      (filters?.StockID.length === 1 &&
                        !filters?.StockID.some(k => k.ID === CrStocks?.ID)) ||
                      filters?.StockID.length > 1
                    ) {
                      if (
                        InvoiceConfig.InvoiceTypes &&
                        InvoiceConfig.InvoiceTypes.length > 1
                      ) {
                        toast.error(
                          `Do cài đặt hóa đơn theo cơ sở, chỉ có thể xuất khi bộ lọc chỉ chứa cơ sở đang thao tác.`,
                          {
                            autoClose: 3000
                          }
                        )
                        return
                      }
                    }
                    if (!e.target.checked) {
                      setSelected(prevState =>
                        prevState.filter(
                          k =>
                            !Items.some(
                              o => (o.ID2 || o.ID) === (k.ID2 || k.ID)
                            )
                        )
                      )
                    } else {
                      setSelected(prevState => [
                        ...new Map(
                          [...prevState, ...Items].map(item => [item.ID, item])
                        ).values()
                      ])
                    }
                  }}
                  className="!w-auto"
                  checked={isChecked}
                />
              </div>
            </div>
          )
        },
        className: ({ rowData }) =>
          ((rowData?.InvoiceID && rowData?.InvoiceIDStatus === 'pending') ||
            (rowData?.InvoiceID && rowData?.InvoiceID.includes('DRAFT'))) &&
          '!bg-warninglight',
        width: 180,
        sortable: false,
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1)
      },
      {
        key: 'ReplaceInvoice',
        title: 'Replace',
        dataKey: 'ReplaceInvoice',
        width: 180,
        headerClassName: 'justify-center',
        cellRenderer: ({ rowData }) => (
          <>
            {rowData?.InvoiceIDStatus === 'done' && rowData.InvoiceID && (
              <div className="flex justify-center w-full">
                <Checkbox
                  onChange={e => {
                    let index = replacedSelected.findIndex(
                      x => x.ID === rowData.ID
                    )

                    if (index > -1) {
                      setReplacedSelected(prevState =>
                        prevState.filter(x => x.ID !== rowData.ID)
                      )
                    } else {
                      setReplacedSelected(prevState => [...prevState, rowData])
                    }
                  }}
                  className="!w-auto"
                  checked={replacedSelected.some(x => x.ID === rowData.ID)}
                />
              </div>
            )}
          </>
        ),
        sortable: false,
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        hidden: true,
        className: '!font-number'
      },
      {
        key: 'InvNo',
        title: 'InvNo',
        dataKey: 'InvNo',
        width: 180,
        sortable: false,
        cellRenderer: ({ rowData }) => {
          if (rowData?.InvoiceIDStatus === 'done' && rowData.InvoiceID) {
            if (rowData.InvoiceID.split(';').length > 1) {
              return rowData.InvoiceID.split(';')[1]
            }
          }
          return <></>
        },
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        className: '!font-number'
      },
      {
        key: 'InvCode',
        title: 'InvCode',
        dataKey: 'InvCode',
        width: 350,
        sortable: false,
        cellRenderer: ({ rowData }) => {
          if (rowData?.InvoiceIDStatus === 'done' && rowData.InvoiceID) {
            if (rowData.InvoiceID.split(';').length > 2) {
              return rowData.InvoiceID.split(';')?.[2] &&
                rowData.InvoiceID.split(';')?.[2] !== 'null' ? (
                <>
                  {rowData.InvoiceID.split(';')?.[2] === 'DRAFT'
                    ? 'Hoá đơn nháp'
                    : rowData.InvoiceID.split(';')?.[2]}
                </>
              ) : (
                ''
              )
            }
          }
          return <></>
        },
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        className: '!font-number'
      },
      {
        key: 'UserInfo',
        title: 'Nhân viên xuất HĐ',
        dataKey: 'UserInfo',
        cellRenderer: ({ rowData }) => (
          <>
            {rowData?.UserInfo && rowData?.UserInfo.length > 0 ? (
              [
                ...new Map(
                  (rowData?.UserInfo || []).map(item => [item.UserID, item])
                ).values()
              ]
                .map(x => x?.FullName || '')
                .join(', ')
            ) : (
              <></>
            )}
          </>
        ),
        width: 220,
        sortable: false,
        rowSpan: ({ rowData }) => (rowData.Items ? rowData.Items.length : 1),
        className: '!font-number'
      },
      {
        key: 'ProdCode',
        title: 'Mã mặt hàng',
        dataKey: 'ProdCode',
        width: 150,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'ProdTitle',
        title: 'Tên mặt hàng',
        dataKey: 'ProdTitle',
        width: 250,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Qty',
        title: 'Số lượng',
        dataKey: 'Qty',
        width: 100,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Thanh_toan',
        title: 'Thanh toán',
        dataKey: 'Thanh_toan',
        cellRenderer: ({ rowData }) =>
          formatString.formatVND(rowData.Thanh_toan),
        width: 160,
        sortable: false,
        className: '!font-number'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selected, replacedSelected, InvoiceConfig, filters.osInvoice, data]
  )

  const onElectronicInvoices = async () => {
    let html = `Bạn có chắc chắn muốn thực hiện xuất hoá đơn tất cả đơn hàng không ? Hành động này không thể được hoàn tác.`

    if (selected && selected.length > 0) {
      html = `Bạn đang muốn xuất ${
        selected.length
      } hoá đơn cho các đơn hàng (${selected.map(x => x.ID).join(', ')})`
    }
    Swal.fire({
      customClass: {
        confirmButton: '!bg-primary'
      },
      title: `Xuất hoá đơn ${
        InvoiceConfig?.InvoiceActive?.isDraft ? 'nháp' : ''
      } ?`,
      html: html,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Xuất hoá đơn',
      cancelButtonText: 'Đóng',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        const data = await updateInvoiceMutation.mutateAsync({})
        return data
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then(result => {
      if (result.isConfirmed) {
        setSelected([])
        toast.success(
          `Xuất thành công ${result?.value?.TotalUpdate} hoá đơn điện tử.`
        )

        if (
          result?.value?.Errors?.length > 0 &&
          result?.value?.Errors?.filter(x => x?.DescriptionErrorCode).length > 0
        ) {
          toast.error(
            result?.value?.Errors.filter(x => x?.DescriptionErrorCode)
              .map(x => x?.DescriptionErrorCode)
              .join(', ')
          )
        }
      }
    })
  }

  const onReplaceInvoices = async () => {
    replaceInvoiceMutation.mutate(
      {},
      {
        onSuccess: rs => {
          setReplacedSelected([])
          toast.success(
            `Replace thành công ${rs?.TotalUpdate} hoá đơn điện tử.`
          )
        }
      }
    )
  }

  const onUnPreviewInvoice = async item => {
    if (!InvoiceConfig?.InvoiceActive) {
      toast.error('Vui lòng cài đặt đơn vị xuất hóa đơn điện tử.')
      return
    }
    if (window.toastId) return
    window.toastId = toast.loading(
      `Đang tải hoá đơn xem trước đơn hàng #${item.ID} ...`,
      {
        icon: (
          <div className="absolute left-4 top-2/4 -translate-y-2/4">
            <svg
              aria-hidden="true"
              className="w-8 h-8 text-gray-200 animate-spin dark:text-gray-600 fill-blue-600"
              viewBox="0 0 100 101"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                fill="currentColor"
              />
              <path
                d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                fill="currentFill"
              />
            </svg>
          </div>
        )
      }
    )

    let TotalOrder = formatArray.sumTotalKey(item.Items, 'Thanh_toanVAT')
    let newItems = item.Items.map((x, i) => {
      let PriceVAT = Math.round(
        x.VAT > 0 ? x.Thanh_toanVAT / ((100 + x.VAT) / 100) : x.Thanh_toanVAT
      )
      let PriceTotalVAT = x.Thanh_toanVAT - PriceVAT
      return {
        ItemType: 1,
        LineNumber: i + 1,
        SortOrder: i + 1,
        ItemCode: x.ProdCode,
        ItemName: getProdTitle(x.ProdTitle),
        UnitName: x.StockUnit || '',
        Quantity: x.Qty,
        UnitPrice: PriceVAT / x.Qty,
        DiscountRate: 0,
        DiscountAmountOC: 0,
        Amount: PriceVAT,
        AmountOC: PriceVAT,
        AmountWithoutVATOC: PriceVAT,
        AmountWithoutVAT: PriceVAT,
        VATRateName: getVATRateName(x.VAT),
        VATRate: getVATRateMISA(x.VAT),
        VATAmountOC: PriceTotalVAT,
        VATAmount: PriceTotalVAT
      }
    })

    let TotalOrderVAT = formatArray.sumTotalKey(newItems, 'Amount')

    const VATRateNames = [...new Set(newItems.map(item => item.VATRateName))]

    const VAT_ORDER = ['10%', '8%', '5%', '0%', 'KCT', 'KKKNT']

    const sortedVATRateNames = [
      ...VAT_ORDER.filter(x => VATRateNames.includes(x)),
      ...VATRateNames.filter(x => x?.startsWith('KHAC:'))
    ]

    const TaxRateInfo = sortedVATRateNames.map(VATRateName => {
      const items = newItems.filter(x => x.VATRateName === VATRateName)

      return {
        VATRateName,
        AmountWithoutVATOC: formatArray.sumTotalKey(items, 'Amount'),
        VATAmountOC: formatArray.sumTotalKey(items, 'VATAmount')
      }
    })

    let PaymentMethodName = [
      item.Items.some(x => x.TM > 0) && 'TM',
      item.Items.some(x => x.CK > 0) && 'CK',
      item.Items.some(x => x.QT > 0) && 'QT'
    ].filter(Boolean)
    if (PaymentMethodName.length === 1) {
      PaymentMethodName = PaymentMethodName.map(x => {
        let name = ''
        if (x === 'TM') {
          name = 'Tiền mặt'
        }
        if (x === 'CK') {
          name = 'Chuyển khoản'
        }
        if (x === 'QT') {
          name = 'Quẹt thẻ'
        }
        return name
      })
    }

    PaymentMethodName = PaymentMethodName.join('/')

    let obj = {
      RefID: item.InvoiceID?.split(';')[0],
      InvSeries: InvoiceConfig?.InvoiceActive?.InvSeries,
      InvDate: moment().format('YYYY-MM-DD'),
      CurrencyCode: 'VND',
      ExchangeRate: 1.0,
      IsTaxReduction43: TaxRateInfo.some(x => x.VATRateName === '8%'),
      PaymentMethodName,
      BuyerLegalName: '',
      BuyerTaxCode: '',
      BuyerAddress: item?.SenderAddress || '',
      BuyerCode: '',
      BuyerPhoneNumber:
        item.SenderPhone && item.SenderPhone.startsWith('0000')
          ? ''
          : item.SenderPhone,
      BuyerEmail: '',
      BuyerFullName: GlobalConfig?.Admin?.hddt?.SenderName || item.SenderName,
      BuyerIDNumber: item?.GovID || '', //Số định danh cá nhân
      BuyerPassport: '', // Số hộ chiếu
      BuyerBankAccount: '',
      BuyerBankName: '',
      TotalSaleAmountOC: formatArray.sumTotalKey(newItems, 'Amount'),
      TotalSaleAmount: formatArray.sumTotalKey(newItems, 'Amount'),
      TotalAmountWithoutVATOC: TotalOrderVAT,
      TotalAmountWithoutVAT: TotalOrderVAT,
      TotalVATAmountOC: formatArray.sumTotalKey(newItems, 'VATAmount'),
      TotalVATAmount: formatArray.sumTotalKey(newItems, 'VATAmount'),
      TotalDiscountAmountOC: 0,
      TotalDiscountAmount: 0,
      TotalAmountOC: TotalOrder, // tổng tiền thanh toán
      TotalAmount: TotalOrder, // Tổng tiền thanh toán
      TotalAmountInWords: window.to_vietnamese(TotalOrder),
      OriginalInvoiceDetail: newItems,
      TaxRateInfo: TaxRateInfo
    }

    // Thông tin công ty
    if (
      item?.InvoiceInfo &&
      item?.InvoiceInfo?.CompanyName &&
      item?.InvoiceInfo?.CompanyTaxCode
    ) {
      obj.BuyerLegalName = item?.InvoiceInfo?.CompanyName
      obj.BuyerTaxCode = item?.InvoiceInfo?.CompanyTaxCode
      obj.BuyerEmail = item?.InvoiceInfo?.CompanyEmail
      obj.BuyerAddress = item?.InvoiceInfo?.CompanyAddress
      //
      obj.BuyerFullName = ''
    }

    let ClientID = `[INVOICE_CLIENTID_HDMISA]`

    if (
      InvoiceConfig?.InvoiceActive?.StockIDs &&
      InvoiceConfig?.InvoiceActive?.StockIDs !== '-1'
    ) {
      ClientID = `[${prefix}_INVOICE_CLIENTID_HDMISA]`
    }

    let unPreviewInvoice = await invoiceMutation.mutateAsync({
      url:
        formatString.getValueENV(
          InvoiceConfig?.InvoiceActive?.TestUrl,
          InvoiceConfig?.InvoiceActive?.BaseUrl,
          InvoiceConfig?.InvoiceActive?.isDemo
        ) + '/invoice/unpublishview',
      headers: {
        'Content-Type': 'application/json',
        ClientID
      },
      param: {},
      method: 'POST',
      include: 'ENV',
      body: obj,
      resultType: 'json'
    })

    toast.dismiss()

    window.toastId = null

    if (unPreviewInvoice?.data?.result?.Data) {
      window.open(unPreviewInvoice?.data?.result?.Data, '_blank')?.focus()
    } else {
      let err = '--'
      if (unPreviewInvoice?.data?.error) {
        let errs = JSON.parse(unPreviewInvoice?.data?.error)
        err = errs?.DescriptionErrorCode

        if (errs?.error === 'TooManyRequests') {
          err = 'Dữ liệu quá tải thử lại sau 1 phút.'
        }
      }

      toast.error(`Không thể view hóa đơn. (${err})`)
    }
  }

  const exportMutation = useMutation({
    mutationFn: body =>
      InvoiceAPI.getList({
        ...body,
        osInvoice: body?.osInvoice || '',
        From: moment(body.From).format('YYYY-MM-DD'), //'2025-01-17'
        To: moment(body.To).format('YYYY-MM-DD'), //'2025-01-17'
        StockID:
          body.StockID && body.StockID.length > 0
            ? body.StockID.map(x => x.value)
            : thu_chi?.IsStocks
            ? []
            : thu_chi?.StockRoles?.map(x => x.value),
        key: body?.key ? body.key.map(x => x.value).toString() : ''
      })
  })

  const onExportExcel = async () => {
    if (!data?.Total) {
      toast.error('Không có dữ liệu xuất Excel.')
      return
    }

    let { data: rs } = await exportMutation.mutateAsync({
      ...filters,
      Pi: 1,
      Ps: data?.Total
    })

    if (!rs?.lst || rs?.lst?.length === 0) {
      toast.error('Không có dữ liệu xuất Excel.')
      return
    }

    ExcelHepers.dataToExcel(
      `Hoa-Don-Ngay-${moment(filters.From).format('DD_MM_YYYY')}_(${
        filters.StockID && filters.StockID.length > 0
          ? filters.StockID.map(x => x.label).join(',')
          : 'Tất cả cơ sở'
      })`,
      (sheet, workbook) => {
        workbook.suspendPaint()
        workbook.suspendEvent()
        let Head = [
          'ID',
          'TIỀN MẶT',
          'CHUYỂN KHOẢN',
          'QUẸT THẺ',
          'KHÁCH HÀNG',
          'SỐ ĐIỆN THOẠI',
          'MÃ HOÁ ĐƠN',
          'NHÂN VIÊN XUẤT HOÁ ĐƠN'
        ]

        if (filters.osInvoice === '1') {
          Head = [
            'ID',
            'GIÁ TRỊ',
            'KHÁCH HÀNG',
            'SỐ ĐIỆN THOẠI',
            'MÃ HOÁ ĐƠN',
            'NHÂN VIÊN XUẤT HOÁ ĐƠN'
          ]
        }

        let Response = [Head]

        for (let item of rs?.lst) {
          let CTYs = []
          if (item?.InvoiceInfo) {
            if (item?.InvoiceInfo?.CompanyName) {
              CTYs.push(item?.InvoiceInfo?.CompanyName)
            }
            if (item?.InvoiceInfo?.CompanyTaxCode) {
              CTYs.push(item?.InvoiceInfo?.CompanyTaxCode)
            }
            if (item?.InvoiceInfo?.CompanyEmail) {
              CTYs.push(item?.InvoiceInfo?.CompanyEmail)
            }
            if (item?.InvoiceInfo?.CompanyAddress) {
              CTYs.push(item?.InvoiceInfo?.CompanyAddress)
            }
          }
          let newArray = [
            item.ID,
            item.TM,
            item.CK,
            item.QT,
            item?.InvoiceInfo
              ? `${item.SenderName} (${CTYs.join(' - ')})`
              : item.SenderName,
            item.SenderPhone,
            item?.InvoiceIDStatus === 'done' && item.InvoiceID
              ? item.InvoiceID.split(';')[0]
              : '',
            item?.UserInfo &&
              item?.UserInfo.map(x => `${x?.FullName || ''}`).join(', ')
          ]

          if (filters.osInvoice === '1') {
            newArray = [
              item.ID,
              item.TM,
              item?.InvoiceInfo
                ? `${item.SenderName} (${CTYs.join(' - ')})`
                : item.SenderName,
              item.SenderPhone,
              item?.InvoiceIDStatus === 'done' && item.InvoiceID
                ? item.InvoiceID.split(';')[0]
                : '',
              item?.UserInfo &&
                item?.UserInfo.map(x => `${x?.FullName || ''}`).join(', ')
            ]
          }
          Response.push(newArray)
        }

        let TotalRow = Response.length
        let TotalColumn = Head.length

        sheet.setArray(2, 0, Response)

        //title
        workbook
          .getActiveSheet()
          .getCell(0, 0)
          .value(
            `Hoá đơn điện tử ngày ${moment(filters.From).format('DD_MM_YYYY')}`
          )
        workbook.getActiveSheet().getCell(0, 0).font('18pt Arial')

        workbook
          .getActiveSheet()
          .getRange(2, 0, 1, TotalColumn)
          .font('12pt Arial')
        workbook
          .getActiveSheet()
          .getRange(2, 0, 1, TotalColumn)
          .backColor('#E7E9EB')
        //border
        var border = new window.GC.Spread.Sheets.LineBorder()
        border.color = '#000'
        border.style = window.GC.Spread.Sheets.LineStyle.thin
        workbook
          .getActiveSheet()
          .getRange(2, 0, TotalRow, TotalColumn)
          .borderLeft(border)
        workbook
          .getActiveSheet()
          .getRange(2, 0, TotalRow, TotalColumn)
          .borderRight(border)
        workbook
          .getActiveSheet()
          .getRange(2, 0, TotalRow, TotalColumn)
          .borderBottom(border)
        workbook
          .getActiveSheet()
          .getRange(2, 0, TotalRow, TotalColumn)
          .borderTop(border)
        //filter
        var cellrange = new window.GC.Spread.Sheets.Range(3, 0, 1, TotalColumn)
        var hideRowFilter = new window.GC.Spread.Sheets.Filter.HideRowFilter(
          cellrange
        )
        workbook.getActiveSheet().rowFilter(hideRowFilter)

        //format number
        workbook
          .getActiveSheet()
          .getCell(2, 0)
          .hAlign(window.GC.Spread.Sheets.HorizontalAlign.center)

        //auto fit width and height
        workbook.getActiveSheet().autoFitRow(TotalRow + 2)
        workbook.getActiveSheet().autoFitRow(0)

        // workbook
        //   .getActiveSheet()
        //   .setColumnWidth(0, 400.0, window.GC.Spread.Sheets.SheetArea.viewport)

        for (let i = 1; i < TotalColumn; i++) {
          workbook.getActiveSheet().autoFitColumn(i)
        }

        for (let i = 0; i <= TotalRow; i++) {
          workbook.getActiveSheet().setFormatter(i + 3, 1, '#,#')
          workbook.getActiveSheet().setFormatter(i + 3, 2, '#,#')
          workbook.getActiveSheet().setFormatter(i + 3, 3, '#,#')
          workbook.getActiveSheet().setFormatter(i + 3, 4, '#,#')
        }

        window.top?.toastr?.remove()

        //Finish
        workbook.resumePaint()
        workbook.resumeEvent()
      }
    )
  }

  return (
    <div className="relative h-full bg-white dark:bg-dark-app">
      <div className="flex flex-col h-full px-8 pt-8 pb-5 mx-auto max-w-7xl">
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-3xl font-bold dark:text-white">
                Hoá đơn điện tử
              </div>
            </div>
            <div className="flex gap-2.5">
              {!GlobalConfig?.Admin?.xuat_hoa_don_3_loai && (
                <>
                  <SelectStocks
                    StockRoles={thu_chi?.StockRoles}
                    value={filters.StockID}
                    isMulti
                    onChange={val => {
                      setFilters(prevState => ({
                        ...prevState,
                        StockID: val || [],
                        Pi: 1
                      }))
                    }}
                    className="select-control w-[300px]"
                    menuPosition="fixed"
                    styles={{
                      menuPortal: base => ({
                        ...base,
                        zIndex: 9999
                      })
                    }}
                    menuPortalTarget={document.body}
                  />
                  <InputDatePicker
                    placeholderText="Chọn thời gian"
                    autoComplete="off"
                    onChange={e => {
                      setFilters(prevState => ({
                        ...prevState,
                        From: e,
                        To: e,
                        Pi: 1
                      }))
                    }}
                    selected={filters.From ? new Date(filters.From) : null}
                    dateFormat="dd/MM/yyyy"
                  />
                  <PickerFilter
                    isExport={exportMutation.isLoading}
                    onExport={onExportExcel}
                    initialValues={filters}
                    onChange={val => {
                      setFilters(prevState => ({
                        ...prevState,
                        ...val
                      }))
                    }}
                  >
                    {({ open }) => (
                      <button
                        onClick={open}
                        type="button"
                        className="flex items-center justify-center w-10 h-10 text-gray-900 border rounded sm:w-12 sm:h-12 bg-light border-light dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary"
                      >
                        <AdjustmentsVerticalIcon className="w-6 sm:w-7" />
                      </button>
                    )}
                  </PickerFilter>
                  {replacedSelected && replacedSelected.length > 0 && (
                    <Button
                      type="button"
                      className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                      onClick={async () => {
                        onReplaceInvoices()
                      }}
                      loading={replaceInvoiceMutation.isLoading}
                      disabled={replaceInvoiceMutation.isLoading}
                    >
                      <span>Replace {replacedSelected.length} hoá đơn</span>
                    </Button>
                  )}
                  {InvoiceConfig?.InvoiceActive && (
                    <Button
                      type="button"
                      className="min-w-[180px] relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
                      onClick={async () => {
                        onElectronicInvoices()
                      }}
                      loading={updateInvoiceMutation.isLoading}
                      disabled={updateInvoiceMutation.isLoading}
                    >
                      {selected && selected.length > 0 ? (
                        <span>Xuất {selected.length} hoá đơn</span>
                      ) : (
                        'Xuất tất cả hoá đơn'
                      )}
                    </Button>
                  )}
                </>
              )}

              {tong_hop?.hasRight && adminTools_byStock?.hasRight && (
                <PickerSettings>
                  {({ open }) => (
                    <Button
                      type="button"
                      className="relative flex items-center h-12 px-3 text-[#3F4254] transition rounded shadow-lg bg-[#E4E6EF] hover:bg-[#d7dae7] focus:outline-none focus:shadow-none disabled:opacity-70"
                      onClick={open}
                    >
                      <Cog6ToothIcon className="w-6" />
                    </Button>
                  )}
                </PickerSettings>
              )}
            </div>
          </div>
          {GlobalConfig?.Admin?.xuat_hoa_don_3_loai && (
            <div className="flex justify-between gap-2 p-4 mb-2 bg-[#f8f8fb] rounded sm:gap-0 md:rounded-none md:mb-0">
              <div className="flex -space-x-px bg-white shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg h-12">
                {[
                  {
                    Title: 'Đơn hàng',
                    Value: ''
                  },
                  {
                    Title: 'Sản phẩm, NVL bán ra',
                    Value: '2'
                  },
                  {
                    Title: 'Dich vụ thực hiện',
                    Value: '1'
                  }
                ].map((x, i) => (
                  <button
                    className={clsx(
                      'px-3 text-gray-700 border border-[#d3d3d3] font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all min-h-11',
                      filters.osInvoice === x.Value &&
                        'border-primary bg-primary text-white border-r-primary'
                    )}
                    type="button"
                    key={i}
                    onClick={() => {
                      setFilters(prevState => ({
                        ...prevState,
                        osInvoice: x.Value,
                        Pi: 1
                      }))

                      setSelected([])
                    }}
                  >
                    {x.Title}
                  </button>
                ))}
              </div>
              <div className="flex gap-2.5">
                <SelectStocks
                  StockRoles={thu_chi?.StockRoles}
                  value={filters.StockID}
                  isMulti
                  onChange={val => {
                    setFilters(prevState => ({
                      ...prevState,
                      StockID: val || [],
                      Pi: 1
                    }))
                  }}
                  className="select-control w-[300px]"
                  menuPosition="fixed"
                  styles={{
                    menuPortal: base => ({
                      ...base,
                      zIndex: 9999
                    })
                  }}
                  menuPortalTarget={document.body}
                />
                <InputDatePicker
                  placeholderText="Chọn thời gian"
                  autoComplete="off"
                  onChange={e => {
                    setFilters(prevState => ({
                      ...prevState,
                      From: e,
                      To: e,
                      Pi: 1
                    }))
                  }}
                  selected={filters.From ? new Date(filters.From) : null}
                  dateFormat="dd/MM/yyyy"
                />
                <PickerFilter
                  isExport={exportMutation.isLoading}
                  onExport={onExportExcel}
                  initialValues={filters}
                  onChange={val => {
                    setFilters(prevState => ({
                      ...prevState,
                      ...val
                    }))
                  }}
                >
                  {({ open }) => (
                    <button
                      onClick={open}
                      type="button"
                      className="flex items-center justify-center w-10 h-10 text-gray-900 border rounded sm:w-12 sm:h-12 bg-light border-light dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary"
                    >
                      <AdjustmentsVerticalIcon className="w-6 sm:w-7" />
                    </button>
                  )}
                </PickerFilter>
                {replacedSelected && replacedSelected.length > 0 && (
                  <Button
                    type="button"
                    className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                    onClick={async () => {
                      onReplaceInvoices()
                    }}
                    loading={replaceInvoiceMutation.isLoading}
                    disabled={replaceInvoiceMutation.isLoading}
                  >
                    <span>Replace {replacedSelected.length} hoá đơn</span>
                  </Button>
                )}
                {InvoiceConfig?.InvoiceActive && (
                  <Button
                    type="button"
                    className="min-w-[180px] relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
                    onClick={async () => {
                      onElectronicInvoices()
                    }}
                    loading={updateInvoiceMutation.isLoading}
                    disabled={updateInvoiceMutation.isLoading}
                  >
                    {selected && selected.length > 0 ? (
                      <span>Xuất {selected.length} hoá đơn</span>
                    ) : (
                      'Xuất tất cả hoá đơn'
                    )}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
        <ReactBaseTable
          pagination
          wrapClassName="grow"
          rowKey="Ids"
          columns={columns}
          data={data?.lst || []}
          rowHeight={70}
          emptyRenderer={() =>
            !isLoading && (
              <div className="flex items-center justify-center h-full">
                Không có dữ liệu
              </div>
            )
          }
          isPreviousData={isPreviousData}
          loading={isLoading || isPreviousData}
          pageCount={data?.PCount}
          pageOffset={Number(filters.Pi)}
          pageSizes={Number(filters.Ps)}
          onChange={({ pageIndex, pageSize }) => {
            setFilters(prevState => ({
              ...prevState,
              Pi: pageIndex,
              Ps: pageSize
            }))
          }}
          rowRenderer={rowRenderer}
          rowClassName={({ rowData }) => {
            return (
              (rowData.VAT === '' || rowData.VAT === -3) &&
              !(rowData.TM > 0 || rowData.CK > 0 || rowData.QT > 0) &&
              '!bg-dangerlight'
            )
          }}
        />
      </div>
    </div>
  )
}

export default ElectronicInvoice
