import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { InputNumber, InputTextarea } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { SelectPaymentMethods, SelectStocks } from 'src/_ezs/partials/select'
import { formatString } from 'src/_ezs/utils/formatString'
import WarehouseAPI from 'src/_ezs/api/warehouse.api'

function PickerCashIEPay({ children, initialValues, maxValue }) {
  const queryClient = useQueryClient()

  const [visible, setVisible] = useState(false)

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      Desc: '',
      MethodID: 1,
      Source: 'ImportExportPayed',
      SourceID: null,
      StockID: null,
      Value: '',
      _Tag: '(CHI_NHAP_KHO)'
    }
  })

  useEffect(() => {
    if (initialValues) {
      reset({
        ...initialValues
      })
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const onHide = () => {
    setVisible(false)
  }

  const updateMutation = useMutation({
    mutationFn: async body => {
      let data = await WarehouseAPI.whousePay(body)
      await queryClient.invalidateQueries({
        queryKey: ['PickerViewDetailCashsIE']
      })
      await queryClient.invalidateQueries({
        queryKey: ['ListCashs']
      })
      return data
    }
  })

  const onSubmit = values => {
    updateMutation.mutate(values, {
      onSuccess: data => {
        toast.success('Thanh toán thành công.')
        onHide()
      }
    })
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
                  <div className="text-2xl font-bold">Thực hiện thanh toán</div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow">
                  <div className="mb-4 last:mb-0">
                    <div className="mb-1 font-number">Cơ sở</div>
                    <Controller
                      name={`StockID`}
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <SelectStocks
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
                  <div className="mb-4 last:mb-0">
                    <div className="mb-1 font-number">
                      Số tiền (Còn lại
                      <span className="pl-1 font-semibold text-danger">
                        {formatString.formatVND(maxValue)}
                      </span>
                      )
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
                            isAllowed={({ floatValue }) =>
                              typeof maxValue !== 'number' ||
                              typeof floatValue === 'undefined' ||
                              floatValue <= maxValue
                            }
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
                  <div className="mb-4 last:mb-0">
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
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="mb-1 font-number">Ghi chú</div>
                    <div>
                      <Controller
                        name={`Desc`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div>
                            <InputTextarea
                              placeholder="Nhập ghi chú"
                              {...field}
                            />
                          </div>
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
                      Thanh toán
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

export default PickerCashIEPay
