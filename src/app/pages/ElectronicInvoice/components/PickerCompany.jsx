import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { Input, InputTextarea } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import OrdersAPI from 'src/_ezs/api/orders'
import { useRoles } from 'src/_ezs/hooks/useRoles'

function PickerCompany({ children, initialValues }) {
  const { adminTools_byStock } = useRoles(['adminTools_byStock'])

  const queryClient = useQueryClient()

  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (initialValues?.InvoiceInfo) {
      reset({
        ...initialValues?.InvoiceInfo
      })
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      CompanyName: '',
      CompanyAddress: '',
      CompanyTaxCode: '',
      CompanyEmail: ''
    }
  })

  const onHide = () => {
    setVisible(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const updateMutation = useMutation({
    mutationFn: async body => {
      let data = await OrdersAPI.invoiceInfo(body)
      await queryClient.invalidateQueries({ queryKey: ['ListInvoices'] })
      return data
    }
  })

  const onSubmit = values => {
    let newValues = {
      OrderID: initialValues?.ID,
      InvoiceInfo: {
        ...values
      }
    }
    updateMutation.mutate(newValues, {
      onSuccess: data => {
        toast.success('Cập nhật thành công.')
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
                  <div className="text-2xl font-bold">
                    Thông tin hoá đơn công ty
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow">
                  <div className="mb-4 last:mb-0">
                    <div className="mb-1 text-[14px]">Tên công ty</div>
                    <div>
                      <Controller
                        name={`CompanyName`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div>
                            <Input
                              type="text"
                              placeholder="Nhập giá trị"
                              value={field.value}
                              {...field}
                            />
                          </div>
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="mb-1 text-[14px]">Địa chỉ</div>
                    <div>
                      <Controller
                        name={`CompanyAddress`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div>
                            <InputTextarea
                              rows={3}
                              type="text"
                              placeholder="Nhập giá trị"
                              value={field.value}
                              {...field}
                            />
                          </div>
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="mb-1 text-[14px]">Mã số thuế</div>
                    <div>
                      <Controller
                        name={`CompanyTaxCode`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div>
                            <Input
                              type="text"
                              placeholder="Nhập giá trị"
                              value={field.value}
                              {...field}
                            />
                          </div>
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="mb-1 text-[14px]">Email</div>
                    <div>
                      <Controller
                        name={`CompanyEmail`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div>
                            <Input
                              type="text"
                              placeholder="Nhập giá trị"
                              value={field.value}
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
                    {adminTools_byStock?.hasRight && (
                      <Button
                        loading={updateMutation.isLoading}
                        disabled={updateMutation.isLoading}
                        type="submit"
                        className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        Lưu thay đổi
                      </Button>
                    )}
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

export default PickerCompany
