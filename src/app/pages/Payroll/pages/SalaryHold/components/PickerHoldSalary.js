import React, { useEffect, useState } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { InputNumber } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useAuth } from 'src/_ezs/core/Auth'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import CashAPI from 'src/_ezs/api/cash.api'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import moment from 'moment'

import { registerLocale } from 'react-datepicker'
import { vi } from 'date-fns/locale'

registerLocale('vi', vi)

const schemaUpdate = yup
  .object({
    Value: yup.string().required('Vui lòng nhập số tiền giữ'),
    Rel: yup.string().required('Vui lòng chọn tháng')
  })
  .required()

function PickerHoldSalary({ children, User }) {
  const queryClient = useQueryClient()

  const { CrStocks, auth } = useAuth()

  const [visible, setVisible] = useState(false)

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      StockID: CrStocks?.ID,
      Value: '',
      Rel: ''
    },
    resolver: yupResolver(schemaUpdate)
  })

  useEffect(() => {
    if (visible) {
      reset({
        StockID: CrStocks?.ID,
        Value: '',
        Rel: ''
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const onHide = () => {
    setVisible(false)
  }

  const updateMutation = useMutation({
    mutationFn: async body => {
      let data = await CashAPI.addCashs25(body)
      await queryClient.invalidateQueries({ queryKey: ['SalaryHold'] })
      return data
    }
  })

  const onSubmit = values => {
    updateMutation.mutate(
      {
        Cash: [
          {
            ...values,
            Rel: moment(values?.Rel).format('MM/YYYY'),
            UserID: auth?.User?.ID,
            CreateDate: moment().format('YYYY-MM-DD'), //yyyy-MM-dd
            ReceiverUserID: User?.User?.ID,
            Desc: `Giữ tiền lương(${values.Value}) - Nhân viên:${User?.User?.FullName}`,
            SysTagID: 2058,
            MethodID: 1,
            Source: ''
          }
        ]
      },
      {
        onSuccess: data => {
          toast.success('Tạo giữ lương thành công.')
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
            className="font-number fixed inset-0 flex items-center justify-center z-[1003]"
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
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[450px] max-w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="text-2xl font-bold">Tạo giữ lương</div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow">
                  <div className="mb-4 last:mb-0">
                    <div className="flex justify-between mb-px">
                      <div className="text-[14px]">Số tiền giữ lương</div>
                    </div>
                    <div>
                      <Controller
                        name={`Value`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputNumber
                            thousandSeparator={true}
                            value={field.value}
                            placeholder="Nhập số tiền"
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
                    <div className="mb-px text-[14px]">Tháng giữ lương</div>
                    <div>
                      <Controller
                        name="Rel"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputDatePicker
                            errorMessage={fieldState.error?.message}
                            errorMessageForce={!!fieldState.error}
                            placeholderText="Chọn tháng"
                            autoComplete="off"
                            onChange={e => {
                              field.onChange(e)
                            }}
                            selected={field.value}
                            showMonthYearPicker
                            showFourColumnMonthYearPicker
                            dateFormat="MM/yyyy"
                            locale="vi"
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
                      Thực hiện tạo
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

export default PickerHoldSalary
