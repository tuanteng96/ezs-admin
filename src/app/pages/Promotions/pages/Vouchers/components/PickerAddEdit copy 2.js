import React, { useEffect, useMemo, useState } from 'react'
import { Button } from 'src/_ezs/partials/button'
import { AnimatePresence, m } from 'framer-motion'
import {
  ArrowLeftIcon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  QuestionMarkCircleIcon
} from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { FloatingPortal } from '@floating-ui/react'
import { Input, InputNumber, InputTextarea } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import useStickyShadow from 'src/_ezs/hooks/useStickyShadow'
import clsx from 'clsx'
import {
  SelectCategoriesAsync,
  SelectClientGroup,
  SelectProds
} from 'src/_ezs/partials/select'
import Disclosure from 'src/_ezs/partials/Disclosure'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import PromotionsAPI from 'src/_ezs/api/promotions.api'
import moment from 'moment'
import { toast } from 'react-toastify'
import Select from 'react-select'
import { SelectMembers } from 'src/_ezs/partials/select/SelectMembers'
import Tooltip from 'rc-tooltip'
import ProdsAPI from 'src/_ezs/api/prods.api'

const schemaValid = yup
  .object({
    Discount: yup
      .mixed()
      .test(
        'required',
        'Vui lòng nhập giá trị giảm giá',
        value =>
          value !== null &&
          typeof value !== 'undefined' &&
          String(value).trim() !== ''
      )
  })
  .required()

