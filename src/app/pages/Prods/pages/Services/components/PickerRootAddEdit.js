/* eslint-disable react/jsx-no-target-blank */

import React, { useState, useEffect, useRef } from 'react'
import {
  ChevronDownIcon,
  HeartIcon,
  InformationCircleIcon,
  PlusCircleIcon,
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
  SelectBedType,
  SelectCategoryProds,
  SelectOriginalService,
  SelectStatusGenerate,
  SelectStocks
} from 'src/_ezs/partials/select'
import clsx from 'clsx'
import { Switch } from '@headlessui/react'
import { useProds } from '../../../ProdsLayout'
import { LoadingComponentFull } from 'src/_ezs/layout/components/loading/LoadingComponentFull'
import { PickerAddCategories } from '../../../components'
import { useAuth } from 'src/_ezs/core/Auth'
import { CkEditor5 } from 'src/_ezs/partials/ckeditor'
import { UploadFile } from 'src/_ezs/partials/files'
import { toAbsolutePath, toAbsoluteUrl } from 'src/_ezs/utils/assetPath'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import Select from 'react-select'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import moment from 'moment'
import { AnimatePresence, m } from 'framer-motion'
import ProdsAPI from 'src/_ezs/api/prods.api'
import Disclosure from 'src/_ezs/partials/Disclosure'

const schemaAddEdit = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên sản phẩm'),
    DynamicID: yup.string().required('Vui lòng nhập mã sản phẩm')
  })
  .required()

let OptionsCost = [
  { label: 'Tính giá cost cố đinh', value: '0' },
  { label: 'Tính giá cost theo nguyên vật liệu tiêu hao', value: '1' }
]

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

function PickerRootAddEdit({
  children,
  initialValues,
  Type = 'POS',
  focusField = ''
}) {
  const [visible, setVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [focusTarget, setFocusTarget] = useState(focusField)

  let elRef = useRef()

  let { MenuActive } = useProds()

  const { Stocks } = useAuth()
  const { GlobalConfig } = useLayout()

  const { ReadCate, DelApp } = useRoles(['ReadCate', 'DelApp'])

  const queryClient = useQueryClient()

  const methods = useForm({
    defaultValues: {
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
      IsNail: false,
      PhacDo: false,
      ToProdServiceID2: [],
      DynamicID: '',
      PriceBase: '',
      id: 0,
      Desc: '',
      Detail: '',
      PhotoList: [],
      Combo: '',
      ServiceMinutes: 90,
      IsRootPublic: true,
      AutoScheduleConfig: {
        Type: '',
        Day: '',
        Differents: []
      },
      RenewDate: new Date(),
      BonusExtra: '',
      Status: '',
      TourSalaryRatio: '',
      PriceTranfer: '',
      Rels: ''
    },
    resolver: yupResolver(schemaAddEdit)
  })

  const { control, handleSubmit, reset, setValue, watch, setFocus } = methods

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

  const {
    fields: fieldsDifferents,
    append: appendDifferents,
    remove: removeDifferents,
    replace: replaceDifferents
  } = useFieldArray({
    control,
    name: 'AutoScheduleConfig.Differents'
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
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    setFocusTarget(focusField || '')
  }, [focusField])

  useEffect(() => {
    if (elRef && elRef.current) {
      elRef.current.scrollTo(0, 0)
    }
  }, [selectedIndex])

  const onHide = () => {
    setVisible(false)
    setSelectedIndex(0)
  }

  let initialProducts = useQuery({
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

      return {
        data: data?.data
      }
    },
    onSuccess: ({ data }) => {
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
      const product = data?.data?.list?.[0]
      if (!product) return null

      const formData = new FormData()
      formData.append('did', product.DynamicID || product.DynamicID_1 || '')
      const serviceIds = String(product.ToProdServiceID2 ?? '')
        .split(',')
        .map(id => id.trim())
        .filter(Boolean)

      const [{ data: options }, services] = await Promise.all([
        ProdsAPI.getProdsIdOption(formData),
        serviceIds.length
          ? ProdsAPI.getListSelect2({
              direct: '1',
              selected: serviceIds.join(','),
              cmd: 'prod'
            })
              .then(response => response.data?.data || [])
              .catch(() => [])
          : []
      ])

      return {
        ...product,
        Options: options?.data || [{ Title: '', ProdID: '' }],
        ToProdServiceID2: serviceIds.map(id => ({
          value: id,
          label: services.find(service => String(service.id) === id)?.text || id
        }))
      }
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

        setValue('ServiceMinutes', data?.ServiceMinutes || '')
        setValue('BonusExtra', data?.BonusExtra || '')
        setValue('Bonus', data?.Bonus || '')

        setValue(
          'TourSalaryRatio',
          data?.TourSalaryRatio !== '' ? data?.TourSalaryRatio : ''
        )

        setValue('CostBaseOption', data?.CostBaseOption?.toString() || '0')
        setValue('PhacDo', data?.PhacDo)
        setValue('ToProdServiceID2', data.ToProdServiceID2)
        setValue('Status', data?.Status?.toString() || '')

        setValue('SaleDecs', data?.SaleDecs || '')

        setValue('PriceTranfer', data?.PriceTranfer || '')

        if (data?.ProcessBookDay) {
          const re = /^\d+-\d+:\d+(;\d+-\d+:\d+)*$/

          if (re.test(data.ProcessBookDay)) {
            const differents = data.ProcessBookDay.split(';').map(part => {
              const [range, dayStr] = part.split(':')
              const [fromStr, toStr] = range.split('-')

              return {
                From: Number(fromStr),
                To: Number(toStr),
                Day: Number(dayStr)
              }
            })

            setValue('AutoScheduleConfig.Type', '2')
            setValue('AutoScheduleConfig.Day', '')
            replaceDifferents(differents)
          } else {
            setValue('AutoScheduleConfig', {
              Type: '1',
              Day: data.ProcessBookDay,
              Differents: []
            })
          }
        }

        if (data?.ContextJSON) {
          let ContextJSON = JSON.parse(data?.ContextJSON)

          if (ContextJSON?.IsNail) {
            setValue('IsNail', ContextJSON?.IsNail)
          }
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

        if (data?.Combo) {
          setValue('Combo', JSON.parse(data?.Combo))
        }

        setValue('PriceBase', data?.PriceBase || '')
        setValue('IsRootPublic', data?.IsRootPublic)
        setValue('Desc', data?.Desc || '')
        setValue('Detail', data?.Detail || '')
        setValue(
          'PhotoList',
          data?.PhotoList ? data?.PhotoList.map(x => ({ image: x })) : []
        )
        setValue(
          'Rels',
          data?.Rels
            ? data?.Rels.split(',').map(x => ({
                label: x,
                value: x
              }))
            : null
        )
      }
    },
    enabled: Boolean(visible && initialValues?.ID)
  })

  const LevelsMaterials = useQuery({
    queryKey: ['LevelsMaterials', initialValues?.ID || 0],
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
      } else {
        setValue('_USERLEVEL', '')
      }
    },
    enabled: visible
  })

  const addEditMutation = useMutation({
    mutationFn: async body => {
      let rs = await ProdsAPI.addEdit(body)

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
      Types: values?.Type?.value || MenuActive?.ID || '',
      OnStocks: values?.OnStocks
        ? values?.OnStocks.filter(x => x.value !== '-1')
            .map(x => x.value)
            .toString()
        : '',
      PhotoList: values?.PhotoList ? values?.PhotoList.map(x => x.image) : [],
      Combo: values.Combo ? values.Combo.filter(x => x.Id) : [],
      ContextJSON: JSON.stringify({
        IsNail: values?.IsNail || false
      }),
      ProcessBookDay: '',
      ToProdServiceID2: values.PhacDo
        ? values.ToProdServiceID2.map(service => service.value).join(',')
        : '',
      Rels: values?.Rels ? values?.Rels.map(x => x.value).toString() : ''
    }

    if (AutoScheduleConfig?.Type) {
      if (AutoScheduleConfig?.Type === '1') {
        newValues.ProcessBookDay = AutoScheduleConfig?.Day || ''
      } else {
        if (
          AutoScheduleConfig?.Differents &&
          AutoScheduleConfig?.Differents.length > 0
        ) {
          newValues.ProcessBookDay = AutoScheduleConfig?.Differents.filter(
            x => x.From !== '' && x.To !== '' && x.Day !== ''
          )
            .map(item => `${item.From}-${item.To}:${item.Day}`)
            .join(';')
        }
      }
    }

    delete newValues.AutoScheduleConfig

    var bodyFormData = new FormData()
    for (const property in newValues) {
      if (property === 'id') {
        bodyFormData.append(property, newValues[property])
      } else if (typeof newValues[property] === 'object') {
        bodyFormData.append(
          `[${property}]`,
          JSON.stringify(newValues[property])
        )
      } else if (property === 'Desc' || property === 'Detail') {
        bodyFormData.append(`[${property}]`, encodeURI(newValues[property]))
      } else if (property === 'IsNail') {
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

  let { id, CostBaseOption, AutoScheduleConfig, _USERLEVEL, PhacDo } = watch()
  const isInitialFetching = initialValues?.ID
    ? initialProductsID?.isFetching
    : initialProducts?.isFetching

  useEffect(() => {
    if (!visible || isInitialFetching || !focusTarget) return

    const timer = setTimeout(() => {
      const container = elRef.current
      const escapedField = focusTarget.replace(/"/g, '\\"')
      const fieldWrapper = container?.querySelector(
        `[data-focus-field="${escapedField}"]`
      )
      const targetInput =
        container?.querySelector(`[name="${escapedField}"]`) ||
        fieldWrapper?.querySelector(
          'input, textarea, select, [contenteditable="true"]'
        )

      if (fieldWrapper?.scrollIntoView) {
        fieldWrapper.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        })
      } else if (targetInput?.scrollIntoView) {
        targetInput.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        })
      }

      if (targetInput?.focus) {
        targetInput.focus()
      } else {
        setFocus(focusTarget)
      }
    }, 30)

    return () => clearTimeout(timer)
  }, [visible, isInitialFetching, focusTarget, setFocus])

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
  let ContextJSON = initialValues?.ContextJSON
    ? JSON.parse(initialValues?.ContextJSON)
    : null

  return (
    <>
      {children({
        open: fieldName => {
          setFocusTarget(
            typeof fieldName === 'string' && fieldName
              ? fieldName
              : focusField || ''
          )
          setVisible(true)
        }
      })}
      <AnimatePresence>
        {visible && (
          <FloatingPortal root={document.body}>
            <FormProvider {...methods}>
              <form
                onSubmit={handleSubmit(onSubmit, onInvalid)}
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
                  exit={{ opacity: 0, transition: { duration: 0 } }}
                  transition={{ duration: 0.25 }}
                  onClick={onHide}
                ></m.div>
                <m.div
                  className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 max-w-[910px] w-full"
                  initial={{ opacity: 0, top: '60%' }}
                  animate={{ opacity: 1, top: 'auto' }}
                  exit={{
                    opacity: 0,
                    top: '60%',
                    transition: { duration: 0.15 }
                  }}
                  transition={{ duration: 0.25 }}
                >
                  <div className="flex flex-col h-full bg-[#f5f5f5] rounded shadow-lg dark:bg-dark-aside">
                    <div className="relative flex justify-between px-5 py-4 bg-white border-b rounded-t border-separator dark:border-dark-separator">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-12 h-12 shadow rounded-xl bg-warninglight text-warning">
                          <HeartIcon className="w-6" />
                        </div>
                        <div className="font-number">
                          <div className="text-lg font-bold uppercase">
                            {initialValues?.ID ? (
                              <>
                                {Type === 'POS'
                                  ? 'Chỉnh sửa thông tin dịch vụ (GỐC)'
                                  : 'Thông tin trên WEB/APP (GỐC)'}
                              </>
                            ) : (
                              'Thêm mới dịch vụ (Gốc)'
                            )}
                          </div>
                          <div className="text-sm text-muted2">
                            {initialValues?.Title}
                          </div>
                        </div>
                      </div>
                      <div
                        className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                        onClick={onHide}
                      >
                        <XMarkIcon className="w-8" />
                      </div>
                    </div>
                    {(
                      initialValues?.ID
                        ? initialProductsID?.isFetching
                        : initialProducts?.isFetching
                    ) ? (
                      <div className="relative grow">
                        <LoadingComponentFull
                          bgClassName="bg-white"
                          loading={true}
                        />
                      </div>
                    ) : (
                      <div className="p-5 overflow-auto grow" ref={elRef}>
                        {Type === 'POS' && (
                          <div className="flex flex-col gap-5">
                            <Disclosure initialState={false}>
                              {({ isOpen, toggle }) => (
                                <div className="bg-white p-5 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                  <div className="flex justify-between mb-4">
                                    <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                      Thông tin cơ bản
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
                                    <div
                                      className="mb-4 last:mb-0"
                                      data-focus-field="Title"
                                    >
                                      <div className="font-number">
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

                                    <div className="grid grid-cols-1 gap-4 mb-4 sm:grid-cols-2 last:mb-0">
                                      {isOpen && (
                                        <div data-focus-field="DynamicID">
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
                                      )}
                                      <div data-focus-field="ServiceMinutes">
                                        <div className="font-number">
                                          Số phút thực hiện
                                        </div>
                                        <div className="mt-1">
                                          <Controller
                                            name={`ServiceMinutes`}
                                            control={control}
                                            render={({ field, fieldState }) => (
                                              <div className="relative">
                                                <InputNumber
                                                  name={field.name}
                                                  getInputRef={field.ref}
                                                  onBlur={field.onBlur}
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
                                      <div
                                        className={clsx(
                                          isOpen ? 'col-span-2' : ''
                                        )}
                                      >
                                        <div className="font-number">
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
                                                    isDisabled={
                                                      ContextJSON?.IsNail ||
                                                      false
                                                    }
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
                                                      if (!ReadCate?.hasRight) {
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

                                    {isOpen && (
                                      <div className="mb-4 last:mb-0">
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
                                                          x => x.value === '-1'
                                                        )
                                                      )
                                                    } else {
                                                      field.onChange(
                                                        val
                                                          ? val.filter(
                                                              x =>
                                                                x.value !==
                                                                  '*' &&
                                                                x.value !== '-1'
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
                                                menuPortalTarget={document.body}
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
                                    )}
                                  </div>
                                </div>
                              )}
                            </Disclosure>

                            <div
                              data-focus-field="_USERLEVEL"
                              className="bg-white p-5 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
                            >
                              <div>
                                <div className="flex mb-4">
                                  <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                    Lương nhân viên
                                  </div>
                                </div>

                                <div className="flex items-center py-3 px-4 gap-3 border rounded-lg bg-infolight border-[#c7d2fe] text-info text-sm mb-4">
                                  <div>
                                    <InformationCircleIcon className="w-6" />
                                  </div>
                                  <div className="font-number text-[14px] flex-1">
                                    <div>
                                      Lương ca dịch vụ mặc định sẽ được áp dụng
                                      cho các thẻ chưa có cấu hình riêng.
                                    </div>
                                  </div>
                                </div>

                                <div className="mb-4 last:mb-0">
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
                                    <div className="pr-4 font-light text-muted2">
                                      Chọn Switch để cài đặt lương khác nhau cho
                                      từng cấp bậc
                                    </div>

                                    <Switch
                                      checked={
                                        _USERLEVEL && _USERLEVEL.length > 0
                                      }
                                      onChange={e => {
                                        if (
                                          !LevelsMaterials?.data?.Levels ||
                                          LevelsMaterials?.data?.Levels
                                            ?.length === 0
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
                                          _USERLEVEL && _USERLEVEL.length > 0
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
                              </div>
                            </div>
                            <div className="bg-white p-5 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                              <div className="flex mb-4">
                                <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                  Cài đặt khác
                                </div>
                              </div>
                              <div className="flex flex-col gap-4">
                                {GlobalConfig?.Admin?.isRooms_nang_cao && (
                                  <div>
                                    <div className="font-number">
                                      Tags giường
                                    </div>
                                    <div className="mt-1">
                                      <Controller
                                        name={`Rels`}
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <SelectBedType
                                            configName={
                                              GlobalConfig?.Admin
                                                ?.isCalendarKaraoke
                                                ? 'room'
                                                : 'room_nang_Cao'
                                            }
                                            isMulti
                                            isClearable
                                            menuPortalTarget={document.body}
                                            menuPosition="fixed"
                                            styles={{
                                              menuPortal: base => ({
                                                ...base,
                                                zIndex: 9999
                                              })
                                            }}
                                            onChange={val => {
                                              field.onChange(val)
                                            }}
                                            value={field?.value}
                                            className="select-control"
                                            classNamePrefix="select"
                                            placeholder="Chọn tags giường"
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
                                )}

                                <div>
                                  <div className="font-number">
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
                                <div>
                                  <div className="font-number">
                                    Hệ số dịch vụ
                                  </div>
                                  <div className="mt-1">
                                    <Controller
                                      name={`TourSalaryRatio`}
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
                                <div className="flex flex-col gap-4">
                                  <div>
                                    <div className="font-number">
                                      Cài đặt đặt lịch tự động cho buổi tiếp
                                      theo
                                    </div>
                                    <div className="mt-1">
                                      <Controller
                                        name={`AutoScheduleConfig.Type`}
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <Select
                                            isClearable
                                            menuPortalTarget={document.body}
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
                                                  'AutoScheduleConfig.Day',
                                                  ''
                                                )
                                              } else if (val?.value === '2') {
                                                setValue(
                                                  'AutoScheduleConfig.Differents',
                                                  []
                                                )
                                              }
                                              field.onChange(val?.value || '')
                                            }}
                                            className="select-control"
                                            value={OptionMethodAuto.filter(
                                              x => x.value === field?.value
                                            )}
                                            classNamePrefix="select"
                                            options={OptionMethodAuto || []}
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
                                  {AutoScheduleConfig?.Type === '1' && (
                                    <div>
                                      <div className="font-number">
                                        Số ngày nhắc sau buổi
                                      </div>
                                      <div className="mt-1">
                                        <Controller
                                          name={`AutoScheduleConfig.Day`}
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
                                  {AutoScheduleConfig?.Type === '2' && (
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
                                                  <div className="mb-1 font-number">
                                                    Từ buổi
                                                  </div>
                                                  <div>
                                                    <Controller
                                                      name={`AutoScheduleConfig.Differents[${index}].From`}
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
                                                  <div className="mb-1 font-number">
                                                    Đến buổi
                                                  </div>
                                                  <div>
                                                    <Controller
                                                      name={`AutoScheduleConfig.Differents[${index}].To`}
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
                                                  <div className="mb-1 font-number">
                                                    Số ngày nhắc sau buổi
                                                  </div>
                                                  <div>
                                                    <Controller
                                                      name={`AutoScheduleConfig.Differents[${index}].Day`}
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
                                                    removeDifferents(index)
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
                                </div>
                                {GlobalConfig?.Admin?.chuyennhuong_khacdiem ? (
                                  <div>
                                    <div className="font-number">
                                      Phí chuyển nhượng
                                    </div>
                                    <div className="mt-1">
                                      <Controller
                                        name={`PriceTranfer`}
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
                                )}
                                <div className="mt-4 font-number">
                                  {GlobalConfig?.Admin?.isRootNail && (
                                    <div className="mb-5 last:mb-0">
                                      <div>
                                        <Controller
                                          name={`IsNail`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <div className="flex gap-3">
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
                                              <div className="pt-px">
                                                <div className="font-semibold">
                                                  Dịch vụ Nail
                                                </div>
                                                <div className="text-[#727373] font-light text-[14px]">
                                                  Dịch vụ chăm sóc hoặc làm đẹp
                                                  móng tay, móng chân.
                                                </div>
                                              </div>
                                            </div>
                                          )}
                                        />
                                      </div>
                                    </div>
                                  )}

                                  <div className="mb-5 last:mb-0">
                                    <div>
                                      <Controller
                                        name={`PhacDo`}
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <div className="flex gap-3">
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
                                                Dịch vụ phác đồ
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
                                            <div className="pt-px">
                                              <div className="font-semibold">
                                                Dịch vụ phác đồ
                                              </div>
                                              <div className="text-[#727373] font-light text-[14px]">
                                                Gói kết hợp nhiều dịch vụ - có
                                                thể setup riêng cho từng khách
                                                hàng.
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                      />
                                      {PhacDo && (
                                        <div className="mt-3 ml-[44px]">
                                          <Controller
                                            name="ToProdServiceID2"
                                            control={control}
                                            render={({
                                              field: { ref, ...field }
                                            }) => (
                                              <SelectOriginalService
                                                {...field}
                                                inputId="ToProdServiceID2"
                                                getOptionValue={option =>
                                                  String(option.value)
                                                }
                                                className="select-control"
                                                aria-label="Dịch vụ chọn khi chuyển đổi"
                                                placeholder="Chọn dịch vụ chọn khi chuyển đổi"
                                                loadingMessage={() =>
                                                  'Đang tải…'
                                                }
                                                isMulti
                                                isClearable
                                              />
                                            )}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                        {Type === 'WEB' && (
                          <div className="bg-white p-5 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                            <div className="flex mb-6">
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
                                                e.target.src = toAbsoluteUrl(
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
                                <div className="font-number">Trạng thái</div>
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
                                              ? val.map(x => x.value).toString()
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
                                        onChange={val => field.onChange(val)}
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
                                        onChange={val => field.onChange(val)}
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
                                    name="SaleDecs"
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
                                <div className="font-number">Ngày làm mới</div>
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
                                        errorMessageForce={fieldState?.invalid}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="mb-4">
                              <div className="mb-1 text-lg font-semibold uppercase sm:text-lg">
                                Cài đặt đặt lịch
                              </div>
                            </div>
                            <div
                              className="font-number"
                              data-focus-field="IsRootPublic"
                            >
                              <Controller
                                name={`IsRootPublic`}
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
                                      name={field.name}
                                      value={field.value}
                                      onChange={field.onChange}
                                      checked={field.value}
                                      ref={ref}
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
                                        Bỏ tích này sản phẩm sẽ không được hiển
                                        thị.
                                      </div>
                                    </div>
                                  </label>
                                )}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="bg-white rounded-b flex justify-end gap-2.5 px-5 py-4 border-t border-separator dark:border-dark-separator">
                      <Button
                        onClick={onHide}
                        type="button"
                        className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                      >
                        Đóng
                      </Button>
                      <Button
                        loading={addEditMutation.isLoading}
                        disabled={addEditMutation.isLoading}
                        type="submit"
                        className="relative flex items-center px-4 font-semibold text-white transition rounded-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                      </Button>
                    </div>
                  </div>
                </m.div>
              </form>
            </FormProvider>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerRootAddEdit
