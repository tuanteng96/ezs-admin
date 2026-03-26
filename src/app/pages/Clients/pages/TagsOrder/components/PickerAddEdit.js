import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import Select from 'react-select'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import ConfigAPI from 'src/_ezs/api/config'

const schemaAddEdit = yup
  .object({
    Title: yup.string().required('Vui lòng nhập tên nhà cung cấp, đại lý')
  })
  .required()

const Options = [
  {
    label: 'Đang kích hoạt',
    value: '1'
  },
  {
    label: 'Ngừng kích hoạt',
    value: '0'
  }
]

function PickerAddEdit({ children, data, Items, refetch }) {
  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      Title: '',
      Status: Options[0],
      Index: '',
      ID: ''
    },
    resolver: yupResolver(schemaAddEdit)
  })

  useEffect(() => {
    if (visible && data) {
      reset({
        ...data,
        Title: data?.Title || '',
        Status: data.Status
          ? Options.filter(x => x.value === data.Status)[0]
          : Options[0],
        Index: data?.Index
      })
    } else {
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const addEditMutation = useMutation({
    mutationFn: async body => {
      let rs = await ConfigAPI.saveName(body)
      if (typeof refetch === 'function') {
        await refetch()
      }

      return rs
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      Status: values?.Status?.value || '',
      Index: values?.Index ? Number(values?.Index) : 0,
      ID: crypto.randomUUID()
    }

    const currentItems = Array.isArray(Items) ? Items : []
    const index = currentItems.findIndex(x => x.ID === data?.ID)
    let newItems = [...currentItems]

    if (index > -1) {
      newItems[index] = {
        ...newItems[index],
        Status: values?.Status?.value || '',
        Title: values?.Title,
        Index: values?.Index ? Number(values?.Index) : 0
      }
    } else {
      newItems.unshift(newValues)
    }

    addEditMutation.mutate(
      {
        name: 'tagorder',
        body: JSON.stringify(newItems)
      },
      {
        onSuccess: ({ data }) => {
          onHide()
          reset()
          toast.success(!data ? 'Thêm mới thành công.' : 'Cập nhật thành công.')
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
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[450px] max-w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="text-2xl font-bold">
                    {data ? 'Thêm mới Tags' : 'Chỉnh sửa Tags'}
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow">
                  <div className="mb-3.5 last:mb-0">
                    <div className="font-medium">Tên Tags</div>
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
                  <div className="mb-3.5 last:mb-0">
                    <div className="font-medium">Trạng thái</div>
                    <div className="mt-1">
                      <Controller
                        name="Status"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Select
                            classNamePrefix="select"
                            options={Options}
                            className="select-control mb-8px"
                            placeholder="Chọn loại"
                            value={field.value}
                            onChange={val => field.onChange(val)}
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
                  <div className="mb-3.5 last:mb-0">
                    <div className="font-medium">Số thứ tự</div>
                    <div className="mt-1">
                      <Controller
                        name="Index"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputNumber
                            onValueChange={val => {
                              field.onChange(val.value || '')
                            }}
                            allowLeadingZeros
                            allowNegative={false}
                            placeholder="Nhập thứ tự"
                            value={field.value}
                          />
                        )}
                      />
                    </div>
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
