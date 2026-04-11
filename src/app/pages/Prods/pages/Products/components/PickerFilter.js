import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import {
  SelectCategoriesAsync,
  SelectPublicGenerate,
  SelectStatusGenerate,
  SelectStocks
} from 'src/_ezs/partials/select'
import Select from 'react-select'
import { Input } from 'src/_ezs/partials/forms'

const OptionsStatus = [
  {
    value: '1',
    label: 'Đang kinh doanh'
  },
  {
    value: '2',
    label: 'Ngừng kinh doanh'
  }
]

function PickerFilter({ children, initialValues, onChange }) {
  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      byStock: '',
      manu: '',
      typeid: '',
      display: '',
      Status: '',
      byPublic: '',
      keyValue: ''
    }
  })

  useEffect(() => {
    if (initialValues) {
      reset({
        byStock: initialValues?.byStock || '',
        manu: initialValues?.manu || '',
        typeid: initialValues?.typeid || '',
        display: initialValues?.display || '',
        Status: initialValues?.Status || '',
        byPublic: initialValues?.byPublic || '',
        keyValue: initialValues?.keyValue || ''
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

  let { display } = watch()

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
                    <div className="font-medium">Từ khoá</div>
                    <div className="mt-1">
                      <Controller
                        name="keyValue"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Input
                            placeholder="Nhập từ khoá"
                            value={field.value}
                            {...field}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Trạng thái kinh doanh</div>
                    <div className="mt-1">
                      <Controller
                        name="display"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Select
                            isClearable
                            value={OptionsStatus.filter(
                              x => field?.value === x?.value
                            )}
                            className="select-control"
                            onChange={val => {
                              field.onChange(val?.value || '')
                              if (!val?.value || val?.value === '2') {
                                setValue('byStock', '')
                              }
                            }}
                            classNamePrefix="select"
                            options={OptionsStatus}
                            placeholder="Chọn trạng thái kinh doanh"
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
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Cơ sở</div>
                    <div className="mt-1">
                      <Controller
                        name="byStock"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectStocks
                            isDisabled={!display || display === '2'}
                            isClearable
                            allOption={[
                              {
                                label: 'Tất cả ',
                                value: '-1'
                              }
                              // {
                              //   label: 'Ngừng kinh doanh',
                              //   value: '-2'
                              // },
                              // {
                              //   label: 'Đang kinh doanh tất cả cơ sở',
                              //   value: '-3'
                              // }
                            ]}
                            //StockRoles={usrmng.StockRoles}
                            value={field.value}
                            onChange={val => {
                              field.onChange(val?.value || '')
                            }}
                            className="select-control"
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
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Nhóm sản phẩm</div>
                    <div className="mt-1">
                      <Controller
                        name="typeid"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectCategoriesAsync
                            isClearable
                            value={field.value}
                            onChange={val => {
                              field.onChange(val)
                            }}
                            Type="SP"
                            errorMessageForce={fieldState?.invalid}
                            menuPortalTarget={document.body}
                            placeholder="Chọn nhóm sản phẩm"
                            noOptionsMessage={() => 'Chưa có nhóm sản phẩm.'}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Nhãn hàng</div>
                    <div className="mt-1">
                      <Controller
                        name="manu"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectCategoriesAsync
                            isClearable
                            value={field.value}
                            onChange={val => {
                              field.onChange(val)
                            }}
                            Type="NH"
                            errorMessageForce={fieldState?.invalid}
                            placeholder="Chọn nhãn hàng"
                            noOptionsMessage={() => 'Chưa có nhãn hàng.'}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Trạng thái</div>
                    <div className="mt-1">
                      <Controller
                        name="Status"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectStatusGenerate
                            isClearable
                            value={field.value}
                            onChange={val => {
                              field.onChange(val?.value || '')
                            }}
                            className="select-control"
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-4 last:mb-0">
                    <div className="font-medium">Hiển thị</div>
                    <div className="mt-1">
                      <Controller
                        name="byPublic"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectPublicGenerate
                            isClearable
                            value={field.value}
                            onChange={val => {
                              field.onChange(val?.value || '')
                            }}
                            className="select-control"
                          />
                        )}
                      />
                    </div>
                  </div>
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
                      className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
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
