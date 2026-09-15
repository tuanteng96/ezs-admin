import React, { useEffect, useRef, useState } from 'react'
import { Button } from 'src/_ezs/partials/button'
import { AnimatePresence, m } from 'framer-motion'
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { FloatingPortal } from '@floating-ui/react'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import useStickyShadow from 'src/_ezs/hooks/useStickyShadow'
import clsx from 'clsx'
import {
  SelectCategoriesAsync,
  SelectClientGroup,
  SelectProdSelect2,
  SelectStocks
} from 'src/_ezs/partials/select'
import Disclosure from 'src/_ezs/partials/Disclosure'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import PromotionsAPI from 'src/_ezs/api/promotions.api'
import moment from 'moment'
import { toast } from 'react-toastify'

const schemaValid = yup
  .object({
    Title: yup.string().required('Trường này là bắt buộc'),
    Json: yup
      .array()
      .min(1, 'Vui lòng thêm ít nhất 1 khuyến mãi')
      .required('Vui lòng thêm ít nhất 1 khuyến mãi')
      .of(
        yup.object().shape({
          Name: yup.string(),
          PriceSale: yup.string().when('Name', {
            is: 'KM_GIA',
            then: schema => schema.required('Vui lòng nhập giá giảm'),
            otherwise: schema => schema.notRequired()
          }),
          AddMore: yup.string().when('Name', {
            is: 'KM_TANG_BUOI',
            then: schema => schema.required('Vui lòng nhập số buổi tặng'),
            otherwise: schema => schema.notRequired()
          })
        })
      )
  })
  .required()

