import React, { useState } from 'react'
import { m } from 'framer-motion'
import {
  PlusCircleIcon,
  TrashIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'

import { Input, InputNumber, InputTextarea } from 'src/_ezs/partials/forms'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import ConfigAPI from 'src/_ezs/api/config'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { toast } from 'react-toastify'

const schemaChange = yup
  .object({
    Items: yup
      .array()
      .of(
        yup.object({
          name: yup
            .string()
            .transform(value => (typeof value === 'string' ? value.trim() : ''))
            .required('Vui lòng nhập tên công ty')
        })
      )
      .required()
  })
  .required()

let initialValues = {
  ID: '', // Auto generated ID
  name: '', // Tên
  address: '', // Địa chỉ
  phone: '', // Điện thoại
  email: '', // Email
  taxCode: '', // Mã số thuế (MST)
  website: '', // Website
  invoiceInfo: null //Thông tin xuất hóa đơn.
}

function PickerSettingInvoice({ children }) {
  const queryClient = useQueryClient()

  const [visible, setVisible] = useState(false)

  const { control, handleSubmit, setValue } = useForm({
    defaultValues: {
      Items: [initialValues]
    },
    resolver: yupResolver(schemaChange)
  })

  const { fields, append, remove } = useFieldArray({
    control, // control props comes from useForm (optional: if you are using FormProvider)
    name: 'Items' // unique name for your Field Array
  })

  const onHide = () => {
    setVisible(false)
  }

  const { isFetching, refetch } = useQuery({
    queryKey: ['PickerSettingInvoice', visible],
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('congty')

      return data?.data && data?.data.length > 0 ? data?.data[0].Value : null
    },
    onSuccess: data => {
      let newRs = data ? JSON.parse(data) : null
      setValue('Items', newRs && newRs.length > 0 ? newRs : [initialValues])
    },
    enabled: visible
  })

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs1 = await ConfigAPI.saveName({
        name: 'congty',
        body: JSON.stringify(body)
      })
      await refetch()
      await queryClient.invalidateQueries({
        queryKey: ['SelectInvoiceCompany']
      })
      return rs1
    }
  })

  const onSubmit = values => {
    let newValues = values?.Items?.map(x => ({
      ...x,
      ID: x.ID || crypto.randomUUID()
    }))
    updateMutation.mutate(newValues, {
      onSettled: () => {
        toast.success('Cập nhật thành công.')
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
              <div className="flex flex-col h-full bg-white rounded shadow-lg font-number dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="text-2xl font-bold">
                    Cài đặt hóa đơn điện tử
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                {isFetching && (
                  <div className="flex items-center justify-center grow">
                    <div role="status">
                      <svg
                        aria-hidden="true"
                        className="w-8 h-8 mr-2 text-gray-300 animate-spin dark:text-gray-600 fill-blue-600"
                        viewBox="0 0 100 101"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          className="fill-muted"
                          d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                          fill="currentColor"
                        />
                        <path
                          d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                          fill="currentFill"
                        />
                      </svg>
                      <span className="sr-only">Loading...</span>
                    </div>
                  </div>
                )}
                {!isFetching && (
                  <div className="relative flex flex-col gap-4 p-5 overflow-auto grow">
                    {fields && fields.length > 0 && (
                      <div>
                        {fields.map((field, index) => (
                          <div
                            className="shadow mb-4 overflow-hidden rounded border border-[#e5e5e5] last:mb-0"
                            key={field.id}
                          >
                            <div className="p-5">
                              <div className="mb-4 last:mb-0">
                                <div className="mb-px text-[14px]">
                                  Tên công ty
                                </div>
                                <div className="flex items-center gap-2">
                                  <Controller
                                    name={`Items[${index}].name`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <div className="flex-1">
                                        <Input
                                          type="text"
                                          placeholder="Nhập tên công ty"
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
                                  <div
                                    onClick={() => remove(index)}
                                    className="flex items-center justify-center w-12 h-12 text-gray-800 transition-all rounded-full cursor-pointer bg-gray-50 hover:bg-dangerlight hover:text-danger"
                                  >
                                    <TrashIcon className="w-5" />
                                  </div>
                                </div>
                              </div>
                              <div className="mb-4 last:mb-0">
                                <div className="mb-px text-[14px]">Địa chỉ</div>
                                <div>
                                  <Controller
                                    name={`Items[${index}].address`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <>
                                        <InputTextarea
                                          type="text"
                                          placeholder="Nhập địa chỉ"
                                          value={field.value}
                                          {...field}
                                        />
                                      </>
                                    )}
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3.5 mb-4 last:mb-0">
                                <div>
                                  <div className="mb-px text-[14px]">
                                    Số điện thoại
                                  </div>
                                  <div>
                                    <Controller
                                      name={`Items[${index}].phone`}
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <>
                                          <InputNumber
                                            onValueChange={val => {
                                              field.onChange(val.value || '')
                                            }}
                                            allowLeadingZeros
                                            allowNegative={false}
                                            placeholder="Nhập số điện thoại"
                                            value={field.value}
                                          />
                                        </>
                                      )}
                                    />
                                  </div>
                                </div>
                                <div>
                                  <div className="mb-px text-[14px]">Email</div>
                                  <div>
                                    <Controller
                                      name={`Items[${index}].email`}
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <>
                                          <Input
                                            type="text"
                                            placeholder="Nhập Email"
                                            value={field.value}
                                            {...field}
                                          />
                                        </>
                                      )}
                                    />
                                  </div>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3.5 mb-4 last:mb-0">
                                <div>
                                  <div className="mb-px text-[14px]">MST</div>
                                  <div>
                                    <Controller
                                      name={`Items[${index}].taxCode`}
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <>
                                          <Input
                                            type="text"
                                            placeholder="Nhập mã số thuế"
                                            value={field.value}
                                            {...field}
                                          />
                                        </>
                                      )}
                                    />
                                  </div>
                                </div>
                                <div>
                                  <div className="mb-px text-[14px]">
                                    Website
                                  </div>
                                  <div>
                                    <Controller
                                      name={`Items[${index}].website`}
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <>
                                          <Input
                                            type="text"
                                            placeholder="Nhập Website"
                                            value={field.value}
                                            {...field}
                                          />
                                        </>
                                      )}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div>
                      <button
                        className="h-10 font-medium items-center flex border border-[#d3d3d3] rounded-full px-4 text-sm"
                        type="button"
                        onClick={() => {
                          append(initialValues)
                        }}
                      >
                        <PlusCircleIcon className="w-5" />
                        <span className="pl-1.5">Thêm mới công ty</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-between p-5 border-t border-separator dark:border-dark-separator">
                  <div className="flex justify-end w-full">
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
                      className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      Lưu cài đặt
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

export default PickerSettingInvoice
