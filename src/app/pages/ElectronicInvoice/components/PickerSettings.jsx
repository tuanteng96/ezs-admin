import React, { useState, useEffect, Fragment } from 'react'
import { m } from 'framer-motion'
import {
  PlusCircleIcon,
  TrashIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import clsx from 'clsx'
import { Input } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import InvoiceAPI from 'src/_ezs/api/invoice.api'
import ConfigAPI from 'src/_ezs/api/config'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { Switch } from '@headlessui/react'
import { toast } from 'react-toastify'
import { setInvoiceToken, setInvoiceWebToken } from 'src/_ezs/utils/httpInvoice'
import { setInvoiceTokenPA } from 'src/_ezs/utils/httpInvoicePA'
import { setInvoiceTokenSAAS } from 'src/_ezs/utils/httpInvoiceSAAS'
import { SelectStocks } from 'src/_ezs/partials/select'
import Select from 'react-select'
import { useAuth } from 'src/_ezs/core/Auth'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { formatString } from 'src/_ezs/utils/formatString'
import { AsyncPaginate } from 'react-select-async-paginate'

const schemaUpdate = yup
  .object({
    InvoiceTypes: yup
      .array()
      .of(
        yup.object({
          StockIDs: yup
            .array()
            .nullable()
            .min(1, 'Vui lòng chọn cơ sở áp dụng')
            .required('Vui lòng chọn cơ sở áp dụng')
        })
      )
      .required()
  })
  .required()

let defaultInvoiceTypes = [
  {
    ID: 1,
    Code: 'HDMISA',
    Title: 'Hóa đơn MISA',
    BaseUrl: 'https://developer.misa.vn/apis/itg/meinvoice',
    TestUrl: 'https://developer.misa.vn/apis/itg/meinvoice',
    // BaseUrl: 'https://api.meinvoice.vn/api/integration',
    // TestUrl: 'https://testapi.meinvoice.vn/api/integration',
    SignType: '5',
    InvSeries: '',
    InvSeriesWeb: '',
    InvoiceTemplateID: '',
    InvoiceWebTemplateID: '',
    INVOICE_CLIENTID_HDMISA: '019fb254-b992-729a-b1d2-abb61a2e6df3',
    INVOICE_CLIENTSECRET_HDMISA:
      '019fb254b9b27ca19fd449dd045d0e9f019fb254b9b27d689eab09c1776a15c2',
    //INVOICE_APPID_HDMISA: '0a609eb1-c12d-4e2e-aa5d-ba4e884c8ee1',
    INVOICE_TAXCODE_HDMISA: '0101243150-733',
    INVOICE_USERNAME_HDMISA: 'hotrotichhopmisa@gmail.com',
    INVOICE_PASSWORD_HDMISA: '12345678@Abc',
    //isActive: true,
    isDemo: true,
    isDraft: false
  },
  {
    ID: 2,
    Code: 'HDPAVN',
    Title: 'Hóa đơn PA Việt Nam',
    BaseUrl: 'https://cpanel.hoadon30s.vn',
    TestUrl: 'https://cphoadonuat.hoadon30s.vn',
    SignType: 0,
    InvSeries: '1C26MND',
    name: 'Hoá đơn giá trị gia tăng máy tính tiền',
    init_invoice: 'HDGTGTMTT',
    INVOICE_APPID_HDPAVN: 'ffbe0784-bf40-4355-8db5-95c98bcd975d',
    INVOICE_SECRET_HDPAVN: 'bb9f25325443f4501b672f64ce2a400a508c70ac',
    //isActive: false,
    isDemo: true,
    type_invoice: '1',
    isDraft: false
  },
  {
    ID: 3,
    Code: 'HDFAST',
    Title: 'Hóa đơn FAST',
    BaseUrl: 'https://cr-api.fast.com.vn/api/Command/ExecuteCommand',
    TestUrl: 'https://tcservice.fast.com.vn/api/Command/Executecommand',
    SignType: 1,
    InvSeries: 'C26MWL',
    VoucherBook: '1C26MWL',
    ClientCode: '007565',
    GroupService: '005724',
    UnitCode: '006FGD',
    INVOICE_USER_HDFAST: 'phuongntk@globalx.com.vn',
    Password: '22222223',
    //isActive: false,
    isDemo: true,
    isDraft: false
  },
  {
    ID: 4,
    Code: 'HDVNPTSAAS',
    Title: 'Hóa đơn VNPT SAAS',
    BaseUrl: 'https://api-hst.vnpt-invoice.com.vn',
    TestUrl: 'http://api-hst-dev.vnpt-invoice.com.vn',
    SignType: 1,
    InvSeries: 'C26MTB',
    type_cert: 'HSM',
    client_id: 'fb9d9f88-1760285200410.hst.vnpt-invoice.com.vn',
    serial_number: '5401010168990b6daa14c8fdd7367ca7',
    INVOICE_USER_HDVNPTSAAS: 'tichhop2',
    INVOICE_PASSWORD_HDVNPTSAAS: 'HST@Invoice2510',
    //isActive: false,
    isDemo: true,
    isDraft: false
  }
]

const InvoiceOptions = [
  {
    label: 'Hóa đơn MISA',
    value: 'HDMISA'
  },
  {
    label: 'Hóa đơn PA Việt Nam',
    value: 'HDPAVN'
  },
  {
    label: 'Hóa đơn FAST',
    value: 'HDFAST'
  },
  {
    label: 'Hóa đơn VNPT SAAS',
    value: 'HDVNPTSAAS'
  }
]

function SelectInvSeries({ InvoiceActive, item, isTemplateWeb, ...props }) {
  let ClientID = ''
  let ClientSecret = ''
  let taxcode = ''
  let username = ''
  let password = ''

  for (const key in item) {
    if (key.includes('INVOICE_CLIENTID_HDMISA')) {
      ClientID = item[key]
    }
    if (key.includes('INVOICE_CLIENTSECRET_HDMISA')) {
      ClientSecret = item[key]
    }
    if (key.includes('INVOICE_TAXCODE_HDMISA')) {
      taxcode = item[key]
    }
    if (key.includes('INVOICE_USERNAME_HDMISA')) {
      username = item[key]
    }
    if (key.includes('INVOICE_PASSWORD_HDMISA')) {
      password = item[key]
    }
  }

  async function loadOptions(search, loadedOptions, { page }) {
    let rs = []

    if (isTemplateWeb) {
      let loginWeb = await InvoiceAPI.urlActionBase({
        url:
          formatString.getValueENV(
            InvoiceActive?.TestUrl,
            InvoiceActive?.BaseUrl,
            InvoiceActive?.isDemo
          ) + '/invoiceweb/token',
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
      })

      if (loginWeb?.data?.result?.Data) {
        let access_token = JSON.parse(loginWeb?.data?.result?.Data) || null
        if (access_token?.access_token) {
          let templatesWeb = await InvoiceAPI.urlActionBase({
            url:
              formatString.getValueENV(
                InvoiceActive?.TestUrl,
                InvoiceActive?.BaseUrl,
                InvoiceActive?.isDemo
              ) + '/invoiceweb/templates',
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer ' + access_token?.access_token,
              ClientID
            },
            param: {
              invoiceWithCode: true
            },
            method: 'POST',
            include: 'ENV',
            body: {
              TypeInvoice: 0,
              TaxCode: taxcode,
              UserName: username,
              Password: password
            },
            resultType: 'json'
          })

          rs = JSON.parse(templatesWeb?.data?.result?.Data) || []
        }
      } else {
        toast.error(
          'Không thể lấy danh sách. Vui lòng kiểm tra lại thông tin các trường Client ID, Client Secret, Tax Code, Tài khoản và Mật khẩu.'
        )
      }
    } else {
      let login = await InvoiceAPI.urlActionBase({
        url:
          formatString.getValueENV(
            InvoiceActive?.TestUrl,
            InvoiceActive?.BaseUrl,
            InvoiceActive?.isDemo
          ) + '/invoice/token',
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
      })

      if (login?.data?.result?.Data) {
        let templates = await InvoiceAPI.urlActionBase({
          url:
            formatString.getValueENV(
              InvoiceActive?.TestUrl,
              InvoiceActive?.BaseUrl,
              InvoiceActive?.isDemo
            ) + '/invoice/templates',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + login?.data?.result?.Data,
            ClientID
          },
          param: {
            invoiceWithCode: true,
            ticket: false,
            year: '2026'
          },
          method: 'GET',
          include: 'ENV',
          body: {},
          resultType: 'json'
        })
        if (!templates?.data?.result?.Data) {
          toast.error(
            'Không thể lấy danh sách mẫu hoá đơn điện tử. Vui lòng kiểm tra lại thông tin hoá đơn.'
          )
        } else {
          rs = JSON.parse(templates?.data?.result?.Data) || []
        }
      } else {
        toast.error(
          'Không thể lấy danh sách mẫu hoá đơn điện tử. Vui lòng kiểm tra lại thông tin hoá đơn.'
        )
      }
    }

    const options = (rs || []).map(x => ({
      ...x,
      label: x.InvSeries,
      value: x.InvSeries
    }))

    const filteredOptions = search
      ? options.filter(x =>
          x.InvSeries?.toLowerCase().includes(search.toLowerCase())
        )
      : options

    return {
      options: filteredOptions,
      hasMore: false,
      additional: {
        page: 1
      }
    }
  }

  return (
    <div>
      <AsyncPaginate
        debounceTimeout={600}
        cacheUniqs={[ClientID, ClientSecret, taxcode, username, password]}
        loadOptions={loadOptions}
        additional={{
          page: 1
        }}
        classNamePrefix="select"
        placeholder="Chọn kí hiệu hoá đơn"
        noOptionsMessage={() => 'Không có dữ liệu'}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        styles={{
          menuPortal: base => ({
            ...base,
            zIndex: 9999
          })
        }}
        {...props}
      />
    </div>
  )
}