const defaultValues = {
  CanEdit: '',
  ID: 0,
  Title: '', // Tiêu đề
  Desc: '', // Mô tả
  Content: '',
  CreateDate: new Date(),
  FromDate: new Date(),
  ToDate: null,
  Json: [],
  IsPublic: true,
  UserID: 0,
  Types: '',
  FriendStr: '',
  isUnlimited: true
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
    setOpenDisclosureId(null)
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
    formState: { errors }
  } = useForm({
    defaultValues,
    resolver: yupResolver(schemaValid),
    mode: 'onChange',
    reValidateMode: 'onChange'
  })

  const { fields, remove, append } = useFieldArray({
    control,
    name: 'Json'
  })

  const [openDisclosureId, setOpenDisclosureId] = useState(null)
  const shouldOpenLastRef = useRef(false)
  const prevFieldsLengthRef = useRef(fields.length)

  useEffect(() => {
    if (
      shouldOpenLastRef.current &&
      fields.length > 0 &&
      fields.length !== prevFieldsLengthRef.current
    ) {
      const lastItem = fields[fields.length - 1]
      setOpenDisclosureId(lastItem?.id || null)
      shouldOpenLastRef.current = false
    }
    prevFieldsLengthRef.current = fields.length
  }, [fields])

  useEffect(() => {
    if (visible && isAddMode) {
      setStepCurrent(1)
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  let { isLoading } = useQuery({
    queryKey: ['PromotionAddEdit', { id: rowData?.ID }],
    queryFn: async () => {
      let bodyFormData = new FormData()

      bodyFormData.append('ids', rowData?.ID)

      let { data } = await PromotionsAPI.getPromotionSetupId(bodyFormData)

      return data?.data && data?.data.length > 0 ? data?.data[0] : null
    },
    onSuccess: rs => {
      if (rs) {
        reset({
          CanEdit: rs?.CanEdit,
          ID: rs?.ID,
          Title: rs?.Title, // Tiêu đề
          Desc: rs?.Desc || '', // Mô tả
          Content: rs?.Content || '',
          CreateDate: moment(rs?.CreateDate, 'YYYY-MM-DD HH:mm').toDate(),
          FromDate:
            moment(rs?.FromDate).format('YYYY') === '2000'
              ? null
              : moment(rs?.FromDate, 'YYYY-MM-DD HH:mm').toDate(),
          ToDate:
            moment(rs?.ToDate).format('YYYY') === '2099'
              ? null
              : moment(rs?.ToDate, 'YYYY-MM-DD HH:mm').toDate(),
          isUnlimited: moment(rs?.FromDate).format('YYYY') === '2000',
          Json: rs?.Items
            ? rs?.Items.map(x => {
                let obj = {
                  OnCateIDs: [],
                  OnProdIDs: [],
                  OnMGIDs: [],
                  OnStockIDs: '',
                  Name: x.Name
                }

                if (x.Name === 'KM_GIA') {
                  obj['PriceSale'] = x.PriceSale
                } else {
                  obj['AddMore'] = x.AddMore
                }

                if (x?.CateTextIds) {
                  obj.OnCateIDs = x?.CateTextIds.split(',')
                    .map(item => {
                      const lastColonIndex = item.lastIndexOf(':')

                      return {
                        label: item.slice(0, lastColonIndex).trim(),
                        value: Number(item.slice(lastColonIndex + 1).trim())
                      }
                    })
                    .filter(k => k.value)
                }

                if (x?.ProdTextIds) {
                  obj.OnProdIDs = x?.ProdTextIds.split(',')
                    .map(item => {
                      const lastColonIndex = item.lastIndexOf(':')

                      return {
                        label: item.slice(0, lastColonIndex).trim(),
                        value: Number(item.slice(lastColonIndex + 1).trim())
                      }
                    })
                    .filter(k => k.value)
                }

                if (x?.StockTextIds) {
                  obj.OnStockIDs = x?.StockTextIds.split(',')
                    .map(item => {
                      const lastColonIndex = item.lastIndexOf(':')

                      return {
                        label: item.slice(0, lastColonIndex).trim(),
                        value: Number(item.slice(lastColonIndex + 1).trim())
                      }
                    })
                    .filter(k => k.value)
                }

                if (x?.MGTextIds) {
                  obj.OnMGIDs = x?.MGTextIds.split(',')
                    .map(item => {
                      const lastColonIndex = item.lastIndexOf(':')

                      return {
                        label: item.slice(0, lastColonIndex).trim(),
                        value: Number(item.slice(lastColonIndex + 1).trim())
                      }
                    })
                    .filter(k => k.value)
                }

                return obj
              })
            : [],
          IsPublic: rs?.IsPublic,
          UserID: rs?.UserID,
          Types: rs?.Types || '',
          FriendStr: rs?.Types?.FriendStr || ''
        })

        setStepCurrent(1)
      } else {
        onHide()
      }
    },
    enabled: !isAddMode && visible
  })

  const addMutation = useMutation({
    mutationFn: async body => {
      let data = await PromotionsAPI.addEditCampaigns(body)
      await queryClient.invalidateQueries(['ListCampaigns'])
      return data
    }
  })

  const onSubmit = values => {
    let newJSON = values.Json.map(x => {
      let obj = {
        Name: x.Name,
        OnCateIDs: x.OnCateIDs
          ? x.OnCateIDs.map(x => x.value).toString()
          : null,
        OnCateIDsJson: x.OnCateIDs
          ? x.OnCateIDs.map(x => ({ ID: x.value, Title: x.label }))
          : null,
        OnMGIDs: x.OnMGIDs ? x.OnMGIDs.map(x => x.value).toString() : null,
        OnMGIDsJson: x.OnMGIDs
          ? x.OnMGIDs.map(x => ({ ID: x.value, Title: x.label }))
          : null,
        OnProdIDs: x.OnProdIDs
          ? x.OnProdIDs.map(x => x.value).toString()
          : null,
        OnProdIDsJson: x.OnProdIDs
          ? x.OnProdIDs.map(x => ({ ID: x.value, Title: x.label }))
          : null,
        OnStockIDs: x.OnStockIDs
          ? x.OnStockIDs.map(x => x.value).toString()
          : null,
        OnStockIDsJson: x.OnStockIDs
          ? x.OnStockIDs.map(x => ({ ID: x.value, Title: x.label }))
          : null
      }
      if (x.Name === 'KM_GIA') {
        obj.PriceSale = x.PriceSale
      } else {
        obj.AddMore = x.AddMore
      }
      return obj
    })

    let newValues = {
      ...values,
      Json: newJSON,
      CreateDate: moment(values.CreateDate).format('YYYY-MM-DD HH:mm'),
      FromDate: values.FromDate
        ? moment(values.FromDate).format('YYYY-MM-DD HH:mm')
        : moment('2000-01-01 00:00:00', 'YYYY-MM-DD HH:mm:ss').format(
            'YYYY-MM-DD HH:mm'
          ),
      ToDate: values.ToDate
        ? moment(values.ToDate).format('YYYY-MM-DD HH:mm')
        : moment('2099-01-01 00:00:00', 'YYYY-MM-DD HH:mm:ss').format(
            'YYYY-MM-DD HH:mm'
          )
    }

    var bodyFormData = new FormData()
    for (const property in newValues) {
      if (property === 'Json') {
        bodyFormData.append(`[${property}]`, JSON.stringify(newJSON))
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
            isAddMode ? 'Thêm mới thành công.' : 'Cập nhật thành công.'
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

  let { Json } = watch()
  const hasEmptyJsonError = Boolean(errors?.Json?.message)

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
            className="fixed inset-0 z-[1003] bg-white flex flex-col overflow-auto"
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
                              <>Thêm mới chương trình</>
                            ) : (
                              <>Chỉnh sửa chương trình</>
                            )}
                          </>
                        )}
                        {stepCurrent === 2 && 'Thiết lập loại khuyến mãi'}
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
                        const isValid = await trigger('Title', {
                          shouldFocus: true
                        })
                        if (isValid) setStepCurrent(2)
                        return
                      }
                      if (stepCurrent === 2) {
                        const isValid = await trigger()
                        if (isValid) {
                          handleSubmit(onSubmit)()
                        }
                      }
                    }}
                  >
                    {stepCurrent === 2 ? (
                      <>{isAddMode ? 'Thêm mới' : 'Lưu thay đổi'}</>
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
                            ? 'Thêm mới chương trình'
                            : 'Chỉnh sửa chương trình'}
                        </div>
                        <div className="text-[#767676] text-[15px] font-light mt-2">
                          Chọn cách thức và thời điểm áp dụng chương trình
                          khuyến mãi.
                        </div>
                      </div>

                      <div className="flex flex-col gap-5">
                        <div>
                          <div>Tên chương trình</div>
                          <div className="mt-1">
                            <Controller
                              name="Title"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <Input
                                  placeholder="Nhập tên chương trình"
                                  value={field.value}
                                  errorMessageForce={fieldState?.invalid}
                                  errorMessage={fieldState?.error?.message}
                                  {...field}
                                />
                              )}
                            />
                          </div>
                        </div>
                        <div className="bg-[#f0f0ff] shadow-[inset_0_0_0_1px_#dbddff] rounded-lg p-4 flex gap-2">
                          <div className="text-info">
                            <svg
                              className="w-6"
                              fill="currentColor"
                              xmlns="http://www.w3.org/2000/svg"
                              viewBox="0 0 32 32"
                            >
                              <path
                                fillRule="evenodd"
                                d="M22.555 3.262a11 11 0 0 0-6.482-1.926c-5.973.138-10.766 5.1-10.74 11.066a10.94 10.94 0 0 0 4.221 8.596 2.05 2.05 0 0 1 .78 1.592v.746a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-.749a2.03 2.03 0 0 1 .792-1.602 11 11 0 0 0-.571-17.723m-1.131 1.65a9 9 0 0 0-5.304-1.576c-4.877.112-8.81 4.175-8.787 9.058a8.94 8.94 0 0 0 3.452 7.028 4.048 4.048 0 0 1 1.549 3.158v.756h8v-.752a4.02 4.02 0 0 1 1.56-3.174 9 9 0 0 0-.47-14.498M11.333 27.336a1 1 0 0 0 0 2h10a1 1 0 1 0 0-2z"
                                clipRule="evenodd"
                              />
                              <path d="M17.513 5.45a1 1 0 1 0-.334 1.972 4.99 4.99 0 0 1 4.081 4.071 1 1 0 0 0 1.971-.339 6.99 6.99 0 0 0-5.718-5.704" />
                            </svg>
                          </div>
                          <div>
                            <div className="mb-1 font-semibold">
                              Thiết lập thời gian áp dụng cho chương trình
                              khuyến mại
                            </div>
                            <div className="text-sm font-light">
                              Nếu để trống thời gian kết thúc, chương trình sẽ
                              không bị giới hạn thời gian và tiếp tục áp dụng
                              cho đến khi bạn chủ động kết thúc.
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <div>Chương trình khuyến mãi bắt đầu</div>
                            <div className="mt-1">
                              <Controller
                                name="FromDate"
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
                                      field.value ? new Date(field.value) : null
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
                          <div>
                            <div>Chương trình khuyến mãi kết thúc</div>
                            <div className="mt-1">
                              <Controller
                                name="ToDate"
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <InputDatePicker
                                    placeholderText="Không bao giờ"
                                    autoComplete="off"
                                    onChange={field.onChange}
                                    selected={
                                      field.value ? new Date(field.value) : null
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
                        <div>
                          <Controller
                            name="IsPublic"
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <div
                                className="flex gap-3 cursor-pointer"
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
                                  <div className="mb-1 font-medium">
                                    Công khai chương trình khuyến mại
                                  </div>
                                  <div className="text-[#767676] text-[13px] leading-[18px] font-light">
                                    Nếu bỏ tích, chương trình khuyến mại sẽ
                                    không hiển thị và không được áp dụng cho
                                    khách hàng, nhưng vẫn được lưu để có thể bật
                                    lại khi cần.
                                  </div>
                                </div>
                              </div>
                            )}
                          />
                        </div>
                      </div>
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
                          Thiết lập loại khuyến mãi
                        </div>
                        <div className="text-[#767676] text-[15px] font-light mt-2">
                          Cấu hình chương trình theo hình thức giảm giá hoặc
                          tặng buổi, kèm theo giới hạn áp dụng.
                        </div>
                      </div>

                      <div className="flex flex-col gap-5">
                        {fields && fields.length > 0 && (
                          <div className="flex flex-col gap-5">
                            {fields.map((item, index) => {
                              const itemHasError = Boolean(
                                errors?.Json?.[index]
                              )
                              return (
                                <Disclosure
                                  key={item.id}
                                  isOpen={item?.id === openDisclosureId}
                                  onToggle={() =>
                                    setOpenDisclosureId(prev =>
                                      prev === item?.id ? null : item?.id
                                    )
                                  }
                                >
                                  {({ isOpen, toggle }) => (
                                    <div
                                      className={clsx(
                                        'border rounded-lg overflow-hidden',
                                        itemHasError
                                          ? 'border-danger'
                                          : 'border-[#e5e5e5]'
                                      )}
                                    >
                                      <div
                                        className="px-5 py-3 bg-[#f9f9f9] flex items-center justify-between cursor-pointer"
                                        onClick={toggle}
                                      >
                                        <div className="flex items-end gap-2 font-bold">
                                          <div className="uppercase">
                                            {item.Name === 'KM_GIA' &&
                                              'Khuyến mại giá'}
                                            {item.Name === 'KM_TANG_BUOI' &&
                                              'Khuyến mại tặng buổi'}
                                          </div>
                                          <div>
                                            <ChevronDownIcon
                                              className={clsx(
                                                'w-5 transition-transform',
                                                isOpen
                                                  ? 'rotate-180'
                                                  : 'rotate-0'
                                              )}
                                            />
                                          </div>
                                        </div>
                                        <div
                                          className="flex items-center justify-center transition-all bg-white rounded-full cursor-pointer w-11 h-11 text-danger hover:bg-dangerlight"
                                          onClick={e => {
                                            e.stopPropagation()
                                            remove(index)
                                          }}
                                        >
                                          <TrashIcon className="w-[22px]" />
                                        </div>
                                      </div>
                                      {isOpen && (
                                        <div className="border-t border-t-[#e5e5e5] p-5 grid grid-cols-1 gap-5">
                                          {item.Name === 'KM_GIA' ? (
                                            <div className="flex items-center gap-5">
                                              <div className="w-[150px] shrink-0">
                                                Giá khuyến mại
                                              </div>
                                              <Controller
                                                name={`Json[${index}].PriceSale`}
                                                control={control}
                                                render={({
                                                  field,
                                                  fieldState
                                                }) => (
                                                  <div className="relative flex-1 min-w-0">
                                                    <InputNumber
                                                      errorMessageForce={
                                                        fieldState?.invalid
                                                      }
                                                      thousandSeparator={true}
                                                      value={field.value}
                                                      placeholder="Nhập số tiền"
                                                      onValueChange={val =>
                                                        field.onChange(
                                                          typeof val.floatValue ===
                                                            'undefined'
                                                            ? val.value
                                                            : val.floatValue
                                                        )
                                                      }
                                                      allowNegative={false}
                                                    />
                                                  </div>
                                                )}
                                              />
                                            </div>
                                          ) : (
                                            <div className="flex items-center gap-5">
                                              <div className="w-[150px] shrink-0">
                                                Số buổi
                                              </div>
                                              <Controller
                                                name={`Json[${index}].AddMore`}
                                                control={control}
                                                render={({
                                                  field,
                                                  fieldState
                                                }) => (
                                                  <div className="relative flex-1 min-w-0">
                                                    <InputNumber
                                                      errorMessageForce={
                                                        fieldState?.invalid
                                                      }
                                                      thousandSeparator={false}
                                                      value={field.value}
                                                      placeholder="Nhập số buổi"
                                                      onValueChange={val =>
                                                        field.onChange(
                                                          typeof val.floatValue ===
                                                            'undefined'
                                                            ? val.value
                                                            : val.floatValue
                                                        )
                                                      }
                                                      allowNegative={false}
                                                    />
                                                  </div>
                                                )}
                                              />
                                            </div>
                                          )}

                                          <div className="flex items-center gap-5">
                                            <div className="w-[150px] shrink-0">
                                              Áp dụng cho mặt hàng
                                            </div>
                                            <Controller
                                              name={`Json[${index}].OnProdIDs`}
                                              control={control}
                                              render={({
                                                field,
                                                fieldState
                                              }) => (
                                                <div className="flex-1 min-w-0">
                                                  <SelectProdSelect2
                                                    removes={[-1]}
                                                    isMulti
                                                    className="select-control"
                                                    isDisabled={
                                                      Json[index].OnCateIDs &&
                                                      Json[index].OnCateIDs
                                                        .length > 0
                                                    }
                                                    isDynamicID={false}
                                                    Params={{
                                                      cmd: 'prod',
                                                      ignore_rootsv: 1,
                                                      cate_name:
                                                        'dich_vu,san_pham,phu_phi,nvl,the_tien',
                                                      _type: 'query'
                                                    }}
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
                                                    isClearable
                                                    value={field.value}
                                                    onChange={val => {
                                                      field.onChange(val)
                                                    }}
                                                  />
                                                </div>
                                              )}
                                            />
                                          </div>
                                          <div className="flex items-center gap-5">
                                            <div className="w-[150px] shrink-0">
                                              Áp dụng cho danh mục
                                            </div>
                                            <Controller
                                              name={`Json[${index}].OnCateIDs`}
                                              control={control}
                                              render={({
                                                field,
                                                fieldState
                                              }) => (
                                                <div className="flex-1 min-w-0">
                                                  <SelectCategoriesAsync
                                                    isDisabled={
                                                      Json[index].OnProdIDs &&
                                                      Json[index].OnProdIDs
                                                        .length > 0
                                                    }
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
                                                    menuPortalTarget={
                                                      document.body
                                                    }
                                                    placeholder="Chọn danh mục"
                                                    noOptionsMessage={() =>
                                                      'Danh mục trống.'
                                                    }
                                                    onChange={val => {
                                                      field.onChange(val)
                                                    }}
                                                    value={field.value}
                                                  />
                                                </div>
                                              )}
                                            />
                                          </div>
                                          <div className="flex items-center gap-5">
                                            <div className="w-[150px] shrink-0">
                                              Áp dụng nhóm khách hàng
                                            </div>
                                            <Controller
                                              name={`Json[${index}].OnMGIDs`}
                                              control={control}
                                              render={({
                                                field,
                                                fieldState
                                              }) => (
                                                <div className="flex-1 min-w-0">
                                                  <SelectClientGroup
                                                    isMulti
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
                                                    isClearable
                                                    value={field.value}
                                                    onChange={field.onChange}
                                                  />
                                                </div>
                                              )}
                                            />
                                          </div>
                                          <div className="flex items-center gap-5">
                                            <div className="w-[150px] shrink-0">
                                              Cơ sở áp dụng
                                            </div>
                                            <div className="flex-1 min-w-0">
                                              <Controller
                                                name={`Json[${index}].OnStockIDs`}
                                                control={control}
                                                render={({
                                                  field: { ref, ...field },
                                                  fieldState
                                                }) => (
                                                  <>
                                                    <SelectStocks
                                                      isMulti
                                                      value={field.value}
                                                      onChange={val => {
                                                        field.onChange(val)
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
                                                    />
                                                  </>
                                                )}
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </Disclosure>
                              )
                            })}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                          <div
                            className={clsx(
                              'border p-4 rounded-lg cursor-pointer hover:bg-[#f5f5f5] transition-all',
                              hasEmptyJsonError
                                ? 'border-danger'
                                : 'border-[#e5e5e5]'
                            )}
                            onClick={() => {
                              shouldOpenLastRef.current = true
                              append({
                                PriceSale: '',
                                OnCateIDs: null,
                                OnProdIDs: null,
                                OnMGIDs: null,
                                OnStockIDs: '',
                                Name: 'KM_GIA'
                              })
                            }}
                          >
                            <div className="mb-1 font-semibold">
                              💰 Thêm khuyến mại giá
                            </div>
                            <div className="text-[#767676] text-[14px] leading-5 font-light">
                              Áp dụng giảm trực tiếp trên giá tiền theo mức đã
                              thiết lập.
                            </div>
                          </div>
                          <div
                            className={clsx(
                              'border p-4 rounded-lg cursor-pointer hover:bg-[#f5f5f5] transition-all',
                              hasEmptyJsonError
                                ? 'border-danger'
                                : 'border-[#e5e5e5]'
                            )}
                            onClick={() => {
                              shouldOpenLastRef.current = true
                              append({
                                AddMore: '',
                                OnCateIDs: null,
                                OnProdIDs: '',
                                OnMGIDs: null,
                                OnStockIDs: null,
                                Name: 'KM_TANG_BUOI'
                              })
                            }}
                          >
                            <div className="mb-1 font-semibold">
                              🎁 Thêm khuyến mãi tặng buổi
                            </div>
                            <div className="text-[#767676] text-[14px] leading-5 font-light">
                              Khách hàng được tặng thêm số buổi sử dụng.
                            </div>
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
