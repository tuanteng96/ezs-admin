import React, { Fragment, useState } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import Select from 'react-select'
import { Button } from 'src/_ezs/partials/button'

const options = [
  { value: '0', label: 'Đổi điểm' },
  { value: '1', label: 'Đổi sao' }
]
const schema = yup.object({ Type: yup.string().oneOf(['0', '1']).required() })

export default function PickerFilter({ children, initialValues, onApply }) {
  const [visible, setVisible] = useState(false)
  const { control, reset, handleSubmit } = useForm({
    defaultValues: initialValues,
    resolver: yupResolver(schema)
  })
  const close = () => setVisible(false)
  const onSubmit = values => {
    onApply(values)
    close()
  }
  return (
    <>
      {children({
        open: () => {
          reset(initialValues)
          setVisible(true)
        }
      })}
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
          <div className="fixed inset-0 flex items-center justify-center px-4 py-8">
            <Transition.Child
              as={Fragment}
              enter="transition duration-200 motion-reduce:duration-0"
              enterFrom="opacity-0 translate-y-6"
              enterTo="opacity-100 translate-y-0"
              leave="transition duration-150 motion-reduce:duration-0"
              leaveFrom="opacity-100 translate-y-0"
              leaveTo="opacity-0 translate-y-6"
            >
              <Dialog.Panel className="flex flex-col w-[500px] max-w-full max-h-[calc(100dvh-4rem)] overflow-hidden bg-white rounded shadow-lg dark:bg-dark-aside dark:text-white">
                <div className="relative px-5 py-4 border-b shrink-0 border-separator dark:border-dark-separator">
                  <Dialog.Title className="pr-10 text-2xl font-bold">
                    Bộ lọc
                  </Dialog.Title>
                  <button
                    type="button"
                    onClick={close}
                    aria-label="Đóng bộ lọc"
                    className="absolute flex items-center justify-center w-12 h-12 rounded right-2 top-2 hover:bg-light dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <XMarkIcon className="w-8 h-8" aria-hidden="true" />
                  </button>
                </div>
                <form
                  onSubmit={handleSubmit(onSubmit)}
                  className="flex flex-col min-h-0 overflow-hidden"
                >
                  <div className="min-h-0 p-5 overflow-y-auto">
                    <label
                      htmlFor="point-voucher-filter-Type"
                      className="block mb-1"
                    >
                      Loại
                    </label>
                    <Controller
                      name="Type"
                      control={control}
                      render={({ field, fieldState }) => (
                        <>
                          <Select
                            inputId="point-voucher-filter-Type"
                            name={field.name}
                            onBlur={field.onBlur}
                            value={
                              options.find(
                                option => option.value === field.value
                              ) || null
                            }
                            options={options}
                            onChange={option => field.onChange(option.value)}
                            isClearable={false}
                            className={`select-control font-number ${
                              fieldState.invalid ? 'select-control-error' : ''
                            }`}
                            classNamePrefix="select"
                            menuPosition="fixed"
                            menuPortalTarget={document.body}
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999,
                                fontFamily: 'Inter, sans-serif'
                              })
                            }}
                            aria-invalid={fieldState.invalid}
                          />
                          {fieldState.error && (
                            <p
                              role="alert"
                              className="mt-1 text-sm text-danger"
                            >
                              {fieldState.error.message}
                            </p>
                          )}
                        </>
                      )}
                    />
                  </div>
                  <div className="flex justify-end p-5 border-t shrink-0 border-separator dark:border-dark-separator">
                    <Button
                      type="button"
                      onClick={close}
                      className="h-11 px-4 font-bold border rounded shadow-lg border-separator hover:bg-light dark:border-dark-separator dark:hover:bg-dark-light"
                    >
                      Hủy
                    </Button>
                    <Button
                      type="submit"
                      className="h-11 px-4 ml-2 font-semibold text-white rounded shadow-lg bg-primary hover:bg-primaryhv"
                    >
                      Tìm kiếm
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
