import React, { useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { Input } from 'src/_ezs/partials/forms'
import { useMutation, useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'
import { toast } from 'react-toastify'

function PickerRewardPenaltyType({ children }) {
  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      CONG_TIEN: [],
      TRU_TIEN: []
    }
  })

  const {
    fields: fields_CONG_TIEN,
    append: append_CONG_TIEN,
    remove: remove_CONG_TIEN
  } = useFieldArray({
    control, // control props comes from useForm (optional: if you are using FormProvider)
    name: 'CONG_TIEN' // unique name for your Field Array
  })
  const {
    fields: fields_TRU_TIEN,
    append: append_TRU_TIEN,
    remove: remove_TRU_TIEN
  } = useFieldArray({
    control, // control props comes from useForm (optional: if you are using FormProvider)
    name: 'TRU_TIEN' // unique name for your Field Array
  })

  const updateMutation = useMutation({
    mutationFn: async body => {
      let CONG_TIEN = await ConfigAPI.saveName({
        name: 'phanloai_congtien',
        body: body.CONG_TIEN
      })

      let TRU_TIEN = await ConfigAPI.saveName({
        name: 'phanloai_trutien',
        body: body.TRU_TIEN
      })

      await refetch()
      return { CONG_TIEN, TRU_TIEN }
    }
  })

  const { isLoading, isFetching, refetch } = useQuery({
    queryKey: ['RewardPenaltyType', { visible }],
    queryFn: async () => {
      const data = await ConfigAPI.getName('phanloai_congtien,phanloai_trutien')

      return data?.data?.data ? data?.data?.data : null
    },
    onSuccess: rs => {
      let RS_CONG_TIEN =
        rs && rs.length > 0
          ? rs.find(x => x.Name === 'phanloai_congtien')
          : null
      let RS_TRU_TIEN =
        rs && rs.length > 0 ? rs.find(x => x.Name === 'phanloai_trutien') : null

      reset({
        CONG_TIEN: RS_CONG_TIEN?.Value
          ? RS_CONG_TIEN?.Value.split(',').map(x => ({ Title: x }))
          : [],
        TRU_TIEN: RS_TRU_TIEN?.Value
          ? RS_TRU_TIEN?.Value.split(',').map(x => ({ Title: x }))
          : []
      })
    },
    enabled: visible
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      CONG_TIEN: values.CONG_TIEN
        ? values.CONG_TIEN.filter(x => x.Title)
            .map(x => x.Title)
            .toString()
        : '',
      TRU_TIEN: values.TRU_TIEN
        ? values.TRU_TIEN.filter(x => x.Title)
            .map(x => x.Title)
            .toString()
        : ''
    }
    updateMutation.mutate(newValues, {
      onSuccess: () => {
        onHide()
        toast.success('Lưu thay đổi thành công.')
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
      <AnimatePresence>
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
                key="filter-backdrop"
                className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onHide}
              ></m.div>
              <m.div
                key="filter-panel"
                className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[910px] max-w-full"
                initial={{ opacity: 0, top: '60%' }}
                animate={{ opacity: 1, top: 'auto' }}
                exit={{ opacity: 0, top: '60%' }}
              >
                <div className="flex flex-col h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                  <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                    <div className="text-2xl font-bold">
                      Phân loại thưởng phạt
                    </div>
                    <div
                      className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-8" />
                    </div>
                  </div>
                  <div className="relative p-5 overflow-auto grow">
                    <div className="grid grid-cols-2 gap-5">
                      <div className="p-5 border border-gray-200 shadow-sm rounded-2xl">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 text-green-600 rounded-lg bg-green-50">
                            <ArrowDownTrayIcon className="w-5" />
                          </div>
                          <div className="text-sm shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                            Phân loại cộng tiền
                          </div>
                        </div>
                        <div className="flex flex-col gap-4">
                          {fields_CONG_TIEN &&
                            fields_CONG_TIEN.map((item, index) => (
                              <div className="flex gap-2" key={item.id}>
                                <div className="flex-1">
                                  <Controller
                                    name={`CONG_TIEN[${index}].Title`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Input
                                        placeholder="Nhập phân loại cộng tiền"
                                        value={field.value}
                                        {...field}
                                      />
                                    )}
                                  />
                                </div>
                                <button
                                  onClick={() => remove_CONG_TIEN(index)}
                                  type="button"
                                  className="flex items-center justify-center w-12 text-gray-700 transition-all rounded-full cursor-pointer hover:bg-gray-100 hover:text-danger"
                                >
                                  <svg
                                    className="w-5"
                                    fill="currentColor"
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 32 32"
                                  >
                                    <path
                                      fillRule="evenodd"
                                      d="M10.879 3.545A3 3 0 0 1 13 2.667h6a3 3 0 0 1 3 3v1h5a1 1 0 1 1 0 2h-1v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-18H5a1 1 0 0 1 0-2h5v-1a3 3 0 0 1 .879-2.122M8 8.667v18h16v-18zm12-2h-8v-1a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1zm-7 6a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0v-8a1 1 0 0 1 1-1m5 1a1 1 0 1 1 2 0v8a1 1 0 1 1-2 0z"
                                      clipRule="evenodd"
                                    />
                                  </svg>
                                </button>
                              </div>
                            ))}
                        </div>
                        <button
                          className="mt-4 flex items-center justify-center gap-2 font-number text-gray-600 bg-gray-50 border border-dashed border-gray-300 hover:border-green-500 hover:text-green-600 hover:bg-green-50 hover:border-[#16a34a] px-5 py-2.5 rounded-full transition-all"
                          type="button"
                          onClick={() => append_CONG_TIEN({ Title: '' })}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width={18}
                            height={18}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="lucide lucide-plus"
                            aria-hidden="true"
                          >
                            <path d="M5 12h14" />
                            <path d="M12 5v14" />
                          </svg>
                          Thêm phân loại cộng tiền
                        </button>
                      </div>
                      <div className="p-5 border border-gray-200 shadow-sm rounded-2xl">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 text-danger rounded-lg bg-red-50">
                            <ArrowUpTrayIcon className="w-5" />
                          </div>
                          <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                            Phân loại trừ tiền
                          </div>
                        </div>
                        <div className="flex flex-col gap-4">
                          {fields_TRU_TIEN &&
                            fields_TRU_TIEN.map((item, index) => (
                              <div className="flex gap-2" key={item.id}>
                                <div className="flex-1">
                                  <Controller
                                    name={`TRU_TIEN[${index}].Title`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Input
                                        placeholder="Nhập phân loại trừ tiền"
                                        value={field.value}
                                        {...field}
                                      />
                                    )}
                                  />
                                </div>
                                <button
                                  onClick={() => remove_TRU_TIEN(index)}
                                  type="button"
                                  className="flex items-center justify-center w-12 text-gray-700 transition-all rounded-full cursor-pointer hover:bg-gray-100 hover:text-danger"
                                >
                                  <svg
                                    className="w-5"
                                    fill="currentColor"
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 32 32"
                                  >
                                    <path
                                      fillRule="evenodd"
                                      d="M10.879 3.545A3 3 0 0 1 13 2.667h6a3 3 0 0 1 3 3v1h5a1 1 0 1 1 0 2h-1v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-18H5a1 1 0 0 1 0-2h5v-1a3 3 0 0 1 .879-2.122M8 8.667v18h16v-18zm12-2h-8v-1a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1zm-7 6a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0v-8a1 1 0 0 1 1-1m5 1a1 1 0 1 1 2 0v8a1 1 0 1 1-2 0z"
                                      clipRule="evenodd"
                                    />
                                  </svg>
                                </button>
                              </div>
                            ))}
                        </div>
                        <button
                          className="mt-4 flex items-center justify-center gap-2 font-number text-gray-600 bg-gray-50 border border-dashed border-gray-300 hover:border-danger hover:text-danger hover:bg-red-50 hover:border-danger px-5 py-2.5 rounded-full transition-all"
                          type="button"
                          onClick={() => append_TRU_TIEN({ Title: '' })}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width={18}
                            height={18}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="lucide lucide-plus"
                            aria-hidden="true"
                          >
                            <path d="M5 12h14" />
                            <path d="M12 5v14" />
                          </svg>
                          Thêm phân loại trừ tiền
                        </button>
                      </div>
                    </div>
                    {(isLoading || isFetching) && (
                      <div className="absolute top-0 left-0 flex items-center justify-center w-full h-full bg-white/90">
                        <div role="status">
                          <svg
                            aria-hidden="true"
                            className="w-8 h-8 text-gray-300 animate-spin fill-primary"
                            viewBox="0 0 100 101"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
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
                  </div>
                  <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                    {/* <Button
                    type="button"
                    className="relative flex items-center px-4 transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-info focus:outline-none focus:shadow-none text-info"
                    onClick={() => reset()}
                  >
                    Xóa bộ lọc
                  </Button> */}
                    <div className="flex justify-end">
                      <Button
                        onClick={onHide}
                        type="button"
                        className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded-lg shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                      >
                        Hủy
                      </Button>
                      <Button
                        loading={updateMutation.isLoading}
                        isDisabled={updateMutation.isLoading}
                        type="submit"
                        className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded-lg shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        Lưu thay đổi
                      </Button>
                    </div>
                  </div>
                </div>
              </m.div>
            </form>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerRewardPenaltyType
