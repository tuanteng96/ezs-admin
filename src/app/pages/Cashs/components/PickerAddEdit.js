import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { InputNumber, InputTextarea } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { useAuth } from 'src/_ezs/core/Auth'
import {
  SelectBanksConfig,
  SelectClassifyCash,
  SelectPaymentMethods,
  SelectStocks,
  SelectUserAdmin
} from 'src/_ezs/partials/select'
import clsx from 'clsx'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import CashAPI from 'src/_ezs/api/cash.api'
import moment from 'moment'
import { useCashs } from '../CashsContext'
import Tooltip from 'rc-tooltip'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'

const schemaAddEdit = yup
  .object({
    Value: yup.string().required('Vui lòng nhập số tiền.')
  })
  .required()

let defaultValues = {
  ID: 0,
  Value: '',
  IsOut: '',
  StockID: null,
  SysTagID: '',
  MethodID: 1,
  BankNumber: '',
  Desc: '',
  CustomType: '',
  ReceiverUserID: '',
  CreateDate: null
}

function PickerAddEdit({ children, data, initialValues }) {
  const { CrStocks } = useAuth()
  const { GlobalConfig } = useLayout()
  const { TagCash, setActive, active } = useCashs()
  const { adminTools_byStock, thu_chi } = useRoles([
    'adminTools_byStock',
    'thu_chi'
  ])

  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const queryClient = useQueryClient()

  const { control, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      ...defaultValues,
      StockID: CrStocks?.ID || ''
    },
    resolver: yupResolver(schemaAddEdit)
  })

  useEffect(() => {
    if (visible) {
      if (initialValues) {
        let newTags = TagCash?.filter(x => x.Options).flatMap(x => x.Options)
        let index = newTags.findIndex(x => x.ID === initialValues.SysTagID)
        let BankNumber = ''
        if (initialValues?.BankNumber) {
          BankNumber = {
            label: initialValues?.BankNumber?.split('|')?.[0] || '',
            value: initialValues?.BankNumber?.split('|')?.[2] || '',
            ten: initialValues?.BankNumber?.split('|')?.[1] || ''
          }
        }
        reset({
          ...defaultValues,
          StockID: initialValues.StockID || '',
          SysTagID: index > -1 ? newTags[index] : null,
          ID: initialValues?.ID,
          Value: Math.abs(initialValues?.Value),
          IsOut: initialValues?.IsOut,
          Desc: initialValues?.Desc,
          CustomType: initialValues?.CustomType
            ? initialValues?.CustomType.split(',').map(x => ({
                label: x,
                value: x
              }))
            : null,
          ReceiverUserID: initialValues?.ReceiverUserID
            ? {
                label: initialValues?.ReceiverName || '',
                value: initialValues?.ReceiverUserID
              }
            : null,
          MethodID: initialValues?.MethodID || '',
          CreateDate: initialValues?.CreateDate,
          BankNumber
        })
      }
    } else {
      reset({
        ...defaultValues,
        StockID: CrStocks?.ID || ''
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, data, initialValues])

  const addEditMutation = useMutation({
    mutationFn: async body => {
      let rs = await CashAPI.addEditCashs(body)
      if (initialValues?.ID || active?.Type === 'ALL') {
        await queryClient.invalidateQueries({ queryKey: ['ListCashs'] })
      } else {
        setActive(TagCash[0])
      }
      return rs
    }
  })

  const onSubmit = values => {
    let newValues = { ...values, ID: initialValues?.ID || 0 }
    newValues.CustomType = values?.CustomType
      ? values?.CustomType.map(x => x.value).toString()
      : ''
    newValues.MethodID = values?.MethodID || ''
    newValues.ReceiverUserID = values?.ReceiverUserID?.value || ''
    newValues.StockID = values?.StockID || ''
    newValues.SysTagID = values?.SysTagID?.value || ''
    if (values.CreateDate) {
      newValues.CreateDate = moment(values.CreateDate).format(
        'DD/MM/YYYY HH:mm'
      )
    } else {
      delete newValues.CreateDate

      if (
        GlobalConfig?.Admin?.checkout_time &&
        GlobalConfig?.Admin?.isCalendarKaraoke
      ) {
        const [start, end] = GlobalConfig.Admin.checkout_time
          .split(';')
          .map(x => moment(x, 'HH:mm'))
        if (end.isSameOrBefore(start) && moment().isBefore(end)) {
          newValues['CreateDate'] = moment()
            .subtract(1, 'day')
            .set({ hour: 23, minute: 59, second: 0 })
            .format('DD/MM/YYYY HH:mm')
        }
      }
    }

    if (newValues.MethodID === 2) {
      newValues['BankNumber'] = values.BankNumber
        ? `${values.BankNumber?.label}|${values?.BankNumber?.ten}|${values.BankNumber?.value}`
        : ''
    } else {
      newValues['BankNumber'] = ''
    }
    const formData = new FormData()

    Object.entries(newValues).forEach(([key, value]) => {
      formData.append(`[${key}]`, value)
    })

    addEditMutation.mutate(formData, {
      onSuccess: ({ data }) => {
        toast.success('Thêm mới thành công.')
        onHide()
      }
    })
  }

  let { MethodID, SysTagID } = watch()

  return (
    <>
      {children({
        open: prs => {
          if (prs) {
            reset({
              ...defaultValues,
              StockID: CrStocks?.ID || '',
              SysTagID: prs
            })
          }

          setVisible(true)
        }
      })}
      {visible && (
        <FloatingPortal root={document.body}>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="fixed inset-0 flex items-center justify-center z-[1004]"
            autoComplete="off"
            onKeyDown={e => {
              if (e.key === 'Enter') e.preventDefault()
            }}
          >
            <m.div
              className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onHide}
            ></m.div>
            <m.div
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[500px] max-w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="text-2xl font-bold">
                    {initialValues?.ID ? 'Chỉnh sửa ' : 'Tạo '}
                    {SysTagID?.label?.charAt(0).toLowerCase() +
                      SysTagID?.label?.slice(1)}
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow">
                  {(Number(SysTagID?.value) === 2044 ||
                    Number(SysTagID?.value) === 2052 ||
                    Number(SysTagID?.value) === 2059) && (
                    <div className="mb-3.5 last:mb-0">
                      <div className="mb-1 font-number">Nhân viên</div>
                      <Controller
                        name="ReceiverUserID"
                        control={control}
                        render={({ field, fieldState }) => (
                          <SelectUserAdmin
                            className={clsx(
                              'select-control',
                              fieldState?.invalid && 'select-control-error'
                            )}
                            isClearable
                            value={field.value}
                            onChange={val => field.onChange(val)}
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
                  )}

                  <div className="mb-3.5 last:mb-0">
                    <div className="mb-1 font-number">Số tiền</div>
                    <div>
                      <Controller
                        name={`Value`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputNumber
                            errorMessageForce={fieldState?.invalid}
                            thousandSeparator={true}
                            value={field.value}
                            placeholder="Nhập số tiền"
                            onValueChange={val =>
                              field.onChange(
                                typeof val.floatValue !== 'undefined'
                                  ? val.floatValue
                                  : val.value
                              )
                            }
                            allowNegative={false}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-3.5 last:mb-0">
                    <div className="mb-1 font-number">Cơ sở</div>
                    <Controller
                      name={`StockID`}
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <SelectStocks
                          isClearable={false}
                          StockRoles={thu_chi?.StockRoles || []}
                          value={field.value}
                          onChange={val => field.onChange(val?.value || '')}
                          className="select-control"
                          menuPosition="fixed"
                          styles={{
                            menuPortal: base => ({
                              ...base,
                              zIndex: 9999
                            })
                          }}
                          menuPortalTarget={document.body}
                        />
                      )}
                    />
                  </div>
                  {(Number(SysTagID?.value) === 2041 ||
                    Number(SysTagID?.value) === 2049) && (
                    <div className="mb-3.5 last:mb-0">
                      <div className="mb-1 font-number">Phân loại</div>
                      <div>
                        <Controller
                          name="CustomType"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <SelectClassifyCash
                              isMulti
                              isClearable
                              Type={
                                SysTagID?.label?.toUpperCase()?.includes('THU')
                                  ? 'THU'
                                  : 'CHI'
                              }
                              className="select-control"
                              value={field.value}
                              onChange={val => field.onChange(val)}
                            />
                          )}
                        />
                      </div>
                    </div>
                  )}

                  <div className="mb-3.5 last:mb-0">
                    <div className="mb-1 font-number">
                      Phương thức thanh toán
                    </div>
                    <div>
                      <Controller
                        name="MethodID"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectPaymentMethods
                            value={field.value}
                            onChange={val => field.onChange(val?.value || '')}
                            className="select-control"
                            menuPosition="fixed"
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999
                              })
                            }}
                            menuPortalTarget={document.body}
                          />
                        )}
                      />
                      {MethodID === 2 && (
                        <Controller
                          name={`BankNumber`}
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <Tooltip
                              placement="top"
                              trigger={['hover']}
                              overlayClassName="!z-[10000]"
                              overlay={
                                field.value ? (
                                  <div className="max-w-[420px] break-words bg-white shadow-lg p-4 font-number rounded">
                                    <div className="font-semibold">
                                      {field.value?.label || 'N/A'}
                                    </div>
                                  </div>
                                ) : (
                                  <></>
                                )
                              }
                              destroyTooltipOnHide
                            >
                              <div className="mt-2.5">
                                <SelectBanksConfig
                                  placeholder="Chọn ngân hàng"
                                  className="flex-1 select-control"
                                  isClearable
                                  value={field.value}
                                  onChange={(val, triggeredAction) => {
                                    field.onChange(val)
                                  }}
                                />
                              </div>
                            </Tooltip>
                          )}
                        />
                      )}
                    </div>
                  </div>
                  <div className="mb-3.5 last:mb-0">
                    <div className="mb-1 font-number">Nội dung</div>
                    <Controller
                      name="Desc"
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <InputTextarea placeholder="Nhập nội dung" {...field} />
                      )}
                    />
                  </div>
                  {adminTools_byStock?.hasRight && (
                    <div className="mb-3.5 last:mb-0">
                      <div className="mb-1 font-number">Ngày tạo</div>
                      <Controller
                        name="CreateDate"
                        control={control}
                        render={({
                          field: { ref, value, ...field },
                          fieldState
                        }) => (
                          <InputDatePicker
                            {...field}
                            placeholderText="Chọn thời gian"
                            autoComplete="off"
                            selected={value ? new Date(value) : null}
                            onChange={e => {
                              field.onChange(e)
                            }}
                            dateFormat="HH:mm dd/MM/yyyy"
                            showTimeSelect
                            errorMessageForce={fieldState?.invalid}
                            timeFormat="HH:mm"
                          />
                        )}
                      />
                    </div>
                  )}
                </div>
                <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                  <Button
                    onClick={onHide}
                    type="button"
                    className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Hủy
                  </Button>
                  <Button
                    loading={addEditMutation.isLoading}
                    disabled={addEditMutation.isLoading}
                    type="submit"
                    className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                  >
                    {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                  </Button>
                </div>
              </div>
            </m.div>
          </form>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerAddEdit
