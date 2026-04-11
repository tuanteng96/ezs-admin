import React, { useState, useEffect, useRef } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { CkEditor5 } from 'src/_ezs/partials/ckeditor'
import SettingsAPI from 'src/_ezs/api/settings.api'

const schemaAddEdit = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên nhóm.')
  })
  .required()

function PickerAddEdit({ children, data }) {
  const [visible, setVisible] = useState(false)

  const elRef = useRef()

  const onHide = () => {
    setVisible(false)
  }

  const queryClient = useQueryClient()

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      Title: '',
      Desc: '',
      Point: '',
      Color: ''
    },
    resolver: yupResolver(schemaAddEdit)
  })

  useEffect(() => {
    if (visible && data) {
      reset({
        Title: data?.Title || '',
        Desc: data?.Desc || '',
        Point: data?.Point || '',
        Color: data?.Color || '',
        ID: data?.ID || ''
      })
    } else {
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const addEditMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.postMemberGroups(body)
      if (!rs?.data?.error) {
        await queryClient.invalidateQueries({ queryKey: ['ListMemberGroups'] })
      }
      return rs
    }
  })

  const onSubmit = values => {
    var bodyFormData = new FormData()
    bodyFormData.append('[Title]', values.Title)
    bodyFormData.append('[Desc]', encodeURIComponent(values.Desc))
    bodyFormData.append('[Point]', values.Point)
    bodyFormData.append('[Color]', values.Color)
    if (values.ID) {
      bodyFormData.append('[ID]', values.ID)
    }

    addEditMutation.mutate(
      {
        params: {
          cmd: 'save'
        },
        body: bodyFormData
      },
      {
        onSuccess: rs => {
          if (rs?.data?.error) {
            toast.error(rs?.data?.error || 'Lỗi không xác định.')
          } else {
            onHide()
            reset()
            toast.success(
              data?.ID ? 'Cập nhật thành công' : 'Thêm mới thành công.'
            )
          }
        }
      }
    )
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      {visible && (
        <FloatingPortal root={document.body}>
          <form
            onSubmit={handleSubmit(onSubmit)}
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
                    {data?.ID
                      ? 'Chỉnh sửa nhóm khách hàng'
                      : 'Tạo mới nhóm khách hàng'}
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow flex flex-col gap-3.5">
                  <div>
                    <div className="font-medium">Tên nhóm</div>
                    <div className="mt-1">
                      <Controller
                        name="Title"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Input
                            placeholder="Nhập tên"
                            value={field.value}
                            errorMessageForce={fieldState?.invalid}
                            errorMessage={fieldState?.error?.message}
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="font-medium">Ngưỡng</div>
                    <div className="mt-1">
                      <Controller
                        name="Point"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputNumber
                            thousandSeparator={true}
                            value={field.value}
                            placeholder="Nhập số tiền"
                            onValueChange={val => {
                              field.onChange(
                                typeof val.floatValue === 'undefined'
                                  ? val.value
                                  : val.floatValue
                              )
                            }}
                            allowNegative={false}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="font-medium">Mô tả</div>
                    <div className="mt-1">
                      <Controller
                        name="Desc"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <CkEditor5
                            minHeight={200}
                            value={field.value}
                            onChange={val => field.onChange(val)}
                            placeholder="Nhập mô tả"
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="font-medium">Màu đại diện</div>
                    <Controller
                      name="Color"
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <div className="relative mt-1">
                          <Input
                            placeholder="Nhập mã màu"
                            value={field.value}
                            errorMessageForce={fieldState?.invalid}
                            errorMessage={fieldState?.error?.message}
                            {...field}
                          />
                          <div className="absolute top-0 flex items-center w-12 h-full -right-2">
                            <div
                              className="rounded cursor-pointer w-7 h-7 border-gray-300 border-[3px]"
                              onClick={() => elRef?.current?.click()}
                              style={{
                                background: field.value || '#000'
                              }}
                            />
                            <input
                              ref={elRef}
                              className="absolute top-0 left-0 invisible w-full h-full opacity-0"
                              type="color"
                              value={field.value}
                              onChange={field.onChange}
                            />
                          </div>
                        </div>
                      )}
                    />
                  </div>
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
                    {data?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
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
