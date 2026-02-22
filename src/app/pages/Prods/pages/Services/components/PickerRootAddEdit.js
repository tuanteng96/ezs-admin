/* eslint-disable react/jsx-no-target-blank */

import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowSmallLeftIcon,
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
  SelectCategoryProds,
  SelectStatusGenerate,
  SelectStocks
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
import Select from 'react-select'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import moment from 'moment'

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

function PickerRootAddEdit({ children, initialValues }) {
  const [visible, setVisible] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isSalary, setIsSalary] = useState(false)

  let elRef = useRef()

  let { MenuActive } = useProds()

  const { Stocks } = useAuth()
  const { GlobalConfig } = useLayout()

  const { ReadApp_type, ReadCate, DelApp } = useRoles([
    'ReadApp_type',
    'ReadCate',
    'DelApp'
  ])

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
      DynamicID: '',
      PriceBase: '',
      id: 0,
      Desc: '',
      Detail: '',
      PhotoList: [],
      Combo: '',
      ServiceMinutes: '',
      IsRootPublic: true,
      AutoScheduleConfig: {
        Type: '',
        Day: '',
        Differents: []
      },
      RenewDate: new Date(),
      BonusExtra: '',
      Status: ''
    },
    resolver: yupResolver(schemaAddEdit)
  })

  const { control, handleSubmit, reset, setValue, watch } = methods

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
      let formData = new FormData()
      formData.append(
        'did',
        data?.data?.list && data?.data?.list.length > 0
          ? data?.data?.list[0]?.DynamicID || data?.data?.list[0].DynamicID_1
          : ''
      )

      let { data: Options } = await ProdsAPI.getProdsIdOption(formData)

      return data?.data?.list && data?.data?.list.length > 0
        ? {
            ...data?.data?.list[0],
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

        setValue('ServiceMinutes', data?.ServiceMinutes || '')
        setValue('BonusExtra', data?.BonusExtra || '')
        setValue('CostBaseOption', data?.CostBaseOption?.toString() || '0')
        setValue('PhacDo', data?.PhacDo)
        setValue('Status', data?.Status?.toString() || '')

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
        setIsSalary(true)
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
      ProcessBookDay: ''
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

  let { id, Combo, CostBaseOption, AutoScheduleConfig, _USERLEVEL } = watch()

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
              <div className="flex justify-between p-4 border-b sm:px-8 sm:py-6 border-separator">
                <div className="flex items-center">
                  <div
                    className="flex items-center justify-center h-full pr-4 cursor-pointer"
                    onClick={onHide}
                  >
                    <ArrowSmallLeftIcon className="w-7 sm:w-8" />
                  </div>
                  <div className="flex items-center text-xl font-semibold sm:text-2xl lg:text-3xl">
                    {initialValues?.ID
                      ? 'Chỉnh sửa dịch vụ (Gốc)'
                      : 'Thêm mới dịch vụ (Gốc)'}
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
                  ? initialProductsID?.isFetching
                  : initialProducts?.isFetching
              ) ? (
                <div className="relative grow">
                  <LoadingComponentFull bgClassName="bg-white" loading={true} />
                </div>
              ) : (
                <div className="overflow-auto lg:py-10 grow sm:p-4" ref={elRef}>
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
                                                field.onChange(e.target.value)
                                              }}
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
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
                                                    options.forEach(option => {
                                                      if (
                                                        inputValue &&
                                                        inputValue.toLowerCase() !==
                                                          option.label.toLowerCase()
                                                      ) {
                                                        returnValue = true
                                                      }
                                                    })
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
                                  <div className="grid grid-cols-2 gap-5 mb-4 last:mb-0">
                                    <div>
                                      <div className="font-medium">
                                        Số phút thực hiện
                                      </div>
                                      <div className="mt-1">
                                        <Controller
                                          name={`ServiceMinutes`}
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
                                      {/* <div className="font-light text-muted2 mt-1.5">
                                        Trung bình sử dụng trong 60 ngày sẽ hết
                                        1 sản phẩm, để gần ngày hết hạn nhân
                                        viên sẽ tiếp cận để Up Sale
                                      </div> */}
                                    </div>
                                  </div>
                                </div>
                                <div className="pt-5 border-t mt-7 border-t-separator">
                                  <div className="mb-4">
                                    <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                      Thông tin bán hàng
                                    </div>
                                    <div className="font-light text-muted2">
                                      Cài đặt thông tin giá cost, giá bán của
                                      mặt hàng.
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 gap-4 mb-4">
                                    <div>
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
                                                        x => x.value === '-1'
                                                      )
                                                    )
                                                  } else {
                                                    field.onChange(
                                                      val
                                                        ? val.filter(
                                                            x =>
                                                              x.value !== '*' &&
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
                                          Do thẻ có {Combo.length} dịch vụ nên
                                          lương ca dịch vụ sẽ tính theo dịch vụ
                                          gốc được thực hiện.
                                        </div>
                                      ) : (
                                        <div className="font-light text-muted2">
                                          Lương ca dịch vụ được tính theo cài
                                          đặt dịch vụ gốc, trường hợp Thẻ liệu
                                          trình có mức lương Tour thì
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
                                                fieldsUserLevel.map((x, i) => (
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
                                            Chọn Switch để cài đặt lương khác
                                            nhau cho từng cấp bậc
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
                                        {GlobalConfig?.Admin?.extrasalary && (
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
                                </div>
                              </div>
                            </Tab.Panel>
                          </>
                        )}
                        <Tab.Panel>
                          <div>
                            <div className="mb-6">
                              <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                Thông tin nâng cao
                              </div>
                              <div className="font-light text-muted2">
                                Thiết lập các thông tin mở rộng như giá cost,
                                thời lượng, phân loại dịch vụ và các cấu hình bổ
                                sung.
                              </div>
                            </div>

                            <div className="mb-6">
                              <div className="gap-4">
                                <div>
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
                                                onChange={field.onChange}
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
                                                  Dịch vụ chăm sóc hoặc làm đẹp
                                                  móng tay, móng chân.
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
                                        name={`PhacDo`}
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
                                              onChange={field.onChange}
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
                                                Gói kết hợp nhiều dịch vụ - có
                                                thể setup riêng cho từng khách
                                                hàng.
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
                            <div className="mb-6">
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
                            </div>
                            <div className="mb-6">
                              <div className="mb-1 text-lg font-semibold sm:text-2xl">
                                Tự động đặt lịch
                              </div>
                              <div className="font-light text-muted2">
                                Số ngày tự động đặt lịch sau khi hoàn thành buổi
                                & Chỉ áp dụng khi mua thẻ dịch vụ.
                              </div>
                            </div>

                            <div>
                              <div className="mb-5 last:mb-0">
                                <div className="font-medium">
                                  Cách thức tính tự động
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
                                        components={{ Option: CustomOption }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                              {AutoScheduleConfig?.Type === '1' && (
                                <div className="mb-5 last:mb-0">
                                  <div className="font-medium">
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
                                      fieldsDifferents.map((item, index) => (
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
                                                name={`AutoScheduleConfig.Differents[${index}].From`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <div className="relative">
                                                    <InputNumber
                                                      thousandSeparator={true}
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
                                            <div className="mb-1 font-medium">
                                              Đến buổi
                                            </div>
                                            <div>
                                              <Controller
                                                name={`AutoScheduleConfig.Differents[${index}].To`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <div className="relative">
                                                    <InputNumber
                                                      thousandSeparator={true}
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
                                            <div className="mb-1 font-medium">
                                              Số ngày nhắc sau buổi
                                            </div>
                                            <div>
                                              <Controller
                                                name={`AutoScheduleConfig.Differents[${index}].Day`}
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
                                          <div
                                            className="min-w-12 w-12 h-12 bg-[#f6f6f6] rounded flex items-center justify-center cursor-pointer text-danger"
                                            onClick={() =>
                                              removeDifferents(index)
                                            }
                                          >
                                            <TrashIcon className="w-5" />
                                          </div>
                                        </div>
                                      ))}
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
                                  Cài đặt các thông tin hiển thị trên Website,
                                  App, Zalo App
                                </div>
                              </div>
                              <div className="mb-6">
                                <div className="mb-4 last:mb-0">
                                  <div className="font-medium">Hình ảnh</div>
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
                                  <div className="font-medium">Trạng thái</div>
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
                                          onChange={val => field.onChange(val)}
                                          placeholder="Nhập mô tả"
                                        />
                                      )}
                                    />
                                  </div>
                                </div>
                                <div className="mb-5 last:mb-0">
                                  <div className="font-medium">Chi tiết</div>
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
                                  <div className="font-medium">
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
                                  Cài đặt đặt lịch
                                </div>
                              </div>
                              <div>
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
                                          Bỏ tích này sản phẩm sẽ không được
                                          hiển thị.
                                        </div>
                                      </div>
                                    </label>
                                  )}
                                />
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

export default PickerRootAddEdit