function PickerSettings({ children }) {
  const queryClient = useQueryClient()

  const [visible, setVisible] = useState(false)

  let { InvoiceConfig } = useLayout()
  let { Stocks } = useAuth()

  const { control, handleSubmit, watch, reset, getValues, setValue } = useForm({
    defaultValues: {
      InvoiceTypes: []
    },
    resolver: yupResolver(schemaUpdate)
  })

  useEffect(() => {
    reset({
      InvoiceTypes: InvoiceConfig?.InvoiceTypes
        ? InvoiceConfig?.InvoiceTypes.map(x => {
            let StockIDs = x.StockIDs ? x.StockIDs.split(',') : null
            return {
              ...x,
              StockIDs: StockIDs.map(x => {
                if (x === '-1') {
                  return {
                    label: 'Tất cả cơ sở',
                    value: '-1'
                  }
                }
                return Stocks.find(k => k.value === Number(x))
              }).filter(x => x)
            }
          })
            .map(item => {
              const newItem = {}
              for (const key in item) {
                if (key.includes('INVOICE_')) {
                  newItem[`${key.substring(key.indexOf('INVOICE_'))}`] =
                    item[key]
                } else {
                  newItem[key] = item[key]
                }
              }
              return newItem
            })
            .map(x => {
              let obj = { ...x }
              if (obj.Code === 'HDMISA') {
                obj.InvSeries = x.InvSeries
                  ? {
                      label: x.InvSeries,
                      value: x.InvSeries
                    }
                  : ''
                obj.InvSeriesWeb = x.InvSeriesWeb
                  ? {
                      label: x.InvSeriesWeb,
                      value: x.InvSeriesWeb
                    }
                  : ''
              } else {
                delete obj.InvSeriesWeb
              }
              return obj
            })
        : []
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [InvoiceConfig, visible])

  const { fields, append, update, remove } = useFieldArray({
    control, // control props comes from useForm (optional: if you are using FormProvider)
    name: 'InvoiceTypes' // unique name for your Field Array
  })

  const onHide = () => {
    setVisible(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs1 = await ConfigAPI.saveName({
        name: 'hoadonconfig',
        body: JSON.stringify(body.Configs)
      })
      let rs2 = await InvoiceAPI.saveENV(body.ENV)
      await queryClient.invalidateQueries({ queryKey: ['InvoiceConfigENV'] })
      return {
        Config: rs1,
        ENV: rs2
      }
    }
  })

  const onSubmit = values => {
    let newInvoiceTypes = values.InvoiceTypes
      ? values.InvoiceTypes.map(x => ({
          ...x,
          InvSeries:
            x.Code === 'HDMISA' ? x.InvSeries?.value || '' : x.InvSeries || '',
          InvSeriesWeb:
            x.Code === 'HDMISA'
              ? x.InvSeriesWeb?.value || ''
              : x.InvSeriesWeb || ''
        }))
      : []
    newInvoiceTypes = [...newInvoiceTypes].map(item => {
      const newItem = {}
      if (item.StockIDs && item.StockIDs.some(x => x.value === '-1')) {
        for (const key in item) {
          if (key.startsWith('INVOICE_')) {
            newItem[`${key.substring(key.indexOf('INVOICE_'))}`] = item[key]
          } else {
            newItem[key] = item[key]
          }
        }
      } else {
        for (const key in item) {
          if (key.startsWith('INVOICE_')) {
            newItem[`${item.StockIDs.map(x => x.value).join('_')}_${key}`] =
              item[key]
          } else {
            newItem[key] = item[key]
          }
        }
      }

      return {
        ...newItem,
        StockIDs: item.StockIDs
          ? item.StockIDs.map(x => x.value).toString()
          : ''
      }
    })

    let newENV = {
      ...InvoiceConfig.ENV
    }

    for (const key in newENV) {
      if (key.includes('INVOICE_')) {
        delete newENV[key]
      }
    }

    newInvoiceTypes = newInvoiceTypes.map(x => {
      let obj = { ...x }
      for (const property in obj) {
        if (property.includes('INVOICE_')) {
          newENV[property] = obj[property]
          delete obj[property]
        }
      }
      return obj
    })

    updateMutation.mutate(
      {
        ENV: {
          ENV: newENV
        },
        Configs: newInvoiceTypes
      },
      {
        onSuccess: data => {
          setInvoiceToken('')
          setInvoiceWebToken('')
          setInvoiceTokenPA('')
          setInvoiceTokenSAAS('')

          toast.success('Cập nhật thành công.')
          onHide()
        }
      }
    )
  }

  const handleSubmitWithoutPropagation = e => {
    e.preventDefault()
    e.stopPropagation()
    handleSubmit(onSubmit)(e)
  }

  const transferKey = text => {
    if (text.includes('INVOICE_SECRET')) {
      return 'Client Secret'
    } else if (
      text.includes('INVOICE_USERNAME') ||
      text.includes('INVOICE_USER')
    ) {
      return 'Tài khoản'
    } else if (text.includes('INVOICE_PASSWORD')) {
      return 'Mật khẩu'
    } else if (text === 'INVOICE_APPID_HDMISA') {
      return 'APP ID'
    } else if (text.includes('INVOICE_TAXCODE_HDMISA')) {
      return 'Taxcode'
    } else if (text.includes('INVOICE_APPID_HDPAVN')) {
      return 'Client ID'
    } else if (text.includes('INVOICE_CLIENTID_HDMISA')) {
      // Lấy tại https://developer.misa.vn/ tài khoản gmail congtytnhhezd@gmail.com
      return 'Client ID'
    } else if (text.includes('INVOICE_CLIENTSECRET_HDMISA')) {
      // Lấy tại https://developer.misa.vn/ tài khoản gmail congtytnhhezd@gmail.com
      return 'Client Secret'
    } else if (text === 'InvSeries') {
      return 'Ký hiệu'
    } else if (text === 'InvSeriesWeb') {
      return 'Ký hiệu Web'
    } else if (text === 'InvoiceTemplateID') {
      return 'ID Mẫu hoá đơn'
    } else if (text === 'InvoiceWebTemplateID') {
      return 'ID Mẫu hoá đơn nháp'
    } else if (text === 'isActive') {
      return 'Hoạt động'
    } else if (text === 'isDemo') {
      return 'Môi trường thử nghiệm'
    } else if (text === 'isDraft') {
      return 'Xuất hoá đơn nháp (Chưa gửi CQT)'
    } else if (text === 'SignType') {
      return 'Loại xuất hóa đơn'
    } else if (text === 'init_invoice') {
      return 'Mã khởi tạo (INIT INVOICE)'
    } else if (text === 'name') {
      return 'Tên hóa đơn (NAME)'
    } else if (text === 'type_invoice') {
      return 'Loại hoá đơn'
    } else if (text === 'INVOICE_USER_HDFAST') {
      return 'Tài khoản'
    } else if (text === 'Password') {
      return 'Mật khẩu'
    } else if (text === 'UnitCode') {
      return 'Unit code'
    } else if (text === 'ClientCode') {
      return 'Mã doanh nghiệp (Client Code)'
    } else if (text === 'GroupService') {
      return 'Nhóm dịch vụ'
    } else if (text === 'VoucherBook') {
      return 'Mã phân loại máy tính tiền (VoucherBook)'
    } else if (text === 'type_cert') {
      return 'Type Cert'
    } else if (text === 'serial_number') {
      return 'Serial Number'
    } else if (text === 'client_id') {
      return 'Client ID'
    }

    return text
  }

  let { InvoiceTypes } = watch()

  const getStocksOptions = currentIndex => {
    const selectedStockValues = (InvoiceTypes || [])
      .filter((_, index) => index !== currentIndex)
      .filter(item => item?.StockIDs && item.StockIDs.length > 0)
      .flatMap(item => item.StockIDs)
      .map(item => item.value)

    return [...Stocks].filter(
      stock => !selectedStockValues.includes(stock.value)
    )
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      {visible && (
        <FloatingPortal root={document.body}>
          <form
            onSubmit={handleSubmitWithoutPropagation}
            className="fixed inset-0 flex items-center justify-center z-[1003]"
            autoComplete="off"
            onKeyDown={e => {
              if (e.key === 'Enter') e.preventDefault()
            }}
          >
            <m.div
              className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onHide}
            ></m.div>
            <m.div
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[500px] max-w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col max-h-full bg-white rounded shadow-lg font-number dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="text-2xl font-bold">
                    Cài đặt hóa đơn điện tử
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow">
                  {fields.map((item, index) => (
                    <div
                      className="mb-4 overflow-hidden border rounded border-separator last:mb-0"
                      key={item.id}
                    >
                      {/* <div className="flex items-center justify-between px-5 py-3 bg-gray-200">
                        <div className="font-semibold uppercase">
                          {field.Title}
                        </div>
                        <div>
                          <Switch
                            checked={field.isActive}
                            onChange={val => {
                              reset({
                                InvoiceTypes: InvoiceTypes.map(x => ({
                                  ...x,
                                  isActive: x.Code === field.Code ? val : false
                                }))
                              })
                            }}
                            as={Fragment}
                          >
                            {({ checked }) => (
                              <button
                                className={clsx(
                                  'relative inline-flex h-6 w-11 items-center rounded-full transition shadow-lg',
                                  checked ? 'bg-primary' : 'bg-gray-300'
                                )}
                              >
                                <span className="sr-only">
                                  Enable notifications
                                </span>
                                <span
                                  className={clsx(
                                    'inline-block h-4 w-4 transform rounded-full bg-white transition',
                                    checked ? 'translate-x-6' : 'translate-x-1'
                                  )}
                                />
                              </button>
                            )}
                          </Switch>
                        </div>
                      </div> */}

                      <div className="p-5">
                        <div className="mb-4 last:mb-0">
                          <div className="flex items-end justify-between mb-1">
                            <div className="text-[14px]">Hoá đơn</div>
                            <div className="pb-1">
                              <button
                                className="flex items-center justify-center gap-1 transition rounded-full cursor-pointer w-9 h-9 text-danger bg-dangerlight hover:bg-danger hover:text-white disabled:opacity-20"
                                type="button"
                                disabled={(
                                  InvoiceTypes[index]?.StockIDs || []
                                ).some(item => item.value === '-1')}
                                onClick={() => {
                                  if (
                                    (InvoiceTypes[index]?.StockIDs || []).some(
                                      item => item.value === '-1'
                                    )
                                  )
                                    return

                                  remove(index)
                                }}
                              >
                                <TrashIcon className="w-[18px]" />
                              </button>
                            </div>
                          </div>
                          <Controller
                            name={`InvoiceTypes[${index}].Code`}
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <>
                                <Select
                                  isClearable={false}
                                  options={InvoiceOptions}
                                  classNamePrefix="select"
                                  placeholder="Chọn loại hoá đơn"
                                  value={
                                    field.value
                                      ? InvoiceOptions.filter(
                                          x => x.value === field.value
                                        )
                                      : null
                                  }
                                  onChange={val => {
                                    if (val?.value) {
                                      const matchedInvoiceType =
                                        defaultInvoiceTypes.find(
                                          invoiceType =>
                                            invoiceType.Code === val.value
                                        )

                                      if (!matchedInvoiceType) {
                                        field.onChange(val.value)
                                        return
                                      }

                                      const nextInvoiceType = {
                                        ...matchedInvoiceType,
                                        StockIDs:
                                          InvoiceTypes?.[index]?.StockIDs ||
                                          null
                                      }

                                      update(index, nextInvoiceType)
                                      return
                                    }

                                    field.onChange(val?.value || '')
                                  }}
                                  className="select-control"
                                  menuPortalTarget={document.body}
                                  menuPosition="fixed"
                                  styles={{
                                    menuPortal: base => ({
                                      ...base,
                                      zIndex: 9999
                                    })
                                  }}
                                />
                              </>
                            )}
                          />
                        </div>
                        <div className="mb-4 last:mb-0">
                          <div className="mb-1 text-[14px]">Cơ sở áp dụng</div>
                          <Controller
                            name={`InvoiceTypes[${index}].StockIDs`}
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <SelectStocks
                                StockRoles={getStocksOptions(index)}
                                isMulti
                                isDisabled={(field.value || []).some(
                                  item => item.value === '-1'
                                )}
                                allOption={
                                  (field.value || []).some(
                                    item => item.value === '-1'
                                  )
                                    ? [{ label: 'Tất cả cơ sở', value: '-1' }]
                                    : []
                                }
                                value={field.value}
                                onChange={val => field.onChange(val)}
                                className={clsx(
                                  'select-control',
                                  fieldState?.invalid && 'select-control-error'
                                )}
                                menuPosition="fixed"
                                styles={{
                                  menuPortal: base => ({
                                    ...base,
                                    zIndex: 9999
                                  })
                                }}
                                menuPortalTarget={document.body}
                              />
                            )}
                          />
                        </div>
                        {[
                          ...[...Object.keys(item)].filter(
                            keyName =>
                              keyName !== 'isActive' &&
                              keyName !== 'isDemo' &&
                              keyName !== 'isDraft' &&
                              keyName !== 'Title' &&
                              keyName !== 'id' &&
                              keyName !== 'ID' &&
                              keyName !== 'Code' &&
                              keyName !== 'BaseUrl' &&
                              keyName !== 'TestUrl' &&
                              keyName !== 'isActive' &&
                              keyName !== 'type_invoice' &&
                              keyName !== 'StockIDs' &&
                              keyName !== 'DeveloperUrl'
                          ),
                          'isDraft',
                          'isDemo'
                        ].map((keyName, i) => (
                          <div className="mb-4 last:mb-0" key={i}>
                            {keyName !== 'isActive' &&
                              keyName !== 'isDemo' &&
                              keyName !== 'isDraft' && (
                                <div className="flex items-end justify-between mb-1">
                                  <div className="text-[14px]">
                                    {transferKey(keyName)}
                                  </div>
                                </div>
                              )}

                            <div>
                              {item?.Code === 'HDMISA' &&
                              (keyName === 'InvSeries' ||
                                keyName === 'InvSeriesWeb') ? (
                                <Controller
                                  name={`InvoiceTypes[${index}][${keyName}]`}
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <SelectInvSeries
                                      isTemplateWeb={keyName === 'InvSeriesWeb'}
                                      item={InvoiceTypes[index]}
                                      InvoiceActive={InvoiceTypes[index]}
                                      className="select-control"
                                      isClearable
                                      value={field.value || null}
                                      onChange={val => {
                                        let InvSeries = ''
                                        let InvSeriesWeb = ''
                                        if (keyName === 'InvSeriesWeb') {
                                          InvSeriesWeb = val || ''
                                        } else {
                                          InvSeries = val || ''
                                          InvSeriesWeb = val || ''
                                        }
                                        update(index, {
                                          ...getValues(`InvoiceTypes.${index}`),
                                          InvSeries: InvSeries,
                                          InvSeriesWeb: InvSeriesWeb,
                                          InvoiceTemplateID:
                                            val?.IPTemplateID || '',
                                          InvoiceWebTemplateID:
                                            val?.IPTemplateID || ''
                                        })
                                      }}
                                    />
                                  )}
                                />
                              ) : (
                                <Controller
                                  name={`InvoiceTypes[${index}][${keyName}]`}
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <>
                                      {typeof field.value == 'boolean' ? (
                                        <div className="flex items-center">
                                          <Switch
                                            checked={field.value}
                                            onChange={field.onChange}
                                            as={Fragment}
                                          >
                                            {({ checked }) => (
                                              <button
                                                className={clsx(
                                                  'relative inline-flex h-6 w-11 items-center rounded-full transition shadow-lg',
                                                  checked
                                                    ? 'bg-primary'
                                                    : 'bg-gray-300'
                                                )}
                                              >
                                                <span className="sr-only">
                                                  Enable notifications
                                                </span>
                                                <span
                                                  className={clsx(
                                                    'inline-block h-4 w-4 transform rounded-full bg-white transition',
                                                    checked
                                                      ? 'translate-x-6'
                                                      : 'translate-x-1'
                                                  )}
                                                />
                                              </button>
                                            )}
                                          </Switch>
                                          <div className="ml-3 text-[14px]">
                                            {transferKey(keyName)}
                                          </div>
                                        </div>
                                      ) : (
                                        <div>
                                          <Input
                                            type={
                                              [
                                                'INVOICE_USERNAME_HDMISA',
                                                'INVOICE_SECRET_HDPAVN',
                                                'INVOICE_CLIENTSECRET_HDMISA',
                                                'Password'
                                              ].includes(keyName) ||
                                              keyName.includes(
                                                'INVOICE_PASSWORD'
                                              )
                                                ? 'password'
                                                : 'text'
                                            }
                                            placeholder="Nhập giá trị"
                                            value={field.value}
                                            {...field}
                                            onChange={e => {
                                              field.onChange(e)
                                              if (
                                                e.target.value !==
                                                  field.value &&
                                                item.Code === 'HDMISA' &&
                                                [
                                                  'INVOICE_CLIENTID_HDMISA',
                                                  'INVOICE_CLIENTSECRET_HDMISA',
                                                  'INVOICE_TAXCODE_HDMISA',
                                                  'INVOICE_USERNAME_HDMISA',
                                                  'INVOICE_PASSWORD_HDMISA'
                                                ].includes(keyName)
                                              ) {
                                                for (const name of [
                                                  'InvSeries',
                                                  'InvSeriesWeb',
                                                  'InvoiceTemplateID',
                                                  'InvoiceWebTemplateID'
                                                ]) {
                                                  setValue(
                                                    `InvoiceTypes[${index}][${name}]`,
                                                    '',
                                                    { shouldDirty: true }
                                                  )
                                                }
                                              }
                                            }}
                                          />
                                          {keyName === 'init_invoice' && (
                                            <div className="mt-1.5 text-[13px] text-gray-500">
                                              HDGTGTMTT (Công ty), HDBHMTT (Hộ
                                              kinh doanh)
                                            </div>
                                          )}
                                          {keyName === 'name' && (
                                            <div className="mt-1.5 text-[13px] text-gray-500">
                                              Hoá đơn giá trị gia tăng máy tính
                                              tiền (Công ty), Hoá đơn bán hàng
                                              máy tính tiền (Hộ kinh doanh)
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </>
                                  )}
                                />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {getStocksOptions(fields.length).length > 0 && (
                  <div className="px-5 py-3 bg-white border-t border-separator">
                    <button
                      className="flex items-center justify-center w-full px-4 text-sm font-medium border border-gray-300 border-dashed h-11 rounded-xl text-primary"
                      type="button"
                      onClick={() => {
                        append({
                          ...defaultInvoiceTypes[0],
                          StockIDs: [getStocksOptions(fields.length)[0]]
                        })
                      }}
                    >
                      <PlusCircleIcon className="w-5" />
                      <span className="pl-1.5">Thêm cấu hình hoá đơn</span>
                    </button>
                  </div>
                )}
                <div className="flex justify-between p-5 border-t border-separator dark:border-dark-separator">
                  <div>
                    <Button
                      onClick={() => {
                        setInvoiceToken('')
                        setInvoiceWebToken('')
                        setInvoiceTokenPA('')
                        setInvoiceTokenSAAS('')

                        toast.success('Xoá cache thành công.')
                      }}
                      type="button"
                      className="relative flex items-center px-4 font-medium text-gray-700 transition bg-gray-200 border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                    >
                      Xoá Cache
                    </Button>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      onClick={onHide}
                      type="button"
                      className="relative flex items-center px-4 font-medium transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                    >
                      Hủy
                    </Button>
                    <Button
                      loading={updateMutation.isLoading}
                      disabled={updateMutation.isLoading}
                      type="submit"
                      className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      Lưu cài đặt
                    </Button>
                  </div>
                </div>
              </div>
            </m.div>
          </form>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerSettings
