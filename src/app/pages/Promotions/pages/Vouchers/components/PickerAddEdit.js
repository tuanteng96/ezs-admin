import React, { useEffect, useState } from 'react'
import { Button } from 'src/_ezs/partials/button'
import { AnimatePresence, m } from 'framer-motion'
import {
  ArrowLeftIcon,
  CalendarDaysIcon,
  CheckIcon,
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
  SelectProdSelect2
} from 'src/_ezs/partials/select'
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

const AffOptions = [
  {
    label: 'Mã dùng chung',
    value: '1'
  },
  {
    label: 'Mã dành cho một khách hàng',
    value: '2'
  }
]

const ApplyOptions = [
  {
    label: 'Áp dụng kèm chương trình ưu đãi',
    value: 'NG,KM'
  },
  {
    label: 'Không áp dụng kèm chương trình ưu đãi',
    value: 'NG'
  }
]

const defaultValues = {
  VCodeCheck: '',
  AffID: 0,
  ForProdSale: true,
  ForAll: true,
  MetaPerc: '',
  MetaPercType: '1',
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
  IsPublic: 0,
  isPercent: 0,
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
  SkipNewMember: false,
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
  MemberIDs: 0,
  isNMax: '-1',
  isMemberUseMax: '-1',
  isDate: '-1',
  isOrderItemQtyMax: false,
  isOrderQtyMax: false,
  RequireMemberApp: false
}

function PickerAddEdit({ children, rowData, onOpen, onClose }) {
  let isAddMode = !Boolean(rowData?.ID)
  const [visible, setVisible] = useState(false)
  const { bodyRef, contentRef, headerRef, isScrolled, onScroll } =
    useStickyShadow()

  const [stepCurrent, setStepCurrent] = useState(0)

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
    getValues,
    trigger,
    watch,
    clearErrors,
    setError,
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
      let IsMemberAD = '1'

      if (rowData?.MemberGroup) IsMemberAD = '2'
      if (rowData?.Member) IsMemberAD = '3'

      let IsGroupAD = '1'
      if (rowData?.ForCates) IsGroupAD = '2'
      if (rowData?.ForProds) IsGroupAD = '3'

      let newValues = {
        ...rowData,
        SaveFor: '0',
        IsMemberAD,
        IsGroupAD,
        Campaign: {
          ...rowData.Campaign,
          ForceCase: String(rowData.Campaign?.ForceCase),
          MemberIDs: rowData.Member
            ? [
                {
                  ...rowData.Member,
                  label: rowData.Member?.FullName,
                  value: rowData.Member?.ID
                }
              ]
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
        isNMax: Number(rowData?.NMax < 0) ? '-1' : '1',
        isMemberUseMax: Number(rowData?.MemberUseMax < 0) ? '-1' : '1',
        isDate:
          rowData?.DenyHour ||
          rowData?.DenyDay ||
          rowData?.EndDate ||
          rowData?.BeginDate
            ? '1'
            : '-1',
        isOrderItemQtyMax: rowData?.OrderItemQtyMax || false,
        isOrderQtyMax: rowData?.OrderQtyMax || false,
        isOrderItemQtyMin: rowData?.OrderItemQtyMin || false,
        RequireMemberApp: rowData?.RequireMemberApp === 1,
        SkipNewMember: rowData?.SkipNewMember === 1
      }

      if (newValues.MetaPerc) {
        if (newValues?.MemberID > -1) {
          newValues['MetaPercType'] = '2'
          newValues['MemberIDs'] = {
            ...newValues.Member,
            label: newValues.Member?.FullName,
            value: newValues.Member?.ID
          }
          newValues.Campaign['MemberIDs'] = {
            ...newValues.Member,
            label: newValues.Member?.FullName,
            value: newValues.Member?.ID
          }
        } else {
          newValues['MetaPercType'] = '1'
          newValues['MemberIDs'] = {
            value: -1,
            label: -1
          }
          newValues.Campaign['MemberIDs'] = {
            value: -1,
            label: -1
          }
        }
      }

      reset(newValues)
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
        MemberIDs:
          values.Campaign.MemberIDs && Array.isArray(values.Campaign.MemberIDs)
            ? values.Campaign.MemberIDs.map(x => x.value).toString()
            : '',
        ForceQty:
          values.Campaign.MemberIDs && values.Campaign.MemberIDs?.length > 1
            ? values.Campaign.MemberIDs.length
            : values.Campaign.ForceQty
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
        : '',
      RequireMemberApp: values.RequireMemberApp ? 1 : 0,
      SkipNewMember: values?.SkipNewMember ? 1 : 0
    }

    if (values.MetaPerc) {
      if (values?.MetaPercType === '2') {
        newValues.Campaign.MemberIDs = newValues?.MemberIDs?.value || ''
        newValues.MemberIDs = newValues?.MemberIDs?.value || ''
      } else {
        newValues.Campaign.MemberIDs = '-1'
        newValues.MemberIDs = '-1'
      }
    } else {
      newValues.MemberIDs = values?.MemberIDs
        ? values?.MemberIDs.map(x => x.value).toString()
        : 0
    }

    for (let key of [
      'MemberGroup',
      'Member',
      'isDate',
      'isMemberUseMax',
      'isNMax',
      'isOrderItemQtyMax',
      'isOrderQtyMax',
      'MetaPercType'
    ]) {
      delete newValues[key]
    }

    let add = Object.fromEntries(
      Object.entries({
        ...newValues,
        Meta: JSON.stringify({
          ...values.Meta,
          Perc: values.MetaPerc
        })
      }).filter(([key]) => !OMIT_KEYS.includes(key))
    )

    newValues = {
      ...newValues,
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

  const validateStepOne = async () => {
    const isDiscountValid = await trigger(['Discount'], {
      shouldFocus: true
    })

    if (!isDiscountValid) return false

    if (getValues('IsMemberAD') === '3') {
      const memberFieldName =
        rowData?.ID && rowData?.Copy ? 'MemberIDs' : 'Campaign.MemberIDs'
      const memberIDs = getValues(memberFieldName)

      if (!memberIDs || memberIDs.length === 0) {
        setError(memberFieldName, {
          type: 'manual',
          message: 'Vui lòng chọn khách hàng'
        })
        return false
      }

      clearErrors(memberFieldName)
    }

    return true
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
    ValueType,
    MetaPerc,
    MetaPercType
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
                        {stepCurrent === 2 && 'Cài đặt nâng cao'}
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
                        const isValid = await validateStepOne()
                        if (isValid) handleSubmit(onSubmit)()
                        return
                      }
                      if (stepCurrent === 2) {
                        handleSubmit(onSubmit)()
                      }
                    }}
                  >
                    <>
                      {isAddMode ? (
                        'Thêm mới'
                      ) : (
                        <>
                          {rowData?.Copy ? 'Thêm mới nhân bản' : 'Lưu thay đổi'}
                        </>
                      )}
                    </>
                  </Button>
                </div>
              </div>
            </div>

            {(isAddMode || !isLoading) && (
              <div ref={contentRef}>
                <div className="w-[670px] max-w-full mx-auto">
                  {stepCurrent === 1 && (
                    <m.div
                      key="step-1"
                      className="flex flex-col gap-12 py-9"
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
                          <div className="w-[170px]">Giá trị giảm giá</div>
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
                                      'flex items-center justify-center w-12 border rounded cursor-pointer',
                                      field.value === '-1'
                                        ? 'bg-primary border-primary text-white'
                                        : 'bg-white border-[#d3d3d3] hover:bg-[#ebebeb]'
                                    )}
                                  >
                                    VNĐ
                                  </div>
                                  <div
                                    onClick={() => {
                                      field.onChange('2')
                                      setValue('Discount', '')
                                    }}
                                    className={clsx(
                                      'flex items-center justify-center w-10 rounded cursor-pointer border',
                                      field.value === '2'
                                        ? 'bg-primary border-primary text-white'
                                        : 'bg-white border-[#d3d3d3] hover:bg-[#ebebeb]'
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
                                      'flex items-center justify-center px-3 border rounded cursor-pointer font-number font-medium',
                                      field.value === '3'
                                        ? 'bg-primary border-primary text-white'
                                        : 'bg-white border-[#d3d3d3] hover:bg-[#ebebeb]'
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
                                    allowNegative={false}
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
                        <div className="flex gap-4">
                          <div className="w-[170px] pt-3">Giá trị hoa hồng</div>
                          <div className="flex flex-col flex-1 gap-1.5">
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
                            {MetaPerc ? (
                              <>
                                <Controller
                                  name="MetaPercType"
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
                                        options={AffOptions}
                                        value={AffOptions.find(
                                          x => x.value === field.value
                                        )}
                                        onChange={val =>
                                          field.onChange(val?.value || '')
                                        }
                                        placeholder="Chọn loại áp dụng"
                                      />
                                    </div>
                                  )}
                                />
                                {MetaPercType === '2' && (
                                  <Controller
                                    name="MemberIDs"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectMembers
                                        errorMessageForce={fieldState?.invalid}
                                        errorMessage={
                                          fieldState?.error?.message
                                        }
                                        isClearable
                                        value={field.value}
                                        onChange={val => field.onChange(val)}
                                        className={clsx(
                                          'select-control',
                                          fieldState?.invalid &&
                                            'select-control-error'
                                        )}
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
                                )}
                              </>
                            ) : (
                              <></>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="w-[170px]">Số lần sử dụng</div>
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
                                    onChange={val => {
                                      field.onChange(val?.value || '')
                                      if (val?.value === '-1') {
                                        setValue('NMax', '-1')
                                      } else {
                                        setValue('NMax', '')
                                      }
                                    }}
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
                          <div className="w-[170px]">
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
                                    onChange={val => {
                                      field.onChange(val?.value || '')
                                      if (val?.value === '-1') {
                                        setValue('MemberUseMax', '-1')
                                      } else {
                                        setValue('MemberUseMax', '')
                                      }
                                    }}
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
                          <div className="w-[170px] pt-4">
                            Thời gian áp dụng
                          </div>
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
                                    onChange={val => {
                                      field.onChange(val?.value || '')

                                      setValue('BeginDate', '')
                                      setValue('EndDate', '')
                                      setValue('DenyDay', '')
                                      setValue('DenyHour', '')
                                    }}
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
                      </div>
                      <div className="border-t border-t-[#e5e5e5] pt-10">
                        <div className="font-semibold">Đối tượng áp dụng</div>

                        <div className="flex flex-col gap-5 mt-8">
                          {!MetaPerc && (
                            <div className="flex gap-4">
                              <div className="w-[170px]">
                                Khách hàng áp dụng
                              </div>
                              <div className="flex-1">
                                <div className="grid grid-cols-3 gap-4">
                                  <Controller
                                    name="IsMemberAD"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <>
                                        {[
                                          'Tất cả',
                                          'Cho 1 nhóm',
                                          'Chọn khách'
                                        ].map((item, index) => (
                                          <div
                                            className="flex items-center gap-1.5 cursor-pointer"
                                            key={index}
                                            onClick={() => {
                                              if (rowData?.ID && rowData?.Copy)
                                                return
                                              field.onChange(
                                                (index + 1).toString()
                                              )

                                              setValue('ForMemberGroupID', '')
                                              setValue('Campaign.MemberIDs', '')
                                              setValue('MemberIDs', '')
                                              setValue('MemberID', '')

                                              clearErrors([
                                                'MemberIDs',
                                                'Campaign.MemberIDs'
                                              ])
                                            }}
                                          >
                                            <div className="flex gap-2">
                                              <div
                                                className={clsx(
                                                  'w-[22px] h-[22px] border relative flex items-center justify-center rounded-full',
                                                  field.value ===
                                                    (index + 1).toString()
                                                    ? 'border-primary bg-primary'
                                                    : 'border-[#d3d3d3]'
                                                )}
                                              >
                                                <CheckIcon
                                                  className={clsx(
                                                    'w-4 text-white',
                                                    field.value ===
                                                      (index + 1).toString()
                                                      ? 'opacity-100'
                                                      : 'opacity-0'
                                                  )}
                                                />
                                              </div>
                                            </div>
                                            <div className="flex-1 font-number text-[15px]">
                                              {item}
                                            </div>
                                          </div>
                                        ))}
                                      </>
                                    )}
                                  />
                                </div>
                                {IsMemberAD !== '1' && (
                                  <div className="flex flex-col gap-4 p-4 mt-4 bg-gray-100 rounded-lg">
                                    {IsMemberAD === '2' && (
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
                                    )}
                                    {IsMemberAD === '3' && (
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
                                                Mỗi khách hàng được cấp một mã
                                                riêng, số mã tạo ra bằng số
                                                khách hàng được chọn.
                                              </div>
                                            }
                                            align={{
                                              offset: [9, 0]
                                            }}
                                          >
                                            <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                          </Tooltip>
                                        </div>

                                        {rowData?.ID && rowData?.Copy ? (
                                          <>
                                            <div className="mt-1">
                                              <Controller
                                                name="MemberIDs"
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <SelectMembers
                                                    errorMessageForce={
                                                      fieldState?.invalid
                                                    }
                                                    errorMessage={
                                                      fieldState?.error?.message
                                                    }
                                                    isMulti
                                                    isClearable
                                                    value={field.value}
                                                    onChange={val =>
                                                      field.onChange(val)
                                                    }
                                                    className={clsx(
                                                      'select-control',
                                                      fieldState?.invalid &&
                                                        'select-control-error'
                                                    )}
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
                                          </>
                                        ) : (
                                          <div className="mt-1">
                                            <Controller
                                              name="Campaign.MemberIDs"
                                              control={control}
                                              render={({
                                                field: { ref, ...field },
                                                fieldState
                                              }) => (
                                                <>
                                                  <SelectMembers
                                                    errorMessageForce={
                                                      fieldState?.invalid
                                                    }
                                                    errorMessage={
                                                      fieldState?.error?.message
                                                    }
                                                    isMulti
                                                    isClearable
                                                    value={field.value}
                                                    onChange={val => {
                                                      field.onChange(val)
                                                    }}
                                                    className={clsx(
                                                      'select-control',
                                                      fieldState?.invalid &&
                                                        'select-control-error'
                                                    )}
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
                                                </>
                                              )}
                                            />
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="flex gap-4">
                            <div className="w-[170px]">SP/DV áp dụng</div>
                            <div className="flex-1">
                              <div className="grid grid-cols-3 gap-4">
                                <Controller
                                  name="IsGroupAD"
                                  control={control}
                                  render={({
                                    field: { ref, ...field },
                                    fieldState
                                  }) => (
                                    <>
                                      {[
                                        'Tất cả',
                                        'Cho 1 phân loại',
                                        'Chọn SP/DV'
                                      ].map((item, index) => (
                                        <div
                                          onClick={() => {
                                            field.onChange(
                                              (index + 1).toString()
                                            )
                                            setValue('ForCates', '')
                                            setValue('ForProds', '')
                                          }}
                                          className="flex items-center gap-1.5 cursor-pointer"
                                          key={index}
                                        >
                                          <div className="flex gap-2">
                                            <div
                                              className={clsx(
                                                'w-[22px] h-[22px] border relative flex items-center justify-center rounded-full',
                                                field.value ===
                                                  (index + 1).toString()
                                                  ? 'border-primary bg-primary'
                                                  : 'border-[#d3d3d3]'
                                              )}
                                            >
                                              <CheckIcon
                                                className={clsx(
                                                  'w-4 text-white',
                                                  field.value ===
                                                    (index + 1).toString()
                                                    ? 'opacity-100'
                                                    : 'opacity-0'
                                                )}
                                              />
                                            </div>
                                          </div>
                                          <div className="flex-1 font-number text-[15px]">
                                            {item}
                                          </div>
                                        </div>
                                      ))}
                                    </>
                                  )}
                                />
                              </div>
                              {IsGroupAD !== '1' && (
                                <div className="flex flex-col gap-4 p-4 mt-4 bg-gray-100 rounded-lg">
                                  {IsGroupAD === '2' && (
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
                                  )}
                                  {IsGroupAD === '3' && (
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
                                            <SelectProdSelect2
                                              removes={[-1]}
                                              isMulti
                                              Params={{
                                                cmd: 'prod',
                                                ignore_rootsv: 1,
                                                cate_name:
                                                  'san_pham,dich_vu,phu_phi,nvl,the_tien',
                                                _type: 'query'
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
                                              isClearable
                                              value={field.value}
                                              onChange={field.onChange}
                                              placeholder="Chọn mặt hàng"
                                              noOptionsMessage={() =>
                                                'Chưa có mặt hàng.'
                                              }
                                            />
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
                      </div>
                      <div className="border-t border-t-[#e5e5e5] pt-10">
                        <div className="font-semibold">Phạm vi & điều kiện</div>
                        <div className="flex flex-col gap-5 mt-8">
                          {rowData?.ID && !rowData?.Copy && (
                            <div className="flex items-center gap-4">
                              <div className="w-[170px]">
                                Lưu thay đổi áp dụng
                              </div>
                              <Controller
                                name="SaveFor"
                                control={control}
                                rules={{ required: true }}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative flex-1">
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
                                      onChange={val =>
                                        field.onChange(val?.value || '')
                                      }
                                      placeholder="Chọn loại"
                                    />
                                  </div>
                                )}
                              />
                            </div>
                          )}
                          <div className="flex items-center gap-4">
                            <div className="w-[170px]">Điều kiện</div>
                            <Controller
                              name="Apply"
                              control={control}
                              rules={{ required: true }}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <div className="relative flex-1">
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
                                    options={ApplyOptions}
                                    value={ApplyOptions.find(
                                      x => x.value === field.value
                                    )}
                                    onChange={val =>
                                      field.onChange(val?.value || '')
                                    }
                                    placeholder="Chọn điều kiện"
                                  />
                                </div>
                              )}
                            />
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="w-[170px]">Cách tiếp cận</div>
                            <div className="flex-1">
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
                                        'w-[22px] h-[22px] border rounded relative flex items-center justify-center',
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
                                        Hiển thị cho khách hàng
                                      </div>
                                    </div>
                                  </div>
                                )}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div
                        className="flex items-center gap-1.5 text-primary cursor-pointer"
                        onClick={async () => {
                          const isValid = await validateStepOne()
                          if (isValid) setStepCurrent(2)
                          if (bodyRef?.current) bodyRef.current.scrollTop = 0
                          return
                        }}
                      >
                        (*) Cài đặt cấu hình nâng cao
                      </div>
                    </m.div>
                  )}
                  {stepCurrent === 2 && (
                    <m.div
                      key="step-2"
                      className="flex flex-col gap-10 py-9"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    >
                      <div>
                        <div className="text-[36px] leading-[48px] font-bold">
                          Cài đặt nâng cao
                        </div>
                        <div className="text-[#767676] text-[15px] font-light mt-2">
                          Thiết lập các tùy chọn nâng cao để kiểm soát cách áp
                          dụng và hoạt động của hệ thống.
                        </div>
                      </div>

                      <div className="flex flex-col gap-3.5">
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
                                    Giới hạn số lượng trên mỗi sản phẩm / dịch
                                    vụ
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
                                    Giới hạn số lượng mua sản phẩm / dịch vụ tối
                                    thiểu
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
                        <div>
                          <Controller
                            name="RequireMemberApp"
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
                                    Yêu cầu đăng nhập APP
                                  </div>
                                </div>
                              </div>
                            )}
                          />
                        </div>
                        <div>
                          <Controller
                            name="SkipNewMember"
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
                                    Cho phép giới thiệu để hưởng hoa hồng tới
                                    khách cũ
                                  </div>
                                </div>
                              </div>
                            )}
                          />
                        </div>
                      </div>
                      <div>
                        <div>Mô tả Voucher</div>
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
                                placeholder="Nhập mô tả"
                                value={field.value}
                                errorMessageForce={fieldState?.invalid}
                                errorMessage={fieldState?.error?.message}
                                {...field}
                              />
                            )}
                          />
                        </div>
                      </div>
                      {!rowData?.ID && (
                        <div>
                          <div className="font-semibold">Số lượng & tên mã</div>
                          <div className="flex flex-col gap-5 mt-5">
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
                                              typeof val.floatValue ==
                                                'undefined'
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
                                        Cho phép nhập nhiều mã trong một lần
                                        tạo, các mã được phân tách bằng dấu phẩy
                                        (,). Mỗi mã chỉ được tạo một lần, bao
                                        gồm chữ cái (không dấu) và số, với độ
                                        dài tối đa 50 ký tự cho mỗi mã.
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
                            )}
                          </div>
                        </div>
                      )}
                      <div>
                        <div className="font-semibold">Cài đặt chiến dịch</div>
                        <div className="mt-5">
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
