/* eslint-disable */

import { mergeBonusSaleLevels } from 'src/app/pages/Prods/utils/mergeBonusSaleLevels'
import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowSmallLeftIcon,
  BanknotesIcon,
  BuildingLibraryIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
  PlusCircleIcon,
  QuestionMarkCircleIcon,
  ShieldCheckIcon,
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
import { Input, InputNumber, InputTextarea } from 'src/_ezs/partials/forms'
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
import { CkEditor5 } from 'src/_ezs/partials/ckeditor'
import { UploadFile } from 'src/_ezs/partials/files'
import { toAbsolutePath, toAbsoluteUrl } from 'src/_ezs/utils/assetPath'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import Tooltip from 'rc-tooltip'
import Select from 'react-select'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import moment from 'moment'
import Disclosure from 'src/_ezs/partials/Disclosure'

const schemaAddEdit = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên dịch vụ'),
    DynamicID: yup.string().required('Vui lòng nhập mã dịch vụ'),
    StockUnit: yup.string().required('Vui lòng chọn đơn vị')
  })
  .required()

let Options = [
  { label: 'Ngày kích hoạt', value: 'ngay_kich_hoat' },
  { label: 'Ngày mua hàng', value: 'ngay_mua_hang' },
  { label: 'Buổi đầu', value: 'buoi_dau' }
]

let OptionsCost = [
  { label: 'Tính giá cost cố đinh', value: '0' },
  { label: 'Tính giá cost theo nguyên vật liệu tiêu hao', value: '1' }
]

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

// let OptionSsessionPrice = [
//   {
//     label: 'Giá bán/Số buổi niêm yết, Giá trị buổi tặng = giá trị buổi thường',
//     value: '1'
//   },
//   { label: 'Giá bán/Số buổi niêm yết, Giá trị buổi tặng = 0', value: '2' },
//   { label: 'Giá bán/(số buổi niêm yết + số buổi tặng)', value: '3' }
// ]

let OptionMethodAuto = [
  {
    label: 'Theo số buổi nhắc',
    value: '1',
    sub: 'Cứ sau mỗi buổi cách số ngày sẽ nhắc (VD : 3 ngày)'
  },
  {
    label: 'Theo nhóm buổi nhắc',
    value: '2',
    sub: 'Cài đặt theo nhóm các buổi (VD : Buổi 1 đến buổi 3 nhắc sau số ngày)'
  }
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
      qty: 0,
      price: ''
    }
  ],
  Status: '',
  _USERLEVEL: '',
  OSCostMethod: '2',
  CostBaseOption: '0',
  RenewDate: new Date(),
  Qty: '',
  TitleSEO: '',
  BonusExtra: '',
  Roots: {
    DynamicID: '',
    ServiceMinutes: '',
    AutoScheduleConfig: {
      Type: '',
      Day: '',
      Differents: []
    },
    IsNail: false,
    PhacDo: false,
    IsRootPublic: true,
    SaleDecs: '',
    TourSalaryRatio: '',
    PriceTranfer: ''
  }
}

const CustomOption = ({ innerProps, data, isSelected }) => (
  <div
    {...innerProps}
    className={clsx(
      'cursor-pointer px-3 py-2.5 text-[#3F4254] hover:bg-[#f4f6fa] hover:text-primary',
      isSelected && 'bg-[#f4f6fa] text-primary'
    )}
  >
    <div className="font-medium">{data.label}</div>
    <div className="font-light text-muted2 text-[13px]">{data?.sub}</div>
  </div>
)

const getActiveNail = (SubActive, Prods) => {
  if (!Prods) return ''
  let ProdsNail = Prods.filter(x => x.ID === 795)
    .flatMap(x => x?.children || [])
    .filter(k => (k.ParentID = 795 && k.Title.toUpperCase().includes('NAIL')))
  if (!ProdsNail || ProdsNail.length === 0) return ''

  if (!SubActive) return ProdsNail[0] || ''

  if (SubActive && ProdsNail[0].children && ProdsNail[0].children.length > 0) {
    let SubActiveNail = ProdsNail[0].children.find(x => x.ID === SubActive?.ID)
    return SubActiveNail || ProdsNail[0] || ''
  }

  return ''
}

function PickerNailsAddEdit({ children, initialValues }) {
  const [visible, setVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isSalary, setIsSalary] = useState(true)
  const [isAdvance, setIsAdvance] = useState(false)

  let elRef = useRef()

  let { MenuActive, SubActive, Prods } = useProds()

  const { Stocks } = useAuth()
  const { GlobalConfig } = useLayout()

  const { ReadApp_type, ReadCate } = useRoles([
    'ReadApp_type',
    'ReadCate',
    'DelApp'
  ])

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

  const { fields: fieldsUserLevel } = useFieldArray({
    control,
    name: '_USERLEVEL'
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
        Type: getActiveNail(SubActive || '', Prods),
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
    setIsAdvance(false)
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

      let { data } = await ProdsAPI.getInitialProdId(bodyFormData, true)

      return {
        data: data?.data
      }
    },
    onSuccess: ({ data }) => {
      if (data?.DynamicID) {
        setValue('DynamicID', data?.DynamicID)
        setValue('Roots.DynamicID', data?.DynamicID + 'G')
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
        setValue('Bonus', data?.Bonus || '')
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

        if (data?.BonusExtra || data?.Bonus) {
          setIsSalary(true)
        }
      }
    },
    enabled: Boolean(visible && initialValues?.ID)
  })

  const LevelsSalary = useQuery({
    queryKey: ['LevelsSalary'],
    queryFn: async () => {
      const { data } = await ProdsAPI.getLevelProdId(initialValues?.ID || 0)
      return {
        Levels: data?.data?.levels || [],
        ul: data?.data?.ul || []
      }
    },
    onSuccess: ({ ul }) => {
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

  const addEditMutation = useMutation({
    mutationFn: async ({ Root, Item }) => {
      let nails = await ProdsAPI.getNails({
        skip_serviceroot: 1,
        pi: 1,
        ps: 100
      })
      let NailG = null
      let NailCate = Item.Type || ''

      if (nails?.data?.Nail?.Root && nails?.data?.Nail?.Root.length > 0) {
        NailG = nails?.data?.Nail?.Root[0]
        if (!NailCate) {
          NailCate = nails?.data?.Nail?.Root[0].Type
        }
      } else if (!NailCate) {
        const { data: Cates } = await ProdsAPI.getListCategory()
        if (Cates['DV']) {
          let CrCate = Cates['DV'].find(
            x =>
              x.Title.toLocaleUpperCase() === 'NAIL' ||
              x.Title.toLocaleUpperCase() === 'NAILS'
          )
          if (CrCate) {
            NailCate = CrCate?.ID
          } else {
            let { data: adds } = await ProdsAPI.addEditCategory({
              categies: [
                {
                  ID: '',
                  $type: 'DV',
                  Title: 'Nails',
                  Thumbnail: '',
                  Desc: '',
                  IsPublic: 1
                }
              ]
            })

            if (adds?.adds && adds?.adds?.length > 0) {
              NailCate = adds?.adds[0]?.ID

              await queryClient.invalidateQueries({
                queryKey: ['ProdsThreeCate']
              })
            } else {
              throw new Error('Không thể tạo danh mục.')
            }
          }
        } else {
          throw new Error('Không tìm thấy danh mục dịch vụ.')
        }
      }

      if (!NailG) {
        let newRoot = {
          ...Root,
          Title: 'Nail',
          Type: NailCate,
          Types: NailCate,
          RenewDate: '01/01/2000 00:00'
        }

        var bodyFormDataRoot = new FormData()
        for (const property in newRoot) {
          if (property === 'id') {
            bodyFormDataRoot.append(property, newRoot[property])
          } else if (typeof newRoot[property] === 'object') {
            bodyFormDataRoot.append(
              `[${property}]`,
              JSON.stringify(newRoot[property])
            )
          } else if (property === 'Desc' || property === 'Detail') {
            bodyFormDataRoot.append(
              `[${property}]`,
              encodeURI(newRoot[property])
            )
          } else {
            bodyFormDataRoot.append(`[${property}]`, newRoot[property])
          }
        }

        let { data: RootId } = await ProdsAPI.addEdit(bodyFormDataRoot)

        if (RootId?.data?.ID) {
          NailG = RootId?.data

          let NailBuy = {
            Title: 'Nail',
            IsPublic: '1',
            IsReady: 1,
            Type: NailCate,
            Types: NailCate,
            OnStocks: Item.OnStocks,
            IsService: 1,
            IsAddFee: 0,
            Bonus: 0,
            IsDisplayPrice: '1',
            InDays: 365,
            OptionsInDays: 365,
            IsMoney: false,
            IsNVL: false,
            BonusSale2: '',
            DynamicID: 'NAIL',
            StockUnit: 'Gói',
            PriceBase: '',
            Manu: '',
            Meta: { ByDomain: {}, comProdIDs: '', otherUnit: [] },
            PriceProduct: 0,
            BonusSaleJSON: '',
            BonusSale: '',
            KpiType: '',
            VAT: '',
            TIP: '',
            OtherUnit: [],
            id: 0,
            Desc: '',
            Detail: '',
            PhotoList: [],
            Combo: [
              {
                Id: NailG?.ID,
                baohanh: {
                  max_bh: '-1',
                  max_buoi: '-1',
                  bh: false,
                  luong_bh: '',
                  tg_bh: 0,
                  slg_bh_toi_da: 0,
                  tinh_han_bh: 'ngay_kich_hoat',
                  unlimit: ['slg_bh_toi_da', 'tg_bh']
                },
                addfee: '',
                isService: 1,
                isAddfee: false,
                qty: 1,
                price: '',
                IsNail: true,
                isOptions: false
              }
            ],
            Status: '',
            _USERLEVEL: '',
            OSCostMethod: '2',
            CostBaseOption: '',
            RenewDate: '01/01/2000 00:00',
            Qty: '',
            TitleSEO: '',
            BonusExtra: '',
            ContextJSON: ''
          }

          var bodyFormDataBuy = new FormData()
          for (const property in NailBuy) {
            if (property === 'id') {
              bodyFormDataBuy.append(property, NailBuy[property])
            } else if (property === 'OtherUnit' || property === 'Options') {
            } else if (typeof NailBuy[property] === 'object') {
              bodyFormDataBuy.append(
                `[${property}]`,
                JSON.stringify(NailBuy[property])
              )
            } else if (property === 'Desc' || property === 'Detail') {
              bodyFormDataBuy.append(
                `[${property}]`,
                encodeURI(NailBuy[property])
              )
            } else {
              bodyFormDataBuy.append(`[${property}]`, NailBuy[property])
            }
          }

          let { data: ItemNailBuy } = await ProdsAPI.addEdit(bodyFormDataBuy)
        } else {
          throw new Error('Không thể tạo dịch vụ gốc.')
        }
      }

      Item.Combo = Item.Combo.map(x => ({
        ...x,
        Id: NailG?.ID,
        qty: x.IsNail && x.qty ? x.qty : 0,
        isService: 1,
        IsNail: true,
        isOptions: false
      }))

      Item.Type = NailCate
      Item.Types = NailCate

      var bodyFormData = new FormData()
      for (const property in Item) {
        if (property === 'id') {
          bodyFormData.append(property, Item[property])
        } else if (property === 'OtherUnit' || property === 'Options') {
        } else if (typeof Item[property] === 'object') {
          bodyFormData.append(`[${property}]`, JSON.stringify(Item[property]))
        } else if (property === 'Desc' || property === 'Detail') {
          bodyFormData.append(`[${property}]`, encodeURI(Item[property]))
        } else {
          bodyFormData.append(`[${property}]`, Item[property])
        }
      }

      let { data: ItemId } = await ProdsAPI.addEdit(bodyFormData)

      await queryClient.invalidateQueries({
        queryKey: ['ListProdsServices']
      })
      return ItemId
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      Title: values?.Title,
      RenewDate: values.RenewDate
        ? moment(values.RenewDate).format('MM/DD/YYYY HH:mm')
        : null,
      IsDisplayPrice: values?.IsDisplayPrice ? '1' : '0',
      IsPublic: values?.IsPublic ? '1' : '0',
      Type:
        values?.Type?.value ||
        getActiveNail(SubActive || '', Prods)?.value ||
        '',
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
      PhotoList: values?.PhotoList ? values?.PhotoList.map(x => x.image) : [],
      ContextJSON: {
        IsNail: values?.Roots?.IsNail || false
      }
    }
    if (newValues.Combo && newValues.Combo.length > 0) {
      newValues.Combo = newValues.Combo
        ? newValues.Combo.map(x => {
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
          }).sort((a, b) => b.isService - a.isService)
        : []
    }

    if (!newValues.Combo || newValues.Combo.length === 0) {
      newValues.Combo = ''
    }

    let newRootsValues = {
      ...values,
      ...values?.Roots,
      DynamicID: values.DynamicID + 'G',
      RenewDate: values.RenewDate
        ? moment(values.RenewDate).format('MM/DD/YYYY HH:mm')
        : null,
      IsDisplayPrice: '1',
      IsPublic: '0',
      Type:
        values?.Type?.value ||
        getActiveNail(SubActive || '', Prods)?.value ||
        MenuActive?.ID ||
        '',
      Types:
        values?.Type?.value ||
        getActiveNail(SubActive || '', Prods)?.value ||
        MenuActive?.ID ||
        '',
      OnStocks: values?.OnStocks
        ? values?.OnStocks.filter(x => x.value !== '-1')
            .map(x => x.value)
            .toString()
        : '',
      PhotoList: values?.PhotoList ? values?.PhotoList.map(x => x.image) : [],
      Combo: values.Combo ? values.Combo.filter(x => x?.Id) : [],
      ServiceMinutes: values?.Roots?.ServiceMinutes || '',
      IsRootPublic: values?.Roots?.IsRootPublic || true,
      SaleDecs: values?.Roots?.SaleDecs || '',
      KpiType: values?.KpiType?.value || '',
      ContextJSON: {
        IsNail: true
      }
    }

    if (values?.Roots?.AutoScheduleConfig?.Type) {
      if (values?.Roots?.AutoScheduleConfig?.Type === '1') {
        newRootsValues['ProcessBookDay'] =
          values?.Roots?.AutoScheduleConfig?.Day || ''
      } else {
        if (
          values?.Roots?.AutoScheduleConfig?.Differents &&
          values?.Roots?.AutoScheduleConfig?.Differents.length > 0
        ) {
          newRootsValues['ProcessBookDay'] =
            values?.Roots?.AutoScheduleConfig?.Differents.filter(
              x => x.From !== '' && x.To !== '' && x.Day !== ''
            )
              .map(item => `${item.From}-${item.To}:${item.Day}`)
              .join(';')
        }
      }
    }

    delete newValues.Roots

    //Reset & Delete Root
    for (let key of ['Roots', 'AutoScheduleConfig', 'IsNail']) {
      typeof newRootsValues[key] !== 'undefined' && delete newRootsValues[key]
    }
    for (let key of [
      '_USERLEVEL',
      'Bonus',
      'StockUnit',
      'InDays',
      'TIP',
      'VAT',
      'Qty',
      'TitleSEO',
      'BonusSaleJSON',
      'BonusSale',
      'BonusSale2',
      'KpiType',
      'Combo',
      'OSCostMethod',
      'PriceProduct'
    ]) {
      newRootsValues[key] = ''
    }

    // Reset & Delete Values
    for (let key of ['Roots']) {
      typeof newValues[key] !== 'undefined' && delete newRootsValues[key]
    }
    for (let key of [
      // '_USERLEVEL',
      // 'Bonus',
      'ContextJSON',
      'PriceBase',
      'CostBaseOption',
      'Desc',
      'Detail'
    ]) {
      newValues[key] = ''
    }

    addEditMutation.mutate(
      {
        Root: newRootsValues,
        Item: newValues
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
        },
        onError: error => {
          toast.error(error?.message)
        }
      }
    )
  }

  let { BonusSaleJSON, isCreateMaterials, _USERLEVEL } = watch()

  const onInvalid = errors => {
    if (errors?.Title || errors?.DynamicID || errors?.StockUnit) {
      setSelectedIndex(0)
      return
    }
    if (errors?.Combo) {
      setSelectedIndex(1)
      return
    }
    setSelectedIndex(2)
  }

  let isProdsNails = Prods
    ? Prods.some(
        item =>
          item.ID === 795 &&
          item?.children &&
          item?.children.find(x => x.Title.toUpperCase().includes('NAIL'))
      )
    : false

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
                      ? 'Chỉnh sửa dịch vụ Nail'
                      : 'Thêm mới dịch vụ Nail'}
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
                  ? initialServicesID?.isFetching
                  : initialServices?.isFetching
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
                            <Tab.List className="sm:border border-b border-separator sm:border-[#e5e5e5] bg-white sm:rounded-xl px-4 py-3 sm:py-4 flex xl:flex-col gap-1.5 overflow-auto">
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
                                        {/* <div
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
                                        </div> */}
                                      </div>
                                      <div className="mt-4">
                                        <div className="mb-4 last:mb-0">
                                          <div className="font-number">
                                            Tên dịch vụ nail *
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
                                                  placeholder="Nhập tên dịch vụ nail"
                                                  value={field.value}
                                                  errorMessageForce={
                                                    fieldState?.invalid
                                                  }
                                                  errorMessage={
                                                    fieldState?.error?.message
                                                  }
                                                  {...field}
                                                  onChange={e => {
                                                    field.onChange(
                                                      e.target.value
                                                    )
                                                    if (isCreateMaterials) {
                                                      setValue(
                                                        'Materials.Title',
                                                        e.target.value +
                                                          ' (NVL)'
                                                      )
                                                    }
                                                  }}
                                                />
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div
                                          className={clsx(
                                            'grid grid-cols-1 gap-4 mb-4 xl:grid-cols-2 last:mb-0'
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
                                          {/* {isOpen && (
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
                                          )}*/}
                                          {isProdsNails && (
                                            <div
                                              className={clsx('sm:col-span-2')}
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
                                                      ParentID={
                                                        getActiveNail('', Prods)
                                                          ?.value || ''
                                                      }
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
                                                            field.onChange(val)
                                                          }}
                                                          Type="DV"
                                                          isNail={true}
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
                                          )}
                                        </div>

                                        {/* <div className="grid grid-cols-2 gap-5 mb-4 last:mb-0">
                                          <div>
                                            <div className="font-number">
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
                                                        if (
                                                          val?.value === '-2'
                                                        ) {
                                                          setValue('InDays', '')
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
                                                    field: { ref, ...field },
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
                                        </div> */}
                                      </div>
                                    </div>
                                  )}
                                </Disclosure>
                                <Disclosure
                                  initialState={
                                    initialServicesID?.data?.Qty > 0 ||
                                    Boolean(initialServicesID?.data?.TitleSEO)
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
                                                          isAllowed={({
                                                            floatValue,
                                                            value
                                                          }) =>
                                                            floatValue <= 100 ||
                                                            value === ''
                                                          }
                                                        />
                                                        {field.value !== '' && (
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
                                                  Tên khác dùng khi xuất hóa đơn
                                                  VAT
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
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </Disclosure>

                                {/* <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                  <div className="flex items-center justify-between font-number">
                                    <div className="flex items-center gap-2">
                                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-successlight text-success">
                                        <ShieldCheckIcon className="w-[22px]" />
                                      </div>
                                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                        Thông tin bảo hành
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
                                              <div className="flex gap-3">
                                                <div className="font-medium text-gray-700">
                                                  Dịch vụ có bảo hành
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
                                      ))}
                                  </div>
                                  {Combo && Combo.some(x => x.baohanh.bh) && (
                                    <div className="mt-4">
                                      <div>
                                        {fieldsCombos &&
                                          fieldsCombos.map((item, i) => (
                                            <div
                                              className="pb-5 mb-4 border-b border-separator last:pb-0 last:mb-0 last:border-0"
                                              key={item.id}
                                            >
                                              <div>
                                                {Combo[i].baohanh.bh && (
                                                  <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                      <div className="font-number">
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
                                                      <div className="font-number">
                                                        Cách tính hạn bảo hành
                                                      </div>
                                                      <div className="mt-1">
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
                                                                  val?.value ||
                                                                    ''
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
                                                    <div>
                                                      <div className="mb-1 font-number">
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
                                                      <div className="mb-1 font-number">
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
                                                )}
                                              </div>
                                            </div>
                                          ))}
                                      </div>
                                    </div>
                                  )}
                                </div> */}

                                <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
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
                                  {isSalary && (
                                    <div className="mt-4">
                                      <div>
                                        {_USERLEVEL && _USERLEVEL.length > 0 ? (
                                          <div className="grid grid-cols-1 gap-4">
                                            {fieldsUserLevel &&
                                              fieldsUserLevel.map((x, i) => (
                                                <div
                                                  className="flex flex-col sm:items-center sm:flex-row"
                                                  key={x.id}
                                                >
                                                  <div className="font-medium sm:w-[250px] font-number">
                                                    {x.LevelName}
                                                  </div>
                                                  <Controller
                                                    name={`_USERLEVEL[${i}].Salary`}
                                                    control={control}
                                                    render={({
                                                      field: { ref, ...field },
                                                      fieldState
                                                    }) => (
                                                      <div className="relative flex-1 mt-1 sm:mt-0">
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
                                              ))}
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
                                                    thousandSeparator={true}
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
                                        <div className="pr-4 font-light text-muted2 font-number">
                                          Cài đặt lương theo cấp bậc nhân viên
                                        </div>

                                        <Switch
                                          checked={
                                            _USERLEVEL && _USERLEVEL.length > 0
                                          }
                                          onChange={e => {
                                            if (
                                              !LevelsSalary?.data?.Levels ||
                                              LevelsSalary?.data?.Levels
                                                ?.length === 0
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
                                                        initialValues?.ID || 0,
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
                                            _USERLEVEL && _USERLEVEL.length > 0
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
                                      {GlobalConfig?.Admin?.extrasalary && (
                                        <div className="mt-4">
                                          <div className="font-number">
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
                                                    thousandSeparator={true}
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

                                {isAdvance && (
                                  <>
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
                                    {/* <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                      <div className="flex items-center gap-2">
                                        <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-[#f5f4f4] text-[#222]">
                                          <CurrencyDollarIcon className="w-[22px]" />
                                        </div>
                                        <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                          Cách tính / Giá Cost
                                        </div>
                                      </div>
                                      <div className="flex flex-col gap-4 mt-6">
                                        <div className="mb-5 last:mb-0">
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
                                                      if (val?.value === '1') {
                                                        setValue(
                                                          'PriceBase',
                                                          ''
                                                        )
                                                      }
                                                    }}
                                                    className="flex-1 select-control"
                                                    value={OptionsCost.filter(
                                                      x =>
                                                        x.value === field?.value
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
                                                      {id &&
                                                      DelApp?.hasRight ? (
                                                        <Input
                                                          placeholder="*********"
                                                          value="************"
                                                          readOnly
                                                          disabled
                                                        />
                                                      ) : (
                                                        <InputNumber
                                                          disabled={
                                                            CostBaseOption ===
                                                            '1'
                                                          }
                                                          thousandSeparator={
                                                            true
                                                          }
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
                                      </div>
                                    </div> */}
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
                                        {/* <div>
                                          <div className="font-number">
                                            {GlobalConfig?.Admin
                                              ?.isRootNail && (
                                              <div className="mb-5 last:mb-0">
                                                <div>
                                                  <Controller
                                                    name={`Roots.IsNail`}
                                                    control={control}
                                                    render={({
                                                      field: { ref, ...field },
                                                      fieldState
                                                    }) => (
                                                      <label
                                                        htmlFor="#tp1"
                                                        className={clsx(
                                                          'flex w-full font-medium text-gray-900 cursor-pointer checkbox checkbox-border dark:text-gray-300'
                                                        )}
                                                      >
                                                        <input
                                                          className="absolute opacity-0"
                                                          type="checkbox"
                                                          id="#tp1"
                                                          onChange={
                                                            field.onChange
                                                          }
                                                          checked={field.value}
                                                        />
                                                        <span
                                                          className={clsx(
                                                            'w-6 h-6 border border-[#d3d3d3] rounded block icon checkbox-primary relative after:absolute after:left-2 after:top-[3px] transition'
                                                          )}
                                                          //style={styleChecked}
                                                        ></span>
                                                        <div className="flex-1 pl-3">
                                                          <div className="text-base font-medium">
                                                            Dịch vụ Nail
                                                          </div>
                                                          <div className="text-[#727373] font-light text-[14px]">
                                                            Dịch vụ chăm sóc
                                                            hoặc làm đẹp móng
                                                            tay, móng chân.
                                                          </div>
                                                        </div>
                                                      </label>
                                                    )}
                                                  />
                                                </div>
                                              </div>
                                            )}

                                            <div className="mb-5 last:mb-0">
                                              <div>
                                                <Controller
                                                  name={`Roots.PhacDo`}
                                                  control={control}
                                                  render={({
                                                    field: { ref, ...field },
                                                    fieldState
                                                  }) => (
                                                    <label
                                                      htmlFor="#tp2"
                                                      className={clsx(
                                                        'flex w-full font-medium text-gray-900 cursor-pointer checkbox checkbox-border dark:text-gray-300'
                                                      )}
                                                    >
                                                      <input
                                                        className="absolute opacity-0"
                                                        type="checkbox"
                                                        id="#tp2"
                                                        onChange={
                                                          field.onChange
                                                        }
                                                        checked={field.value}
                                                      />
                                                      <span
                                                        className={clsx(
                                                          'w-6 h-6 border border-[#d3d3d3] rounded block icon checkbox-primary relative after:absolute after:left-2 after:top-[3px] transition'
                                                        )}
                                                        //style={styleChecked}
                                                      ></span>
                                                      <div className="flex-1 pl-3">
                                                        <div className="text-base font-medium">
                                                          Dịch vụ phác đồ
                                                        </div>
                                                        <div className="text-[#727373] font-light text-[14px]">
                                                          Gói kết hợp nhiều dịch
                                                          vụ - có thể setup
                                                          riêng cho từng khách
                                                          hàng.
                                                        </div>
                                                      </div>
                                                    </label>
                                                  )}
                                                />
                                              </div>
                                            </div>
                                          </div>
                                        </div> */}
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
                                        {/* <div>
                                          <div className="font-number">
                                            Hệ số dịch vụ
                                          </div>
                                          <div className="mt-1">
                                            <Controller
                                              name={`Roots.TourSalaryRatio`}
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <div className="relative">
                                                  <InputNumber
                                                    thousandSeparator={false}
                                                    value={field.value}
                                                    placeholder="Nhập hệ số"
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
                                        </div>
                                        <div>
                                          <div className="mb-5 last:mb-0">
                                            <div className="font-number">
                                              Cài đặt đặt lịch tự động cho buổi
                                              tiếp theo
                                            </div>
                                            <div className="mt-1">
                                              <Controller
                                                name={`Roots.AutoScheduleConfig.Type`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <Select
                                                    isClearable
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
                                                      if (val?.value === '1') {
                                                        setValue(
                                                          'Roots.AutoScheduleConfig.Day',
                                                          ''
                                                        )
                                                      } else if (
                                                        val?.value === '2'
                                                      ) {
                                                        setValue(
                                                          'Roots.AutoScheduleConfig.Differents',
                                                          []
                                                        )
                                                      }
                                                      field.onChange(
                                                        val?.value || ''
                                                      )
                                                    }}
                                                    className="select-control"
                                                    value={OptionMethodAuto.filter(
                                                      x =>
                                                        x.value === field?.value
                                                    )}
                                                    classNamePrefix="select"
                                                    options={
                                                      OptionMethodAuto || []
                                                    }
                                                    placeholder="Chọn cách thức"
                                                    noOptionsMessage={() =>
                                                      'Không có dữ liệu'
                                                    }
                                                    components={{
                                                      Option: CustomOption
                                                    }}
                                                  />
                                                )}
                                              />
                                            </div>
                                          </div>
                                          {Roots?.AutoScheduleConfig?.Type ===
                                            '1' && (
                                            <div className="mb-5 last:mb-0">
                                              <div className="font-medium">
                                                Số ngày nhắc sau buổi
                                              </div>
                                              <div className="mt-1">
                                                <Controller
                                                  name={`Roots.AutoScheduleConfig.Day`}
                                                  control={control}
                                                  render={({
                                                    field: { ref, ...field },
                                                    fieldState
                                                  }) => (
                                                    <div className="relative">
                                                      <InputNumber
                                                        thousandSeparator={true}
                                                        value={field.value}
                                                        placeholder="Nhập số ngày"
                                                        onValueChange={val => {
                                                          field.onChange(
                                                            typeof val?.floatValue !==
                                                              'undefined'
                                                              ? val.floatValue
                                                              : ''
                                                          )
                                                        }}
                                                      />
                                                      <div className="absolute top-0 flex items-center h-full text-sm pointer-events-none right-4 text-muted2">
                                                        Ngày
                                                      </div>
                                                    </div>
                                                  )}
                                                />
                                              </div>
                                            </div>
                                          )}
                                          {Roots?.AutoScheduleConfig?.Type ===
                                            '2' && (
                                            <div>
                                              <div>
                                                {fieldsDifferents &&
                                                  fieldsDifferents.map(
                                                    (item, index) => (
                                                      <div
                                                        className="flex items-end gap-4"
                                                        key={item.id}
                                                      >
                                                        <div className="flex-1">
                                                          <div className="mb-1 font-medium">
                                                            Từ buổi
                                                          </div>
                                                          <div>
                                                            <Controller
                                                              name={`Roots.AutoScheduleConfig.Differents[${index}].From`}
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
                                                                    placeholder="Nhập buổi"
                                                                    onValueChange={val => {
                                                                      field.onChange(
                                                                        typeof val?.floatValue !==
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
                                                        <div className="flex-1">
                                                          <div className="mb-1 font-medium">
                                                            Đến buổi
                                                          </div>
                                                          <div>
                                                            <Controller
                                                              name={`Roots.AutoScheduleConfig.Differents[${index}].To`}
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
                                                                    placeholder="Nhập buổi"
                                                                    onValueChange={val => {
                                                                      field.onChange(
                                                                        typeof val?.floatValue !==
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
                                                        <div className="flex-1">
                                                          <div className="mb-1 font-medium">
                                                            Số ngày nhắc sau
                                                            buổi
                                                          </div>
                                                          <div>
                                                            <Controller
                                                              name={`Roots.AutoScheduleConfig.Differents[${index}].Day`}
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
                                                                    placeholder="Nhập số ngày"
                                                                    onValueChange={val => {
                                                                      field.onChange(
                                                                        typeof val?.floatValue !==
                                                                          'undefined'
                                                                          ? val.floatValue
                                                                          : ''
                                                                      )
                                                                    }}
                                                                  />
                                                                  <div className="absolute top-0 flex items-center h-full text-sm pointer-events-none right-4 text-muted2">
                                                                    Ngày
                                                                  </div>
                                                                </div>
                                                              )}
                                                            />
                                                          </div>
                                                        </div>
                                                        <div
                                                          className="min-w-12 w-12 h-12 bg-[#f6f6f6] rounded flex items-center justify-center cursor-pointer text-danger"
                                                          onClick={() =>
                                                            removeDifferents(
                                                              index
                                                            )
                                                          }
                                                        >
                                                          <TrashIcon className="w-5" />
                                                        </div>
                                                      </div>
                                                    )
                                                  )}
                                              </div>
                                              <div className="mt-5">
                                                <button
                                                  className="h-10 items-center flex border border-[#d3d3d3] rounded-full px-4 text-sm"
                                                  type="button"
                                                  onClick={() => {
                                                    appendDifferents({
                                                      From: '',
                                                      To: '',
                                                      Day: ''
                                                    })
                                                  }}
                                                >
                                                  <PlusCircleIcon className="w-5" />
                                                  <span className="pl-1.5">
                                                    Thêm mới cấu hình
                                                  </span>
                                                </button>
                                              </div>
                                            </div>
                                          )}
                                        </div> */}
                                        {/* {GlobalConfig?.Admin
                                          ?.chuyennhuong_khacdiem ? (
                                          <div>
                                            <div className="font-number">
                                              Phí chuyển nhượng
                                            </div>
                                            <div className="mt-1">
                                              <Controller
                                                name={`Roots.PriceTranfer`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <div className="relative">
                                                    <InputNumber
                                                      thousandSeparator={true}
                                                      value={field.value}
                                                      placeholder="Nhập phí chuyển nhượng"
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
                                          </div>
                                        ) : (
                                          <></>
                                        )} */}
                                      </div>
                                    </div>
                                  </>
                                )}

                                <div
                                  className="flex items-center font-medium cursor-pointer text-primary font-number"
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
                            </Tab.Panel>
                          </>
                        )}
                        {ReadApp_type?.hasRight && (
                          <>
                            <Tab.Panel>
                              <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                <div className="flex items-center gap-2 mb-6">
                                  <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-primarylight text-primary">
                                    <GlobeAltIcon className="w-[22px]" />
                                  </div>
                                  <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                    Thông tin trên WEBSITE / APP
                                  </div>
                                </div>
                                <div className="mb-6">
                                  <div className="mb-4 last:mb-0">
                                    <div className="font-number">Hình ảnh</div>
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
                                                src={toAbsolutePath(img.image)}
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
                                    <div className="font-number">Chi tiết</div>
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
                                  <div className="mb-5 last:mb-0">
                                    <div className="font-number">
                                      Ưu đãi đặt lịch
                                    </div>
                                    <div className="mt-1">
                                      <Controller
                                        name="Roots.SaleDecs"
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <InputTextarea
                                            placeholder="Nhập ưu đãi"
                                            value={field.value}
                                            onChange={field.onChange}
                                            rows={3}
                                            {...field}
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
                                  <div className="mb-4">
                                    <div className="mb-1 text-lg font-semibold uppercase sm:text-lg">
                                      Cài đặt đặt lịch
                                    </div>
                                  </div>
                                  <div>
                                    <Controller
                                      name={`Roots.IsRootPublic`}
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <label
                                          htmlFor="#5"
                                          className={clsx(
                                            'flex w-full font-medium text-gray-900 cursor-pointer checkbox checkbox-border dark:text-gray-300'
                                          )}
                                        >
                                          <input
                                            className="absolute opacity-0"
                                            type="checkbox"
                                            id="#5"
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
                                              Hiển thị đặt lịch WEB/APP
                                            </div>
                                            <div className="text-[#727373] font-light text-[14px]">
                                              Bỏ tích này dịch vụ sẽ không được
                                              hiển thị.
                                            </div>
                                          </div>
                                        </label>
                                      )}
                                    />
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

export default PickerNailsAddEdit
