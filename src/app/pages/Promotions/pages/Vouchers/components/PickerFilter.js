import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { SelectCampaign, SelectClientGroup } from 'src/_ezs/partials/select'
import clsx from 'clsx'
import Select from 'react-select'
import { Input } from 'src/_ezs/partials/forms'
import { SelectMembers } from 'src/_ezs/partials/select/SelectMembers'

const options = [
  {
    label: 'Khả dụng',
    value: '1'
  },
  {
    label: 'Đã dùng',
    value: '2'
  }
]

function PickerFilter({ children, initialValues, onChange }) {
  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      Pi: 1,
      Ps: 30,
      NUse: '1',
      ForMemberID: '',
      VoucherCampaignID: '',
      key: '',
      ForMemberGroupID: ''
    }
  })

  useEffect(() => {
    if (initialValues) {
      reset({
        ...initialValues
      })
    } else {
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const onSubmit = values => {
    onChange(values)
    onHide()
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
                    <div className="font-normal">Mã</div>
                    <div className="mt-1">
                      <Controller
                        name="Key"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Input
                            placeholder="Nhập mã"
                            value={field.value}
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-normal">Sử dụng</div>
                    <div className="mt-1">
                      <Controller
                        name="NUse"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <>
                            <Select
                              isClearable
                              value={options.find(x => x.value === field.value)}
                              className="select-control"
                              onChange={val => field.onChange(val?.value || '')}
                              classNamePrefix="select"
                              options={options}
                              placeholder="Chọn loại"
                              noOptionsMessage={() => 'Không có dữ liệu'}
                              menuPosition="fixed"
                              styles={{
                                menuPortal: base => ({
                                  ...base,
                                  zIndex: 9999
                                })
                              }}
                              menuPortalTarget={document.body}
                            />
                          </>
                        )}
                      />
                    </div>
                  </div>

                  <div className="mb-4 last:mb-0">
                    <div className="font-normal">Chiến dịch</div>
                    <div className="mt-1">
                      <Controller
                        name="VoucherCampaignID"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectCampaign
                            isClearable
                            value={field.value}
                            onChange={val => {
                              field.onChange(val)
                            }}
                            className={clsx(
                              'select-control',
                              fieldState?.invalid && 'select-control-error'
                            )}
                            menuPosition="fixed"
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999
                              })
                            }}
                            menuPortalTarget={document.body}
                            errorMessageForce={fieldState?.invalid}
                            errorMessage={fieldState?.error?.message}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-normal">Khách hàng</div>
                    <div className="mt-1">
                      <Controller
                        name="ForMemberID"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectMembers
                            isClearable
                            value={field.value}
                            onChange={val => field.onChange(val)}
                            className="select-control"
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999
                              })
                            }}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-normal">Nhóm khách hàng</div>
                    <div className="mt-1">
                      <Controller
                        name="ForMemberGroupID"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectClientGroup
                            className="select-control"
                            menuPosition="fixed"
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999
                              })
                            }}
                            menuPortalTarget={document.body}
                            isClearable
                            value={field.value}
                            onChange={field.onChange}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-between p-5 border-t border-separator dark:border-dark-separator">
                  <Button
                    type="button"
                    className="relative flex items-center px-4 transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-info focus:outline-none focus:shadow-none text-info"
                    onClick={() => reset()}
                  >
                    Xóa bộ lọc
                  </Button>
                  <div className="flex justify-end">
                    <Button
                      onClick={onHide}
                      type="button"
                      className="relative flex items-center px-4 font-semibold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                    >
                      Hủy
                    </Button>
                    <Button
                      type="submit"
                      className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      Tìm kiếm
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

export default PickerFilter
