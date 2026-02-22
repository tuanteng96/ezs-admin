/* eslint-disable react/jsx-no-target-blank */

import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowSmallLeftIcon,
  ExclamationTriangleIcon,
  PlusCircleIcon,
  QuestionMarkCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm
} from 'react-hook-form'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import {
  SelectCategoryProds,
  SelectMeasure,
  SelectStatusGenerate,
  SelectStocks,
  SelectTypeGenerate,
  SelectVAT
} from 'src/_ezs/partials/select'
import clsx from 'clsx'
import { Switch, Tab } from '@headlessui/react'
import StickyBox from 'react-sticky-box'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { useProds } from '../../../ProdsLayout'
import { LoadingComponentFull } from 'src/_ezs/layout/components/loading/LoadingComponentFull'
import { PickerAddCategories } from '../../../components'
import { useAuth } from 'src/_ezs/core/Auth'
import { UploadFile } from 'src/_ezs/partials/files'
import { toAbsolutePath, toAbsoluteUrl } from 'src/_ezs/utils/assetPath'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import Tooltip from 'rc-tooltip'
import Select from 'react-select'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import moment from 'moment'
import { CkEditor5 } from 'src/_ezs/partials/ckeditor'
import RenderCombos from './RenderCombos'

const schemaAddEdit = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên dịch vụ'),
    DynamicID: yup.string().required('Vui lòng nhập mã dịch vụ')
  })
  .required()

let OptionsCost = [
  { label: 'Tính giá cost cố đinh', value: '0' },
  { label: 'Tính giá cost theo nguyên vật liệu tiêu hao', value: '1' }
]

let OptionSsessionPrice = [
  {
    label: 'Giá bán/Số buổi niêm yết, Giá trị buổi tặng = giá trị buổi thường',
    value: '1'
  },
  { label: 'Giá bán/Số buổi niêm yết, Giá trị buổi tặng = 0', value: '2' },
  { label: 'Giá bán/(số buổi niêm yết + số buổi tặng)', value: '3' }
]

let Options = [
  { label: 'Ngày kích hoạt', value: 'ngay_kich_hoat' },
  { label: 'Ngày mua hàng', value: 'ngay_mua_hang' },
  { label: 'Buổi đầu', value: 'buoi_dau' }
]

const MaxOptions = [
  {
    label: 'Không giới hạn',
    value: '-1'
  },
  {
    label: 'Có giới hạn',
    value: '1'
  }
]

const MaxDateOptions = [
  {
    label: 'Bảo hành trọn đời',
    value: '-1'
  },
  {
    label: 'Có giới hạn',
    value: '1'
  }
]

let defaultValues = {
  Title: '',
  IsPublic: true,
  IsReady: 1,
  Type: '',
  Types: '',
  OnStocks: [
    {
      label: 'Tất cả cơ sở',
      value: '*'
    }
  ],
  IsService: 1,
  IsAddFee: 0,
  Bonus: 0,
  IsDisplayPrice: 1,
  InDays: 365,
  IsMoney: false,
  IsNVL: false,
  BonusSale2: '',
  DynamicID: '',
  StockUnit: 'Gói',
  PriceBase: '',
  Manu: '',
  Meta: {
    comProdIDs: '',
    otherUnit: [],
    ByDomain: {}
  }, //{"comProdIDs":"","otherUnit":[{"ProdID":"19683","ProdUnit":"Lọ","Qty":0,"Unit":"ML"},{"ProdID":"19676","ProdUnit":"Chai","Qty":0,"Unit":"ML"}],"stockUnit":"ML","ByDomain":{}}
  PriceProduct: '',
  BonusSaleJSON: '', //[{"Level":"HOC_VIEN","Salary":"10"},{"Level":"THU_VIEC","Salary":"10"},{"Level":"CHINH_THUC","Salary":null},{"Level":"CHUYEN_VIEN","Salary":null},{"Level":"CHUYEN_GIA","Salary":null}]
  BonusSale: '',
  KpiType: '',
  VAT: '',
  TIP: '',
  OtherUnit: [], //[{ ProdID: '', ProdUnit: '', Qty: '', Unit: '' }],
  id: 0,
  Desc: '',
  Detail: '',
  PhotoList: [],
  Combo: [
    {
      Id: '',
      baohanh: {
        max_bh: '-1',
        max_buoi: '-1',
        bh: false,
        luong_bh: '',
        tg_bh: '-1',
        slg_bh_toi_da: '-1',
        tinh_han_bh: 'ngay_kich_hoat',
        unlimit: []
      },
      addfee: null,
      isService: 0,
      isAddfee: false,
      qty: '',
      price: ''
    }
  ],
  _USERLEVEL: '',
  OSCostMethod: '2',
  CostBaseOption: '0',
  RenewDate: new Date(),
  Qty: '',
  TitleSEO: '',
  BonusExtra: ''
}

function PickerCombosAddEdit({ children, initialValues }) {
  const [visible, setVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [activeStep, setActiveStep] = useState(0)
  const [isSalary, setIsSalary] = useState(false)

  let elRef = useRef()

  let { MenuActive, SubActive } = useProds()

  const { Stocks } = useAuth()
  const { GlobalConfig } = useLayout()

  const { ReadApp_type, ReadCate, DelApp } = useRoles([
    'ReadApp_type',
    'ReadCate',
    'DelApp'
  ])

  const queryClient = useQueryClient()

  const methods = useForm({
    defaultValues,
    resolver: yupResolver(schemaAddEdit)
  })

  const { control, handleSubmit, reset, setValue, watch, setError } = methods

  const { fields: fieldsBonusSale } = useFieldArray({
    control,
    name: 'BonusSaleJSON'
  })

  const { fields: fieldsUserLevel } = useFieldArray({
    control,
    name: '_USERLEVEL'
  })

  const {
    fields: fieldsCombos,
    append: appendCombos,
    remove: removeCombos
  } = useFieldArray({
    control,
    name: 'Combo'
  })

  const {
    fields: fieldsImage,
    append: appendImage,
    remove: removeImage
  } = useFieldArray({
    control,
    name: 'PhotoList'
  })

  useEffect(() => {
    if (initialValues) {
      setValue('id', initialValues?.ID || 0)
      setValue('Title', initialValues?.Title || '')
      setValue('DynamicID', initialValues?.DynamicID || '')
      setValue(
        'Type',
        initialValues?.Type
          ? { label: initialValues?.TypeName, value: initialValues?.Type }
          : ''
      )
      setActiveStep(1)
    } else {
      reset({
        ...defaultValues,
        Type: SubActive || '',
        Types: MenuActive?.ID
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    if (elRef && elRef.current) {
      elRef.current.scrollTo(0, 0)
    }
  }, [selectedIndex])

  const onHide = () => {
    setVisible(false)

    //Reset
    setIsSalary(false)
    setActiveStep(0)
    setSelectedIndex(0)
  }

  let initialServices = useQuery({
    queryKey: ['initialServices', { MenuActive }],
    queryFn: async () => {
      let dataPost = {
        id: 0,
        '[Title]': '',
        '[IsPublic]': 0,
        '[IsReady]': 1,
        '[Type]': MenuActive?.ID,
        '[Types]': MenuActive?.ID,
        '[OnStocks]': '*',
        '[Combo]': '',
        '[IsService]': 1,
        '[IsAddFee]': 0,
        '[Bonus]': 0,
        '[IsDisplayPrice]': 1,
        '[InDays]': 365,
        '[IsMoney]': false,
        '[IsNVL]': false
      }

      var bodyFormData = new FormData()
      for (const property in dataPost) {
        bodyFormData.append(property, dataPost[property])
      }

      let { data } = await ProdsAPI.getInitialProdId(bodyFormData)
      return data?.data
    },
    onSuccess: data => {
      if (data?.DynamicID) {
        setValue('DynamicID', data?.DynamicID)
      }
    },
    enabled: Boolean(visible && MenuActive?.ID && !initialValues?.ID)
  })

  let initialServicesID = useQuery({
    queryKey: ['initialServicesID', initialValues],
    queryFn: async () => {
      let { data } = await ProdsAPI.getEditProdId({
        key: initialValues?.ID,
        foredit: initialValues?.ID
      })
      let newCombo = data?.data?.list?.[0]?.Combo
        ? JSON.parse(data?.data?.list?.[0]?.Combo)
        : null
      if (newCombo) {
        let Ids = []
        for (let cb of newCombo) {
          if (cb?.Id) Ids.push(cb?.Id)
          if (cb?.addfee) Ids.push(cb?.addfee)
        }

        let { data: CbProds } = await ProdsAPI.getListSelect2({
          direct: '1',
          selected: Ids.toString(),
          cmd: 'prod'
        })
        newCombo = newCombo.map(x => {
          let obj = {
            ...x,
            isService: 1,
            isAddfee: x.addfee ? true : false,
            baohanh: {
              ...x.baohanh,
              max_bh: Number(x.baohanh?.tg_bh) > 0 ? '1' : '-1',
              max_buoi: Number(x.baohanh?.slg_bh_toi_da) > 0 ? '1' : '-1'
            }
          }
          let Id = CbProds?.data?.find(k => k.id === obj.Id)
          if (x.addfee) {
            let addfee = CbProds?.data?.find(k => k.id === Number(x.addfee))

            obj.addfee = addfee
              ? {
                  ...addfee,
                  label: addfee?.text,
                  value: addfee?.id
                }
              : ''
          }
          obj.Id = Id
            ? {
                ...Id,
                label: Id?.text,
                value: Id?.id
              }
            : obj.Id

          obj.isOptions = Id?.suffix !== 'DV'

          return obj
        })
      }
      return data?.data?.list && data?.data?.list.length > 0
        ? {
            ...data?.data?.list[0],
            Combo: newCombo
          }
        : null
    },
    onSuccess: data => {
      if (data) {
        if (data?.OnStocks) {
          let allStocks = data?.OnStocks.indexOf('*')
          if (allStocks > -1) {
            setValue('OnStocks', [
              {
                label: 'Tất cả cơ sở',
                value: '*'
              }
            ])
          } else {
            let newOnStocks = Stocks.filter(o =>
              data?.OnStocks.split(',')
                .map(x => Number(x))
                .some(x => x === o.ID)
            )
            setValue('OnStocks', newOnStocks)
          }
        } else {
          setValue('OnStocks', [
            {
              label: '(Ẩn)',
              value: '-1'
            }
          ])
        }
        setValue(
          'IsDisplayPrice',
          data?.IsDisplayPrice && Number(data?.IsDisplayPrice) > 0
        )
        setValue(
          'RenewDate',
          data?.RenewDate
            ? moment(data?.RenewDate, 'YYYY-MM-DD HH:mm').toDate()
            : new Date()
        )
        setValue('IsPublic', data?.IsPublic && Number(data?.IsPublic) > 0)

        setValue('Combo', data?.Combo)

        setValue('Qty', data?.Qty)
        setValue('TitleSEO', data?.TitleSEO || '')

        setValue('BonusExtra', data?.BonusExtra || '')

        setValue('CostBaseOption', data?.CostBaseOption.toString())
        setValue('OSCostMethod', data?.OSCostMethod.toString())

        setValue('PriceBase', data?.PriceBase || '')
        setValue('PriceProduct', data?.PriceProduct || '')
        setValue('VAT', data?.VAT !== '' && data?.VAT !== null ? data?.VAT : '')
        setValue('TIP', data?.TIP || '')
        setValue(
          'KpiType',
          data?.KpiType
            ? { value: data?.KpiType, label: `Loại ${data?.KpiType}` }
            : null
        )
        setValue('BonusSale2', data?.BonusSale2 || '')
        setValue('BonusSale', data?.BonusSale || '')
        setValue('StockUnit', data?.StockUnit || '')
        setValue(
          'Manu',
          data?.Manu
            ? {
                label: data?.ManuName,
                value: data?.Manu
              }
            : null
        )

        let BonusSaleJSON = data?.BonusSaleJSON
          ? JSON.parse(data.BonusSaleJSON)
          : null
        if (BonusSaleJSON) {
          setValue('BonusSaleJSON', BonusSaleJSON)
        }

        setValue('Status', data?.Status || '')
        setValue('Desc', data?.Desc || '')
        setValue('Detail', data?.Detail || '')
        setValue(
          'PhotoList',
          data?.PhotoList ? data?.PhotoList.map(x => ({ image: x })) : []
        )
        if (data?.BonusExtra || data?.Bonus) {
          setIsSalary(true)
        }
      }
    },
    enabled: Boolean(visible && initialValues?.ID)
  })

  const LevelsMaterials = useQuery({
    queryKey: ['LevelsMaterials'],
    queryFn: async () => {
      const { data } = await ProdsAPI.getLevelProdId(initialValues?.ID || 0)
      return {
        Levels: data?.data?.levels || [],
        ul: data?.data?.ul || []
      }
    },
    onSuccess: ({ ul }) => {
      if (initialValues?.ID && ul && ul.length > 0) {
        setValue('_USERLEVEL', ul)
      }
    },
    enabled: visible
  })

  const addEditMutation = useMutation({
    mutationFn: async ({ bodyFormData }) => {
      let rs = await ProdsAPI.addEdit(bodyFormData)

      await queryClient.invalidateQueries({
        queryKey: ['ListProdsServices']
      })
      return rs
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      RenewDate: values.RenewDate
        ? moment(values.RenewDate).format('MM/DD/YYYY HH:mm')
        : null,
      IsDisplayPrice: values?.IsDisplayPrice ? '1' : '0',
      IsPublic: values?.IsPublic ? '1' : '0',
      Type: values?.Type?.value || MenuActive?.ID || '',
      Types: MenuActive?.ID,
      OnStocks: values?.OnStocks
        ? values?.OnStocks.filter(x => x.value !== '-1')
            .map(x => x.value)
            .toString()
        : '',
      Meta: {
        ByDomain: {},
        comProdIDs: '',
        otherUnit: []
      },
      Manu: values?.Manu?.value || '',
      KpiType: values?.KpiType?.value || '',
      PhotoList: values?.PhotoList ? values?.PhotoList.map(x => x.image) : []
    }

    if (newValues.Combo && newValues.Combo.length > 0) {
      newValues.Combo = newValues.Combo
        ? newValues.Combo.filter(x => x.Id)
            .map(x => {
              let obj = {
                ...x,
                Id: x?.Id?.value || '',
                addfee: x?.addfee?.value || '',
                baohanh: {
                  ...x.baohanh
                }
              }
              if (obj.baohanh.slg_bh_toi_da === '-1') {
                obj.baohanh.slg_bh_toi_da = 0
                obj.baohanh.unlimit.push('slg_bh_toi_da')
              } else {
                obj.baohanh.slg_bh_toi_da =
                  obj.baohanh.bh && obj.baohanh.slg_bh_toi_da === ''
                    ? 0
                    : obj.baohanh.slg_bh_toi_da
              }
              if (obj.baohanh.tg_bh === '-1') {
                obj.baohanh.tg_bh = 0
                obj.baohanh.unlimit.push('tg_bh')
              } else {
                obj.baohanh.tg_bh =
                  obj.baohanh.bh && obj.baohanh.tg_bh === ''
                    ? 0
                    : obj.baohanh.tg_bh
              }
              return obj
            })
            .sort((a, b) => b.isService - a.isService)
        : []
    }

    if (!newValues.Combo || newValues.Combo.length === 0) {
      newValues.Combo = null
    }

    var bodyFormData = new FormData()
    for (const property in newValues) {
      if (property === 'id') {
        bodyFormData.append(property, newValues[property])
      } else if (property === 'OtherUnit' || property === 'Options') {
      } else if (typeof newValues[property] === 'object') {
        bodyFormData.append(
          `[${property}]`,
          JSON.stringify(newValues[property])
        )
      } else if (property === 'Desc' || property === 'Detail') {
        bodyFormData.append(`[${property}]`, encodeURI(newValues[property]))
      } else {
        bodyFormData.append(`[${property}]`, newValues[property])
      }
    }

    addEditMutation.mutate(
      {
        bodyFormData
      },
      {
        onSuccess: ({ data }) => {
          if (data?.error) {
            toast.error(data?.error)
          } else {
            toast.success(
              initialValues?.ID
                ? 'Cập nhật thành công.'
                : 'Thêm mới thành công.'
            )
            onHide()
          }
        }
      }
    )
  }

  let { BonusSaleJSON, id, Combo, CostBaseOption, _USERLEVEL } = watch()

  const onInvalid = errors => {
    if (errors?.Title || errors?.DynamicID) {
      setSelectedIndex(0)
      return
    }
    if (errors?.Combo) {
      setSelectedIndex(1)
      return
    }
    setSelectedIndex(2)
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      {visible && (
        <FloatingPortal root={document.body}>
          <FormProvider {...methods}>
            <form
              onSubmit={handleSubmit(onSubmit, onInvalid)}
              className="fixed top-0 left-0 z-[1003] bg-white h-full w-full flex flex-col"
              autoComplete="off"
              onKeyDown={e => {
                if (e.key === 'Enter') e.preventDefault()
              }}
            >
              <div className="flex justify-between p-4 sm:px-8 sm:py-6">
                <div className="flex items-center">
                  <div
                    className="flex items-center justify-center h-full pr-4 cursor-pointer"
                    onClick={() => {
                      if (activeStep === 0 || initialValues?.ID) {
                        onHide()
                      } else {
                        setActiveStep(0)
                      }
                    }}
                  >
                    <ArrowSmallLeftIcon className="w-7 sm:w-8" />
                  </div>
                  <div className="flex items-center text-xl font-semibold sm:text-2xl lg:text-3xl">
                    {initialValues?.ID
                      ? 'Chỉnh sửa dịch vụ (Buổi lẻ)'
                      : 'Thêm mới dịch vụ (Buổi lẻ)'}
                  </div>
                </div>
                <div className="hidden gap-3 sm:flex">
                  <Button
                    onClick={onHide}
                    type="button"
                    className="relative flex items-center h-12 px-6 font-bold transition border border-gray-300 rounded dark:border-gray-700 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Hủy
                  </Button>
                  {activeStep === 0 && (
                    <Button
                      loading={addEditMutation.isLoading}
                      disabled={addEditMutation.isLoading}
                      onClick={() => {
                        if (Combo.some(x => !x.Id)) {
                          for (let [index, value] of Combo.entries()) {
                            if (!value.Id) {
                              setError(`Combo[${index}].Id`, {
                                type: 'Client'
                              })
                            }
                          }
                        } else {
                          setActiveStep(1)
                        }
                      }}
                      type="button"
                      className="relative flex items-center h-12 px-6 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      Tiếp tục
                    </Button>
                  )}
                  {activeStep === 1 && (
                    <Button
                      loading={addEditMutation.isLoading}
                      disabled={addEditMutation.isLoading}
                      type="submit"
                      className="relative flex items-center h-12 px-6 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                    </Button>
                  )}
                </div>
              </div>
              <div className="relative h-[3px] min-h-[3px] bg-gray-200 w-full">
                <div
                  className="absolute top-0 left-0 h-full bg-primary"
                  style={{
                    width: activeStep === 0 ? '50%' : '100%',
                    transition: 'width 200ms ease'
                  }}
                ></div>
              </div>
              {(
                initialValues?.ID
                  ? initialServicesID?.isLoading
                  : initialServices?.isLoading
              ) ? (
                <div className="relative grow">
                  <LoadingComponentFull bgClassName="bg-white" loading={true} />
                </div>
              ) : (
                <div
                  className="relative overflow-auto grow lg:py-10 sm:p-4"
                  ref={elRef}
                >
                  {activeStep === 0 && (
                    <div>
                      <div className="max-w-[800px] w-full mx-auto">
                        <div className="mb-6">
                          <div className="mb-1 text-lg font-semibold sm:text-2xl">
                            Thiết lập dịch vụ
                          </div>
                          <div className="font-light text-muted2">
                            Vui lòng chọn dịch vụ và số buổi (ví dụ: 3 buổi, 5
                            buổi). Nếu thẻ liệu trình bao gồm nhiều dịch vụ khác
                            nhau, vui lòng bấm “Chọn thêm” để thêm dịch vụ bên
                            dưới.
                          </div>
                        </div>
                        <RenderCombos
                          fieldsCombos={fieldsCombos}
                          removeCombos={removeCombos}
                        />
                        {Combo?.length > 1 && (
                          <div className="mt-3.5 font-light text-warning flex gap-2">
                            <ExclamationTriangleIcon className="float-left w-6" />
                            <div className="flex-1 text-[14px]">
                              Vui lòng nhập giá buổi trong combo để hệ thống
                              tính toán chính xác doanh số dịch vụ - Giá thực tế
                              từng buổi trong combo sau khi đã giảm so với mua
                              lẻ.
                            </div>
                          </div>
                        )}
                        <div className="mt-6">
                          <button
                            className="h-10 items-center flex border border-[#d3d3d3] rounded-full px-4 text-sm"
                            type="button"
                            onClick={() => {
                              appendCombos({
                                Id: '',
                                baohanh: {
                                  max_bh: '-1',
                                  max_buoi: '-1',
                                  bh: false,
                                  luong_bh: '',
                                  tg_bh: '-1',
                                  slg_bh_toi_da: '-1',
                                  tinh_han_bh: 'ngay_kich_hoat',
                                  unlimit: []
                                },
                                addfee: null,
                                isService: 0,
                                qty: '',
                                price: '',
                                isAddfee: false
                              })
                            }}
                          >
                            <PlusCircleIcon className="w-5" />
                            <span className="pl-1.5">Thêm mới dịch vụ</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                  {activeStep === 1 && (
                    <div>
                      <Tab.Group
                        selectedIndex={selectedIndex}
                        onChange={setSelectedIndex}
                        manual
                      >
                        <div className="flex xl:flex-row flex-col w-full max-w-6xl mx-auto sm:gap-6 xl:gap-[80px]">
                          {ReadCate?.hasRight && (
                            <StickyBox style={{ zIndex: 1000 }}>
                              <div className="xl:w-[300px] max-w-[780px] sticky z-10 top-0 mx-auto">
                                <Tab.List className="sm:border border-b border-separator sm:border-[#e5e5e5] bg-white sm:rounded-lg px-4 py-3 sm:py-4 flex xl:flex-col gap-1.5 overflow-auto">
                                  {[
                                    {
                                      Title: 'Thông tin cơ bản',
                                      hasRight: ReadCate?.hasRight
                                    },
                                    {
                                      Title: 'Thông tin bảo hành',
                                      hasRight: true
                                    },
                                    {
                                      Title: 'Thông tin nâng cao',
                                      hasRight: true
                                    },
                                    {
                                      Title: 'Thông tin trên WEB / APP',
                                      hasRight: ReadApp_type?.hasRight
                                    }
                                  ]
                                    .filter(x => x.hasRight)
                                    .map((item, index) => (
                                      <Tab
                                        key={index}
                                        className={({ selected }) =>
                                          clsx(
                                            'text-left block px-3.5 py-3 hover:bg-[#f6f6f6] bg-[#f6f6f6] text-[14px] rounded-lg transition-all font-medium whitespace-nowrap',
                                            selected
                                              ? 'bg-primarylight text-primary'
                                              : 'xl:bg-transparent'
                                          )
                                        }
                                      >
                                        {item.Title}
                                      </Tab>
                                    ))}
                                </Tab.List>
                              </div>
                            </StickyBox>
                          )}

                          <Tab.Panels className="w-full flex-1 max-w-[780px] mx-auto p-4 sm:p-0">
                            {ReadCate?.hasRight && (
                              <>
                                <Tab.Panel>
                                  <div>
                                    <div className="mb-4">
                                      <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                        Thông tin cơ bản
                                      </div>
                                    </div>
                                    <div>
                                      <div className="mb-4 last:mb-0">
                                        <div className="font-medium">
                                          Tên dịch vụ *
                                        </div>
                                        <div className="mt-1">
                                          <Controller
                                            name="Title"
                                            control={control}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <Input
                                                placeholder="Nhập tên dịch vụ"
                                                value={field.value}
                                                errorMessageForce={
                                                  fieldState?.invalid
                                                }
                                                errorMessage={
                                                  fieldState?.error?.message
                                                }
                                                {...field}
                                                onChange={e => {
                                                  field.onChange(e.target.value)
                                                }}
                                              />
                                            )}
                                          />
                                        </div>
                                      </div>
                                      <div className="mb-4 last:mb-0">
                                        <div className="grid grid-cols-1 gap-4 mb-4 xl:grid-cols-2 last:mb-0">
                                          <div>
                                            <div className="font-medium">
                                              Mã dịch vụ *
                                            </div>
                                            <div className="mt-1">
                                              <Controller
                                                name="DynamicID"
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <Input
                                                    placeholder="Nhập mã"
                                                    value={field.value}
                                                    errorMessageForce={
                                                      fieldState?.invalid
                                                    }
                                                    //errorMessage={fieldState?.error?.message}
                                                    {...field}
                                                    onChange={e => {
                                                      field.onChange(
                                                        e.target.value
                                                      )
                                                    }}
                                                  />
                                                )}
                                              />
                                            </div>
                                          </div>
                                          <div>
                                            <div className="font-medium">
                                              Đơn vị *
                                            </div>
                                            <div className="mt-1">
                                              <Controller
                                                name="StockUnit"
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <SelectMeasure
                                                    value={field.value}
                                                    onChange={val => {
                                                      field.onChange(
                                                        val ? val.value : ''
                                                      )
                                                    }}
                                                    errorMessageForce={
                                                      fieldState?.invalid
                                                    }
                                                    menuPortalTarget={
                                                      document.body
                                                    }
                                                    menuPosition="fixed"
                                                    styles={{
                                                      menuPortal: base => ({
                                                        ...base,
                                                        zIndex: 9999
                                                      })
                                                    }}
                                                  />
                                                )}
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-1 last:mb-0">
                                        <div>
                                          <div className="font-medium">
                                            Nhóm dịch vụ
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name="Type"
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <PickerAddCategories
                                                  TypeOf="DV"
                                                  onAddSuccess={val => {
                                                    field.onChange({
                                                      label: val?.Title || '',
                                                      value: val?.ID
                                                    })
                                                  }}
                                                >
                                                  {({ open }) => (
                                                    <SelectCategoryProds
                                                      isClearable
                                                      value={field.value}
                                                      onChange={val => {
                                                        field.onChange(val)
                                                      }}
                                                      Type="DV"
                                                      errorMessageForce={
                                                        fieldState?.invalid
                                                      }
                                                      menuPosition="fixed"
                                                      styles={{
                                                        menuPortal: base => ({
                                                          ...base,
                                                          zIndex: 9999
                                                        })
                                                      }}
                                                      menuPortalTarget={
                                                        document.body
                                                      }
                                                      placeholder="Chọn nhóm dịch vụ"
                                                      noOptionsMessage={() =>
                                                        'Chưa có nhóm dịch vụ.'
                                                      }
                                                      createOptionPosition="first"
                                                      isValidNewOption={(
                                                        inputValue,
                                                        selectValue,
                                                        options
                                                      ) => {
                                                        let returnValue = false
                                                        options.forEach(
                                                          option => {
                                                            if (
                                                              inputValue &&
                                                              inputValue.toLowerCase() !==
                                                                option.label.toLowerCase()
                                                            ) {
                                                              returnValue = true
                                                            }
                                                          }
                                                        )
                                                        return returnValue
                                                      }}
                                                      formatCreateLabel={val => (
                                                        <span className="text-primary">
                                                          Tạo mới nhóm
                                                          {val ? (
                                                            <span className="pl-1">
                                                              "{val}"
                                                            </span>
                                                          ) : (
                                                            <></>
                                                          )}
                                                        </span>
                                                      )}
                                                      onCreateOption={inputValue => {
                                                        if (
                                                          !ReadCate?.hasRight
                                                        ) {
                                                          toast.error(
                                                            'Bạn không có quyền truy cập chức năng này.'
                                                          )
                                                        } else {
                                                          open({
                                                            Title: inputValue
                                                          })
                                                        }
                                                      }}
                                                    />
                                                  )}
                                                </PickerAddCategories>
                                              )}
                                            />
                                          </div>
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-5 mb-4 last:mb-0">
                                        <div>
                                          <div className="font-medium">
                                            Số phút thực hiện
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name={`Roots.ServiceMinutes`}
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <div className="relative">
                                                  <InputNumber
                                                    thousandSeparator={false}
                                                    value={field.value}
                                                    placeholder="Nhập số phút"
                                                    onValueChange={val =>
                                                      field.onChange(
                                                        typeof val?.floatValue !==
                                                          'undefined'
                                                          ? val.floatValue
                                                          : ''
                                                      )
                                                    }
                                                  />
                                                  <div className="absolute top-0 right-0 flex items-center justify-center w-16 h-full pointer-events-none text-muted">
                                                    Phút
                                                  </div>
                                                </div>
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div>
                                          <div className="font-medium">
                                            Thời gian sử dụng
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name={`InDays`}
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <div className="relative">
                                                  <InputNumber
                                                    thousandSeparator={false}
                                                    value={field.value}
                                                    placeholder="Nhập số ngày"
                                                    onValueChange={val =>
                                                      field.onChange(
                                                        typeof val?.floatValue !==
                                                          'undefined'
                                                          ? val.floatValue
                                                          : ''
                                                      )
                                                    }
                                                  />
                                                  <div className="absolute top-0 right-0 flex items-center justify-center w-16 h-full pointer-events-none text-muted">
                                                    Ngày
                                                  </div>
                                                </div>
                                              )}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="pt-5 border-t mt-7 border-t-separator">
                                      <div className="mb-4">
                                        <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                          Thông tin bán hàng
                                        </div>
                                        <div className="font-light text-muted2">
                                          Cài đặt thông tin giá cost, giá bán
                                          của mặt hàng.
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-2">
                                        <div className="col-span-2">
                                          <div className="font-medium">
                                            Điểm bán
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name={`OnStocks`}
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <SelectStocks
                                                  isClearable
                                                  isMulti
                                                  value={field.value}
                                                  onChange={val => {
                                                    if (val) {
                                                      if (
                                                        val.some(
                                                          x => x.value === '*'
                                                        ) &&
                                                        field?.value?.findIndex(
                                                          x => x.value === '*'
                                                        ) === -1
                                                      ) {
                                                        field.onChange(
                                                          val.filter(
                                                            x => x.value === '*'
                                                          )
                                                        )
                                                      } else if (
                                                        val.some(
                                                          x => x.value === '-1'
                                                        ) &&
                                                        field?.value?.findIndex(
                                                          x => x.value === '-1'
                                                        ) === -1
                                                      ) {
                                                        field.onChange(
                                                          val.filter(
                                                            x =>
                                                              x.value === '-1'
                                                          )
                                                        )
                                                      } else {
                                                        field.onChange(
                                                          val
                                                            ? val.filter(
                                                                x =>
                                                                  x.value !==
                                                                    '*' &&
                                                                  x.value !==
                                                                    '-1'
                                                              )
                                                            : []
                                                        )
                                                      }
                                                    } else {
                                                      field.onChange(val)
                                                    }
                                                  }}
                                                  className="select-control"
                                                  menuPosition="fixed"
                                                  styles={{
                                                    menuPortal: base => ({
                                                      ...base,
                                                      zIndex: 9999
                                                    })
                                                  }}
                                                  menuPortalTarget={
                                                    document.body
                                                  }
                                                  allOption={[
                                                    {
                                                      label: 'Tất cả cơ sở',
                                                      value: '*'
                                                    },
                                                    {
                                                      label: '(Ẩn)',
                                                      value: '-1'
                                                    }
                                                  ]}
                                                />
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div>
                                          <div className="font-medium">
                                            Giá bán
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name={`PriceProduct`}
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <InputNumber
                                                  thousandSeparator={true}
                                                  value={field.value}
                                                  placeholder="Nhập số tiền"
                                                  onValueChange={val =>
                                                    field.onChange(
                                                      typeof val?.floatValue !==
                                                        'undefined'
                                                        ? val.floatValue
                                                        : ''
                                                    )
                                                  }
                                                />
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div>
                                          <div className="font-medium">TIP</div>
                                          <div className="mt-1">
                                            <Controller
                                              name={`TIP`}
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <div className="relative">
                                                  <InputNumber
                                                    thousandSeparator={true}
                                                    value={field.value}
                                                    placeholder="Nhập TIP"
                                                    onValueChange={val =>
                                                      field.onChange(
                                                        typeof val?.floatValue !==
                                                          'undefined'
                                                          ? val.floatValue
                                                          : ''
                                                      )
                                                    }
                                                  />
                                                  {field.value !== '' && (
                                                    <div className="absolute top-0 flex items-center h-full text-xs text-gray-600 pointer-events-none right-4">
                                                      {field.value > 100
                                                        ? 'VNĐ'
                                                        : '%'}
                                                    </div>
                                                  )}
                                                </div>
                                              )}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="pt-5 border-t mt-7 border-t-separator">
                                      <div className="mb-4">
                                        <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                          Thiết lập VAT cho hóa đơn
                                        </div>
                                        <div className="font-light text-muted2">
                                          Cài đặt thuế VAT áp dụng cho hóa đơn,
                                          chứng từ và các giao dịch trong hệ
                                          thống.
                                        </div>
                                      </div>
                                      <div>
                                        <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-2">
                                          <div>
                                            <div className="font-medium">
                                              VAT
                                            </div>
                                            <div className="mt-1">
                                              <Controller
                                                name={`VAT`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <SelectVAT
                                                    className="select-control"
                                                    isClearable
                                                    value={field.value}
                                                    onChange={val => {
                                                      field.onChange(
                                                        val?.value === '' ||
                                                          typeof val?.value ===
                                                            'undefined' ||
                                                          val?.value ===
                                                            undefined
                                                          ? ''
                                                          : val?.value
                                                      )
                                                    }}
                                                  />
                                                )}
                                              />
                                            </div>
                                          </div>
                                          <div>
                                            <div className="font-medium">
                                              Thuế tiêu thụ đặc biệt
                                            </div>
                                            <div className="mt-1">
                                              <Controller
                                                name={`Qty`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <div className="relative">
                                                    <InputNumber
                                                      thousandSeparator={true}
                                                      value={field.value}
                                                      placeholder="Nhập giá trị"
                                                      onValueChange={val =>
                                                        field.onChange(
                                                          typeof val?.floatValue !==
                                                            'undefined'
                                                            ? val.floatValue
                                                            : ''
                                                        )
                                                      }
                                                      isAllowed={({
                                                        floatValue,
                                                        value
                                                      }) =>
                                                        floatValue <= 100 ||
                                                        value === ''
                                                      }
                                                    />
                                                    {field.value !== '' && (
                                                      <div className="absolute top-0 flex items-center h-full text-base text-gray-600 pointer-events-none right-4">
                                                        %
                                                      </div>
                                                    )}
                                                  </div>
                                                )}
                                              />
                                            </div>
                                          </div>
                                          <div className="col-span-2">
                                            <div className="font-medium">
                                              Tên xuất hoá đơn
                                            </div>
                                            <div className="mt-1">
                                              <Controller
                                                name={`TitleSEO`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <Input
                                                    placeholder="Nhập tên xuất hoá đơn"
                                                    value={field.value}
                                                    errorMessageForce={
                                                      fieldState?.invalid
                                                    }
                                                    //errorMessage={fieldState?.error?.message}
                                                    {...field}
                                                    onChange={e => {
                                                      field.onChange(
                                                        e.target.value
                                                      )
                                                    }}
                                                  />
                                                )}
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="pt-5 border-t mt-7 border-t-separator">
                                      <div className="mb-4">
                                        <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                          Hoa hồng tư vấn
                                        </div>
                                        <div className="font-light text-muted2">
                                          Cài đặt giá trị hoa hồng của mặt hàng
                                          mà nhân viên được hưởng.
                                        </div>
                                      </div>
                                      <div className="mb-4">
                                        <div>
                                          {BonusSaleJSON &&
                                          BonusSaleJSON.length > 0 ? (
                                            <div className="grid grid-cols-1 gap-4">
                                              {fieldsBonusSale &&
                                                fieldsBonusSale.map((x, i) => (
                                                  <div
                                                    className="flex flex-col sm:items-center sm:flex-row"
                                                    key={x.id}
                                                  >
                                                    <div className="font-medium sm:w-[250px]">
                                                      {x.Level}
                                                    </div>
                                                    <Controller
                                                      name={`BonusSaleJSON[${i}].Salary`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
                                                        fieldState
                                                      }) => (
                                                        <div className="relative flex-1 mt-1 sm:mt-0">
                                                          <InputNumber
                                                            thousandSeparator={
                                                              true
                                                            }
                                                            value={field.value}
                                                            placeholder="Nhập giá trị"
                                                            onValueChange={val =>
                                                              field.onChange(
                                                                typeof val?.floatValue !==
                                                                  'undefined'
                                                                  ? val.floatValue
                                                                  : ''
                                                              )
                                                            }
                                                          />
                                                          {field.value && (
                                                            <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-base pointer-events-none text-muted2">
                                                              {Number(
                                                                field.value
                                                              ) > 100
                                                                ? '₫'
                                                                : '%'}
                                                            </div>
                                                          )}
                                                        </div>
                                                      )}
                                                    />
                                                  </div>
                                                ))}
                                            </div>
                                          ) : (
                                            <div>
                                              <Controller
                                                name={`BonusSale`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <div className="relative">
                                                    <InputNumber
                                                      thousandSeparator={true}
                                                      value={field.value}
                                                      placeholder="Nhập giá trị"
                                                      onValueChange={val =>
                                                        field.onChange(
                                                          typeof val?.floatValue !==
                                                            'undefined'
                                                            ? val.floatValue
                                                            : ''
                                                        )
                                                      }
                                                    />
                                                    {field.value && (
                                                      <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-base pointer-events-none text-muted2">
                                                        {Number(field.value) >
                                                        100
                                                          ? '₫'
                                                          : '%'}
                                                      </div>
                                                    )}
                                                  </div>
                                                )}
                                              />
                                            </div>
                                          )}
                                        </div>
                                        <div className="flex items-center justify-between mt-3">
                                          <div className="pr-4 font-light text-muted2">
                                            Chọn Switch để áp dụng hoa hồng khác
                                            nhau cho từng cấp bậc
                                          </div>

                                          <Switch
                                            checked={
                                              BonusSaleJSON &&
                                              BonusSaleJSON.length > 0
                                            }
                                            onChange={e => {
                                              if (
                                                !LevelsMaterials?.data
                                                  ?.Levels ||
                                                LevelsMaterials?.data
                                                  ?.Levels === 0
                                              ) {
                                                toast.warning(
                                                  'Vui lòng cài đặt cấp bậc nhân viên.'
                                                )
                                              } else {
                                                if (e) {
                                                  setValue(
                                                    'BonusSaleJSON',
                                                    LevelsMaterials?.data?.Levels.map(
                                                      x => ({
                                                        Level: x,
                                                        Salary: ''
                                                      })
                                                    )
                                                  )
                                                  setValue('BonusSale', '')
                                                } else {
                                                  setValue('BonusSaleJSON', '')
                                                }
                                              }
                                            }}
                                            className={clsx(
                                              'relative inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2  focus-visible:ring-white/75',
                                              BonusSaleJSON &&
                                                BonusSaleJSON.length > 0
                                                ? 'bg-primary'
                                                : 'bg-[#d3d3d3]'
                                            )}
                                          >
                                            <span className="sr-only">
                                              Use setting
                                            </span>
                                            <span
                                              aria-hidden="true"
                                              className={clsx(
                                                'pointer-events-none inline-block h-[20px] w-[20px] transform rounded-full bg-white shadow-lg ring-0 top-0 transition duration-200 ease-in-out',
                                                BonusSaleJSON &&
                                                  BonusSaleJSON.length > 0
                                                  ? 'translate-x-5'
                                                  : 'translate-x-0'
                                              )}
                                            />
                                          </Switch>
                                        </div>
                                      </div>
                                      <div
                                        className={clsx(
                                          'grid gap-4',
                                          !GlobalConfig?.Admin
                                            ?.hoa_hong_tu_van_ktv_an
                                            ? 'grid-cols-1 sm:grid-cols-2'
                                            : 'grid-cols-1'
                                        )}
                                      >
                                        {!GlobalConfig?.Admin
                                          ?.hoa_hong_tu_van_ktv_an && (
                                          <div>
                                            <div className="flex items-end font-semibold">
                                              <span>
                                                Hoa hồng tư vấn khách hàng mới
                                              </span>
                                              <Tooltip
                                                overlayClassName="text-white dark:text-dark-light"
                                                placement="top"
                                                trigger={['hover']}
                                                overlay={
                                                  <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                    Trường hợp KH mới - nhân
                                                    viên tư vấn sẽ được % cao
                                                    hơn bạn sẽ setup mức hoa
                                                    hồng khách mới
                                                  </div>
                                                }
                                                align={{
                                                  offset: [9, 0]
                                                }}
                                              >
                                                <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                              </Tooltip>
                                            </div>
                                            <div className="mt-1">
                                              <Controller
                                                name={`BonusSale2`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <div className="relative">
                                                    <InputNumber
                                                      thousandSeparator={true}
                                                      value={field.value}
                                                      placeholder="Nhập giá trị"
                                                      onValueChange={val =>
                                                        field.onChange(
                                                          typeof val?.floatValue !==
                                                            'undefined'
                                                            ? val.floatValue
                                                            : ''
                                                        )
                                                      }
                                                    />
                                                    {field.value && (
                                                      <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-base pointer-events-none text-muted2">
                                                        {Number(field.value) >
                                                        100
                                                          ? '₫'
                                                          : '%'}
                                                      </div>
                                                    )}
                                                  </div>
                                                )}
                                              />
                                            </div>
                                          </div>
                                        )}

                                        <div>
                                          <div className="flex items-end font-medium">
                                            <span>Nhóm KPI</span>
                                            <Tooltip
                                              overlayClassName="text-white dark:text-dark-light"
                                              placement="top"
                                              trigger={['hover']}
                                              overlay={
                                                <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                  Phân loại KPI cho NVL để sau
                                                  tính tổng doanh thu theo nhóm
                                                  để thưởng
                                                </div>
                                              }
                                              align={{
                                                offset: [9, 0]
                                              }}
                                            >
                                              <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                            </Tooltip>
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name="KpiType"
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <SelectTypeGenerate
                                                  isClearable
                                                  value={field.value}
                                                  onChange={val => {
                                                    field.onChange(val)
                                                  }}
                                                  className="select-control"
                                                  menuPortalTarget={
                                                    document.body
                                                  }
                                                  menuPosition="fixed"
                                                  styles={{
                                                    menuPortal: base => ({
                                                      ...base,
                                                      zIndex: 9999
                                                    })
                                                  }}
                                                />
                                              )}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="pt-5 border-t mt-7 border-t-separator">
                                      <div>
                                        <div className="mb-4 last:mb-0">
                                          <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                            Lương nhân viên
                                          </div>
                                          {Combo && Combo.length > 1 ? (
                                            <div className="font-light text-muted2">
                                              Do thẻ có {Combo.length} dịch vụ
                                              nên lương ca dịch vụ sẽ tính theo
                                              dịch vụ gốc được thực hiện.
                                            </div>
                                          ) : (
                                            <div className="font-light text-muted2">
                                              Lương ca dịch vụ được tính theo
                                              cài đặt dịch vụ gốc, trường hợp
                                              Thẻ liệu trình có mức lương Tour
                                              thì
                                              <span
                                                className="pl-1 font-medium cursor-pointer text-primary"
                                                onClick={() =>
                                                  setIsSalary(!isSalary)
                                                }
                                              >
                                                setup tại đây.
                                              </span>
                                            </div>
                                          )}
                                        </div>
                                        {isSalary && (
                                          <div className="mb-4 last:mb-0">
                                            <div>
                                              {_USERLEVEL &&
                                              _USERLEVEL.length > 0 ? (
                                                <div className="grid grid-cols-1 gap-4">
                                                  {fieldsUserLevel &&
                                                    fieldsUserLevel.map(
                                                      (x, i) => (
                                                        <div
                                                          className="flex flex-col sm:items-center sm:flex-row"
                                                          key={x.id}
                                                        >
                                                          <div className="font-medium sm:w-[250px]">
                                                            {x.LevelName}
                                                          </div>
                                                          <Controller
                                                            name={`_USERLEVEL[${i}].Salary`}
                                                            control={control}
                                                            render={({
                                                              field: {
                                                                ref,
                                                                ...field
                                                              },
                                                              fieldState
                                                            }) => (
                                                              <div className="relative flex-1 mt-1 sm:mt-0">
                                                                <InputNumber
                                                                  thousandSeparator={
                                                                    true
                                                                  }
                                                                  value={
                                                                    field.value
                                                                  }
                                                                  placeholder="Nhập lương"
                                                                  onValueChange={val =>
                                                                    field.onChange(
                                                                      typeof val?.floatValue !==
                                                                        'undefined'
                                                                        ? val.floatValue
                                                                        : ''
                                                                    )
                                                                  }
                                                                />
                                                              </div>
                                                            )}
                                                          />
                                                        </div>
                                                      )
                                                    )}
                                                </div>
                                              ) : (
                                                <div>
                                                  <Controller
                                                    name={`Bonus`}
                                                    control={control}
                                                    render={({
                                                      field: { ref, ...field },
                                                      fieldState
                                                    }) => (
                                                      <div className="relative">
                                                        <InputNumber
                                                          thousandSeparator={
                                                            true
                                                          }
                                                          value={field.value}
                                                          placeholder="Nhập lương"
                                                          onValueChange={val =>
                                                            field.onChange(
                                                              typeof val?.floatValue !==
                                                                'undefined'
                                                                ? val.floatValue
                                                                : ''
                                                            )
                                                          }
                                                        />
                                                      </div>
                                                    )}
                                                  />
                                                </div>
                                              )}
                                            </div>
                                            <div className="flex items-center justify-between mt-3">
                                              <div className="pr-4 font-light text-muted2">
                                                Chọn Switch để cài đặt lương
                                                khác nhau cho từng cấp bậc
                                              </div>

                                              <Switch
                                                checked={
                                                  _USERLEVEL &&
                                                  _USERLEVEL.length > 0
                                                }
                                                onChange={e => {
                                                  if (
                                                    !LevelsMaterials?.data
                                                      ?.Levels ||
                                                    LevelsMaterials?.data
                                                      ?.Levels?.length === 0
                                                  ) {
                                                    toast.warning(
                                                      'Vui lòng cài đặt cấp bậc nhân viên.'
                                                    )
                                                  } else {
                                                    if (e) {
                                                      setValue(
                                                        '_USERLEVEL',
                                                        LevelsMaterials?.data?.Levels?.map(
                                                          x => ({
                                                            LevelName: x,
                                                            Salary: '',
                                                            ProdID:
                                                              initialValues?.ID ||
                                                              0,
                                                            UserID: 0
                                                          })
                                                        )
                                                      )
                                                      setValue('Bonus', '')
                                                    } else {
                                                      setValue('_USERLEVEL', '')
                                                    }
                                                  }
                                                }}
                                                className={clsx(
                                                  'relative inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2  focus-visible:ring-white/75',
                                                  _USERLEVEL &&
                                                    _USERLEVEL.length > 0
                                                    ? 'bg-primary'
                                                    : 'bg-[#d3d3d3]'
                                                )}
                                              >
                                                <span className="sr-only">
                                                  Use setting
                                                </span>
                                                <span
                                                  aria-hidden="true"
                                                  className={clsx(
                                                    'pointer-events-none inline-block h-[20px] w-[20px] transform rounded-full bg-white shadow-lg ring-0 top-0 transition duration-200 ease-in-out',
                                                    _USERLEVEL &&
                                                      _USERLEVEL.length > 0
                                                      ? 'translate-x-5'
                                                      : 'translate-x-0'
                                                  )}
                                                />
                                              </Switch>
                                            </div>
                                            {GlobalConfig?.Admin
                                              ?.extrasalary && (
                                              <div className="mt-4">
                                                <div className="font-medium">
                                                  ExtraTour
                                                </div>
                                                <div className="mt-1">
                                                  <Controller
                                                    name={`BonusExtra`}
                                                    control={control}
                                                    render={({
                                                      field: { ref, ...field },
                                                      fieldState
                                                    }) => (
                                                      <div className="relative">
                                                        <InputNumber
                                                          thousandSeparator={
                                                            true
                                                          }
                                                          value={field.value}
                                                          placeholder="Nhập ExtraTour"
                                                          onValueChange={val => {
                                                            field.onChange(
                                                              typeof val?.floatValue !==
                                                                'undefined'
                                                                ? val.floatValue
                                                                : ''
                                                            )
                                                          }}
                                                        />
                                                        <div className="absolute top-0 flex items-center h-full text-base text-gray-600 pointer-events-none right-4 font-number">
                                                          {field.value > 100
                                                            ? 'VNĐ'
                                                            : '%'}
                                                        </div>
                                                      </div>
                                                    )}
                                                  />
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </Tab.Panel>
                              </>
                            )}
                            <Tab.Panel>
                              <div>
                                <div className="flex items-center justify-between mb-4">
                                  <div>
                                    <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                      Thông tin bảo hành
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <div className="pr-4 font-light text-muted2">
                                        Chọn Switch để cài đặt bảo hành cho dịch
                                        vụ
                                      </div>
                                    </div>
                                  </div>
                                  {fieldsCombos &&
                                    fieldsCombos.map((item, i) => (
                                      <div key={item.Id}>
                                        <Controller
                                          name={`Combo[${i}].baohanh.bh`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <Switch
                                              checked={field.value}
                                              onChange={e => {
                                                field.onChange(e)
                                              }}
                                              className={clsx(
                                                'relative inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2  focus-visible:ring-white/75',
                                                field.value
                                                  ? 'bg-primary'
                                                  : 'bg-[#d3d3d3]'
                                              )}
                                            >
                                              <span className="sr-only">
                                                Use setting
                                              </span>
                                              <span
                                                aria-hidden="true"
                                                className={clsx(
                                                  'pointer-events-none inline-block h-[20px] w-[20px] transform rounded-full bg-white shadow-lg ring-0 top-0 transition duration-200 ease-in-out',
                                                  field.value
                                                    ? 'translate-x-5'
                                                    : 'translate-x-0'
                                                )}
                                              />
                                            </Switch>
                                          )}
                                        />
                                      </div>
                                    ))}
                                </div>
                                <div>
                                  <div>
                                    {fieldsCombos &&
                                      fieldsCombos.map((item, i) => (
                                        <div
                                          className="pb-5 mb-4 border-b border-separator last:pb-0 last:mb-0 last:border-0"
                                          key={item.id}
                                        >
                                          <div>
                                            {Combo[i].baohanh.bh && (
                                              <div>
                                                <div className="grid grid-cols-2">
                                                  <div className="grid grid-cols-1 gap-4">
                                                    <div>
                                                      <div className="font-medium">
                                                        Lương bảo hành
                                                      </div>
                                                      <div className="mt-1">
                                                        <Controller
                                                          name={`Combo[${i}].baohanh.luong_bh`}
                                                          control={control}
                                                          render={({
                                                            field: {
                                                              ref,
                                                              ...field
                                                            },
                                                            fieldState
                                                          }) => (
                                                            <div className="relative">
                                                              <InputNumber
                                                                thousandSeparator={
                                                                  true
                                                                }
                                                                errorMessageForce={
                                                                  fieldState.invalid
                                                                }
                                                                placeholder="Nhập số tiền"
                                                                value={
                                                                  field.value
                                                                }
                                                                onValueChange={val => {
                                                                  field.onChange(
                                                                    typeof val.floatValue !==
                                                                      'undefined'
                                                                      ? val.floatValue
                                                                      : ''
                                                                  )
                                                                }}
                                                              />
                                                            </div>
                                                          )}
                                                        />
                                                      </div>
                                                    </div>
                                                    <div>
                                                      <div className="mb-1 font-medium">
                                                        Số ngày bảo hành
                                                      </div>
                                                      <div className="flex gap-3">
                                                        <Controller
                                                          name={`Combo[${i}].baohanh.max_bh`}
                                                          control={control}
                                                          render={({
                                                            field: {
                                                              ref,
                                                              ...field
                                                            },
                                                            fieldState
                                                          }) => (
                                                            <>
                                                              <Select
                                                                menuPortalTarget={
                                                                  document.body
                                                                }
                                                                menuPosition="fixed"
                                                                styles={{
                                                                  menuPortal:
                                                                    base => ({
                                                                      ...base,
                                                                      zIndex: 9999
                                                                    })
                                                                }}
                                                                onChange={val => {
                                                                  field.onChange(
                                                                    val?.value ||
                                                                      ''
                                                                  )

                                                                  setValue(
                                                                    `Combo[${i}].baohanh.tg_bh`,
                                                                    val?.value ===
                                                                      '1'
                                                                      ? 365
                                                                      : ''
                                                                  )
                                                                }}
                                                                className="flex-1 select-control"
                                                                value={MaxDateOptions.filter(
                                                                  x =>
                                                                    x.value ===
                                                                    field?.value
                                                                )}
                                                                classNamePrefix="select"
                                                                options={
                                                                  MaxDateOptions ||
                                                                  []
                                                                }
                                                                placeholder="Chọn loại"
                                                                noOptionsMessage={() =>
                                                                  'Không có dữ liệu'
                                                                }
                                                              />
                                                            </>
                                                          )}
                                                        />
                                                        {Combo[i].baohanh
                                                          .max_bh !== '-1' && (
                                                          <Controller
                                                            name={`Combo[${i}].baohanh.tg_bh`}
                                                            control={control}
                                                            render={({
                                                              field: {
                                                                ref,
                                                                ...field
                                                              },
                                                              fieldState
                                                            }) => (
                                                              <>
                                                                <div className="relative w-[140px]">
                                                                  <InputNumber
                                                                    className="pl-3.5 pr-12 py-3 font-medium placeholder:font-normal"
                                                                    thousandSeparator={
                                                                      false
                                                                    }
                                                                    errorMessageForce={
                                                                      fieldState.invalid
                                                                    }
                                                                    placeholder="Số ngày"
                                                                    value={
                                                                      field.value
                                                                    }
                                                                    onValueChange={val => {
                                                                      field.onChange(
                                                                        typeof val.floatValue !==
                                                                          'undefined'
                                                                          ? val.floatValue
                                                                          : ''
                                                                      )
                                                                    }}
                                                                    disabled={
                                                                      field.value ===
                                                                      '-1'
                                                                    }
                                                                  />
                                                                  <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-xs pointer-events-none text-muted2">
                                                                    Ngày
                                                                  </div>
                                                                </div>
                                                              </>
                                                            )}
                                                          />
                                                        )}
                                                      </div>
                                                    </div>
                                                    <div>
                                                      <div className="mb-1 font-medium">
                                                        Số buổi bảo hành
                                                      </div>
                                                      <div className="flex gap-3">
                                                        <Controller
                                                          name={`Combo[${i}].baohanh.max_buoi`}
                                                          control={control}
                                                          render={({
                                                            field: {
                                                              ref,
                                                              ...field
                                                            },
                                                            fieldState
                                                          }) => (
                                                            <>
                                                              <Select
                                                                menuPortalTarget={
                                                                  document.body
                                                                }
                                                                menuPosition="fixed"
                                                                styles={{
                                                                  menuPortal:
                                                                    base => ({
                                                                      ...base,
                                                                      zIndex: 9999
                                                                    })
                                                                }}
                                                                onChange={val => {
                                                                  field.onChange(
                                                                    val?.value ||
                                                                      ''
                                                                  )
                                                                  if (
                                                                    val?.value !==
                                                                    '-1'
                                                                  ) {
                                                                    setValue(
                                                                      `Combo[${i}].baohanh.slg_bh_toi_da`,
                                                                      1
                                                                    )
                                                                  } else {
                                                                    setValue(
                                                                      `Combo[${i}].baohanh.slg_bh_toi_da`,
                                                                      -1
                                                                    )
                                                                  }
                                                                }}
                                                                className="flex-1 select-control"
                                                                value={MaxOptions.filter(
                                                                  x =>
                                                                    x.value ===
                                                                    field?.value
                                                                )}
                                                                classNamePrefix="select"
                                                                options={
                                                                  MaxOptions ||
                                                                  []
                                                                }
                                                                placeholder="Chọn loại"
                                                                noOptionsMessage={() =>
                                                                  'Không có dữ liệu'
                                                                }
                                                              />
                                                            </>
                                                          )}
                                                        />
                                                        {Combo[i].baohanh
                                                          .max_buoi !==
                                                          '-1' && (
                                                          <Controller
                                                            name={`Combo[${i}].baohanh.slg_bh_toi_da`}
                                                            control={control}
                                                            render={({
                                                              field: {
                                                                ref,
                                                                ...field
                                                              },
                                                              fieldState
                                                            }) => (
                                                              <>
                                                                <div className="relative w-[140px]">
                                                                  <InputNumber
                                                                    className="pl-3.5 pr-12 py-3 font-medium placeholder:font-normal"
                                                                    thousandSeparator={
                                                                      false
                                                                    }
                                                                    errorMessageForce={
                                                                      fieldState.invalid
                                                                    }
                                                                    placeholder="Số ngày"
                                                                    value={
                                                                      field.value
                                                                    }
                                                                    onValueChange={val => {
                                                                      field.onChange(
                                                                        typeof val.floatValue !==
                                                                          'undefined'
                                                                          ? val.floatValue
                                                                          : ''
                                                                      )
                                                                    }}
                                                                    disabled={
                                                                      field.value ===
                                                                      '-1'
                                                                    }
                                                                  />
                                                                  <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-xs pointer-events-none text-muted2">
                                                                    Buổi
                                                                  </div>
                                                                </div>
                                                              </>
                                                            )}
                                                          />
                                                        )}
                                                      </div>
                                                    </div>
                                                  </div>
                                                </div>
                                                <div className="mt-6">
                                                  <div>
                                                    <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                                      Tính hạn bảo hành
                                                    </div>
                                                    <div className="font-light text-muted2">
                                                      Cách phương thức tính ra
                                                      hạn bảo hành chính xác của
                                                      buổi dịch vụ.
                                                    </div>
                                                  </div>
                                                  <div className="mt-3">
                                                    <Controller
                                                      name={`Combo[${i}].baohanh.tinh_han_bh`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
                                                        fieldState
                                                      }) => (
                                                        <Select
                                                          menuPortalTarget={
                                                            document.body
                                                          }
                                                          menuPosition="fixed"
                                                          styles={{
                                                            menuPortal:
                                                              base => ({
                                                                ...base,
                                                                zIndex: 9999
                                                              })
                                                          }}
                                                          onChange={val =>
                                                            field.onChange(
                                                              val?.value || ''
                                                            )
                                                          }
                                                          className="flex-1 select-control"
                                                          value={Options.filter(
                                                            x =>
                                                              x.value ===
                                                              field?.value
                                                          )}
                                                          classNamePrefix="select"
                                                          options={
                                                            Options || []
                                                          }
                                                          placeholder="Chọn cách tính"
                                                          noOptionsMessage={() =>
                                                            'Không có dữ liệu'
                                                          }
                                                        />
                                                      )}
                                                    />
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                  </div>
                                </div>
                              </div>
                            </Tab.Panel>
                            <Tab.Panel>
                              <div>
                                <div className="mb-6">
                                  <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                    Thông tin nâng cao
                                  </div>
                                  <div className="font-light text-muted2">
                                    Thiết lập giá vốn, chi phí thực hiện dịch vụ
                                    và cách tính giá bán theo từng buổi hoặc
                                    liệu trình.
                                  </div>
                                </div>
                                <div>
                                  <div className="mb-5 last:mb-0">
                                    <div className="font-medium">
                                      Cách tính / Giá Cost
                                    </div>
                                    <div
                                      className={clsx(
                                        'grid gap-4 mt-1',
                                        CostBaseOption !== '1'
                                          ? 'grid-cols-2'
                                          : 'grid-cols-1'
                                      )}
                                    >
                                      <div>
                                        <Controller
                                          name={`CostBaseOption`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <Select
                                              menuPortalTarget={document.body}
                                              menuPosition="fixed"
                                              styles={{
                                                menuPortal: base => ({
                                                  ...base,
                                                  zIndex: 9999
                                                })
                                              }}
                                              onChange={val => {
                                                field.onChange(val?.value || '')
                                                if (val?.value === '1') {
                                                  setValue('PriceBase', '')
                                                }
                                              }}
                                              className="flex-1 select-control"
                                              value={OptionsCost.filter(
                                                x => x.value === field?.value
                                              )}
                                              classNamePrefix="select"
                                              options={OptionsCost || []}
                                              placeholder="Chọn cách tính giá Cost"
                                              noOptionsMessage={() =>
                                                'Không có dữ liệu'
                                              }
                                            />
                                          )}
                                        />
                                      </div>
                                      {CostBaseOption !== '1' && (
                                        <div>
                                          <Controller
                                            name={`PriceBase`}
                                            control={control}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <>
                                                {id && DelApp?.hasRight ? (
                                                  <Input
                                                    placeholder="*********"
                                                    value="************"
                                                    readOnly
                                                    disabled
                                                  />
                                                ) : (
                                                  <InputNumber
                                                    disabled={
                                                      CostBaseOption === '1'
                                                    }
                                                    thousandSeparator={true}
                                                    value={field.value}
                                                    placeholder="Nhập giá Cost"
                                                    onValueChange={val => {
                                                      field.onChange(
                                                        typeof val?.floatValue !==
                                                          'undefined'
                                                          ? val.floatValue
                                                          : ''
                                                      )
                                                    }}
                                                  />
                                                )}
                                              </>
                                            )}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  <div className="mb-5 last:mb-0">
                                    <div className="font-medium">
                                      Tính giá buổi dịch vụ
                                    </div>
                                    <div className="mt-1">
                                      <Controller
                                        name={`OSCostMethod`}
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <Select
                                            menuPortalTarget={document.body}
                                            menuPosition="fixed"
                                            styles={{
                                              menuPortal: base => ({
                                                ...base,
                                                zIndex: 9999
                                              })
                                            }}
                                            onChange={val => {
                                              field.onChange(val?.value || '')
                                            }}
                                            className="flex-1 select-control"
                                            value={OptionSsessionPrice.filter(
                                              x => x.value === field?.value
                                            )}
                                            classNamePrefix="select"
                                            options={OptionSsessionPrice || []}
                                            placeholder="Chọn cách tính giá Cost"
                                            noOptionsMessage={() =>
                                              'Không có dữ liệu'
                                            }
                                          />
                                        )}
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </Tab.Panel>
                            {ReadApp_type?.hasRight && (
                              <>
                                <Tab.Panel>
                                  <div className="mb-6">
                                    <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                      Thông tin trên WEBSITE / APP
                                    </div>
                                    <div className="font-light text-muted2">
                                      Cài đặt các thông tin hiển thị trên
                                      Website, App, Zalo App
                                    </div>
                                  </div>
                                  <div className="mb-6">
                                    <div className="mb-4 last:mb-0">
                                      <div className="font-medium">
                                        Hình ảnh
                                      </div>
                                      <div className="grid grid-cols-3 gap-4 mt-1 sm:grid-cols-4">
                                        {fieldsImage &&
                                          fieldsImage.map((img, i) => (
                                            <div
                                              key={img.id}
                                              className="relative top-0 left-0 w-full h-full bg-gray-100 dark:bg-graydark-100"
                                            >
                                              <a
                                                className="flex items-center justify-center h-full overflow-hidden rounded"
                                                href={toAbsolutePath(img.image)}
                                                target="_blank"
                                                rel="noopener"
                                              >
                                                <img
                                                  onError={e => {
                                                    if (
                                                      e.target.src !==
                                                      toAbsoluteUrl(
                                                        '/assets/images/files/image-default.png'
                                                      )
                                                    ) {
                                                      e.target.onerror = null
                                                      e.target.src =
                                                        toAbsoluteUrl(
                                                          '/assets/images/files/image-default.png'
                                                        )
                                                    }
                                                  }}
                                                  className="w-full"
                                                  src={toAbsolutePath(
                                                    img.image
                                                  )}
                                                  alt="Avatar"
                                                />
                                              </a>
                                              <div
                                                className="absolute z-10 flex items-center justify-center text-gray-700 transition bg-white rounded-full shadow-lg cursor-pointer dark:text-darkgray-800 dark:bg-graydark-200 h-7 w-7 -top-4 -right-4 hover:text-primary"
                                                onClick={() => removeImage(i)}
                                              >
                                                <XMarkIcon className="w-4" />
                                              </div>
                                            </div>
                                          ))}
                                        <UploadFile
                                          className="aspect-square"
                                          width="w-auto"
                                          height="h-auto"
                                          onChange={val => {
                                            appendImage({ image: val })
                                          }}
                                        />
                                      </div>
                                    </div>
                                    <div className="mb-4 last:mb-0">
                                      <div className="font-medium">
                                        Trạng thái
                                      </div>
                                      <div className="mt-1">
                                        <Controller
                                          name="Status"
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <SelectStatusGenerate
                                              isMulti
                                              isClearable
                                              value={field.value}
                                              onChange={val => {
                                                field.onChange(
                                                  val
                                                    ? val
                                                        .map(x => x.value)
                                                        .toString()
                                                    : ''
                                                )
                                              }}
                                              className="select-control"
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
                                    <div className="mb-4 last:mb-0">
                                      <div className="font-medium">Mô tả</div>
                                      <div className="mt-1">
                                        <Controller
                                          name="Desc"
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <CkEditor5
                                              value={field.value}
                                              onChange={val =>
                                                field.onChange(val)
                                              }
                                              placeholder="Nhập mô tả"
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
                                    <div className="mb-5 last:mb-0">
                                      <div className="font-medium">
                                        Chi tiết
                                      </div>
                                      <div className="mt-1">
                                        <Controller
                                          name="Detail"
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <CkEditor5
                                              className="ck-content"
                                              value={field.value}
                                              onChange={val =>
                                                field.onChange(val)
                                              }
                                              placeholder="Nhập chi tiết"
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
                                    <div className="mb-8 last:mb-0">
                                      <div className="font-medium">
                                        Ngày làm mới
                                      </div>
                                      <div className="mt-1">
                                        <Controller
                                          rules={{ required: true }}
                                          name="RenewDate"
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <InputDatePicker
                                              placeholderText="Chọn thời gian"
                                              autoComplete="off"
                                              onChange={field.onChange}
                                              selected={
                                                field.value
                                                  ? new Date(field.value)
                                                  : null
                                              }
                                              {...field}
                                              dateFormat="HH:mm dd/MM/yyyy"
                                              showTimeSelect
                                              errorMessageForce={
                                                fieldState?.invalid
                                              }
                                              //timeFormat="HH:mm"
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
                                  </div>
                                  <div className="mb-4">
                                    <div className="mb-1 text-lg font-semibold sm:text-lg">
                                      Cài đặt bán
                                    </div>
                                  </div>
                                  <div className="mb-6">
                                    <div>
                                      <div className="mb-5 last:mb-0">
                                        <div>
                                          <Controller
                                            name={`IsPublic`}
                                            control={control}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <label
                                                htmlFor="#3"
                                                className={clsx(
                                                  'flex w-full font-medium text-gray-900 cursor-pointer checkbox checkbox-border dark:text-gray-300'
                                                )}
                                              >
                                                <input
                                                  className="absolute opacity-0"
                                                  type="checkbox"
                                                  id="#3"
                                                  value={field.value}
                                                  onChange={field.onChange}
                                                  checked={field.value}
                                                />
                                                <span
                                                  className={clsx(
                                                    'w-6 h-6 border border-[#d3d3d3] rounded block icon checkbox-primary relative after:absolute after:left-2 after:top-[3px] transition'
                                                  )}
                                                  //style={styleChecked}
                                                ></span>
                                                <div className="pl-3">
                                                  <div className="text-base font-medium">
                                                    Hiển thị trên WEB/APP
                                                  </div>
                                                  <div className="text-[#727373] font-light text-[14px]">
                                                    Bỏ tích này dịch vụ sẽ không
                                                    được hiển thị.
                                                  </div>
                                                </div>
                                              </label>
                                            )}
                                          />
                                        </div>
                                      </div>
                                      <div className="mb-5 last:mb-0">
                                        <div>
                                          <Controller
                                            name={`IsDisplayPrice`}
                                            control={control}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <label
                                                htmlFor="#4"
                                                className={clsx(
                                                  'flex w-full font-medium text-gray-900 cursor-pointer checkbox checkbox-border dark:text-gray-300'
                                                )}
                                              >
                                                <input
                                                  className="absolute opacity-0"
                                                  type="checkbox"
                                                  id="#4"
                                                  value={field.value}
                                                  onChange={field.onChange}
                                                  checked={field.value}
                                                />
                                                <span
                                                  className={clsx(
                                                    'w-6 h-6 border border-[#d3d3d3] rounded block icon checkbox-primary relative after:absolute after:left-2 after:top-[3px] transition'
                                                  )}
                                                  //style={styleChecked}
                                                ></span>
                                                <div className="pl-3">
                                                  <div className="text-base font-medium">
                                                    Hiển thị giá trên WEB/APP
                                                  </div>
                                                  <div className="text-[#727373] font-light text-[14px]">
                                                    Bỏ tích này dịch vụ sẽ hiện
                                                    thị giá liên hệ.
                                                  </div>
                                                </div>
                                              </label>
                                            )}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </Tab.Panel>
                              </>
                            )}
                          </Tab.Panels>
                        </div>
                      </Tab.Group>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 p-4 border-t border-t-separator sm:hidden">
                <Button
                  onClick={onHide}
                  type="button"
                  className="relative flex items-center h-12 px-6 font-bold transition border border-gray-300 rounded dark:border-gray-700 hover:border-gray-800 focus:outline-none focus:shadow-none"
                >
                  Hủy
                </Button>
                <Button
                  loading={addEditMutation.isLoading}
                  disabled={addEditMutation.isLoading}
                  type="submit"
                  className="relative flex items-center h-12 px-6 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                >
                  {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                </Button>
              </div>
            </form>
          </FormProvider>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerCombosAddEdit
