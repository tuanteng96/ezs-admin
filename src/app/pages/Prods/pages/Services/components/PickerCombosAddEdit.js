/* eslint-disable react/jsx-no-target-blank */

import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowSmallLeftIcon,
  BanknotesIcon,
  BuildingLibraryIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  CreditCardIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  GlobeAltIcon,
  HeartIcon,
  InformationCircleIcon,
  PlusCircleIcon,
  QuestionMarkCircleIcon,
  TagIcon,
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
import Disclosure from 'src/_ezs/partials/Disclosure'

const schemaAddEdit = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên sản phẩm'),
    DynamicID: yup.string().required('Vui lòng nhập mã sản phẩm')
  })
  .required()

let OptionsExpiry = [
  { label: '1 ngày', value: 1 },
  { label: '7 ngày', value: 7 },
  { label: '1 tháng', value: 30 },
  { label: '3 tháng', value: 90 },
  { label: '9 tháng', value: 270 },
  { label: '1 năm', value: 365 },
  { label: 'Không giới hạn', value: 9999 },
  { label: 'Tự nhập số ngày', value: '-2' }
]

let OptionSsessionPrice = [
  {
    label: 'Giá bán/Số buổi niêm yết, Giá trị buổi tặng = giá trị buổi thường',
    value: '1'
  },
  { label: 'Giá bán/Số buổi niêm yết, Giá trị buổi tặng = 0', value: '2' },
  { label: 'Giá bán/(số buổi niêm yết + số buổi tặng)', value: '3' }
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
  OptionsInDays: 365,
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

function PickerCombosAddEdit({ children, initialValues, RootActive }) {
  const [visible, setVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [activeStep, setActiveStep] = useState(0)
  const [isSalaryAuto, setIsSalaryAuto] = useState(false)
  const [isSalaryManual, setIsSalaryManual] = useState(false)
  const [isSalaryTouched, setIsSalaryTouched] = useState(false)
  const [isAdvance, setIsAdvance] = useState(false)

  let elRef = useRef()

  let { MenuActive, SubActive } = useProds()

  const { Stocks } = useAuth()
  const { GlobalConfig } = useLayout()

  const { ReadApp_type, ReadCate } = useRoles(['ReadApp_type', 'ReadCate'])

  const queryClient = useQueryClient()

  const methods = useForm({
    defaultValues,
    resolver: yupResolver(schemaAddEdit)
  })

  const { control, handleSubmit, reset, setValue, watch, setError } = methods

  let { BonusSaleJSON, Combo, _USERLEVEL, OptionsInDays } = watch()

  const hasSalaryFromUserLevels = ul =>
    ul && ul.length > 0 ? ul.some(item => Number(item?.Salary || 0) > 0) : false

  const isSalary = isSalaryTouched ? isSalaryManual : isSalaryAuto

  const applyAutoSalaryState = ({ force, ul, bonus, bonusExtra } = {}) => {
    if (typeof force === 'boolean') {
      setIsSalaryAuto(force)
      return
    }

    const hasSalary =
      hasSalaryFromUserLevels(ul) ||
      Number(bonus || 0) > 0 ||
      Number(bonusExtra || 0) > 0

    setIsSalaryAuto(hasSalary)
  }

  const applyManualSalaryState = value => {
    setIsSalaryTouched(true)
    setIsSalaryManual(value)
  }

  const resetSalaryState = ({ auto = false } = {}) => {
    setIsSalaryTouched(false)
    setIsSalaryManual(false)
    setIsSalaryAuto(auto)
  }

  const comboWithRoot =
    Combo && Array.isArray(Combo) ? Combo.filter(x => x?.Id) : []
  const rootChangeId = (() => {
    if (comboWithRoot.length !== 1 || !comboWithRoot[0]?.Id) return ''

    const selectedId = comboWithRoot[0].Id
    if (typeof selectedId === 'object') {
      return selectedId?.value || selectedId?.id || ''
    }

    return selectedId
  })()

  const canLoadRootsChange = Boolean(
    visible &&
      !initialValues?.ID &&
      comboWithRoot.length === 1 &&
      comboWithRoot[0]?.Id &&
      rootChangeId !== ''
  )

  const rootId = initialValues?.ID
    ? initialValues?.Root?.ID || ''
    : rootChangeId
  const canLoadRoots = Boolean(
    (visible && initialValues?.ID && initialValues?.Root?.ID) ||
      canLoadRootsChange
  )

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
      resetSalaryState()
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
      resetSalaryState({ auto: true })
      reset({
        ...defaultValues,
        Type: SubActive || '',
        Types: MenuActive?.ID
      })
      if (RootActive) {
        setValue('Combo[0].Id', {
          ...RootActive,
          label: `${RootActive.Title} (DV)`,
          value: RootActive.ID
        })
        setValue('Combo[0].qty', 1)
        setValue('Combo[0].isService', RootActive.IsService ? 1 : 0)
        setValue('Type', {
          label: RootActive.TypeTitle,
          value: RootActive.Types
        })
        setActiveStep(1)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    if (elRef && elRef.current) {
      elRef.current.scrollTo(0, 0)
    }
  }, [selectedIndex])

  useEffect(() => {
    if (!Combo || Combo.length === 0) {
      if (!initialValues?.ID) {
        applyAutoSalaryState({ force: true })
      }
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Combo, initialValues])

  const onHide = () => {
    setVisible(false)

    //Reset
    resetSalaryState()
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
              max_bh:
                Number(x.baohanh?.tg_bh) > 0 &&
                Number(x.baohanh?.tg_bh) !== 36500
                  ? '1'
                  : '-1',
              max_buoi:
                Number(x.baohanh?.slg_bh_toi_da) > 0 &&
                Number(x.baohanh?.slg_bh_toi_da) !== 1000
                  ? '1'
                  : '-1'
            },
            qty: x.qty === '' ? 1 : x.qty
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
        setValue('Bonus', data?.Bonus || '')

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
          ? JSON.parse(data.BonusSaleJSON)?.filter(
              item => Object.keys(item).length > 0
            )
          : null

        if (
          BonusSaleJSON &&
          BonusSaleJSON.length > 0 &&
          BonusSaleJSON.some(x => x.Salary)
        ) {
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
        if (data?.InDays) {
          let index = OptionsExpiry.findIndex(x => x.value === data?.InDays)
          if (index > -1) {
            setValue('InDays', data?.InDays)
            setValue('OptionsInDays', data?.InDays)
          } else {
            setValue('InDays', data?.InDays)
            setValue('OptionsInDays', '-2')
          }
        }

        applyAutoSalaryState({
          ul: LevelsSalary?.data?.ul,
          bonus: data?.Bonus,
          bonusExtra: data?.BonusExtra
        })
      }
    },
    enabled: Boolean(visible && initialValues?.ID)
  })

  const LevelsSalary = useQuery({
    queryKey: ['LevelsSalary', initialValues?.ID],
    queryFn: async () => {
      const { data } = await ProdsAPI.getLevelProdId(initialValues?.ID || 0)
      return {
        Levels: data?.data?.levels || [],
        ul: data?.data?.ul || []
      }
    },
    onSuccess: ({ ul }) => {
      applyAutoSalaryState({
        ul,
        bonus: initialServicesID?.data?.Bonus,
        bonusExtra: initialServicesID?.data?.BonusExtra
      })

      if (
        initialValues?.ID &&
        ul &&
        ul.length > 0 &&
        ul.some(x => x.Salary > 0)
      ) {
        setValue('_USERLEVEL', ul)
      }
    },
    enabled: visible
  })

  const Roots = useQuery({
    queryKey: ['Roots', rootId],
    queryFn: async () => {
      const { data } = await ProdsAPI.getLevelProdId(rootId || 0)
      let Root = null
      if (rootId) {
        let { data: RootData } = await ProdsAPI.getEditProdId({
          key: rootId,
          foredit: rootId
        })
        Root =
          RootData?.data?.list && RootData?.data?.list.length > 0
            ? RootData?.data?.list[0]
            : null
      }

      return {
        Levels: data?.data?.levels || [],
        ul: data?.data?.ul || [],
        BonusExtra: Root?.BonusExtra || 0,
        Bonus: Root?.Bonus || 0
      }
    },
    onSuccess: () => {
      if (canLoadRootsChange) {
        applyAutoSalaryState({ force: false })
      }
    },
    enabled: canLoadRoots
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

    if (initialServicesID?.data?.RenewDate) {
      if (
        moment(initialServicesID?.data?.RenewDate).format(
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
  console.log(watch())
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
              <div className="flex justify-between p-4 bg-white border-t backdrop-blur-lg border-white/20 sm:px-8 sm:py-6">
                <div className="flex items-center">
                  <div
                    className="flex items-center justify-center h-full pr-4 cursor-pointer"
                    onClick={() => {
                      if (activeStep === 0 || initialValues?.ID || RootActive) {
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
                      ? 'Chỉnh sửa dịch vụ'
                      : 'Thêm mới thẻ liệu trình'}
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
                          let index = Combo.findIndex(x => x.Id)
                          if (index > -1) {
                            setValue('Type', {
                              label: Combo[index].Id?.TypeTitle,
                              value: Combo[index].Id?.Types
                            })
                          }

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
              {(
                initialValues?.ID
                  ? initialServicesID?.isLoading || Roots.isLoading
                  : initialServices?.isLoading
              ) ? (
                <div className="relative grow">
                  <LoadingComponentFull bgClassName="bg-white" loading={true} />
                </div>
              ) : (
                <div
                  className="relative overflow-auto grow xl:py-6 sm:p-4"
                  ref={elRef}
                >
                  {activeStep === 0 && (
                    <div>
                      <div className="w-full mx-auto xl:max-w-5xl">
                        <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                          <div className="mb-4 font-number">
                            <div className="flex items-center gap-2">
                              <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-primarylight text-primary">
                                <HeartIcon className="w-[22px]" />
                              </div>
                              <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                Thiết lập dịch vụ
                              </div>
                            </div>
                            <div className="flex items-center py-3 px-4 gap-3 border rounded-lg bg-infolight border-[#c7d2fe] text-info text-sm mt-4">
                              <div className="pt-1">
                                <InformationCircleIcon className="w-6" />
                              </div>
                              <div className="font-number text-[14px] flex-1">
                                Vui lòng chọn dịch vụ và số buổi (ví dụ: 3 buổi,
                                5 buổi). Nếu thẻ liệu trình bao gồm nhiều dịch
                                vụ khác nhau, vui lòng bấm
                                <b className="px-1 italic">
                                  “Thêm mới dịch vụ”
                                </b>
                                để thêm dịch vụ bên dưới.
                              </div>
                            </div>
                          </div>

                          <RenderCombos
                            addMoreItemsToComboPrompt="Bạn muốn chọn thêm sảm phẩm, thẻ tiền vào combo ?"
                            fieldsCombos={fieldsCombos}
                            removeCombos={removeCombos}
                            activeType={true}
                          />
                          {Combo?.length > 1 && (
                            <div className="mt-3.5 rounded-lg text-amber-600 border bg-amber-50 border-amber-200 flex items-center py-3 px-4 gap-3">
                              <ExclamationTriangleIcon className="float-left w-6" />
                              <div className="flex-1 text-[14px]">
                                Thiết lập giá từng buổi trong combo để hệ thống
                                tính toán doanh số dịch vụ chính xác theo đơn
                                giá thực tế sau giảm giá.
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
                    </div>
                  )}
                  {activeStep === 1 && (
                    <div>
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

                          <Tab.Panels className="flex-1 w-full p-4 mx-auto sm:p-0">
                            {ReadCate?.hasRight && (
                              <>
                                <Tab.Panel>
                                  <div className="flex flex-col gap-5">
                                    <Disclosure initialState={false}>
                                      {({ isOpen, toggle }) => (
                                        <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                              <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-primarylight text-primary">
                                                <TagIcon className="w-[22px]" />
                                              </div>
                                              <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                                Thông tin cơ bản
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
                                          <div className="mt-4">
                                            <div className="mb-4 last:mb-0">
                                              <div className="font-number">
                                                Tên thẻ liệu trình *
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
                                                      placeholder="Nhập tên thẻ liệu trình"
                                                      value={field.value}
                                                      errorMessageForce={
                                                        fieldState?.invalid
                                                      }
                                                      errorMessage={
                                                        fieldState?.error
                                                          ?.message
                                                      }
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

                                            <div
                                              className={clsx(
                                                'grid grid-cols-2 gap-4 mb-4 last:mb-0'
                                              )}
                                            >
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

                                                          if (
                                                            initialServicesID
                                                              ?.data?.ID &&
                                                            GlobalConfig?.Admin
                                                              ?.autoScaleSalaryOnPrice
                                                          ) {
                                                            const previousPrice =
                                                              Number(
                                                                field.value
                                                              )
                                                            const nextPrice =
                                                              val?.floatValue

                                                            if (
                                                              previousPrice >
                                                                0 &&
                                                              nextPrice > 0
                                                            ) {
                                                              let {
                                                                Bonus,
                                                                _USERLEVEL
                                                              } =
                                                                methods.getValues()
                                                              const inheritRoot =
                                                                !isSalary &&
                                                                !(
                                                                  Number(
                                                                    Bonus
                                                                  ) > 0
                                                                ) &&
                                                                !hasSalaryFromUserLevels(
                                                                  _USERLEVEL
                                                                ) &&
                                                                Roots?.data &&
                                                                (Number(
                                                                  Roots.data
                                                                    .Bonus
                                                                ) > 0 ||
                                                                  hasSalaryFromUserLevels(
                                                                    Roots.data
                                                                      .ul
                                                                  ))
                                                              if (inheritRoot) {
                                                                Bonus =
                                                                  Roots.data
                                                                    .Bonus
                                                                _USERLEVEL =
                                                                  Roots.data.ul.map(
                                                                    level => ({
                                                                      ...level,
                                                                      ProdID:
                                                                        initialValues?.ID ||
                                                                        0
                                                                    })
                                                                  )
                                                              }
                                                              if (
                                                                inheritRoot &&
                                                                !hasSalaryFromUserLevels(
                                                                  _USERLEVEL
                                                                )
                                                              )
                                                                _USERLEVEL = []
                                                              const scaleSalary =
                                                                salary =>
                                                                  Number(
                                                                    salary
                                                                  ) > 100
                                                                    ? Number(
                                                                        (
                                                                          (Number(
                                                                            salary
                                                                          ) /
                                                                            previousPrice) *
                                                                          nextPrice
                                                                        ).toFixed(
                                                                          2
                                                                        )
                                                                      )
                                                                    : salary

                                                              if (
                                                                Array.isArray(
                                                                  _USERLEVEL
                                                                ) &&
                                                                _USERLEVEL.length >
                                                                  0
                                                              ) {
                                                                setValue(
                                                                  'Bonus',
                                                                  '',
                                                                  {
                                                                    shouldDirty: true
                                                                  }
                                                                )
                                                              } else if (
                                                                Number(Bonus) >
                                                                  100 ||
                                                                inheritRoot
                                                              ) {
                                                                setValue(
                                                                  'Bonus',
                                                                  scaleSalary(
                                                                    Bonus || 0
                                                                  ),
                                                                  {
                                                                    shouldDirty: true
                                                                  }
                                                                )
                                                              }
                                                              if (
                                                                Array.isArray(
                                                                  _USERLEVEL
                                                                )
                                                              ) {
                                                                setValue(
                                                                  '_USERLEVEL',
                                                                  _USERLEVEL.map(
                                                                    level => ({
                                                                      ...level,
                                                                      Salary:
                                                                        Number(
                                                                          level.Salary
                                                                        ) > 100
                                                                          ? scaleSalary(
                                                                              level.Salary
                                                                            )
                                                                          : level.Salary
                                                                    })
                                                                  ),
                                                                  {
                                                                    shouldDirty: true
                                                                  }
                                                                )
                                                              }
                                                              if (inheritRoot)
                                                                applyManualSalaryState(
                                                                  true
                                                                )
                                                            }
                                                          }
                                                        }}
                                                      />
                                                    )}
                                                  />
                                                </div>
                                              </div>
                                              <div>
                                                <div className="font-number">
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
                                            </div>

                                            <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-2 last:mb-0">
                                              <div
                                                className={clsx(
                                                  isOpen && 'col-span-2'
                                                )}
                                              >
                                                <div className="font-number">
                                                  Phân loại nhóm dịch vụ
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
                                                            label:
                                                              val?.Title || '',
                                                            value: val?.ID
                                                          })
                                                        }}
                                                      >
                                                        {({ open }) => (
                                                          <SelectCategoryProds
                                                            isClearable
                                                            value={field.value}
                                                            onChange={val => {
                                                              field.onChange(
                                                                val
                                                              )
                                                            }}
                                                            Type="DV"
                                                            errorMessageForce={
                                                              fieldState?.invalid
                                                            }
                                                            menuPosition="fixed"
                                                            styles={{
                                                              menuPortal:
                                                                base => ({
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
                                                              const value =
                                                                inputValue
                                                                  ?.trim()
                                                                  .toLowerCase()

                                                              if (!value)
                                                                return false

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
                                                                  Title:
                                                                    inputValue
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
                                              {isOpen && (
                                                <div>
                                                  <div className="font-number">
                                                    Đơn vị *
                                                  </div>
                                                  <div className="mt-1">
                                                    <Controller
                                                      name="StockUnit"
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
                                              )}
                                              <div>
                                                <div className="font-number">
                                                  Hạn sử dụng
                                                </div>
                                                <div
                                                  className={clsx(
                                                    'flex gap-4 mt-1'
                                                  )}
                                                >
                                                  <div className="flex-1">
                                                    <Controller
                                                      name={`OptionsInDays`}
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
                                                          onChange={val => {
                                                            if (
                                                              val?.value ===
                                                              '-2'
                                                            ) {
                                                              setValue(
                                                                'InDays',
                                                                ''
                                                              )
                                                            }
                                                            field.onChange(
                                                              val?.value || ''
                                                            )
                                                            setValue(
                                                              'InDays',
                                                              val?.value || ''
                                                            )
                                                          }}
                                                          className="flex-1 select-control"
                                                          value={OptionsExpiry.filter(
                                                            x =>
                                                              x.value ===
                                                              field?.value
                                                          )}
                                                          classNamePrefix="select"
                                                          options={
                                                            OptionsExpiry || []
                                                          }
                                                          placeholder="Chọn chọn sử dụng"
                                                          noOptionsMessage={() =>
                                                            'Không có dữ liệu'
                                                          }
                                                        />
                                                      )}
                                                    />
                                                  </div>
                                                  {OptionsInDays === '-2' && (
                                                    <Controller
                                                      name={`InDays`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
                                                        fieldState
                                                      }) => (
                                                        <div className="relative w-[150px]">
                                                          <InputNumber
                                                            thousandSeparator={
                                                              false
                                                            }
                                                            value={field.value}
                                                            placeholder="Số ngày"
                                                            onValueChange={val =>
                                                              field.onChange(
                                                                typeof val?.floatValue !==
                                                                  'undefined'
                                                                  ? val.floatValue
                                                                  : ''
                                                              )
                                                            }
                                                          />
                                                          <div className="absolute top-0 right-0 flex items-center justify-center w-16 h-full pointer-events-none font-number text-muted">
                                                            Ngày
                                                          </div>
                                                        </div>
                                                      )}
                                                    />
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </Disclosure>

                                    <Disclosure initialState={false}>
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

                                    <Disclosure initialState={true}>
                                      {({ isOpen, toggle }) => (
                                        <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                          <div>
                                            <div className="flex items-center justify-between">
                                              <div className="flex items-center gap-2">
                                                <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-pink-50 text-pink-700">
                                                  <CreditCardIcon className="w-[22px]" />
                                                </div>
                                                <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                                  Thông tin thẻ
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
                                            {isOpen && (
                                              <div className="mt-4">
                                                {Combo?.length > 1 && (
                                                  <div className="mb-4 col-span-2 flex py-3 px-4 gap-3 border rounded-lg bg-infolight border-[#c7d2fe] text-info text-sm">
                                                    <div className="pt-1.5">
                                                      <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        strokeWidth="1.5"
                                                        stroke="currentColor"
                                                        aria-hidden="true"
                                                        data-slot="icon"
                                                        className="w-6"
                                                      >
                                                        <path
                                                          strokeLinecap="round"
                                                          strokeLinejoin="round"
                                                          d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"
                                                        />
                                                      </svg>
                                                    </div>

                                                    <div className="font-number text-[14px] flex-1 pr-4">
                                                      Vui lòng nhập giá buổi
                                                      trong combo để hệ thống
                                                      tính toán chính xác doanh
                                                      số dịch vụ - Giá thực tế
                                                      từng buổi trong combo sau
                                                      khi đã giảm so với mua lẻ.
                                                    </div>
                                                  </div>
                                                )}
                                                <div>
                                                  <RenderCombos
                                                    fieldsCombos={fieldsCombos}
                                                    removeCombos={removeCombos}
                                                    addMoreItemsToComboPrompt="Bạn muốn chọn thêm sảm phẩm, thẻ tiền vào combo ?"
                                                  />
                                                  <div className="mt-5">
                                                    <button
                                                      className="h-10 items-center flex border border-[#d3d3d3] rounded-full px-4 text-sm"
                                                      type="button"
                                                      onClick={() => {
                                                        appendCombos({
                                                          Id: '',
                                                          baohanh: {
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
                                                          price: '',
                                                          isAddfee: false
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
                                            )}
                                          </div>
                                        </div>
                                      )}
                                    </Disclosure>

                                    <Disclosure
                                      initialState={
                                        initialServicesID?.data?.BonusSale2 >
                                          0 ||
                                        initialServicesID?.data?.KpiType > 0 ||
                                        initialServicesID?.data?.TIP > 0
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
                                                    !LevelsSalary?.data
                                                      ?.Levels ||
                                                    LevelsSalary?.data
                                                      ?.Levels === 0
                                                  ) {
                                                    toast.warning(
                                                      'Vui lòng cài đặt cấp bậc nhân viên.'
                                                    )
                                                  } else {
                                                    if (e) {
                                                      setValue(
                                                        'BonusSaleJSON',
                                                        LevelsSalary?.data?.Levels.map(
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
                                                'grid gap-4 mt-4',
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
                                                      {GlobalConfig?.Admin
                                                        ?.hoa_hong_tu_van_khm ||
                                                        'Hoa hồng tư vấn khách hàng mới'}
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
                                      )}
                                    </Disclosure>
                                    {(() => {
                                      let hasCombo = false
                                      let newCombos =
                                        Combo && Combo.filter(x => x.Id)
                                      if (
                                        !initialValues?.ID &&
                                        newCombos &&
                                        newCombos.length > 1
                                      ) {
                                        hasCombo = true
                                      }

                                      return hasCombo ? (
                                        <></>
                                      ) : (
                                        <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] relative">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                              <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-infolight text-info">
                                                <BanknotesIcon className="w-[22px]" />
                                              </div>
                                              <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                                Lương nhân viên
                                              </div>
                                            </div>
                                          </div>

                                          <div className="mt-4">
                                            {(!initialServicesID?.data?.ID &&
                                              !rootChangeId) ||
                                            isSalary ||
                                            initialServicesID?.data?.Bonus >
                                              0 ||
                                            initialServicesID?.data
                                              ?.BonusExtra > 0 ||
                                            hasSalaryFromUserLevels(
                                              LevelsSalary?.data?.ul
                                            ) ? (
                                              <></>
                                            ) : (
                                              <div
                                                div
                                                className="flex items-center py-3 px-4 gap-3 border rounded-lg bg-infolight border-[#c7d2fe] text-info text-sm"
                                              >
                                                <div
                                                  className={clsx(
                                                    Combo && Combo.length > 1
                                                      ? ''
                                                      : 'pt-1.5'
                                                  )}
                                                >
                                                  <InformationCircleIcon className="w-6" />
                                                </div>
                                                <div className="font-number text-[14px] flex-1 pr-4">
                                                  {Combo && Combo.length > 1 ? (
                                                    <div>
                                                      Do thẻ có {Combo.length}{' '}
                                                      dịch vụ nên lương ca dịch
                                                      vụ sẽ tính theo dịch vụ
                                                      gốc được thực hiện.
                                                    </div>
                                                  ) : (
                                                    <div>
                                                      Lương ca dịch vụ được tính
                                                      theo cài đặt của dịch vụ
                                                      gốc. Trường hợp Thẻ dịch
                                                      vụ có cấu hình lương Tour
                                                      riêng, vui lòng chọn mục{' '}
                                                      <b>Cài đặt riêng</b>.
                                                    </div>
                                                  )}
                                                </div>
                                                {Combo && Combo.length > 1 ? (
                                                  <></>
                                                ) : (
                                                  <>
                                                    <div className="flex items-center">
                                                      <div
                                                        className="text-sm font-semibold bg-white cursor-pointer border border-[#c7d2fe] text-primary shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg text-center py-2.5 px-3.5 hover:bg-infolight transition-all"
                                                        onClick={() => {
                                                          applyManualSalaryState(
                                                            !isSalary
                                                          )
                                                        }}
                                                      >
                                                        Cài đặt riêng
                                                      </div>
                                                    </div>
                                                  </>
                                                )}
                                              </div>
                                            )}

                                            {isSalary ? (
                                              <div className="mt-4">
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
                                                              <div className="font-medium sm:w-[250px] font-number">
                                                                {x.LevelName}
                                                              </div>
                                                              <Controller
                                                                name={`_USERLEVEL[${i}].Salary`}
                                                                control={
                                                                  control
                                                                }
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
                                                  )}
                                                </div>
                                                <div className="flex items-center justify-between mt-3">
                                                  <div className="pr-4 font-light text-muted2 font-number">
                                                    Cài đặt lương theo cấp bậc
                                                    nhân viên
                                                  </div>

                                                  <Switch
                                                    checked={
                                                      _USERLEVEL &&
                                                      _USERLEVEL.length > 0
                                                    }
                                                    onChange={e => {
                                                      if (
                                                        !LevelsSalary?.data
                                                          ?.Levels ||
                                                        LevelsSalary?.data
                                                          ?.Levels?.length === 0
                                                      ) {
                                                        toast.warning(
                                                          'Vui lòng cài đặt cấp bậc nhân viên.'
                                                        )
                                                      } else {
                                                        if (e) {
                                                          setValue(
                                                            '_USERLEVEL',
                                                            LevelsSalary?.data?.Levels?.map(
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
                                                          setValue(
                                                            '_USERLEVEL',
                                                            ''
                                                          )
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
                                                    <div className="font-number">
                                                      ExtraTour
                                                    </div>
                                                    <div className="mt-1">
                                                      <Controller
                                                        name={`BonusExtra`}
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
                                                              value={
                                                                field.value
                                                              }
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
                                            ) : (
                                              <>
                                                {rootChangeId ||
                                                initialServicesID?.data?.ID ? (
                                                  <div className="mt-4">
                                                    <div>
                                                      {Roots?.data?.ul &&
                                                      Roots?.data?.ul.some(
                                                        x => x?.Salary
                                                      ) &&
                                                      Roots?.data?.ul.length >
                                                        0 ? (
                                                        <div className="grid grid-cols-1 gap-4">
                                                          {Roots?.data?.ul.map(
                                                            (x, i) => (
                                                              <div
                                                                className="flex flex-col sm:items-center sm:flex-row"
                                                                key={i}
                                                              >
                                                                <div className="font-medium sm:w-[250px] font-number">
                                                                  {x.LevelName}
                                                                </div>
                                                                <div className="relative flex-1 mt-1 sm:mt-0">
                                                                  <InputNumber
                                                                    disabled
                                                                    readOnly
                                                                    thousandSeparator={
                                                                      true
                                                                    }
                                                                    value={
                                                                      x.Salary ||
                                                                      0
                                                                    }
                                                                    placeholder="Nhập lương"
                                                                  />
                                                                </div>
                                                              </div>
                                                            )
                                                          )}
                                                        </div>
                                                      ) : (
                                                        <div>
                                                          <div className="relative">
                                                            <InputNumber
                                                              thousandSeparator={
                                                                true
                                                              }
                                                              value={
                                                                Roots?.data
                                                                  ?.Bonus
                                                              }
                                                              placeholder="Nhập lương"
                                                              disabled
                                                              readOnly
                                                            />
                                                          </div>
                                                        </div>
                                                      )}
                                                    </div>
                                                    {GlobalConfig?.Admin
                                                      ?.extrasalary && (
                                                      <div className="mt-4">
                                                        <div className="font-number">
                                                          ExtraTour
                                                        </div>
                                                        <div className="mt-1">
                                                          <div className="relative">
                                                            <InputNumber
                                                              thousandSeparator={
                                                                true
                                                              }
                                                              value={
                                                                Roots?.data
                                                                  ?.BonusExtra
                                                              }
                                                              placeholder="Nhập ExtraTour"
                                                              disabled
                                                              readOnly
                                                            />
                                                            <div className="absolute top-0 flex items-center h-full text-base text-gray-600 pointer-events-none right-4 font-number">
                                                              {Roots?.data
                                                                ?.BonusExtra >
                                                              100
                                                                ? 'VNĐ'
                                                                : '%'}
                                                            </div>
                                                          </div>
                                                        </div>
                                                      </div>
                                                    )}
                                                  </div>
                                                ) : (
                                                  <></>
                                                )}
                                              </>
                                            )}
                                          </div>
                                          {Roots?.isFetching ||
                                          LevelsSalary?.isFetching ? (
                                            <div className="absolute top-0 left-0 flex items-center justify-center w-full h-full rounded-xl bg-white/60">
                                              <div role="status">
                                                <svg
                                                  aria-hidden="true"
                                                  className="w-8 h-8 text-gray-200 animate-spin fill-primary"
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
                                                <span className="sr-only">
                                                  Loading...
                                                </span>
                                              </div>
                                            </div>
                                          ) : (
                                            <></>
                                          )}
                                        </div>
                                      )
                                    })()}

                                    {isAdvance && (
                                      <>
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
                                                              x =>
                                                                x.value === '*'
                                                            ) &&
                                                            field?.value?.findIndex(
                                                              x =>
                                                                x.value === '*'
                                                            ) === -1
                                                          ) {
                                                            field.onChange(
                                                              val.filter(
                                                                x =>
                                                                  x.value ===
                                                                  '*'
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
                                                                  x.value ===
                                                                  '-1'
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
                                                      onChange={val => {
                                                        field.onChange(
                                                          val?.value || ''
                                                        )
                                                      }}
                                                      className="flex-1 select-control"
                                                      value={OptionSsessionPrice.filter(
                                                        x =>
                                                          x.value ===
                                                          field?.value
                                                      )}
                                                      classNamePrefix="select"
                                                      options={
                                                        OptionSsessionPrice ||
                                                        []
                                                      }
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
                                      </>
                                    )}

                                    <div
                                      className="flex items-center font-medium cursor-pointer text-primary font-number"
                                      onClick={() =>
                                        setIsAdvance(prev => !prev)
                                      }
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
                                </Tab.Panel>
                              </>
                            )}
                            {ReadApp_type?.hasRight && (
                              <>
                                <Tab.Panel>
                                  <div className="flex flex-col gap-6 bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                    <div className="flex items-center gap-2">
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
                                    </div>
                                    <div className="font-number">
                                      <div className="mb-4">
                                        <div className="mb-1 text-lg font-semibold uppercase sm:text-lg">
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
                                                        Hiển thị giá trên
                                                        WEB/APP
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