const saveOptions = [
  {
    label: 'Chỉ áp dụng cho mã voucher này',
    value: '0'
  },
  {
    label: 'Áp dụng cho tất cả mã cùng chiến dịch',
    value: '1'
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

const defaultValues = {
  VCodeCheck: '',
  AffID: 0,
  ForProdSale: true,
  ForAll: true,
  MetaPerc: '',
  OrderCount: 0,
  NUse: 0,
  Other: false,
  ID: 0,
  Title: '',
  Desc: '',
  Code: '',
  Discount: '',
  CreateDate: '',
  MemberID: '',
  IsPublic: 1,
  isPercent: 1,
  UserID: '',
  NMax: '',
  Apply: 'NG,KM',
  ForCates: '',
  ForProds: '',
  Meta: { Perc: 0, Items: null },
  ForMemberGroupID: 0,
  VoucherCampaignID: 0,
  UseCase: 99,
  IsVisibled: true,
  MemberUseMax: '',
  IsCustom: false,
  CreateCase: 4,
  OrderItemQtyMax: '',
  OrderQtyMax: '',
  ValueType: '-1',
  DenyDay: '',
  DenyHour: '',
  OrderItemQtyMin: '',
  IsTimeAD: '',
  IsOrderItemQtyMax: false,
  IsOrderItemQtyMin: false,
  IsOrderQtyMax: false,
  IsGroupAD: '1',
  IsMemberAD: '1',
  Campaign: {
    notiCalendars: null,
    ID: 0,
    Title: `Chiến dịch ngày ${moment().format('DD/MM/YYYY')}`,
    Desc: '',
    CreateDate: '',
    NotiCalendarID: 0,
    HasNoti: false,
    TotalSet: 1,
    TotalCreated: 0,
    Prefix: '',
    Value: 0,
    IsCreated: false,
    MinVoucherChars: 4,
    IsOneVoucherOnePerson: false,
    UseCase: 0,
    ForceCase: '0',
    ForceQty: 1,
    ForceCode: '',
    MemberIDs: '',
    Total: 10
  },
  notiCalendars: null,
  MemberIDs: null,
  isNMax: '-1',
  isMemberUseMax: '-1',
  isDate: '-1',
  isOrderItemQtyMax: false,
  isOrderQtyMax: false
}

function PickerAddEdit({ children, rowData, onOpen, onClose }) {
  let isAddMode = !Boolean(rowData?.ID)
  const [visible, setVisible] = useState(false)
  const { bodyRef, contentRef, headerRef, isScrolled, onScroll } =
    useStickyShadow()

  const [stepCurrent, setStepCurrent] = useState(0)

  const timeOptions = useMemo(() => {
    const options = []
    for (let hour = 0; hour < 24; hour += 1) {
      for (let minute = 0; minute < 60; minute += 30) {
        const label = `${String(hour).padStart(2, '0')}:${String(
          minute
        ).padStart(2, '0')}`
        options.push({ label, value: label })
      }
    }
    return options
  }, [])

  const queryClient = useQueryClient()

  const onHide = () => {
    onClose?.()

    reset(defaultValues)
    clearErrors()
    setStepCurrent(1)
    setVisible(false)
  }

  const {
    control,
    handleSubmit,
    reset,
    trigger,
    watch,
    clearErrors,
    setValue
  } = useForm({
    defaultValues,
    resolver: yupResolver(schemaValid),
    mode: 'onChange',
    reValidateMode: 'onChange'
  })

  useEffect(() => {
    if (visible && isAddMode) {
      setStepCurrent(1)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    if (visible && rowData?.ID) {
      let newValueType = '-1'
      if (rowData.ValueType === 2) {
        newValueType = '3'
      } else {
        newValueType = rowData.Discount > 100 ? '-1' : '2'
      }

      reset({
        ...rowData,
        SaveFor: '0',
        Campaign: {
          ...rowData.Campaign,
          ForceCase: String(rowData.Campaign?.ForceCase),
          MemberIDs: rowData.Campaign?.MemberIDs
            ? rowData.Campaign?.MemberIDs.split(',').map(x => ({
                label: x,
                value: x
              }))
            : ''
        },
        ValueType: newValueType,
        DenyHour: rowData?.DenyHour || '',
        //MetaPerc: rowData?.MetaPerc || '',
        ForMemberGroupID: rowData?.MemberGroup
          ? {
              ...rowData?.MemberGroup,
              label: rowData?.MemberGroup?.Title,
              value: rowData?.MemberGroup?.ID
            }
          : '',
        isNMax: rowData?.NMax ? '-1' : '1',
        isMemberUseMax: rowData?.MemberUseMax ? '-1' : '1',
        isDate:
          rowData?.DenyHour ||
          rowData?.DenyDay ||
          rowData?.EndDate ||
          rowData?.BeginDate
            ? '-1'
            : '1',
        isOrderItemQtyMax: rowData?.OrderItemQtyMax || false,
        isOrderQtyMax: rowData?.OrderQtyMax || false,
        isOrderItemQtyMin: rowData?.OrderItemQtyMin || false
      })
    } else {
      reset(defaultValues)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    if (visible && bodyRef?.current) {
      bodyRef.current.scrollTop = 0
    }
  }, [stepCurrent, visible, bodyRef])

  let { isLoading } = useQuery({
    queryKey: ['VoucherAddEdit', { id: rowData?.ID }],
    queryFn: async () => {
      //ForCates, ForProds
      let ForCates, ForProds
      if (rowData.ForCates) {
        let { data: rsForCates } = await ProdsAPI.getSelectQuery({
          cmd: 'cate',
          selected: rowData.ForCates
        })
        ForCates = rsForCates?.data
          ? rsForCates?.data.map(x => ({
              ...x,
              label: x.text,
              value: x.id
            }))
          : ''
      }
      if (rowData.ForProds) {
        let { data: rsForProds } = await ProdsAPI.getSelectQuery({
          cmd: 'prod',
          selected: rowData.ForProds
        })
        ForProds = rsForProds?.data
          ? rsForProds?.data.map(x => ({
              ...x,
              label: x.text,
              value: x.id
            }))
          : ''
      }

      return { ForCates, ForProds }
    },
    onSuccess: ({ ForCates, ForProds }) => {
      if (ForCates) {
        setValue('ForCates', ForCates)
      }
      if (ForProds) {
        setValue('ForProds', ForProds)
      }
      setStepCurrent(1)
    },
    enabled: !isAddMode && visible
  })

  const addMutation = useMutation({
    mutationFn: async body => {
      let data = await PromotionsAPI.addEditVouchers(body)
      await queryClient.invalidateQueries(['ListVouchers'])
      return data
    }
  })

  const onSubmit = values => {
    const OMIT_KEYS = ['Campaign', 'notiCalendars']

    let newValues = {
      ...values,
      Campaign: {
        ...values.Campaign,
        MemberIDs: values.Campaign.MemberIDs
          ? values.Campaign.MemberIDs.map(x => x.value).toString()
          : ''
      },
      CreateDate: values.CreateDate
        ? moment(values.CreateDate).format('YYYY-MM-DD HH:mm')
        : moment().format('YYYY-MM-DD HH:mm'),
      NMax: !values.NMax ? '-1' : values.NMax,
      MemberUseMax: !values.MemberUseMax ? '-1' : values.MemberUseMax,
      ValueType: values.ValueType === '3' ? '2' : '0',
      ForCates: values.ForCates
        ? values.ForCates.map(x => x.value).toString()
        : '',
      ForProds: values.ForProds
        ? values.ForProds.map(x => x.value).toString()
        : '',
      ForMemberGroupID: values.ForMemberGroupID?.value || '',
      BeginDate: values.BeginDate
        ? moment(values.BeginDate).format('DD/MM/YYYY HH:mm')
        : '',
      EndDate: values.EndDate
        ? moment(values.EndDate).format('DD/MM/YYYY HH:mm')
        : ''
    }

    for (let key of [
      'isDate',
      'isMemberUseMax',
      'isNMax',
      'isOrderItemQtyMax',
      'isOrderQtyMax'
    ]) {
      delete newValues[key]
    }

    let add = Object.fromEntries(
      Object.entries({
        ...newValues,
        Meta: JSON.stringify(values.Meta)
      }).filter(([key]) => !OMIT_KEYS.includes(key))
    )

    newValues = {
      ...newValues,
      MemberIDs: values?.MemberIDs
        ? values?.MemberIDs.map(x => x.value).toString()
        : null,
      add
    }

    var bodyFormData = new FormData()
    for (const property in newValues) {
      if (property === 'add' || property === 'notiCalendars') {
        bodyFormData.append(
          `${property}`,
          encodeURIComponent(JSON.stringify(newValues[property]))
        )
      } else if (property === 'Campaign') {
        bodyFormData.append(`${property}`, JSON.stringify(newValues[property]))
      } else if (property === 'Meta') {
        bodyFormData.append(
          `[${property}]`,
          JSON.stringify(newValues[property])
        )
      } else {
        bodyFormData.append(`[${property}]`, newValues[property])
      }
    }

    addMutation.mutate(bodyFormData, {
      onSuccess: rs => {
        if (rs?.data?.error) {
          toast.error(rs?.data?.error || 'Lỗi chưa xác định.')
        } else {
          toast.success(
            isAddMode
              ? 'Thêm mới thành công.'
              : rowData?.Copy
              ? 'Thêm mới nhân bản thành công.'
              : 'Cập nhật thành công.'
          )

          onHide()
        }
      }
    })
  }

  const handleSubmitWithoutPropagation = e => {
    e.preventDefault()
    e.stopPropagation()
    handleSubmit(onSubmit)(e)
  }
  const handleScroll = onScroll

  let {
    isNMax,
    isMemberUseMax,
    isDate,
    isOrderItemQtyMax,
    isOrderQtyMax,
    isOrderItemQtyMin,
    IsMemberAD,
    IsGroupAD,
    Campaign,
    ValueType
  } = watch()

  return (
    <>
      {children({
        open: () => {
          setVisible(true)
          onOpen?.()
          requestAnimationFrame(() => {
            if (bodyRef?.current) bodyRef.current.scrollTop = 0
            onScroll()
          })
        }
      })}

      {visible && (
        <FloatingPortal root={document.body}>
          <form
            onSubmit={handleSubmitWithoutPropagation}
            className="fixed inset-0 z-[1002] bg-white flex flex-col overflow-auto"
            autoComplete="off"
            ref={bodyRef}
            onScroll={handleScroll}
            onKeyDown={e => {
              if (e.key === 'Enter') e.preventDefault()
            }}
          >
            <div
              ref={headerRef}
              className={clsx(
                'sticky top-0 left-0 z-50 w-full px-8 bg-white',
                isScrolled && 'shadow-[0_4px_2px_-2px_#1414140f]'
              )}
            >
              <div className="grid grid-cols-2 gap-3 pt-3">
                {[1, 2].map((item, index) => (
                  <m.div
                    key={index}
                    className={clsx('h-[4px] rounded-full')}
                    initial={false}
                    animate={{
                      backgroundColor:
                        stepCurrent >= item ? '#3699ff' : '#f2f2f2'
                    }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                  />
                ))}
              </div>
              <div className="flex justify-between py-3.5">
                <div className="flex items-center gap-4">
                  <Button
                    type="button"
                    onClick={() => {
                      if (stepCurrent === 2) setStepCurrent(1)
                      else if (stepCurrent === 3) setStepCurrent(2)
                      else onHide()
                    }}
                    className="w-12 h-12 border-[#d6d6d6] border rounded-full flex items-center justify-center hover:bg-[#f5f5f5] transition-bg"
                  >
                    <ArrowLeftIcon className="w-6" />
                  </Button>
                  <AnimatePresence initial={false}>
                    {isScrolled && (
                      <m.div
                        className="text-xl font-semibold"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                      >
                        {stepCurrent === 1 && (
                          <>
                            {isAddMode ? (
                              <>Thêm mới mã giảm giá</>
                            ) : (
                              <>
                                {rowData?.Copy ? 'Nhân bản' : 'Chỉnh sửa'} mã
                                giảm giá
                              </>
                            )}
                          </>
                        )}
                        {stepCurrent === 2 && 'Thiết lập loại khuyến mãi'}
                        {stepCurrent === 3 && 'Thiết lập mã và chiến dịch'}
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
                <div className="flex gap-3">
                  <Button
                    className="h-12 border-[#d6d6d6] border px-6 rounded-full font-semibold hover:bg-[#f5f5f5] transition-bg"
                    type="button"
                    onClick={onHide}
                  >
                    Đóng
                  </Button>
                  <Button
                    loading={addMutation.isLoading}
                    disabled={addMutation.isLoading}
                    className="h-12 px-6 font-semibold text-white rounded-full bg-primary disabled:opacity-60"
                    type="button"
                    onClick={async () => {
                      if (stepCurrent === 1) {
                        const isValid = await trigger(['Title', 'Discount'], {
                          shouldFocus: true
                        })
                        if (isValid) setStepCurrent(2)
                        return
                      }
                      if (stepCurrent === 2) {
                        setStepCurrent(3)
                      }
                      if (stepCurrent === 3) {
                        handleSubmit(onSubmit)()
                      }
                    }}
                  >
                    {stepCurrent === 3 ? (
                      <>
                        {isAddMode ? (
                          'Thêm mới'
                        ) : (
                          <>
                            {rowData?.Copy
                              ? 'Thêm mới nhân bản'
                              : 'Lưu thay đổi'}
                          </>
                        )}
                      </>
                    ) : (
                      'Tiếp tục'
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {(isAddMode || !isLoading) && (
              <div ref={contentRef}>
                <div className="w-[600px] max-w-full mx-auto">
                  {stepCurrent === 1 && (
                    <m.div
                      key="step-1"
                      className="flex flex-col gap-8 py-9"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                      <div>
                        <div className="text-[36px] leading-[48px] font-bold">
                          {isAddMode
                            ? 'Thêm mới mã giảm giá'
                            : `${
                                rowData.Copy ? 'Nhân bản' : 'Chỉnh sửa'
                              } mã giảm giá`}
                        </div>
                        <div className="text-[#767676] text-[15px] mt-2 font-light">
                          Tạo mã giảm giá để áp dụng cho đơn hàng hoặc dịch vụ
                          của khách hàng.
                        </div>
                      </div>

                      <div className="flex flex-col gap-5">
                        <div className="flex items-center gap-4">
                          <div className="w-[190px]">Giá trị giảm giá</div>
                          <div className="flex flex-1 gap-3">
                            <Controller
                              name="ValueType"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div className="bg-[#f2f2f2] border border-[#e5e5e5] flex gap-1.5 p-1 rounded">
                                  <div
                                    onClick={() => {
                                      field.onChange('-1')
                                      setValue('Discount', '')
                                    }}
                                    className={clsx(
                                      'flex items-center justify-center w-10 bg-transparent border rounded cursor-pointer',
                                      field.value === '-1'
                                        ? 'bg-white border-[#d3d3d3]'
                                        : 'border-transparent : hover:bg-[#ebebeb]'
                                    )}
                                  >
                                    <svg
                                      className="w-6"
                                      fill="currentColor"
                                      xmlns="http://www.w3.org/2000/svg"
                                      viewBox="0 0 32 32"
                                    >
                                      <path d="M23 11.196V10.5C23 7.365 18.271 5 12 5S1 7.365 1 10.5v5c0 2.611 3.281 4.686 8 5.308v.692c0 3.135 4.729 5.5 11 5.5s11-2.365 11-5.5v-5c0-2.588-3.177-4.665-8-5.304m6 5.304c0 1.652-3.849 3.5-9 3.5q-.7 0-1.385-.046C21.311 18.97 23 17.375 23 15.5v-2.283c3.734.557 6 2.067 6 3.283M9 18.781v-2.973q1.494.194 3 .192a23 23 0 0 0 3-.193v2.974c-.993.147-1.996.22-3 .219a20.4 20.4 0 0 1-3-.219m12-5.04V15.5c0 1.049-1.551 2.175-4 2.859v-2.922c1.614-.39 2.98-.973 4-1.696M12 7c5.151 0 9 1.848 9 3.5S17.151 14 12 14s-9-1.848-9-3.5S6.849 7 12 7m-9 8.5v-1.759c1.02.723 2.386 1.305 4 1.697v2.92c-2.449-.683-4-1.81-4-2.858m8 6v-.521q.492.02 1 .021.727-.001 1.424-.044a15 15 0 0 0 1.576.47v2.933c-2.449-.684-4-1.81-4-2.859m6 3.281V21.8a22.973 22.973 0 0 0 6 .008v2.973c-1.99.292-4.01.292-6 0m8-.422v-2.922c1.614-.39 2.98-.973 4-1.696V21.5c0 1.049-1.551 2.175-4 2.859" />
                                    </svg>
                                  </div>
                                  <div
                                    onClick={() => {
                                      field.onChange('2')
                                      setValue('Discount', '')
                                    }}
                                    className={clsx(
                                      'flex items-center justify-center w-10 rounded cursor-pointer border',
                                      field.value === '2'
                                        ? 'bg-white border-[#d3d3d3]'
                                        : 'border-transparent : hover:bg-[#ebebeb]'
                                    )}
                                  >
                                    <svg
                                      className="w-6"
                                      fill="currentColor"
                                      xmlns="http://www.w3.org/2000/svg"
                                      viewBox="0 0 32 32"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M9.5 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M5 9.5a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0m19.293-3.207a1 1 0 1 1 1.414 1.414l-18 18a1 1 0 0 1-1.414-1.414zM22.5 20a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18 22.5a4.5 4.5 0 1 1 9 0 4.5 4.5 0 0 1-9 0"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                  </div>

                                  <div
                                    onClick={() => {
                                      field.onChange('3')
                                      setValue('Discount', '')
                                    }}
                                    className={clsx(
                                      'flex items-center justify-center px-3 bg-transparent border rounded cursor-pointer font-number font-medium',
                                      field.value === '3'
                                        ? 'bg-white border-[#d3d3d3]'
                                        : 'border-transparent : hover:bg-[#ebebeb]'
                                    )}
                                  >
                                    Đồng giá
                                  </div>
                                </div>
                              )}
                            />
                            <Controller
                              name="Discount"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div className="relative flex-1">
                                  <div className="absolute top-0 left-0 w-10 h-full z-[2] flex items-center justify-center font-number text-[#767676] pointer-events-none">
                                    {(ValueType === '-1' ||
                                      ValueType === '3') && (
                                      <span className="text-[16px]">₫</span>
                                    )}
                                    {ValueType === '2' && (
                                      <span className="text-[16px]">%</span>
                                    )}
                                  </div>
                                  <InputNumber
                                    errorMessageForce={fieldState?.invalid}
                                    className="pl-10 pr-3.5 py-3 font-medium placeholder:font-normal"
                                    thousandSeparator={ValueType !== '2'}
                                    isAllowed={values =>
                                      ValueType !== '2' ||
                                      typeof values.floatValue ===
                                        'undefined' ||
                                      values.floatValue <= 100
                                    }
                                    value={field.value}
                                    placeholder="Nhập giá trị"
                                    onValueChange={val => {
                                      field.onChange(
                                        typeof val.floatValue === 'undefined'
                                          ? val.value
                                          : val.floatValue
                                      )
                                    }}
                                  />
                                </div>
                              )}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="w-[190px]">Số lần sử dụng</div>
                          <div
                            className={clsx(
                              'grid gap-3 flex-1',
                              isNMax === '-1' ? 'grid-cols-1' : 'grid-cols-2'
                            )}
                          >
                            <Controller
                              name="isNMax"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div>
                                  <Select
                                    className="select-control"
                                    classNamePrefix="select"
                                    menuPosition="fixed"
                                    styles={{
                                      menuPortal: base => ({
                                        ...base,
                                        zIndex: 9999
                                      })
                                    }}
                                    menuPortalTarget={document.body}
                                    options={MaxOptions}
                                    value={MaxOptions.find(
                                      x => x.value === field.value
                                    )}
                                    onChange={val =>
                                      field.onChange(val?.value || '')
                                    }
                                    placeholder="Chọn loại giới hạn"
                                  />
                                </div>
                              )}
                            />
                            {isNMax !== '-1' && (
                              <div>
                                <Controller
                                  name="NMax"
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputNumber
                                      thousandSeparator={false}
                                      value={field.value}
                                      placeholder="Nhập số lần sử dụng"
                                      onValueChange={val => {
                                        field.onChange(
                                          typeof val.floatValue == 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }}
                                    />
                                  )}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="w-[190px]">
                            Giới hạn trên mỗi khách hàng
                          </div>
                          <div
                            className={clsx(
                              'grid gap-3 flex-1',
                              isMemberUseMax === '-1'
                                ? 'grid-cols-1'
                                : 'grid-cols-2'
                            )}
                          >
                            <Controller
                              name="isMemberUseMax"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div>
                                  <Select
                                    className="select-control"
                                    classNamePrefix="select"
                                    menuPosition="fixed"
                                    styles={{
                                      menuPortal: base => ({
                                        ...base,
                                        zIndex: 9999
                                      })
                                    }}
                                    menuPortalTarget={document.body}
                                    options={MaxOptions}
                                    value={MaxOptions.find(
                                      x => x.value === field.value
                                    )}
                                    onChange={val =>
                                      field.onChange(val?.value || '')
                                    }
                                    placeholder="Chọn loại giới hạn"
                                  />
                                </div>
                              )}
                            />
                            {isMemberUseMax !== '-1' && (
                              <div>
                                <Controller
                                  name="MemberUseMax"
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <InputNumber
                                      thousandSeparator={false}
                                      value={field.value}
                                      placeholder="Nhập số lần sử dụng"
                                      onValueChange={val => {
                                        field.onChange(
                                          typeof val.floatValue == 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }}
                                    />
                                  )}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className="w-[190px] pt-4">Thời gian áp dụng</div>
                          <div
                            className={clsx(
                              'grid gap-3 mt-1 flex-1',
                              isDate === '-1' ? 'grid-cols-1' : 'grid-cols-1'
                            )}
                          >
                            <Controller
                              name="isDate"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div>
                                  <Select
                                    className="select-control"
                                    classNamePrefix="select"
                                    menuPosition="fixed"
                                    styles={{
                                      menuPortal: base => ({
                                        ...base,
                                        zIndex: 9999
                                      })
                                    }}
                                    menuPortalTarget={document.body}
                                    options={MaxOptions}
                                    value={MaxOptions.find(
                                      x => x.value === field.value
                                    )}
                                    onChange={val =>
                                      field.onChange(val?.value || '')
                                    }
                                    placeholder="Chọn loại giới hạn"
                                  />
                                </div>
                              )}
                            />
                            {isDate !== '-1' && (
                              <div className="flex flex-col gap-3 p-4 bg-gray-100 rounded-lg">
                                <div className="grid grid-cols-1 gap-4">
                                  <div>
                                    <div className="mb-1 font-medium font-number">
                                      Ngày bắt đầu
                                    </div>
                                    <Controller
                                      name="BeginDate"
                                      control={control}
                                      rules={{ required: true }}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <div className="relative">
                                          <InputDatePicker
                                            placeholderText="Chọn ngày bắt đầu"
                                            autoComplete="off"
                                            selected={
                                              field.value
                                                ? new Date(field.value)
                                                : null
                                            }
                                            {...field}
                                            onChange={e => {
                                              field.onChange(e)
                                            }}
                                            dateFormat="HH:mm dd/MM/yyyy"
                                            showTimeSelect
                                            errorMessageForce={
                                              fieldState?.invalid
                                            }
                                            //timeFormat="HH:mm"
                                          />
                                          <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-[#767676] pointer-events-none">
                                            <CalendarDaysIcon className="w-6" />
                                          </div>
                                        </div>
                                      )}
                                    />
                                  </div>
                                  <div>
                                    <div className="mb-1 font-medium font-number">
                                      Ngày kết thúc
                                    </div>
                                    <Controller
                                      name="EndDate"
                                      control={control}
                                      rules={{ required: true }}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <div className="relative">
                                          <InputDatePicker
                                            placeholderText="Chọn ngày kết thúc"
                                            autoComplete="off"
                                            selected={
                                              field.value
                                                ? new Date(field.value)
                                                : null
                                            }
                                            {...field}
                                            onChange={e => {
                                              field.onChange(e)
                                            }}
                                            dateFormat="HH:mm dd/MM/yyyy"
                                            showTimeSelect
                                            errorMessageForce={
                                              fieldState?.invalid
                                            }
                                            //timeFormat="HH:mm"
                                          />
                                          <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-[#767676] pointer-events-none">
                                            <CalendarDaysIcon className="w-6" />
                                          </div>
                                        </div>
                                      )}
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <div className="flex justify-between mb-1 font-medium font-number">
                                      Ngày loại trừ
                                      <Tooltip
                                        overlayClassName="text-white dark:text-dark-light"
                                        placement="top"
                                        trigger={['hover']}
                                        overlay={
                                          <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                            Nhập CN,T2,31/12, ...
                                          </div>
                                        }
                                        align={{
                                          offset: [9, 0]
                                        }}
                                      >
                                        <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                      </Tooltip>
                                    </div>
                                    <Controller
                                      name="DenyDay"
                                      control={control}
                                      rules={{ required: true }}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <div className="relative">
                                          <Input
                                            placeholder="Nhập giá trị"
                                            value={field.value}
                                            errorMessageForce={
                                              fieldState?.invalid
                                            }
                                            errorMessage={
                                              fieldState?.error?.message
                                            }
                                            {...field}
                                          />
                                        </div>
                                      )}
                                    />
                                  </div>
                                  <div>
                                    <div className="flex justify-between mb-1 font-medium font-number">
                                      Giờ loại trừ
                                      <Tooltip
                                        overlayClassName="text-white dark:text-dark-light"
                                        placement="top"
                                        trigger={['hover']}
                                        overlay={
                                          <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                            Nhập 08:00-12:00,20:00-23:30, ...
                                          </div>
                                        }
                                        align={{
                                          offset: [9, 0]
                                        }}
                                      >
                                        <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                      </Tooltip>
                                    </div>
                                    <Controller
                                      name="DenyHour"
                                      control={control}
                                      rules={{ required: true }}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <div className="relative">
                                          <Input
                                            placeholder="Nhập giá trị"
                                            value={field.value}
                                            errorMessageForce={
                                              fieldState?.invalid
                                            }
                                            errorMessage={
                                              fieldState?.error?.message
                                            }
                                            {...field}
                                          />
                                        </div>
                                      )}
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <div>
                          <div>Affiliate</div>
                          <div className="mt-1">
                            <Controller
                              name="MetaPerc"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <InputNumber
                                  thousandSeparator={true}
                                  value={field.value}
                                  placeholder="Nhập giá trị"
                                  onValueChange={val => {
                                    field.onChange(
                                      typeof val.floatValue === 'undefined'
                                        ? val.value
                                        : val.floatValue
                                    )
                                  }}
                                />
                              )}
                            />
                          </div>
                        </div>
                        <div>
                          <div>Mô tả</div>
                          <div className="mt-1">
                            <Controller
                              name="Desc"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <InputTextarea
                                  className="resize-none"
                                  rows={4}
                                  placeholder="Nhập giá trị"
                                  value={field.value}
                                  errorMessageForce={fieldState?.invalid}
                                  errorMessage={fieldState?.error?.message}
                                  {...field}
                                />
                              )}
                            />
                          </div>
                        </div>
                      </div>
                      <Disclosure initialState={false}>
                        {({ isOpen, toggle }) => (
                          <div className="flex flex-col gap-5">
                            <div
                              className="flex items-center gap-1.5 text-primary cursor-pointer"
                              onClick={toggle}
                            >
                              Cài đặt nâng cao
                              <div
                                className={clsx(
                                  isOpen ? 'rotate-180' : 'rotate-0',
                                  'transition-transform'
                                )}
                              >
                                <ChevronDownIcon className="w-4 mt-px" />
                              </div>
                            </div>
                            {isOpen && (
                              <div className="flex flex-col gap-3.5">
                                <div>
                                  <Controller
                                    name="isNMax"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <div
                                        className="inline-flex items-center gap-3 cursor-pointer"
                                        onClick={() =>
                                          field.onChange(!field.value)
                                        }
                                      >
                                        <div
                                          className={clsx(
                                            'w-6 h-6 border rounded relative flex items-center justify-center',
                                            field.value
                                              ? 'border-primary bg-primary'
                                              : 'border-[#d3d3d3]'
                                          )}
                                        >
                                          <CheckIcon
                                            className={clsx(
                                              'w-5 text-white',
                                              field.value
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                        </div>
                                        <div className="flex-1">
                                          <div className="font-number">
                                            Giới hạn số lần sử dụng
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  />
                                  {isNMax && (
                                    <div className="mt-2.5 pl-9 max-w-[400px] w-full">
                                      <Controller
                                        name="NMax"
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <InputNumber
                                            thousandSeparator={false}
                                            value={field.value}
                                            placeholder="Nhập số lần"
                                            onValueChange={val => {
                                              field.onChange(
                                                typeof val.floatValue ==
                                                  'undefined'
                                                  ? val.value
                                                  : val.floatValue
                                              )
                                            }}
                                          />
                                        )}
                                      />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <Controller
                                    name="isMemberUseMax"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <div
                                        className="inline-flex items-center gap-3 cursor-pointer"
                                        onClick={() =>
                                          field.onChange(!field.value)
                                        }
                                      >
                                        <div
                                          className={clsx(
                                            'w-6 h-6 border rounded relative flex items-center justify-center',
                                            field.value
                                              ? 'border-primary bg-primary'
                                              : 'border-[#d3d3d3]'
                                          )}
                                        >
                                          <CheckIcon
                                            className={clsx(
                                              'w-5 text-white',
                                              field.value
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                        </div>
                                        <div className="flex-1">
                                          <div className="font-number">
                                            Giới hạn trên mỗi khách hàng
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  />
                                  {isMemberUseMax && (
                                    <div className="mt-2.5 pl-9 max-w-[400px] w-full">
                                      <Controller
                                        name="MemberUseMax"
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <InputNumber
                                            thousandSeparator={false}
                                            value={field.value}
                                            placeholder="Nhập số lần"
                                            onValueChange={val => {
                                              field.onChange(
                                                typeof val.floatValue ==
                                                  'undefined'
                                                  ? val.value
                                                  : val.floatValue
                                              )
                                            }}
                                          />
                                        )}
                                      />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <Controller
                                    name="isDate"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <div
                                        className="inline-flex items-center gap-3 cursor-pointer"
                                        onClick={() =>
                                          field.onChange(!field.value)
                                        }
                                      >
                                        <div
                                          className={clsx(
                                            'w-6 h-6 border rounded relative flex items-center justify-center',
                                            field.value
                                              ? 'border-primary bg-primary'
                                              : 'border-[#d3d3d3]'
                                          )}
                                        >
                                          <CheckIcon
                                            className={clsx(
                                              'w-5 text-white',
                                              field.value
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                        </div>
                                        <div className="flex-1">
                                          <div className="font-number">
                                            Giới hạn thời gian áp dụng
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  />
                                  {isDate && (
                                    <div className="mt-2.5 pl-9 w-full flex flex-col gap-3">
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <div className="mb-1 font-medium font-number">
                                            Ngày bắt đầu
                                          </div>
                                          <Controller
                                            name="BeginDate"
                                            control={control}
                                            rules={{ required: true }}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <div className="relative">
                                                <InputDatePicker
                                                  placeholderText="Chọn ngày bắt đầu"
                                                  autoComplete="off"
                                                  selected={
                                                    field.value
                                                      ? new Date(field.value)
                                                      : null
                                                  }
                                                  {...field}
                                                  onChange={e => {
                                                    field.onChange(e)
                                                  }}
                                                  dateFormat="HH:mm dd/MM/yyyy"
                                                  showTimeSelect
                                                  errorMessageForce={
                                                    fieldState?.invalid
                                                  }
                                                  //timeFormat="HH:mm"
                                                />
                                                <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-[#767676] pointer-events-none">
                                                  <CalendarDaysIcon className="w-6" />
                                                </div>
                                              </div>
                                            )}
                                          />
                                        </div>
                                        <div>
                                          <div className="mb-1 font-medium font-number">
                                            Ngày kết thúc
                                          </div>
                                          <Controller
                                            name="EndDate"
                                            control={control}
                                            rules={{ required: true }}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <div className="relative">
                                                <InputDatePicker
                                                  placeholderText="Chọn ngày kết thúc"
                                                  autoComplete="off"
                                                  selected={
                                                    field.value
                                                      ? new Date(field.value)
                                                      : null
                                                  }
                                                  {...field}
                                                  onChange={e => {
                                                    field.onChange(e)
                                                  }}
                                                  dateFormat="HH:mm dd/MM/yyyy"
                                                  showTimeSelect
                                                  errorMessageForce={
                                                    fieldState?.invalid
                                                  }
                                                  //timeFormat="HH:mm"
                                                />
                                                <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-[#767676] pointer-events-none">
                                                  <CalendarDaysIcon className="w-6" />
                                                </div>
                                              </div>
                                            )}
                                          />
                                        </div>
                                      </div>
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <div className="flex justify-between mb-1 font-medium font-number">
                                            Ngày loại trừ
                                            <Tooltip
                                              overlayClassName="text-white dark:text-dark-light"
                                              placement="top"
                                              trigger={['hover']}
                                              overlay={
                                                <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                  Nhập CN,T2,31/12, ...
                                                </div>
                                              }
                                              align={{
                                                offset: [9, 0]
                                              }}
                                            >
                                              <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                            </Tooltip>
                                          </div>
                                          <Controller
                                            name="DenyDay"
                                            control={control}
                                            rules={{ required: true }}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <div className="relative">
                                                <Input
                                                  placeholder="Nhập giá trị"
                                                  value={field.value}
                                                  errorMessageForce={
                                                    fieldState?.invalid
                                                  }
                                                  errorMessage={
                                                    fieldState?.error?.message
                                                  }
                                                  {...field}
                                                />
                                              </div>
                                            )}
                                          />
                                        </div>
                                        <div>
                                          <div className="mb-1 font-medium font-number">
                                            Giờ loại trừ
                                          </div>
                                          <Controller
                                            name="DenyHour"
                                            control={control}
                                            rules={{ required: true }}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <div className="relative">
                                                <Select
                                                  isMulti
                                                  closeMenuOnSelect={false}
                                                  className="select-control"
                                                  classNamePrefix="select"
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
                                                  options={timeOptions}
                                                  value={field.value}
                                                  onChange={val =>
                                                    field.onChange(val)
                                                  }
                                                  placeholder="Chọn giờ loại trừ"
                                                />
                                              </div>
                                            )}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <Controller
                                    name="isOrderItemQtyMax"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <div
                                        className="inline-flex items-center gap-3 cursor-pointer"
                                        onClick={() =>
                                          field.onChange(!field.value)
                                        }
                                      >
                                        <div
                                          className={clsx(
                                            'w-6 h-6 border rounded relative flex items-center justify-center',
                                            field.value
                                              ? 'border-primary bg-primary'
                                              : 'border-[#d3d3d3]'
                                          )}
                                        >
                                          <CheckIcon
                                            className={clsx(
                                              'w-5 text-white',
                                              field.value
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                        </div>
                                        <div className="flex-1">
                                          <div className="font-number">
                                            Giới hạn số lượng trên mỗi sản phẩm
                                            / dịch vụ
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  />
                                  {isOrderItemQtyMax && (
                                    <div className="mt-2.5 pl-9 max-w-[400px] w-full">
                                      <Controller
                                        name="OrderItemQtyMax"
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <InputNumber
                                            thousandSeparator={false}
                                            value={field.value}
                                            placeholder="Nhập số lượng"
                                            onValueChange={val => {
                                              field.onChange(
                                                typeof val.floatValue ==
                                                  'undefined'
                                                  ? val.value
                                                  : val.floatValue
                                              )
                                            }}
                                          />
                                        )}
                                      />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <Controller
                                    name="isOrderItemQtyMin"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <div
                                        className="inline-flex items-center gap-3 cursor-pointer"
                                        onClick={() =>
                                          field.onChange(!field.value)
                                        }
                                      >
                                        <div
                                          className={clsx(
                                            'w-6 h-6 border rounded relative flex items-center justify-center',
                                            field.value
                                              ? 'border-primary bg-primary'
                                              : 'border-[#d3d3d3]'
                                          )}
                                        >
                                          <CheckIcon
                                            className={clsx(
                                              'w-5 text-white',
                                              field.value
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                        </div>
                                        <div className="flex-1">
                                          <div className="font-number">
                                            Giới hạn số lượng mua sản phẩm /
                                            dịch vụ tối thiểu
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  />
                                  {isOrderItemQtyMin && (
                                    <div className="mt-2.5 pl-9 max-w-[400px] w-full">
                                      <Controller
                                        name="OrderItemQtyMin"
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <InputNumber
                                            thousandSeparator={false}
                                            value={field.value}
                                            placeholder="Nhập số lượng"
                                            onValueChange={val => {
                                              field.onChange(
                                                typeof val.floatValue ==
                                                  'undefined'
                                                  ? val.value
                                                  : val.floatValue
                                              )
                                            }}
                                          />
                                        )}
                                      />
                                    </div>
                                  )}
                                </div>
                                <div>
                                  <Controller
                                    name="isOrderQtyMax"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <div
                                        className="inline-flex items-center gap-3 cursor-pointer"
                                        onClick={() =>
                                          field.onChange(!field.value)
                                        }
                                      >
                                        <div
                                          className={clsx(
                                            'w-6 h-6 border rounded relative flex items-center justify-center',
                                            field.value
                                              ? 'border-primary bg-primary'
                                              : 'border-[#d3d3d3]'
                                          )}
                                        >
                                          <CheckIcon
                                            className={clsx(
                                              'w-5 text-white',
                                              field.value
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                            )}
                                          />
                                        </div>
                                        <div className="flex-1">
                                          <div className="font-number">
                                            Giới hạn số lượng trên cả đơn hàng
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  />
                                  {isOrderQtyMax && (
                                    <div className="mt-2.5 pl-9 max-w-[400px] w-full">
                                      <Controller
                                        name="OrderQtyMax"
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => (
                                          <InputNumber
                                            thousandSeparator={false}
                                            value={field.value}
                                            placeholder="Nhập số lượng"
                                            onValueChange={val => {
                                              field.onChange(
                                                typeof val.floatValue ==
                                                  'undefined'
                                                  ? val.value
                                                  : val.floatValue
                                              )
                                            }}
                                          />
                                        )}
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </Disclosure>
                    </m.div>
                  )}
                  {stepCurrent === 2 && (
                    <m.div
                      key="step-2"
                      className="flex flex-col gap-8 py-9"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                      <div>
                        <div className="text-[36px] leading-[48px] font-bold">
                          Thiết lập đối tượng áp dụng
                        </div>
                        <div className="text-[#767676] text-[15px] font-light mt-2">
                          Chọn nhóm khách hàng, sản phẩm hoặc dịch vụ được áp
                          dụng mã giảm giá.
                        </div>
                      </div>

                      <div className="flex flex-col gap-5">
                        {rowData?.ID && rowData?.Copy && (
                          <div>
                            <div>Khách hàng</div>
                            <div className="mt-1">
                              <Controller
                                name="MemberIDs"
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <SelectMembers
                                    isMulti
                                    isClearable
                                    value={field.value}
                                    onChange={val => field.onChange(val)}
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
                                )}
                              />
                            </div>
                          </div>
                        )}

                        {!rowData?.ID && (
                          <div>
                            <Controller
                              name="IsMemberAD"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div
                                  className="flex gap-3 cursor-pointer"
                                  onClick={() => {
                                    if (!field.value) {
                                      setValue('ForMemberGroupID', '')
                                      setValue('Campaign.MemberIDs', '')
                                    }
                                    field.onChange(field.value ? '' : '1')
                                  }}
                                >
                                  <div
                                    className={clsx(
                                      'w-6 h-6 border rounded relative flex items-center justify-center',
                                      field.value
                                        ? 'border-primary bg-primary'
                                        : 'border-[#d3d3d3]'
                                    )}
                                  >
                                    <CheckIcon
                                      className={clsx(
                                        'w-5 text-white',
                                        field.value
                                          ? 'opacity-100'
                                          : 'opacity-0'
                                      )}
                                    />
                                  </div>
                                  <div className="flex-1">
                                    <div className="mb-1 font-medium">
                                      Tất cả khách hàng
                                    </div>
                                    <div className="text-[#767676] text-[13px] leading-[18px] font-light">
                                      Áp dụng mã giảm giá cho toàn bộ khách
                                      hàng. Nếu bỏ chọn, bạn có thể thiết lập áp
                                      dụng riêng cho từng khách hàng hoặc theo
                                      nhóm.
                                    </div>
                                  </div>
                                </div>
                              )}
                            />
                            {!IsMemberAD && (
                              <div className="flex flex-col gap-4 mt-4 pl-9">
                                <div>
                                  <div className="font-number">
                                    Nhóm khách hàng
                                  </div>
                                  <div className="mt-1">
                                    <Controller
                                      name="ForMemberGroupID"
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <SelectClientGroup
                                          className="select-control"
                                          menuPosition="fixed"
                                          styles={{
                                            menuPortal: base => ({
                                              ...base,
                                              zIndex: 9999
                                            })
                                          }}
                                          menuPortalTarget={document.body}
                                          isClearable
                                          value={field.value}
                                          onChange={field.onChange}
                                        />
                                      )}
                                    />
                                  </div>
                                </div>
                                <div>
                                  <div className="flex justify-between">
                                    <span className="font-number">
                                      Khách hàng
                                    </span>
                                    <Tooltip
                                      overlayClassName="text-white dark:text-dark-light"
                                      placement="top"
                                      trigger={['hover']}
                                      overlay={
                                        <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                          Mỗi khách hàng được cấp một mã riêng,
                                          số mã tạo ra bằng số khách hàng được
                                          chọn.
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
                                      name="Campaign.MemberIDs"
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <SelectMembers
                                          isMulti
                                          isClearable
                                          value={field.value}
                                          onChange={val => field.onChange(val)}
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
                                      )}
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        <div>
                          <Controller
                            name="IsGroupAD"
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <div
                                className="flex gap-3 cursor-pointer"
                                onClick={() => {
                                  if (!field.value) {
                                    setValue('ForCates', '')
                                    setValue('ForProds', '')
                                  }
                                  field.onChange(field.value ? '' : '1')
                                }}
                              >
                                <div
                                  className={clsx(
                                    'w-6 h-6 border rounded relative flex items-center justify-center',
                                    field.value
                                      ? 'border-primary bg-primary'
                                      : 'border-[#d3d3d3]'
                                  )}
                                >
                                  <CheckIcon
                                    className={clsx(
                                      'w-5 text-white',
                                      field.value ? 'opacity-100' : 'opacity-0'
                                    )}
                                  />
                                </div>
                                <div className="flex-1">
                                  <div className="mb-1 font-medium">
                                    Tất cả sản phẩm, dịch vụ
                                  </div>
                                  <div className="text-[#767676] text-[13px] leading-[18px] font-light">
                                    Áp dụng mã giảm giá cho toàn bộ sản phẩm và
                                    dịch vụ. Nếu bỏ chọn, bạn có thể thiết lập
                                    áp dụng cho từng sản phẩm hoặc dịch vụ cụ
                                    thể.
                                  </div>
                                </div>
                              </div>
                            )}
                          />
                          {!IsGroupAD && (
                            <div className="flex flex-col gap-4 mt-4 pl-9">
                              <div>
                                <div className="font-number">
                                  Áp dụng danh mục
                                </div>
                                <div className="mt-1">
                                  <Controller
                                    name="ForCates"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectCategoriesAsync
                                        allOptions
                                        isMulti
                                        isClearable
                                        Type="SP,DV,NVL,TT,NH"
                                        className="select-control"
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                        menuPortalTarget={document.body}
                                        placeholder="Chọn danh mục"
                                        noOptionsMessage={() =>
                                          'Danh mục trống.'
                                        }
                                        onChange={val => {
                                          field.onChange(val)
                                        }}
                                        value={field.value}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                              <div>
                                <div className="font-number">
                                  Áp dụng mặt hàng
                                </div>
                                <div className="mt-1">
                                  <Controller
                                    name="ForProds"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectProds
                                        isMulti
                                        className="select-control"
                                        isDynamicID={false}
                                        cates=""
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                        menuPortalTarget={document.body}
                                        isClearable
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(val)
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="border-t border-t-[#e5e5e5] pt-8 flex flex-col gap-5">
                        <div className="text-lg font-semibold">
                          Điều kiện áp dụng
                        </div>
                        <div>
                          <Controller
                            name="Apply"
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <div
                                className="inline-flex items-center gap-3 cursor-pointer"
                                onClick={() =>
                                  field.onChange(
                                    field.value === 'NG' ? 'NG,KM' : 'NG'
                                  )
                                }
                              >
                                <div
                                  className={clsx(
                                    'w-6 h-6 border rounded relative flex items-center justify-center',
                                    field.value === 'NG,KM'
                                      ? 'border-primary bg-primary'
                                      : 'border-[#d3d3d3]'
                                  )}
                                >
                                  <CheckIcon
                                    className={clsx(
                                      'w-5 text-white',
                                      field.value ? 'opacity-100' : 'opacity-0'
                                    )}
                                  />
                                </div>
                                <div className="flex-1">
                                  <div className="font-number">
                                    Áp dụng kèm chương trình ưu đãi
                                  </div>
                                </div>
                              </div>
                            )}
                          />
                        </div>
                      </div>
                    </m.div>
                  )}
                  {stepCurrent === 3 && (
                    <m.div
                      key="step-3"
                      className="flex flex-col gap-8 py-9"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                      <div>
                        <div className="text-[36px] leading-[48px] font-bold">
                          Thiết lập mã và chiến dịch
                        </div>
                        <div className="text-[#767676] text-[15px] font-light mt-2">
                          Thiết lập thông tin mã giảm giá, số lượng và chiến
                          dịch áp dụng.
                        </div>
                      </div>
                      {!rowData?.ID && (
                        <div className="flex flex-col gap-5">
                          <div>
                            <Controller
                              name="Campaign.ForceCase"
                              control={control}
                              rules={{ required: true }}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div className="relative grid grid-cols-2 gap-6">
                                  <div
                                    className="inline-flex items-center gap-3 cursor-pointer"
                                    onClick={() => {
                                      field.onChange('0')
                                      setValue('Campaign.ForceQty', 1)
                                    }}
                                  >
                                    <div
                                      className={clsx(
                                        'w-6 h-6 border rounded relative flex items-center justify-center',
                                        field.value === '0'
                                          ? 'border-primary bg-primary'
                                          : 'border-[#d3d3d3]'
                                      )}
                                    >
                                      <CheckIcon
                                        className={clsx(
                                          'w-5 text-white',
                                          field.value === '0'
                                            ? 'opacity-100'
                                            : 'opacity-0'
                                        )}
                                      />
                                    </div>
                                    <div className="flex-1 font-medium font-number">
                                      Thiết lập tạo mã tự động
                                    </div>
                                  </div>
                                  <div
                                    className="inline-flex items-center gap-3 cursor-pointer"
                                    onClick={() => {
                                      field.onChange('1')
                                      setValue('Campaign.ForceCode', '')
                                    }}
                                  >
                                    <div
                                      className={clsx(
                                        'w-6 h-6 border rounded relative flex items-center justify-center',
                                        field.value === '1'
                                          ? 'border-primary bg-primary'
                                          : 'border-[#d3d3d3]'
                                      )}
                                    >
                                      <CheckIcon
                                        className={clsx(
                                          'w-5 text-white',
                                          field.value === '1'
                                            ? 'opacity-100'
                                            : 'opacity-0'
                                        )}
                                      />
                                    </div>
                                    <div className="flex-1 font-medium font-number">
                                      Nhập mã thủ công
                                    </div>
                                  </div>
                                </div>
                              )}
                            />
                          </div>

                          {Campaign?.ForceCase === '0' ? (
                            <div>
                              <div>Số lượng mã</div>
                              <div className="mt-1">
                                <Controller
                                  name="Campaign.ForceQty"
                                  control={control}
                                  rules={{ required: true }}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <div className="relative">
                                      <InputNumber
                                        thousandSeparator={false}
                                        value={field.value}
                                        placeholder="Nhập số lượng"
                                        onValueChange={val => {
                                          field.onChange(
                                            typeof val.floatValue == 'undefined'
                                              ? val.value
                                              : val.floatValue
                                          )
                                        }}
                                      />
                                    </div>
                                  )}
                                />
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="flex justify-between">
                                Nhập mã
                                <Tooltip
                                  overlayClassName="text-white dark:text-dark-light"
                                  placement="top"
                                  trigger={['hover']}
                                  overlay={
                                    <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                      Cho phép nhập nhiều mã trong một lần tạo,
                                      các mã được phân tách bằng dấu phẩy (,).
                                      Mỗi mã chỉ được tạo một lần, bao gồm chữ
                                      cái (không dấu) và số, với độ dài tối đa
                                      50 ký tự cho mỗi mã.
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
                                  name="Campaign.ForceCode"
                                  control={control}
                                  rules={{ required: true }}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <div className="relative">
                                      <InputTextarea
                                        className="resize-none"
                                        rows={4}
                                        placeholder="Nhập mã tạo"
                                        value={field.value}
                                        errorMessageForce={fieldState?.invalid}
                                        errorMessage={
                                          fieldState?.error?.message
                                        }
                                        {...field}
                                      />
                                    </div>
                                  )}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex flex-col gap-5">
                        {!rowData?.ID && (
                          <div>
                            <div className="text-lg font-semibold">
                              Chiến dịch
                            </div>
                            <div className="text-[#767676] text-[15px] font-light mt-1">
                              Thiết lập tên, phạm vi áp dụng của chiến dịch.
                            </div>
                          </div>
                        )}

                        <div>
                          <div>Tên chiến dịch</div>
                          <div className="mt-1">
                            <Controller
                              name="Campaign.Title"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <Input
                                  disabled={rowData?.ID}
                                  placeholder="Nhập tên chiến dịch"
                                  value={field.value}
                                  errorMessageForce={fieldState?.invalid}
                                  errorMessage={fieldState?.error?.message}
                                  {...field}
                                />
                              )}
                            />
                          </div>
                        </div>
                        {rowData?.ID && !rowData?.Copy && (
                          <div>
                            <div>Lưu thay đổi áp dụng</div>
                            <Controller
                              name="SaveFor"
                              control={control}
                              rules={{ required: true }}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div className="relative mt-1">
                                  <Select
                                    className="select-control"
                                    classNamePrefix="select"
                                    menuPosition="fixed"
                                    styles={{
                                      menuPortal: base => ({
                                        ...base,
                                        zIndex: 9999
                                      })
                                    }}
                                    menuPortalTarget={document.body}
                                    options={saveOptions}
                                    value={saveOptions.find(
                                      x => x.value === field.value
                                    )}
                                    onChange={val => field.onChange(val)}
                                    placeholder="Chọn loại"
                                  />
                                </div>
                              )}
                            />
                          </div>
                        )}

                        <div>
                          <Controller
                            name="IsVisibled"
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <div
                                className="inline-flex items-center gap-3 cursor-pointer"
                                onClick={() => field.onChange(!field.value)}
                              >
                                <div
                                  className={clsx(
                                    'w-6 h-6 border rounded relative flex items-center justify-center',
                                    field.value
                                      ? 'border-primary bg-primary'
                                      : 'border-[#d3d3d3]'
                                  )}
                                >
                                  <CheckIcon
                                    className={clsx(
                                      'w-5 text-white',
                                      field.value ? 'opacity-100' : 'opacity-0'
                                    )}
                                  />
                                </div>
                                <div className="flex-1">
                                  <div className="font-number">
                                    Hiển thị cho khách hàng
                                  </div>
                                </div>
                              </div>
                            )}
                          />
                        </div>
                      </div>
                    </m.div>
                  )}
                </div>
              </div>
            )}
            {!isAddMode && isLoading && (
              <div className="absolute top-0 left-0 z-10 flex items-center justify-center w-full h-full">
                <div role="status">
                  <svg
                    className="w-12 text-gray-300 animate-spin"
                    viewBox="0 0 64 64"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M32 3C35.8083 3 39.5794 3.75011 43.0978 5.20749C46.6163 6.66488 49.8132 8.80101 52.5061 11.4939C55.199 14.1868 57.3351 17.3837 58.7925 20.9022C60.2499 24.4206 61 28.1917 61 32C61 35.8083 60.2499 39.5794 58.7925 43.0978C57.3351 46.6163 55.199 49.8132 52.5061 52.5061C49.8132 55.199 46.6163 57.3351 43.0978 58.7925C39.5794 60.2499 35.8083 61 32 61C28.1917 61 24.4206 60.2499 20.9022 58.7925C17.3837 57.3351 14.1868 55.199 11.4939 52.5061C8.801 49.8132 6.66487 46.6163 5.20749 43.0978C3.7501 39.5794 3 35.8083 3 32C3 28.1917 3.75011 24.4206 5.2075 20.9022C6.66489 17.3837 8.80101 14.1868 11.4939 11.4939C14.1868 8.80099 17.3838 6.66487 20.9022 5.20749C24.4206 3.7501 28.1917 3 32 3L32 3Z"
                      stroke="currentColor"
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M32 3C36.5778 3 41.0906 4.08374 45.1692 6.16256C49.2477 8.24138 52.7762 11.2562 55.466 14.9605C58.1558 18.6647 59.9304 22.9531 60.6448 27.4748C61.3591 31.9965 60.9928 36.6232 59.5759 40.9762"
                      stroke="currentColor"
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-primary"
                    ></path>
                  </svg>
                  <span className="sr-only">Loading...</span>
                </div>
              </div>
            )}
          </form>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerAddEdit
