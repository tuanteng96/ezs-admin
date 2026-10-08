import React, { useEffect, useState } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { InputNumber, InputTextarea } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { SelectPaymentMethods } from 'src/_ezs/partials/select'
import { formatString } from 'src/_ezs/utils/formatString'
import moment from 'moment'
import UsersAPI from 'src/_ezs/api/users.api'
import { useAuth } from 'src/_ezs/core/Auth'

function PickerPay({
  children,
  AN_HOAN_UNG = false,
  TON_TAM_UNG = 0,
  LUONG,
  Mon,
  UserID,
  SUM_ALL_PENDING_OR_NOPENDING,
  GIU_LUONG = 0
}) {
  const queryClient = useQueryClient()

  const { CrStocks } = useAuth()

  const [visible, setVisible] = useState(false)

  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      cmd: 'salary',
      userid: UserID,
      mon: moment(Mon).format('MM/YYYY'),
      pay_salary: '1',
      methodid: '1',
      IsSalaryEndPay: 0,
      desc: '',
      SUM_ALL_PENDING_OR_NOPENDING: SUM_ALL_PENDING_OR_NOPENDING ? 1 : 0,
      HOAN_UNG_NGAY: TON_TAM_UNG,
      SalaryInput: LUONG,
      SalaryInput1: LUONG,
      stockid: CrStocks?.ID
    }
  })

  useEffect(() => {
    if (visible) {
      reset({
        cmd: 'salary',
        userid: UserID,
        mon: moment(Mon).format('MM/YYYY'),
        pay_salary: '1',
        methodid: '1',
        IsSalaryEndPay: 0,
        desc: '',
        SUM_ALL_PENDING_OR_NOPENDING: SUM_ALL_PENDING_OR_NOPENDING ? 1 : 0,
        HOAN_UNG_NGAY: TON_TAM_UNG,
        SalaryInput: LUONG,
        SalaryInput1: LUONG,
        stockid: CrStocks?.ID
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const onHide = () => {
    setVisible(false)
  }

  const updateMutation = useMutation({
    mutationFn: async body => {
      let data = await UsersAPI.userSalary(body)
      await queryClient.invalidateQueries({ queryKey: ['EmployeePayroll'] })
      return data
    }
  })

  const { HOAN_UNG_NGAY } = watch()

  let LUONG_SAU_HOAN_UNG =
    (LUONG || 0) + ((TON_TAM_UNG || 0) - (HOAN_UNG_NGAY || 0))

  const onSubmit = values => {
    let SalaryInput = values.SalaryInput
    let IsSalaryEndPay = SalaryInput === LUONG_SAU_HOAN_UNG ? 1 : 0

    if (IsSalaryEndPay) {
      SalaryInput += GIU_LUONG
    }

    SalaryInput += values?.HOAN_UNG_NGAY || 0

    updateMutation.mutate(
      {
        ...values,
        SalaryInput,
        SalaryInput1: SalaryInput,
        IsSalaryEndPay
      },
      {
        onSuccess: data => {
          toast.success('Thanh toán lương thành công.')
          onHide()
        }
      }
    )
  }

  const handleSubmitWithoutPropagation = e => {
    e.preventDefault()
    e.stopPropagation()
    handleSubmit(onSubmit)(e)
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      {visible && (
        <FloatingPortal root={document.body}>
          <form
            onSubmit={handleSubmitWithoutPropagation}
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
                  <div className="text-2xl font-bold">Thanh toán lương</div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow">
                  {!AN_HOAN_UNG && (
                    <div className="mb-4 last:mb-0">
                      <div className="flex justify-between mb-px">
                        <div className="text-[14px]">Số tiền hoàn ứng</div>
                        <div className="font-number">
                          (Đã tạm ứng
                          <span className="pl-1 font-semibold text-danger">
                            {formatString.formatVND(TON_TAM_UNG)}
                          </span>
                          )
                        </div>
                      </div>
                      <div>
                        <Controller
                          name={`HOAN_UNG_NGAY`}
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <InputNumber
                              isAllowed={({ floatValue }) =>
                                typeof floatValue === 'undefined' ||
                                floatValue <= Number(TON_TAM_UNG || 0)
                              }
                              disabled={!TON_TAM_UNG}
                              thousandSeparator={true}
                              value={field.value}
                              placeholder="Nhập số tiền"
                              onValueChange={val => {
                                field.onChange(
                                  typeof val.floatValue === 'undefined'
                                    ? val?.value
                                    : val?.floatValue
                                )
                                setValue(
                                  'SalaryInput',
                                  (LUONG || 0) +
                                    ((TON_TAM_UNG || 0) -
                                      (val?.floatValue || 0))
                                )
                              }}
                              allowNegative={false}
                            />
                          )}
                        />
                      </div>
                    </div>
                  )}

                  <div className="mb-4 last:mb-0">
                    <div className="flex justify-between mb-px">
                      <div className="text-[14px]">Số tiền lương trả</div>
                      <div className="font-number">
                        (Lương phải trả
                        <span className="pl-1 font-semibold text-danger">
                          {formatString.formatVND(LUONG_SAU_HOAN_UNG)}
                        </span>
                        )
                      </div>
                    </div>
                    <div>
                      <Controller
                        name={`SalaryInput`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputNumber
                            thousandSeparator={true}
                            value={field.value}
                            placeholder="Nhập số tiền"
                            isAllowed={({ floatValue }) =>
                              typeof floatValue === 'undefined' ||
                              floatValue <= Number(LUONG_SAU_HOAN_UNG || 0)
                            }
                            onValueChange={val =>
                              field.onChange(
                                typeof val.floatValue === 'undefined'
                                  ? val?.value
                                  : val?.floatValue
                              )
                            }
                            allowNegative={false}
                            errorMessage={fieldState.error?.message}
                            errorMessageForce={!!fieldState.error}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="mb-px text-[14px]">
                      Phương thức thanh toán
                    </div>
                    <div>
                      <Controller
                        name={`methodid`}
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
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="mb-px text-[14px]">Ghi chú</div>
                    <div>
                      <Controller
                        name="desc"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputTextarea
                            className="resize-none"
                            rows={3}
                            placeholder="Nhập ghi chú"
                            autoComplete="off"
                            type="text"
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-between p-5 border-t border-separator dark:border-dark-separator">
                  <div className="flex justify-end w-full">
                    <Button
                      onClick={onHide}
                      type="button"
                      className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                    >
                      Đóng
                    </Button>
                    <Button
                      loading={updateMutation.isLoading}
                      disabled={updateMutation.isLoading}
                      type="submit"
                      className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      Thực hiện thanh toán
                    </Button>
                  </div>
                </div>
              </div>
            </m.div>
          </form>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerPay
