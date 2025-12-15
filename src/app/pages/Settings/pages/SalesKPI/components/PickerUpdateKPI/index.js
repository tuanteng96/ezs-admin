import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import moment from 'moment'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'

const schemaUpdate = yup
  .object({
    From: yup.string().required('Vui lòng chọn ngày'),
    To: yup.string().required('Vui lòng chọn ngày')
  })
  .required()

function PickerUpdateKPI({ children, onChange }) {
  const queryClient = useQueryClient()

  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      From: null,
      To: null
    },
    resolver: yupResolver(schemaUpdate)
  })

  useEffect(() => {
    if (!visible) {
      reset({
        From: null,
        To: null
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await ProdsAPI.updateKPITypeAll(body)
      await queryClient.invalidateQueries({ queryKey: ['ListProd24'] })
      return rs
    }
  })

  const onSubmit = values => {
    updateMutation.mutate(
      JSON.stringify({
        ProdID: 0,
        from: moment(values.From).format('YYYY-MM-DD HH:mm'),
        to: moment(values.To).format('YYYY-MM-DD HH:mm')
      }),
      {
        onSuccess: rs => {
          if (rs?.data?.error) {
            toast.error(rs?.data?.error || 'Lỗi chưa xác định.')
          } else {
            toast.success('Cập nhật thành công.')
            onHide()
          }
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
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[400px] max-w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="text-2xl font-bold">Bộ lọc</div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow">
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Thời gian bắt đầu</div>
                    <div className="mt-1">
                      <Controller
                        name="From"
                        control={control}
                        rules={{ required: true }}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputDatePicker
                            placeholderText="Chọn thời gian"
                            autoComplete="off"
                            selected={
                              field.value ? new Date(field.value) : null
                            }
                            {...field}
                            onChange={e => {
                              field.onChange(e)
                            }}
                            dateFormat="HH:mm dd/MM/yyyy"
                            showTimeSelect
                            errorMessageForce={fieldState?.invalid}
                            //timeFormat="HH:mm"
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Thời gian kết thúc</div>
                    <div className="mt-1">
                      <Controller
                        name="To"
                        control={control}
                        rules={{ required: true }}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputDatePicker
                            placeholderText="Chọn thời gian"
                            autoComplete="off"
                            selected={
                              field.value ? new Date(field.value) : null
                            }
                            {...field}
                            onChange={e => {
                              field.onChange(e)
                            }}
                            dateFormat="HH:mm dd/MM/yyyy"
                            showTimeSelect
                            errorMessageForce={fieldState?.invalid}
                            //timeFormat="HH:mm"
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 p-5 border-t border-separator dark:border-dark-separator">
                  <Button
                    onClick={onHide}
                    type="button"
                    className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Hủy
                  </Button>
                  <Button
                    loading={updateMutation.isLoading}
                    disabled={updateMutation.isLoading}
                    type="submit"
                    className="relative flex items-center px-4 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                  >
                    Thực hiện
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

export default PickerUpdateKPI
