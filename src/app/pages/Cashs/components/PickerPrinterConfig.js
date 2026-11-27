import React, { Fragment } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { PrinterIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import ConfigAPI from 'src/_ezs/api/config'
import { Button } from 'src/_ezs/partials/button'
import { Checkbox } from 'src/_ezs/partials/forms/checkbox/Checkbox'

const configName = 'printer_config'

export default function PickerPrinterConfig({
  visible,
  onClose,
  paths,
  titles
}) {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting }
  } = useForm({ defaultValues: { printers: [] } })
  const { fields } = useFieldArray({ control, name: 'printers' })
  const visibleFields = fields
    .map(({ id, Title, Path }, index) => {
      const fileName = Path?.split('/')
        .pop()
        ?.replace(/\.aspx$/i, '')
      return {
        id,
        index,
        fileName,
        title: titles?.[fileName] ?? (Title || fileName)
      }
    })
    .filter(({ fileName }) => !paths || paths.includes(fileName))

  const { isFetching, isError, refetch } = useQuery({
    queryKey: [configName],
    enabled: visible,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async () => {
      const { data } = await ConfigAPI.getName(configName)
      const value = data?.data?.find(item => item.Name === configName)?.Value
      const printers =
        typeof value === 'string' && value ? JSON.parse(value) : value || []
      if (!Array.isArray(printers)) throw new Error('Invalid printer config')
      return printers
    },
    onSuccess: printers => reset({ printers })
  })

  const close = () => {
    if (!isSubmitting) onClose()
  }

  const onSubmit = async ({ printers }) => {
    if (isFetching || isError || !visibleFields.length) return

    try {
      const { data } = await ConfigAPI.saveName({
        name: configName,
        body: printers
      })
      if (data?.error) throw new Error('Unable to save printer config')
      toast.success('Lưu thay đổi thành công.')
      onClose()
    } catch {
      toast.error('Không thể lưu cấu hình máy in. Vui lòng thử lại.')
    }
  }

  return (
    <Transition show={visible} as={Fragment}>
      <Dialog onClose={close} className="relative z-[1003] font-number">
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
        <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-8">
          <Transition.Child
            as={Fragment}
            enter="transition duration-200 ease-out motion-reduce:duration-0"
            enterFrom="opacity-0 translate-y-6 motion-reduce:translate-y-0"
            enterTo="opacity-100 translate-y-0"
            leave="transition duration-150 ease-in motion-reduce:duration-0"
            leaveFrom="opacity-100 translate-y-0"
            leaveTo="opacity-0 translate-y-6 motion-reduce:translate-y-0"
          >
            <Dialog.Panel className="flex flex-col w-full max-w-[460px] max-h-[calc(100dvh-2rem)] overflow-hidden bg-white rounded-xl shadow-lg dark:bg-dark-aside dark:text-white sm:max-h-[calc(100dvh-4rem)]">
              <div className="flex items-center gap-3 px-4 py-3 border-b shrink-0 border-separator dark:border-dark-separator sm:px-5 sm:py-4">
                <div className="grid w-10 h-10 rounded-lg shrink-0 place-items-center bg-primarylight text-primaryhv dark:bg-dark-primarylight dark:text-primary">
                  <PrinterIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <Dialog.Title className="flex-1 min-w-0 text-lg font-bold sm:text-xl">
                  Cài đặt máy in
                </Dialog.Title>
                <button
                  type="button"
                  aria-label="Đóng Máy in"
                  onClick={close}
                  disabled={isSubmitting}
                  className="grid -mr-1 w-11 h-11 rounded-lg shrink-0 place-items-center text-gray-700 hover:bg-gray-100 dark:text-dark-gray dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
                >
                  <XMarkIcon className="w-6 h-6" aria-hidden="true" />
                </button>
              </div>
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col flex-1 min-h-0"
              >
                <div className="relative flex-1 min-h-0 px-4 py-4 overflow-y-auto overscroll-contain sm:px-5">
                  {isFetching ? (
                    <div
                      role="status"
                      className="grid min-h-[100px] place-items-center"
                    >
                      <span className="absolute w-8 h-8 border-2 border-gray-200 rounded-full border-t-primary animate-spin motion-reduce:animate-none" />
                      <span className="sr-only">Đang tải cấu hình máy in…</span>
                    </div>
                  ) : isError ? (
                    <div className="flex flex-col items-center gap-2 p-5 text-sm">
                      <p role="alert">Không tải được cấu hình máy in.</p>
                      <button
                        type="button"
                        className="px-4 h-11 rounded border border-gray-300 hover:bg-gray-100 dark:hover:bg-dark-light"
                        onClick={() => refetch()}
                      >
                        Thử lại
                      </button>
                    </div>
                  ) : visibleFields.length ? (
                    <ul className="grid gap-2">
                      {visibleFields.map(({ id, title, index }) => (
                        <li key={id}>
                          <Controller
                            name={`printers.${index}.Checked`}
                            control={control}
                            render={({ field }) => (
                              <Checkbox
                                labelText={title || 'Mẫu in'}
                                labelClassName="min-w-0 font-semibold break-words"
                                className={clsx(
                                  'relative flex-row-reverse items-center justify-between gap-3 rounded-lg border px-3.5 py-3 min-h-[52px] text-sm transition-colors [&_.icon]:shrink-0 [&:has(input:focus-visible)]:outline [&:has(input:focus-visible)]:outline-2 [&:has(input:focus-visible)]:outline-primary',
                                  field.value === true
                                    ? 'border-primary/40 bg-primarylight/50 dark:border-primary/40 dark:bg-dark-primarylight'
                                    : 'border-separator hover:bg-gray-100 dark:border-dark-separator dark:hover:bg-dark-light',
                                  isSubmitting && '!cursor-default'
                                )}
                                name={field.name}
                                checked={field.value === true}
                                onChange={event =>
                                  field.onChange(event.target.checked)
                                }
                                onBlur={field.onBlur}
                                disabled={isSubmitting}
                                aria-label={`Sử dụng ${title || 'mẫu in'}`}
                              />
                            )}
                          />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="p-5 text-center text-sm text-gray-700 dark:text-dark-gray">
                      Chưa có mẫu in.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap justify-end gap-2 px-4 py-3 border-t shrink-0 border-separator dark:border-dark-separator sm:px-5 sm:py-4">
                  <Button
                    type="button"
                    onClick={close}
                    disabled={isSubmitting}
                    className="h-11 px-4 text-sm font-semibold transition-colors border border-gray-300 rounded-lg hover:bg-gray-100 dark:border-dark-separator dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
                  >
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    loading={isSubmitting}
                    disabled={
                      isSubmitting ||
                      isFetching ||
                      isError ||
                      !visibleFields.length
                    }
                    className="h-11 px-4 text-sm font-semibold text-white transition-colors rounded-lg bg-primary hover:bg-primaryhv focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-70"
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
  )
}
