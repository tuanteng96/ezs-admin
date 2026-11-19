/* eslint-disable react/jsx-no-target-blank */

import { mergeBonusSaleLevels } from 'src/app/pages/Prods/utils/mergeBonusSaleLevels'
import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowRightIcon,
  ArrowSmallLeftIcon,
  BuildingLibraryIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
  PlusCircleIcon,
  QuestionMarkCircleIcon,
  Square2StackIcon,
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
import { Checkbox, Input, InputNumber } from 'src/_ezs/partials/forms'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import {
  SelectCategoryProds,
  SelectMeasure,
  SelectProductMaterials,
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
import { m } from 'framer-motion'
import Disclosure from 'src/_ezs/partials/Disclosure'

const schemaAddEdit = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên nguyên vật liệu'),
    DynamicID: yup.string().required('Vui lòng nhập mã nguyên liệu')
  })
  .required()

let defaultValues = {
  Title: '',
  IsPublic: false,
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
  IsDisplayPrice: 0,
  InDays: 365,
  IsMoney: false,
  PhacDo: false,
  IsNVL: true,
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
  OtherUnit: [{ ProdID: '', ProdUnit: '', Qty: '', Unit: '' }],
  id: 0,
  Desc: '',
  Detail: '',
  PhotoList: [],
  Status: '',
  RenewDate: new Date(),
  Qty: '',
  TitleSEO: ''
}

function PickerAddEdit({ children, initialValues }) {
  let [isAdvance, setIsAdvance] = useState(false)
  const [visible, setVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)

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

  const { control, handleSubmit, reset, setValue, watch } = methods

  const { fields: fieldsBonusSale } = useFieldArray({
    control,
    name: 'BonusSaleJSON'
  })

  const {
    fields: fieldsOtherUnit,
    append: appendOtherUnit,
    remove: removeOtherUnit
  } = useFieldArray({
    control,
    name: 'OtherUnit'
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

  let initialMaterials = useQuery({
    queryKey: ['initialMaterials', { MenuActive }],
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
        '[IsNVL]': true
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

  let initialMaterialsID = useQuery({
    queryKey: ['initialMaterialsID', initialValues],
    queryFn: async () => {
      let { data } = await ProdsAPI.getEditProdId({
        key: initialValues?.ID,
        foredit: initialValues?.ID
      })
      return data?.data?.list && data?.data?.list.length > 0
        ? data?.data?.list[0]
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
        setValue('Qty', data?.Qty)
        setValue('TitleSEO', data?.TitleSEO || '')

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

        let Meta = JSON.parse(data?.Meta)

        setValue(
          'OtherUnit',
          Meta?.otherUnit && Meta?.otherUnit.length > 0
            ? Meta?.otherUnit.map(x => ({
                ...x,
                ProdID: {
                  label: x.ProdTitle,
                  value: x.ProdID,
                  Unit: data?.StockUnit || ''
                }
              }))
            : [
                {
                  ProdID: '',
                  ProdUnit: '',
                  Qty: '',
                  Unit: data?.StockUnit || ''
                }
              ]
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

        setValue(
          'IsDisplayPrice',
          data?.IsDisplayPrice && Number(data?.IsDisplayPrice) > 0
        )

        setValue('IsPublic', data?.IsPublic && Number(data?.IsPublic) > 0)
        setValue('PhacDo', [true, 1, '1', 'true'].includes(data.PhacDo))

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
    mutationFn: async body => {
      let rs = await ProdsAPI.addEdit(body)
      await queryClient.invalidateQueries({
        queryKey: ['ListProdsMaterials']
      })
      return rs
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      IsPublic: values?.IsPublic ? '1' : '0',
      IsDisplayPrice: values?.IsDisplayPrice ? '1' : '0',
      Type: values?.Type?.value || MenuActive?.ID || '',
      OnStocks: values?.OnStocks
        ? values?.OnStocks.filter(x => x.value !== '-1')
            .map(x => x.value)
            .toString()
        : '',
      Meta: {
        ByDomain: {},
        comProdIDs: '',
        otherUnit: values.OtherUnit
          ? values.OtherUnit.map(x => ({
              ...x,
              ProdID: x?.ProdID?.value || '',
              ProdTitle: x?.ProdID?.label || ''
            })).filter(x => x.ProdID)
          : []
      },
      Manu: values?.Manu?.value || '',
      KpiType: values?.KpiType?.value || '',
      PhotoList: values?.PhotoList ? values?.PhotoList.map(x => x.image) : [],
      RenewDate: values.RenewDate
        ? moment(values.RenewDate).format('MM/DD/YYYY HH:mm')
        : null
    }

    if (initialMaterialsID?.data?.RenewDate) {
      if (
        moment(initialMaterialsID?.data?.RenewDate).format(
          'MM/DD/YYYY HH:mm'
        ) === newValues.RenewDate
      ) {
        delete newValues.RenewDate
      }
    }

    var bodyFormData = new FormData()
    for (const property in newValues) {
      if (property === 'id') {
        bodyFormData.append(property, newValues[property])
      } else if (property === 'OtherUnit') {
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

    addEditMutation.mutate(bodyFormData, {
      onSuccess: ({ data }) => {
        if (data?.error) {
          toast.error(data?.error)
        } else {
          toast.success(
            initialValues?.ID ? 'Cập nhật thành công.' : 'Thêm mới thành công.'
          )
          onHide()
        }
      }
    })
  }

  let { BonusSaleJSON, StockUnit, OtherUnit, id } = watch()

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
                      ? 'Chỉnh sửa nguyên vật liệu'
                      : 'Thêm mới nguyên vật liệu'}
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
                  ? initialMaterialsID?.isLoading
                  : initialMaterials?.isLoading
              ) ? (
                <div className="relative grow">
                  <LoadingComponentFull bgClassName="bg-white" loading={true} />
                </div>
              ) : (
                <div className="overflow-auto lg:py-6 grow sm:p-4" ref={elRef}>
                  <Tab.Group
                    selectedIndex={selectedIndex}
                    onChange={setSelectedIndex}
                    manual
                  >
                    <div className="flex flex-col w-full mx-auto max-w-7xl xl:flex-row sm:gap-4 xl:gap-6">
                      {ReadCate?.hasRight && (
                        <StickyBox style={{ zIndex: 1000 }}>
                          <div className="xl:w-[300px] max-w-[780px] sticky z-10 top-0 mx-auto">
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
                                          Tên nguyên vật liệu *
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
                                                placeholder="Nhập tên nguyên vật liệu"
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
                                            Mã nguyên liệu *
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
                                                    setValue(
                                                      'OtherUnit',
                                                      OtherUnit
                                                        ? OtherUnit.map(x => ({
                                                            ...x,
                                                            Unit: val
                                                              ? val.value
                                                              : ''
                                                          }))
                                                        : []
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
                                      <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-2 last:mb-0">
                                        <div>
                                          <div className="font-number">
                                            Phân loại nhóm nguyên liệu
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
                                                  TypeOf="NVL"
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
                                                      Type="NVL"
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
                                                      placeholder="Chọn nhóm nguyên liệu"
                                                      noOptionsMessage={() =>
                                                        'Chưa có nhóm nguyên liệu.'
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
                                                      placeholder="Chọn nhãn hàng"
                                                      noOptionsMessage={() =>
                                                        'Chưa có nhãn hàng.'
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
                                      initialMaterialsID?.data?.Qty > 0 ||
                                      Boolean(
                                        initialMaterialsID?.data?.TitleSEO
                                      )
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

                                  <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                    <div className="flex items-center gap-2 mb-4">
                                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-pink-50 text-pink-700">
                                        <Square2StackIcon className="w-[22px]" />
                                      </div>
                                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                        NVL chuyển từ sản phẩm
                                      </div>
                                    </div>
                                    <div>
                                      <div>
                                        {fieldsOtherUnit &&
                                          fieldsOtherUnit.map((item, i) => (
                                            <div
                                              className="pb-5 mb-4 border-b border-separator last:pb-0 last:mb-0 last:border-0"
                                              key={item.id}
                                            >
                                              <div className="grid grid-cols-8 gap-2 sm:gap-0">
                                                <div className="flex col-span-8 gap-2 sm:col-span-5">
                                                  <div className="flex-1">
                                                    <Controller
                                                      name={`OtherUnit[${i}].ProdID`}
                                                      control={control}
                                                      render={({
                                                        field: {
                                                          ref,
                                                          ...field
                                                        },
                                                        fieldState
                                                      }) => (
                                                        <SelectProductMaterials
                                                          className="select-control"
                                                          isClearable
                                                          value={field.value}
                                                          onChange={val => {
                                                            field.onChange(val)
                                                            setValue(
                                                              `OtherUnit[${i}].ProdUnit`,
                                                              val?.source
                                                                ?.StockUnit ||
                                                                ''
                                                            )
                                                          }}
                                                          placeholder="Chọn sản phẩm"
                                                        />
                                                      )}
                                                    />
                                                  </div>
                                                  <div className="w-[100px]">
                                                    <Controller
                                                      name={`OtherUnit[${i}].ProdUnit`}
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
                                                            disabled
                                                          />
                                                        </div>
                                                      )}
                                                    />
                                                  </div>
                                                </div>
                                                <div className="flex items-center justify-center col-span-8 sm:col-auto text-muted2">
                                                  <ArrowRightIcon className="w-6 rotate-90 sm:rotate-0" />
                                                </div>
                                                <div className="flex col-span-8 gap-2 sm:col-span-2">
                                                  <div className="flex-1">
                                                    <Controller
                                                      name={`OtherUnit[${i}].Qty`}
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
                                                              false
                                                            }
                                                            value={field.value}
                                                            placeholder="Nhập SL"
                                                            onValueChange={val =>
                                                              field.onChange(
                                                                typeof val?.floatValue !==
                                                                  'undefined'
                                                                  ? val.floatValue
                                                                  : ''
                                                              )
                                                            }
                                                          />
                                                          {StockUnit && (
                                                            <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-[13px] font-medium font-inter after:content-[''] after:absolute after:w-[1px] after:left-0 after:h-8 after:bg-gray-300">
                                                              {StockUnit}
                                                            </div>
                                                          )}
                                                        </div>
                                                      )}
                                                    />
                                                  </div>
                                                  <div
                                                    className="min-w-12 w-12 h-12 bg-[#f6f6f6] rounded flex items-center justify-center cursor-pointer text-danger"
                                                    onClick={() =>
                                                      removeOtherUnit(i)
                                                    }
                                                  >
                                                    <TrashIcon className="w-5" />
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                      </div>
                                      <div className="mt-4">
                                        <button
                                          className="h-10 items-center flex border border-[#d3d3d3] rounded-full px-4 text-sm hover:text-primary transition-colors"
                                          type="button"
                                          onClick={() =>
                                            appendOtherUnit({
                                              ProdID: '',
                                              ProdUnit: '',
                                              Qty: '',
                                              Unit: StockUnit
                                            })
                                          }
                                        >
                                          <PlusCircleIcon className="w-5" />
                                          <span className="pl-1.5">
                                            Thêm sản phẩm chuyển đổi
                                          </span>
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div>
                                  {isAdvance && (
                                    <div className="flex flex-col gap-5 mt-5">
                                      <Disclosure
                                        initialState={
                                          initialMaterialsID?.data?.BonusSale2 >
                                            0 ||
                                          initialMaterialsID?.data?.KpiType >
                                            0 ||
                                          initialMaterialsID?.data?.TIP > 0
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
                                                    Cài đặt hoa hồng theo cấp
                                                    bậc nhân viên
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
                                                          setValue(
                                                            'BonusSale',
                                                            ''
                                                          )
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
                                                          BonusSaleJSON.length >
                                                            0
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
                                                          Hoa hồng tư vấn khách
                                                          hàng mới
                                                        </span>
                                                        <Tooltip
                                                          overlayClassName="text-white dark:text-dark-light z-[1004]"
                                                          placement="top"
                                                          trigger={['hover']}
                                                          overlay={
                                                            <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                              Trường hợp KH mới
                                                              - nhân viên tư vấn
                                                              sẽ được % cao hơn
                                                              bạn sẽ setup mức
                                                              hoa hồng khách mới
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
                                                            Phân loại KPI cho
                                                            NVL để sau tính tổng
                                                            doanh thu theo nhóm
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
                                                          field: {
                                                            ref,
                                                            ...field
                                                          },
                                                          fieldState
                                                        }) => (
                                                          <SelectTypeGenerate
                                                            isClearable
                                                            value={field.value}
                                                            onChange={val => {
                                                              field.onChange(
                                                                val
                                                              )
                                                            }}
                                                            className="select-control"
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
                                                  <div className="col-span-2">
                                                    <div className="font-number">
                                                      TIP
                                                    </div>
                                                    <div className="mt-1">
                                                      <Controller
                                                        name={`TIP`}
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
                                                            {field.value !==
                                                              '' && (
                                                              <div className="absolute top-0 flex items-center h-full text-xs text-gray-600 pointer-events-none right-4">
                                                                {field.value >
                                                                100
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
                                          <Controller
                                            name="PhacDo"
                                            control={control}
                                            render={({
                                              field: { ref, value, ...field }
                                            }) => (
                                              <Checkbox
                                                {...field}
                                                checked={value}
                                                labelText="Tích nếu là tài sản cố định"
                                                className="items-center font-number [&>.icon]:shrink-0 [&>input:focus-visible+.icon]:ring-2 [&>input:focus-visible+.icon]:ring-primary"
                                              />
                                            )}
                                          />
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
                          <Tab.Panel>
                            <m.div
                              key={`panel-basic-${selectedIndex}`}
                              initial={{ opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.2, ease: 'easeOut' }}
                            >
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
                                  <div className="mb-4 last:mb-0">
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
                                  <div className="mb-4 last:mb-0">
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
                                                  Bỏ tích này sản phẩm sẽ không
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
                                                  Bỏ tích này sản phẩm sẽ hiện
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
                              </div>
                            </m.div>
                          </Tab.Panel>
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
