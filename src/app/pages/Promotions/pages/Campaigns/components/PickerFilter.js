import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { SelectProds, SelectStocks } from 'src/_ezs/partials/select'
import clsx from 'clsx'
import Select from 'react-select'
import { Input } from 'src/_ezs/partials/forms'
import { useAuth } from 'src/_ezs/core/Auth'

const options = [
  {
    label: 'Khuyến mại giá',
    value: 'KM_GIA'
  },
  {
    label: 'Khuyến mại tặng buổi',
    value: 'KM_TANG_BUOI'
  }
]

const optionsApply = [
  {
    label: 'Đang diễn ra',
    value: '1'
  },
  {
    label: 'Sắp diễn ra',
    value: '2'
  },
  {
    label: 'Đã kết thúc',
    value: '3'
  }
]

const optionsPublic = [
  {
    label: 'Hiển thị',
    value: '1'
  },
  {
    label: 'Ẩn',
    value: '2'
  }
]

function PickerFilter({ children, initialValues, onChange }) {
  const [visible, setVisible] = useState(false)

  const { CrStocks } = useAuth()

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      cmd: 'get',
      Pi: 1,
      Ps: 30,
      StockID: CrStocks?.ID,
      Key: '',
      Type: '',
      From: null,
      To: null,
      sort: '[CreateDate] desc',
      ProdID: '',
      IsPublic: true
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

  let { StockIDs } = watch()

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
                    <div className="font-normal">Từ khoá</div>
                    <div className="mt-1">
                      <Controller
                        name="Key"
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
                    <div className="font-normal">Loại khuyến mại</div>
                    <div className="mt-1">
                      <Controller
                        name="Type"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Select
                            isClearable
                            value={field.value}
                            className="select-control"
                            onChange={val => field.onChange(val)}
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
                        )}
                      />
                    </div>
                  </div>

                  <div className="mb-4 last:mb-0">
                    <div className="font-normal">Trạng thái áp dụng</div>
                    <div className="mt-1">
                      <Controller
                        name="TypeApply"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Select
                            isClearable
                            value={optionsApply.find(
                              x => x.value === field.value
                            )}
                            className="select-control"
                            onChange={val => field.onChange(val?.value || '')}
                            classNamePrefix="select"
                            options={optionsApply}
                            placeholder="Chọn trạng thái áp dụng"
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
                    <div className="font-normal">Sản phẩm, dịch vụ, ...</div>
                    <div className="mt-1">
                      <Controller
                        name="ProdID"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectProds
                            isClearable
                            placeholder="Chọn sản phẩm, dịch vụ ..."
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
                            Params={{
                              StockID: StockIDs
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
                    <div className="font-normal">Cơ sở</div>
                    <div className="mt-1">
                      <Controller
                        name="StockID"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectStocks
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
                    <div className="font-normal">Trạng thái</div>
                    <div className="mt-1">
                      <Controller
                        name="IsPublic"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Select
                            isClearable
                            value={optionsPublic.find(
                              x => x.value === field.value
                            )}
                            className="select-control"
                            onChange={val => field.onChange(val?.value || '')}
                            classNamePrefix="select"
                            options={optionsPublic}
                            placeholder="Chọn trạng thái"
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
