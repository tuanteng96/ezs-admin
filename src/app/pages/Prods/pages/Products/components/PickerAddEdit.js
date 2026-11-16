/* eslint-disable react/jsx-no-target-blank */

import { mergeBonusSaleLevels } from 'src/app/pages/Prods/utils/mergeBonusSaleLevels'
import React, { useState, useEffect, useRef } from 'react'
import { m } from 'framer-motion'
import {
  ArrowSmallLeftIcon,
  BuildingLibraryIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  GlobeAltIcon,
  InformationCircleIcon,
  PlusCircleIcon,
  QuestionMarkCircleIcon,
  Square3Stack3DIcon,
  SquaresPlusIcon,
  TagIcon,
  TrashIcon,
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
  SelectProdsOption,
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
import { CkEditor5 } from 'src/_ezs/partials/ckeditor'
import { UploadFile } from 'src/_ezs/partials/files'
import { toAbsolutePath, toAbsoluteUrl } from 'src/_ezs/utils/assetPath'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import Tooltip from 'rc-tooltip'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import moment from 'moment'
import CalendarAPI from 'src/_ezs/api/calendar.api'
import Disclosure from 'src/_ezs/partials/Disclosure'
import { RenderCombos } from '../../Services/components'

const schemaAddEdit = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên sản phẩm'),
    DynamicID: yup.string().required('Vui lòng nhập mã sản phẩm')
  })
  .required()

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
  IsService: 0,
  IsAddFee: 0,
  Bonus: 0,
  IsDisplayPrice: 1,
  InDays: 365,
  IsMoney: false,
  IsNVL: false,
  BonusSale2: '',
  DynamicID: '',
  StockUnit: '',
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
  IsCourse: false, // xác định khoá học hay không
  CourseNumber: '',
  CourseDays: '',
  IsOptions: false,
  Options: [
    {
      Title: '',
      ProdID: ''
    }
  ],
  isCreateMaterials: false,
  Materials: {
    Title: '',
    IsPublic: '',
    IsReady: 1,
    Type: '',
    Types: '',
    OnStocks: [
      {
        label: '(Ẩn)',
        value: '-1'
      }
    ],
    Combo: '',
    IsService: 0,
    IsAddFee: 0,
    Bonus: 0,
    IsDisplayPrice: 1,
    InDays: 365,
    IsMoney: false,
    IsNVL: true,
    BonusSale2: '',
    DynamicID: '',
    StockUnit: 'Gói',
    PriceBase: '',
    Manu: '',
    Meta: {
      comProdIDs: '',
      otherUnit: [],
      ByDomain: {}
    },
    PriceProduct: '',
    BonusSaleJSON: '',
    BonusSale: '',
    KpiType: '',
    VAT: '',
    id: 0,
    Desc: '',
    Detail: '',
    PhotoList: [],
    Status: '',
    Qty: 1
  },
  RenewDate: new Date(),
  Qty: '',
  TitleSEO: '',
  Status: '',
  IsPartner: false
}

function PickerAddEdit({ children, initialValues }) {
  const { ReadApp_type, ReadCate, DelApp } = useRoles([
    'ReadApp_type',
    'ReadCate',
    'DelApp'
  ])

  let [isAdvance, setIsAdvance] = useState(false)
  const [visible, setVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)

  let elRef = useRef()

  let { MenuActive, SubActive, Prods } = useProds()

  const { Stocks } = useAuth()
  const { GlobalConfig } = useLayout()

  const queryClient = useQueryClient()

  const methods = useForm({
    defaultValues,
    resolver: yupResolver(schemaAddEdit)
  })

  const { control, handleSubmit, reset, setValue, watch } = methods

  const { fields: fieldsBonusSale } = useFieldArray({
    control,
    name: 'BonusSaleJSON'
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
    fields: fieldsOptions,
    append: appendOptions,
    remove: removeOptions
  } = useFieldArray({
    control,
    name: 'Options'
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
    } else {
      reset({
        ...defaultValues,
        Type: SubActive || ''
      })
    }

    if (visible) setIsAdvance(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    if (elRef && elRef.current) {
      elRef.current.scrollTo(0, 0)
    }
  }, [selectedIndex])

  const onHide = () => {
    setVisible(false)

    //reset
    setSelectedIndex(0)
  }

  let initialProducts = useQuery({
    queryKey: ['initialProducts', { MenuActive }],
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
        '[IsService]': 0,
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

  let initialProductsID = useQuery({
    queryKey: ['initialProductsID', initialValues],
    queryFn: async () => {
      let { data } = await ProdsAPI.getEditProdId({
        key: initialValues?.ID,
        foredit: initialValues?.ID
      })
      let formData = new FormData()
      formData.append(
        'did',
        data?.data?.list && data?.data?.list.length > 0
          ? data?.data?.list[0]?.DynamicID || data?.data?.list[0].DynamicID_1
          : ''
      )

      let { data: Options } = await ProdsAPI.getProdsIdOption(formData)

      let Combos = [
        {
          Id: '',
          baohanh: {
            bh: false,
            luong_bh: '',
            tg_bh: '-1',
            slg_bh_toi_da: '-1',
            tinh_han_bh: 'ngay_kich_hoat',
            unlimit: []
          },
          addfee: '',
          isService: 0,
          qty: '',
          price: ''
        }
      ]
      if (
        data?.data?.list &&
        data?.data?.list.length > 0 &&
        data?.data?.list[0] &&
        data?.data?.list[0].Combo
      ) {
        let newCombo = JSON.parse(data?.data?.list[0].Combo)
        if (newCombo && Array.isArray(newCombo) && newCombo.length > 0) {
          let Selected = []
          for (let item of newCombo) {
            if (item.Id) Selected.push(item.Id)
            if (item.addfee) Selected.push(Number(item.addfee))
          }
          let rsSelected = await CalendarAPI.bookOsSelected(Selected.toString())
          if (rsSelected?.data?.data && rsSelected?.data?.data.length > 0) {
            newCombo = newCombo.map(item => {
              let obj = { ...item }
              if (obj.Id) {
                let index = rsSelected?.data?.data.findIndex(
                  x => x.id === obj.Id
                )
                if (index > -1) {
                  obj.Id = {
                    ...rsSelected?.data?.data[index],
                    label: rsSelected?.data?.data[index].text,
                    value: rsSelected?.data?.data[index].id
                  }
                }
              }
              if (obj.addfee) {
                let index = rsSelected?.data?.data.findIndex(
                  x => x.id === Number(obj.addfee)
                )
                if (index > -1) {
                  obj.addfee = {
                    ...rsSelected?.data?.data[index],
                    label: rsSelected?.data?.data[index].text,
                    value: rsSelected?.data?.data[index].id
                  }
                }
              }
              return obj
            })

            Combos = newCombo
          }
        }
      }

      return data?.data?.list && data?.data?.list.length > 0
        ? {
            ...data?.data?.list[0],
            Combo: Combos,
            Options: Options?.data || [
              {
                Title: '',
                ProdID: ''
              }
            ]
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
          'RenewDate',
          data?.RenewDate
            ? moment(data?.RenewDate, 'YYYY-MM-DD HH:mm').toDate()
            : new Date()
        )
        if (data.Combo) {
          setValue('Combo', data.Combo)
        }

        setValue('IsOptions', data.Options && data.Options.length > 0)
        setValue(
          'Options',
          data.Options && data.Options.length > 0
            ? data.Options.map(x => ({
                Title: x.Opt1,
                ProdID: {
                  label: x.Target?.Title || x.TargetCode,
                  value: x.Target?.ID || x.TargetCode,
                  DynamicID: x.TargetCode
                }
              }))
            : [
                {
                  Title: '',
                  ProdID: ''
                }
              ]
        )
        setValue(
          'IsDisplayPrice',
          data?.IsDisplayPrice && Number(data?.IsDisplayPrice) > 0
        )

        setValue('IsPublic', data?.IsPublic && Number(data?.IsPublic) > 0)

        setValue('Qty', data?.Qty)
        setValue('TitleSEO', data?.TitleSEO || '')

        setValue('IsPartner', data?.IsPartner)

        setValue('PriceBase', data?.PriceBase || '')
        setValue('PriceProduct', data?.PriceProduct || '')

        setValue('IsCourse', data?.IsCourse || false)
        setValue('CourseNumber', data?.CourseNumber || '')
        setValue('CourseDays', data?.CourseDays || '')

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
        BonusSaleJSON = mergeBonusSaleLevels(
          BonusSaleJSON,
          data?.BonusSaleLevels
        )

        if (BonusSaleJSON && BonusSaleJSON?.some(x => x.Salary > 0)) {
          setValue('BonusSaleJSON', BonusSaleJSON)
        } else {
          setValue('BonusSaleJSON', [])
        }

        setValue('Status', data?.Status || '')
        setValue('Desc', data?.Desc || '')
        setValue('Detail', data?.Detail || '')
        setValue(
          'PhotoList',
          data?.PhotoList ? data?.PhotoList.map(x => ({ image: x })) : []
        )
      }
    },
    enabled: Boolean(visible && initialValues?.ID)
  })

  const LevelsMaterials = useQuery({
    queryKey: ['LevelsMaterials'],
    queryFn: async () => {
      const { data } = await ProdsAPI.getLevelProdId()
      return data?.data?.levels || []
    },
    enabled: visible
  })

  const addEditMutation = useMutation({
    mutationFn: async ({ bodyFormData, optionsFormData, Materials }) => {
      let rs = await ProdsAPI.addEdit(bodyFormData)
      await ProdsAPI.addEditOptions(optionsFormData)

      if (Materials?.isCreateMaterials && rs?.data?.data?.ID) {
        let product = rs?.data?.data
        let values = Materials
        let NVL = Prods && Prods.find(x => x.Title === 'Nguyên vật liệu')
        let newValues = {
          ...values,
          IsPublic:
            values?.OnStocks && values?.OnStocks.some(x => x.value === '-1')
              ? '0'
              : '1',
          Type: NVL?.ID || MenuActive?.ID || '',
          Types: NVL?.ID || MenuActive?.ID || '',
          OnStocks: values?.OnStocks
            ? values?.OnStocks.filter(x => x.value !== '-1')
                .map(x => x.value)
                .toString()
            : '',
          Meta: {
            ByDomain: {},
            comProdIDs: '',
            otherUnit: [
              {
                ProdID: product?.ID,
                ProdTitle: product?.Title,
                ProdUnit: product?.StockUnit,
                Qty: values.Qty
              }
            ]
          },
          Manu: values?.Manu?.value || '',
          KpiType: values?.KpiType?.value || '',
          PhotoList: values?.PhotoList
            ? values?.PhotoList.map(x => x.image)
            : [],
          IsNVL: true,
          Title: values?.Title + ` (${values?.StockUnit || 'NVL'})`,
          PriceBase: 0,
          PriceProduct: 0
        }

        var bodyMaterialsFormData = new FormData()
        for (const property in newValues) {
          if (property === 'id') {
            bodyMaterialsFormData.append(property, newValues[property])
          } else if (
            property === 'OtherUnit' ||
            property === 'isCreateMaterials'
          ) {
          } else if (typeof newValues[property] === 'object') {
            bodyMaterialsFormData.append(
              `[${property}]`,
              JSON.stringify(newValues[property])
            )
          } else if (property === 'Desc' || property === 'Detail') {
            bodyMaterialsFormData.append(
              `[${property}]`,
              encodeURI(newValues[property])
            )
          } else {
            bodyMaterialsFormData.append(`[${property}]`, newValues[property])
          }
        }
        await await ProdsAPI.addEdit(bodyMaterialsFormData)
      }

      await queryClient.invalidateQueries({
        queryKey: ['ListProdsProducts']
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
    if (initialProductsID?.data?.RenewDate) {
      if (
        moment(initialProductsID?.data?.RenewDate).format(
          'MM/DD/YYYY HH:mm'
        ) === newValues.RenewDate
      ) {
        delete newValues.RenewDate
      }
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
              if (
                Number(obj.baohanh.slg_bh_toi_da) === '-1' ||
                obj.baohanh.max_buoi === '-1'
              ) {
                obj.baohanh.slg_bh_toi_da = 1000
                obj.baohanh.unlimit ??= []
                obj.baohanh.unlimit.push('slg_bh_toi_da')
              } else {
                obj.baohanh.slg_bh_toi_da =
                  obj.baohanh.bh && obj.baohanh.slg_bh_toi_da === ''
                    ? 0
                    : obj.baohanh.slg_bh_toi_da
              }
              if (obj.baohanh.tg_bh === '-1' || obj.baohanh.max_bh === '-1') {
                obj.baohanh.tg_bh = 36500
                obj.baohanh.unlimit ??= []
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
      newValues.Combo = ''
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

    var optionsFormData = new FormData()
    optionsFormData.append('did', values.DynamicID)
    optionsFormData.append('set', '1')
    for (let i of values?.Options || []) {
      if (i.ProdID && i.Title) {
        optionsFormData.append(
          `[${i.Title},]`,
          i.ProdID?.DynamicID || i.ProdID?.DynamicID_1
        )
      }
    }

    let newMaterials = {
      ...values.Materials,
      isCreateMaterials: values.isCreateMaterials,
      PriceBase: values.PriceBase,
      PriceProduct: values.PriceProduct
    }
    newMaterials.Title = values.Title
    addEditMutation.mutate(
      {
        bodyFormData,
        optionsFormData,
        Materials: newMaterials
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

  let {
    BonusSaleJSON,
    id,
    isCreateMaterials,
    Combo,
    IsCourse,
    IsOptions,
    Title,
    StockUnit,
    Materials
  } = watch()

  const onInvalid = errors => {
    if (errors?.Title || errors?.DynamicID) {
      setSelectedIndex(0)
      return
    }
    setSelectedIndex(1)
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
              className="fixed top-0 left-0 z-[1003] bg-[#f5f5f5] h-full w-full flex flex-col"
              autoComplete="off"
              onKeyDown={e => {
                if (e.key === 'Enter') e.preventDefault()
              }}
            >
              <div className="flex justify-between p-4 bg-white border-b sm:px-8 sm:py-6 border-separator">
                <div className="flex items-center">
                  <div
                    className="flex items-center justify-center h-full pr-4 cursor-pointer"
                    onClick={onHide}
                  >
                    <ArrowSmallLeftIcon className="w-7 sm:w-8" />
                  </div>
                  <div className="flex items-center text-xl font-semibold sm:text-2xl lg:text-3xl">
                    {initialValues?.ID
                      ? 'Chỉnh sửa sản phẩm'
                      : 'Thêm mới sản phẩm'}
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
                  <Button
                    loading={addEditMutation.isLoading}
                    disabled={addEditMutation.isLoading}
                    type="submit"
                    className="relative flex items-center h-12 px-6 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                  >
                    {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                  </Button>
                </div>
              </div>
              {(
                initialValues?.ID
                  ? initialProductsID?.isLoading
                  : initialProducts?.isLoading
              ) ? (
                <div className="relative grow">
                  <LoadingComponentFull bgClassName="bg-white" loading={true} />
                </div>
              ) : (
                <div className="overflow-auto xl:py-6 grow sm:p-4" ref={elRef}>
                  <Tab.Group
                    selectedIndex={selectedIndex}
                    onChange={setSelectedIndex}
                    manual
                  >
                    <div className="flex flex-col w-full mx-auto max-w-7xl xl:flex-row sm:gap-4 xl:gap-6">
                      {ReadCate?.hasRight && (
                        <StickyBox style={{ zIndex: 1000 }}>
                          <div className="xl:w-[300px] sticky z-10 top-0 mx-auto">
                            <Tab.List className="sm:border border-b border-separator sm:border-[#e5e5e5] bg-white sm:rounded-xl px-4 py-3 sm:py-4 flex xl:flex-col gap-1.5 overflow-auto shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                              {[
                                {
                                  Title: 'Thông tin cơ bản',
                                  hasRight: ReadCate?.hasRight
                                },
                                {
                                  Title: 'Thông tin trên WEB / APP',
                                  hasRight: ReadApp_type?.hasRight
                                }
                                // {
                                //   Title: 'Nâng cao',
                                //   hasRight: ReadApp_type?.hasRight
                                // }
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

                      <Tab.Panels className="flex-1 w-full min-w-0 p-4 mx-auto sm:p-0">
                        {ReadCate?.hasRight && (
                          <>
                            <Tab.Panel>
                              <m.div
                                key={`panel-basic-${selectedIndex}`}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                              >
                                <div className="flex flex-col gap-5">
                                  <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                    <div className="flex items-center gap-2 mb-4">
                                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-primarylight text-primary">
                                        <TagIcon className="w-[22px]" />
                                      </div>
                                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                        Thông tin cơ bản
                                      </div>
                                    </div>
                                    <div>
                                      <div className="mb-4 last:mb-0">
                                        <div className="font-number">
                                          Tên sản phẩm *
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
                                                placeholder="Nhập tên sản phẩm"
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

                                      <div className="grid grid-cols-1 gap-4 mb-4 xl:grid-cols-2 last:mb-0">
                                        <div>
                                          <div className="font-number">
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
                                                <div className="relative">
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
                                                  <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-base text-lg pointer-events-none text-muted2">
                                                    ₫
                                                  </div>
                                                </div>
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div>
                                          <div className="font-number">
                                            Giá nhập
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name={`PriceBase`}
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <div className="relative">
                                                  {id && DelApp?.hasRight ? (
                                                    <Input
                                                      placeholder="*********"
                                                      value="************"
                                                      readOnly
                                                      disabled
                                                    />
                                                  ) : (
                                                    <InputNumber
                                                      thousandSeparator={true}
                                                      value={field.value}
                                                      placeholder="Nhập số tiền"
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
                                                  <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-base text-lg pointer-events-none text-muted2">
                                                    ₫
                                                  </div>
                                                </div>
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div>
                                          <div className="font-number">
                                            Mã sản phẩm *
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
                                          <div className="font-number">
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

                                      {!id && (
                                        <>
                                          <div className="mb-4 border border-gray-300 border-dashed rounded last:mb-0">
                                            <div className="relative px-4 py-4">
                                              <Controller
                                                name="isCreateMaterials"
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <div className="flex items-center gap-3 font-number">
                                                    <Switch
                                                      checked={field?.value}
                                                      onChange={e => {
                                                        field.onChange(e)
                                                        if (e) {
                                                          setValue(
                                                            'Materials.Title',
                                                            watch('Title')
                                                          )
                                                          setValue(
                                                            'Materials.DynamicID',
                                                            'NVL' +
                                                              watch('DynamicID')
                                                          )
                                                        }
                                                      }}
                                                      className={clsx(
                                                        'relative inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2  focus-visible:ring-white/75',
                                                        field?.value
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
                                                          field?.value
                                                            ? 'translate-x-5'
                                                            : 'translate-x-0'
                                                        )}
                                                      />
                                                    </Switch>
                                                    <div>
                                                      Sản phẩm này có được sử
                                                      dụng làm Nguyên liệu tiêu
                                                      hao trong quá trình làm
                                                      dịch vụ không?
                                                    </div>
                                                  </div>
                                                )}
                                              />
                                              <Tooltip
                                                overlayClassName="text-white dark:text-dark-light z-[1004]"
                                                placement="top"
                                                trigger={['hover']}
                                                overlay={
                                                  <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                    Tự động tạo mã NVL để tính
                                                    toán tiêu hao khi thực hiện
                                                    dịch vụ liên quan đến sản
                                                    phẩm này, giúp theo dõi tồn
                                                    kho NVL hiệu quả.
                                                  </div>
                                                }
                                                align={{
                                                  offset: [9, 0]
                                                }}
                                              >
                                                <QuestionMarkCircleIcon className="absolute w-6 cursor-pointer text-warning right-4 top-2/4 -translate-y-2/4" />
                                              </Tooltip>
                                            </div>
                                            {isCreateMaterials && (
                                              <div className="p-4 border-t border-gray-300 border-dashed">
                                                <div className="mb-4 col-span-2 flex items-center py-3 px-4 gap-3 border rounded-lg bg-infolight border-[#c7d2fe] text-info text-sm">
                                                  <div>
                                                    <InformationCircleIcon className="w-6" />
                                                  </div>
                                                  <div className="font-number text-[14px] flex-1">
                                                    Hệ thống sẽ tạo tự động 1 mã
                                                    nguyên liệu tiêu hao với đơn
                                                    vị và tỉ lệ chuyển đổi tử
                                                    sản phẩm.
                                                  </div>
                                                </div>
                                                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                                                  <div>
                                                    <div className="font-number">
                                                      Đơn vị tính của NL tiêu
                                                      hao
                                                    </div>
                                                    <div className="mt-1">
                                                      <Controller
                                                        name="Materials.StockUnit"
                                                        control={control}
                                                        render={({
                                                          field: {
                                                            ref,
                                                            ...field
                                                          },
                                                          fieldState
                                                        }) => (
                                                          <SelectMeasure
                                                            value={field.value}
                                                            onChange={val => {
                                                              field.onChange(
                                                                val
                                                                  ? val.value
                                                                  : ''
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
                                                              menuPortal:
                                                                base => ({
                                                                  ...base,
                                                                  zIndex: 9999
                                                                })
                                                            }}
                                                          />
                                                        )}
                                                      />
                                                    </div>
                                                  </div>
                                                  <div>
                                                    <div className="font-number">
                                                      Tỉ lệ quy đổi
                                                    </div>
                                                    <div className="mt-1">
                                                      <Controller
                                                        name={`Materials.Qty`}
                                                        control={control}
                                                        render={({
                                                          field: {
                                                            ref,
                                                            ...field
                                                          },
                                                          fieldState
                                                        }) => (
                                                          <InputNumber
                                                            thousandSeparator={
                                                              false
                                                            }
                                                            value={field.value}
                                                            placeholder="Nhập số lượng"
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

                                                  <div className="col-span-2 text-sm font-number text-muted2">
                                                    {StockUnit &&
                                                    StockUnit &&
                                                    Materials?.Qty &&
                                                    Materials?.StockUnit ? (
                                                      <>
                                                        1 {Title} ({StockUnit})
                                                        = {Materials?.Qty}(
                                                        {Materials?.StockUnit}){' '}
                                                        {Title}
                                                      </>
                                                    ) : (
                                                      <>
                                                        1 sữa rửa mặt (chai) =
                                                        500 (ml) sữa rửa mặt (
                                                        theo các giá trị đã nhập
                                                        )
                                                      </>
                                                    )}
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </>
                                      )}
                                      <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-2 last:mb-0">
                                        <div>
                                          <div className="font-number">
                                            Phân loại nhóm sản phẩm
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
                                                  TypeOf="SP"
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
                                                      Type="SP"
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
                                                      placeholder="Chọn nhóm sản phẩm"
                                                      noOptionsMessage={() =>
                                                        'Chưa có nhóm sản phẩm.'
                                                      }
                                                      createOptionPosition="first"
                                                      isValidNewOption={(
                                                        inputValue,
                                                        selectValue,
                                                        options
                                                      ) => {
                                                        const value = inputValue
                                                          ?.trim()
                                                          .toLowerCase()

                                                        if (!value) return false

                                                        const isExisted =
                                                          options.some(
                                                            option =>
                                                              option.label
                                                                ?.trim()
                                                                .toLowerCase() ===
                                                              value
                                                          )

                                                        return !isExisted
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
                                        <div>
                                          <div className="font-number">
                                            Nhãn hàng / Thương hiệu
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name="Manu"
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <PickerAddCategories
                                                  TypeOf="NH"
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
                                                      Type="NH"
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
                                                      placeholder="Chọn nhãn hàng, thương hiệu"
                                                      noOptionsMessage={() =>
                                                        'Chưa có nhãn hàng, thương hiệu.'
                                                      }
                                                      createOptionPosition="first"
                                                      isValidNewOption={(
                                                        inputValue,
                                                        selectValue,
                                                        options
                                                      ) => {
                                                        const value = inputValue
                                                          ?.trim()
                                                          .toLowerCase()

                                                        if (!value) return false

                                                        const isExisted =
                                                          options.some(
                                                            option =>
                                                              option.label
                                                                ?.trim()
                                                                .toLowerCase() ===
                                                              value
                                                          )

                                                        return !isExisted
                                                      }}
                                                      formatCreateLabel={val => (
                                                        <span className="text-primary">
                                                          Tạo mới nhãn hàng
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
                                    </div>
                                  </div>
                                  <Disclosure
                                    initialState={
                                      initialProductsID?.data?.Qty > 0 ||
                                      Boolean(initialProductsID?.data?.TitleSEO)
                                    }
                                  >
                                    {({ isOpen, toggle }) => (
                                      <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                        <div className="flex items-center justify-between mb-4">
                                          <div className="flex items-center gap-2">
                                            <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 text-green-600 rounded-lg bg-green-50">
                                              <BuildingLibraryIcon className="w-[22px]" />
                                            </div>
                                            <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                              Thuế
                                            </div>
                                          </div>
                                          <div
                                            className={clsx(
                                              'relative flex items-center justify-center w-10 h-10 border border-[#e5e5e5] rounded-full cursor-pointer hover:bg-gray-100 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                                              isOpen && 'bg-gray-50'
                                            )}
                                            onClick={toggle}
                                          >
                                            <ChevronDownIcon
                                              className={clsx(
                                                'absolute w-5 top-2.5 transform transition-transform duration-200',
                                                isOpen ? 'rotate-180' : ''
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div>
                                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div
                                              className={clsx(
                                                !isOpen && 'sm:col-span-2'
                                              )}
                                            >
                                              <div className="font-number">
                                                Thuế VAT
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
                                            {isOpen && (
                                              <>
                                                <div>
                                                  <div className="font-number">
                                                    Thuế tiêu thụ đặc biệt
                                                  </div>
                                                  <div className="mt-1">
                                                    <Controller
                                                      name={`Qty`}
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
                                                              floatValue <=
                                                                100 ||
                                                              value === ''
                                                            }
                                                          />
                                                          {field.value !==
                                                            '' && (
                                                            <div className="absolute top-0 flex items-center h-full text-xs text-gray-600 pointer-events-none right-4">
                                                              %
                                                            </div>
                                                          )}
                                                        </div>
                                                      )}
                                                    />
                                                  </div>
                                                </div>
                                                <div className="col-span-2">
                                                  <div className="font-number">
                                                    Tên khác dùng khi xuất hóa
                                                    đơn VAT
                                                  </div>
                                                  <div className="mt-1">
                                                    <Controller
                                                      name={`TitleSEO`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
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
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </Disclosure>

                                  <Disclosure
                                    initialState={
                                      initialProductsID?.data?.BonusSale2 > 0 ||
                                      initialProductsID?.data?.KpiType > 0 ||
                                      initialProductsID?.data?.TIP > 0
                                    }
                                  >
                                    {({ isOpen, toggle }) => (
                                      <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                        <div className="flex items-center justify-between mb-4">
                                          <div className="flex items-center gap-2">
                                            <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-amber-50 text-amber-600">
                                              <CurrencyDollarIcon className="w-[22px]" />
                                            </div>
                                            <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                              {GlobalConfig?.Admin
                                                ?.hoa_hong_tu_van ||
                                                'Hoa hồng tư vấn'}
                                            </div>
                                          </div>
                                          <div
                                            className={clsx(
                                              'relative flex items-center justify-center w-10 h-10 border border-[#e5e5e5] rounded-full cursor-pointer hover:bg-gray-100 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                                              isOpen && 'bg-gray-50'
                                            )}
                                            onClick={toggle}
                                          >
                                            <ChevronDownIcon
                                              className={clsx(
                                                'absolute w-5 top-2.5 transform transition-transform duration-200',
                                                isOpen ? 'rotate-180' : ''
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div className="flex flex-col gap-4">
                                          <div>
                                            <div>
                                              {BonusSaleJSON &&
                                              BonusSaleJSON.length > 0 ? (
                                                <div className="grid grid-cols-1 gap-4">
                                                  {fieldsBonusSale &&
                                                    fieldsBonusSale.map(
                                                      (x, i) => (
                                                        <div
                                                          className="flex flex-col sm:items-center sm:flex-row"
                                                          key={x.id}
                                                        >
                                                          <div className="font-number sm:w-[250px]">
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
                                                                  value={
                                                                    field.value
                                                                  }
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
                                                      )
                                                    )}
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
                                              )}
                                            </div>
                                            <div className="flex items-center justify-between mt-3">
                                              <div className="pr-4 font-light text-muted2 font-number">
                                                Cài đặt hoa hồng theo cấp bậc
                                                nhân viên
                                              </div>

                                              <Switch
                                                checked={
                                                  BonusSaleJSON &&
                                                  BonusSaleJSON.length > 0
                                                }
                                                onChange={e => {
                                                  if (
                                                    !LevelsMaterials?.data ||
                                                    LevelsMaterials?.data
                                                      .length === 0
                                                  ) {
                                                    toast.warning(
                                                      'Vui lòng cài đặt cấp bậc nhân viên.'
                                                    )
                                                  } else {
                                                    if (e) {
                                                      setValue(
                                                        'BonusSaleJSON',
                                                        LevelsMaterials?.data.map(
                                                          x => ({
                                                            Level: x,
                                                            Salary: ''
                                                          })
                                                        )
                                                      )
                                                      setValue('BonusSale', '')
                                                    } else {
                                                      setValue(
                                                        'BonusSaleJSON',
                                                        ''
                                                      )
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
                                          {isOpen && (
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
                                                  <div className="flex items-end font-number">
                                                    <span>
                                                      Hoa hồng tư vấn khách hàng
                                                      mới
                                                    </span>
                                                    <Tooltip
                                                      overlayClassName="text-white dark:text-dark-light z-[1004]"
                                                      placement="top"
                                                      trigger={['hover']}
                                                      overlay={
                                                        <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                          Trường hợp KH mới -
                                                          nhân viên tư vấn sẽ
                                                          được % cao hơn bạn sẽ
                                                          setup mức hoa hồng
                                                          khách mới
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
                                                </div>
                                              )}

                                              <div>
                                                <div className="flex items-end font-number">
                                                  <span>Nhóm KPI</span>
                                                  <Tooltip
                                                    overlayClassName="text-white dark:text-dark-light z-[1004]"
                                                    placement="top"
                                                    trigger={['hover']}
                                                    overlay={
                                                      <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                        Phân loại KPI cho NVL để
                                                        sau tính tổng doanh thu
                                                        theo nhóm để thưởng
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
                                              <div className="col-span-2">
                                                <div className="font-number">
                                                  TIP
                                                </div>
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
                                                          thousandSeparator={
                                                            true
                                                          }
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
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </Disclosure>
                                </div>
                                <div>
                                  {isAdvance && (
                                    <div className="flex flex-col gap-5 mt-5">
                                      <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                        <div className="flex items-center gap-2 mb-4">
                                          <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-pink-50 text-pink-700">
                                            <Square3Stack3DIcon className="w-[22px]" />
                                          </div>
                                          <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                            Cài đặt COMBO
                                          </div>
                                        </div>
                                        <div>
                                          <div>
                                            <RenderCombos
                                              addMoreItemsToComboPrompt="Bạn muốn chọn thêm sảm phẩm, thẻ tiền vào combo ?"
                                              fieldsCombos={fieldsCombos}
                                              removeCombos={removeCombos}
                                              activeType={true}
                                            />
                                          </div>
                                          {Combo?.length > 1 && (
                                            <div className="mt-3.5 font-light text-warning flex gap-2">
                                              <ExclamationTriangleIcon className="float-left w-6" />
                                              <div className="flex-1 text-[14px]">
                                                Vui lòng nhập giá buổi trong
                                                combo để hệ thống tính toán
                                                chính xác doanh số dịch vụ - Giá
                                                thực tế từng buổi trong combo
                                                sau khi đã giảm so với mua lẻ.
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
                                                    tinh_han_bh:
                                                      'ngay_kich_hoat',
                                                    unlimit: []
                                                  },
                                                  isService: 0,
                                                  qty: '',
                                                  price: ''
                                                })
                                              }}
                                            >
                                              <PlusCircleIcon className="w-5" />
                                              <span className="pl-1.5">
                                                Thêm mới mặt hàng
                                              </span>
                                            </button>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                        <div className="flex items-center gap-2">
                                          <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-[#f5f4f4] text-[#222]">
                                            <Cog6ToothIcon className="w-[22px]" />
                                          </div>
                                          <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                            Cài đặt khác
                                          </div>
                                        </div>
                                        <div className="flex flex-col gap-4 mt-6">
                                          <div>
                                            <div className="font-number">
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
                                                              x =>
                                                                x.value === '*'
                                                            )
                                                          )
                                                        } else if (
                                                          val.some(
                                                            x =>
                                                              x.value === '-1'
                                                          ) &&
                                                          field?.value?.findIndex(
                                                            x =>
                                                              x.value === '-1'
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
                                            <div className="font-number">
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
                                            <div className="font-light text-muted2 mt-1.5 text-sm font-number">
                                              Trung bình sử dụng trong 60 ngày
                                              sẽ hết 1 sản phẩm, để gần ngày hết
                                              hạn nhân viên sẽ tiếp cận để Up
                                              Sale
                                            </div>
                                          </div>
                                          <div className="flex flex-col gap-4">
                                            <div className="flex items-center gap-3">
                                              <Controller
                                                name={`IsCourse`}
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

                                              <div className="font-number">
                                                Bật để áp dụng cho khóa học, phí
                                                hoặc sản phẩm không quản lý tồn
                                                kho.
                                              </div>
                                            </div>
                                            {IsCourse && (
                                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <div className="col-span-2 flex py-3 px-4 gap-3 border rounded-lg bg-infolight border-[#c7d2fe] text-info text-sm">
                                                  <div className="pt-1.5">
                                                    <InformationCircleIcon className="w-6" />
                                                  </div>
                                                  <div className="font-number text-[14px] flex-1 pr-4">
                                                    Các thông tin dưới đây chỉ
                                                    áp dụng cho sản phẩm là
                                                    <b className="pl-1">
                                                      khóa học
                                                    </b>
                                                    .
                                                    <div className="italic opacity-80">
                                                      (*) Nếu không phải khóa
                                                      học, bạn có thể bỏ qua.
                                                    </div>
                                                  </div>
                                                </div>
                                                <div>
                                                  <div className="font-number">
                                                    Số buổi khoá học
                                                  </div>
                                                  <div className="mt-1">
                                                    <Controller
                                                      name={`CourseNumber`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
                                                        fieldState
                                                      }) => (
                                                        <InputNumber
                                                          thousandSeparator={
                                                            false
                                                          }
                                                          value={field.value}
                                                          placeholder="Nhập số buổi"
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
                                                    />
                                                  </div>
                                                </div>
                                                <div>
                                                  <div className="font-number">
                                                    Số ngày đào tạo
                                                  </div>
                                                  <div className="mt-1">
                                                    <Controller
                                                      name={`CourseDays`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
                                                        fieldState
                                                      }) => (
                                                        <InputNumber
                                                          thousandSeparator={
                                                            false
                                                          }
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
                                                      )}
                                                    />
                                                  </div>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                          {GlobalConfig?.Admin
                                            ?.chuyennhuong_khacdiem ? (
                                            <div className="flex items-center gap-3">
                                              <Controller
                                                name={`IsPartner`}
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

                                              <div className="font-number">
                                                Bật để áp dụng sản phẩm ký gửi.
                                              </div>
                                            </div>
                                          ) : (
                                            <></>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                  <div
                                    className="flex items-center mt-5 font-medium cursor-pointer text-primary font-number"
                                    onClick={() => setIsAdvance(prev => !prev)}
                                  >
                                    {isAdvance
                                      ? 'Thu gọn cài đặt nâng cao'
                                      : 'Cài đặt nâng cao'}
                                    <div className="pt-1">
                                      <ChevronDownIcon
                                        className={clsx(
                                          'w-5 ml-1',
                                          isAdvance && 'rotate-180'
                                        )}
                                      />
                                    </div>
                                  </div>
                                </div>
                              </m.div>
                            </Tab.Panel>
                          </>
                        )}
                        {ReadApp_type?.hasRight && (
                          <>
                            <Tab.Panel>
                              <m.div
                                key={`panel-web-${selectedIndex}`}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                              >
                                <div className="flex flex-col gap-5">
                                  <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                    <div className="flex items-center gap-2 mb-6">
                                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-primarylight text-primary">
                                        <GlobeAltIcon className="w-[22px]" />
                                      </div>
                                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                        Thông tin trên WEBSITE / APP
                                      </div>
                                    </div>
                                    <div>
                                      <div className="mb-4 last:mb-0">
                                        <div className="font-number">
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
                                                  href={toAbsolutePath(
                                                    img.image
                                                  )}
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
                                        <div className="font-number">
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
                                        <div className="font-number">Mô tả</div>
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
                                        <div className="font-number">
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
                                        <div className="font-number">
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
                                                    <div className="text-base font-medium font-number">
                                                      Hiển thị trên WEB/APP
                                                    </div>
                                                    <div className="text-[#727373] font-light text-[14px]">
                                                      Bỏ tích này sản phẩm sẽ
                                                      không được hiển thị.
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
                                                    'flex w-full text-gray-900 cursor-pointer checkbox checkbox-border dark:text-gray-300'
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
                                                    <div className="text-base font-medium font-number">
                                                      Hiển thị giá trên WEB/APP
                                                    </div>
                                                    <div className="text-[#727373] font-light text-[14px]">
                                                      Bỏ tích này sản phẩm sẽ
                                                      hiện thị giá liên hệ.
                                                    </div>
                                                  </div>
                                                </label>
                                              )}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                    <div className="flex items-end justify-between">
                                      <div className="flex items-center gap-2">
                                        <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-infolight text-info">
                                          <SquaresPlusIcon className="w-[22px]" />
                                        </div>
                                        <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                          Cài đặt OPTIONS
                                        </div>
                                      </div>
                                      <div>
                                        <Controller
                                          name={`IsOptions`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <div className="flex gap-3">
                                              <div className="font-medium text-gray-700">
                                                Sản phẩm có Options
                                              </div>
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
                                            </div>
                                          )}
                                        />
                                      </div>
                                    </div>
                                    {IsOptions && (
                                      <div className="mt-6">
                                        <div>
                                          {fieldsOptions &&
                                            fieldsOptions.map((item, i) => (
                                              <div
                                                className="pb-5 mb-4 border-b border-separator last:pb-0 last:mb-0 last:border-0"
                                                key={item.id}
                                              >
                                                <div className="flex gap-4">
                                                  <div className="flex-1">
                                                    <Controller
                                                      name={`Options[${i}].Title`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
                                                        fieldState
                                                      }) => (
                                                        <div className="relative">
                                                          <Input
                                                            className="capitalize-first"
                                                            value={field.value}
                                                            errorMessageForce={
                                                              fieldState?.invalid
                                                            }
                                                            placeholder="Tên Option (Size, Màu sắc ,...)"
                                                            //errorMessage={fieldState?.error?.message}
                                                            {...field}
                                                            onChange={e => {
                                                              field.onChange(
                                                                e.target.value
                                                              )
                                                            }}
                                                          />
                                                        </div>
                                                      )}
                                                    />
                                                  </div>
                                                  <div className="flex-1">
                                                    <Controller
                                                      name={`Options[${i}].ProdID`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
                                                        fieldState
                                                      }) => (
                                                        <SelectProdsOption
                                                          className="select-control"
                                                          isClearable
                                                          value={field.value}
                                                          onChange={val => {
                                                            field.onChange(val)
                                                          }}
                                                          placeholder="Nhập tên, mã mặt hàng"
                                                        />
                                                      )}
                                                    />
                                                  </div>
                                                  <div
                                                    className="min-w-12 w-12 h-12 bg-[#f6f6f6] rounded flex items-center justify-center cursor-pointer text-danger"
                                                    onClick={() =>
                                                      removeOptions(i)
                                                    }
                                                  >
                                                    <TrashIcon className="w-5" />
                                                  </div>
                                                </div>
                                              </div>
                                            ))}
                                        </div>
                                        <div className="mt-6">
                                          <button
                                            className="h-10 items-center flex border border-[#d3d3d3] rounded-full px-4 text-sm"
                                            type="button"
                                            onClick={() =>
                                              appendOptions({
                                                ProdID: '',
                                                Title: ''
                                              })
                                            }
                                          >
                                            <PlusCircleIcon className="w-5" />
                                            <span className="pl-1.5">
                                              Thêm mới Option
                                            </span>
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </m.div>
                            </Tab.Panel>
                          </>
                        )}
                      </Tab.Panels>
                    </div>
                  </Tab.Group>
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

export default PickerAddEdit
