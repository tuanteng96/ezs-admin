import React, { Fragment, useState } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { PlusIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import ConfigAPI from 'src/_ezs/api/config'
import { Button } from 'src/_ezs/partials/button'
import { Input } from 'src/_ezs/partials/forms/input/Input'

export default function PickerTaskTags({ children }) {
  const [visible, setVisible] = useState(false)
  const queryClient = useQueryClient()
  const { control, handleSubmit, reset } = useForm({
    defaultValues: { Tags: [] }
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'Tags' })
  const { isFetching, isError, refetch } = useQuery({
    queryKey: ['TaskTags'],
    enabled: visible,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('Tagcv')
      return data?.data?.[0]?.Value || ''
    },
    onSuccess: value => {
      reset({
        Tags: value
          .split(',')
          .map(Title => ({ Title: Title.trim() }))
          .filter(item => item.Title)
      })
    }
  })
  const saveMutation = useMutation({
    mutationFn: body => ConfigAPI.saveName({ name: 'Tagcv', body }),
    onSuccess: (_data, value) => {
      queryClient.setQueryData(['TaskTags'], value)
      setVisible(false)
      toast.success('Lưu thay đổi thành công.')
    },
    onError: () => toast.error('Không thể lưu phân loại. Vui lòng thử lại.')
  })
  const busy = isFetching || saveMutation.isLoading
  const close = () => {
    if (!saveMutation.isLoading) setVisible(false)
  }
  const onSubmit = ({ Tags }) => {
    if (busy || isError) return
    const titles = Tags.map(item => item.Title.trim()).filter(Boolean)
    if (
      new Set(titles.map(title => title.toLowerCase())).size !== titles.length
    ) {
      toast.error('Tên phân loại đã tồn tại.')
      return
    }
    saveMutation.mutate(titles.join(','))
  }

  return (
    <>
      {children({ open: () => setVisible(true) })}
      <Transition show={visible} as={Fragment}>
        <Dialog onClose={close} className="relative z-[1003]">
          <Transition.Child
            as={Fragment}
            enter="transition-opacity duration-200 motion-reduce:duration-0"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity duration-150 motion-reduce:duration-0"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div
              className="fixed inset-0 bg-black/[.2] dark:bg-black/[.4]"
              aria-hidden="true"
            />
          </Transition.Child>
          <div className="fixed inset-0 flex items-center justify-center px-4 py-8">
            <Transition.Child
              as={Fragment}
              enter="transition duration-200 ease-out motion-reduce:duration-0"
              enterFrom="opacity-0 translate-y-6 motion-reduce:translate-y-0"
              enterTo="opacity-100 translate-y-0"
              leave="transition duration-150 ease-in motion-reduce:duration-0"
              leaveFrom="opacity-100 translate-y-0"
              leaveTo="opacity-0 translate-y-6 motion-reduce:translate-y-0"
            >
              <Dialog.Panel className="flex flex-col w-[480px] max-w-full h-full bg-white rounded shadow-lg dark:bg-dark-aside dark:text-white">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator shrink-0">
                  <Dialog.Title className="pr-10 text-2xl font-bold">
                    Cài đặt phân loại
                  </Dialog.Title>
                  <button
                    type="button"
                    onClick={close}
                    disabled={saveMutation.isLoading}
                    aria-label="Đóng cài đặt Tags"
                    className="absolute flex items-center justify-center w-12 h-12 rounded right-2 top-1/2 -translate-y-1/2 hover:bg-gray-100 dark:hover:bg-dark-light disabled:opacity-50"
                  >
                    <XMarkIcon className="w-8 h-8" aria-hidden="true" />
                  </button>
                </div>
                <form
                  className="flex flex-col flex-1 min-h-0"
                  autoComplete="off"
                  onSubmit={event => {
                    event.stopPropagation()
                    handleSubmit(onSubmit)(event)
                  }}
                >
                  <div
                    className="relative flex-1 min-h-0"
                    aria-busy={isFetching}
                  >
                    <div className="h-full overflow-y-auto">
                      <fieldset
                        disabled={busy || isError}
                        className="flex flex-col min-w-0 gap-4 p-5"
                      >
                        {fields.map((item, index) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2"
                          >
                            <div className="flex-1 min-w-0">
                              <label
                                htmlFor={`task-tag-${item.id}`}
                                className="sr-only"
                              >
                                Tên phân loại {index + 1}
                              </label>
                              <Controller
                                control={control}
                                name={`Tags.${index}.Title`}
                                render={({ field: { ref, ...field } }) => (
                                  <Input
                                    {...field}
                                    id={`task-tag-${item.id}`}
                                    pattern="[^,]*"
                                    title="Tên phân loại không chứa dấu phẩy"
                                    placeholder="Nhập tên phân loại"
                                    className="!bg-white dark:!bg-white dark:!text-gray-800"
                                  />
                                )}
                              />
                            </div>
                            <button
                              type="button"
                              aria-label={`Xóa phân loại ${index + 1}`}
                              onClick={() => remove(index)}
                              className="flex items-center justify-center flex-none w-12 h-12 text-gray-700 transition rounded-full hover:bg-gray-100 hover:text-danger dark:text-dark-muted dark:hover:bg-dark-light"
                            >
                              <TrashIcon
                                className="w-5 h-5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => append({ Title: '' })}
                          className="flex items-center justify-center gap-2 px-5 py-2.5 font-number text-gray-600 transition border border-gray-300 border-dashed rounded-full bg-gray-100 hover:border-primary hover:text-primary dark:bg-dark-light dark:border-dark-separator dark:text-white min-h-[44px] disabled:opacity-50"
                        >
                          <PlusIcon className="w-5 h-5" aria-hidden="true" />
                          Thêm mới phân loại
                        </button>
                      </fieldset>
                      {isError && (
                        <div role="alert" className="px-5 pb-5 text-danger">
                          Không thể tải phân loại.
                          <button
                            type="button"
                            onClick={() => refetch()}
                            className="ml-2 underline"
                          >
                            Thử lại
                          </button>
                        </div>
                      )}
                    </div>
                    {isFetching && (
                      <div
                        role="status"
                        className="absolute inset-0 z-10 flex items-center justify-center bg-white/90 dark:bg-dark-aside/90"
                      >
                        <svg
                          aria-hidden="true"
                          className="w-8 h-8 animate-spin text-primary"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <circle
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="3"
                            className="opacity-20"
                          />
                          <path
                            d="M12 2a10 10 0 0 1 10 10"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="sr-only">Đang tải phân loại...</span>
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end gap-2 p-5 border-t border-separator dark:border-dark-separator shrink-0">
                    <button
                      type="button"
                      onClick={close}
                      disabled={saveMutation.isLoading}
                      className="px-4 font-bold transition border border-gray-300 rounded-lg shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 disabled:opacity-50"
                    >
                      Hủy
                    </button>
                    <Button
                      type="submit"
                      disabled={busy || isError}
                      loading={saveMutation.isLoading}
                      className="px-4 font-semibold text-white transition rounded-lg shadow-lg bg-primary hover:bg-primaryhv h-11 disabled:opacity-70"
                    >
                      Lưu thay đổi
                    </Button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition>
    </>
  )
}
