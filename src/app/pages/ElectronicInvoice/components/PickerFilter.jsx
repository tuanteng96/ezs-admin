import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
// import { Input } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { SelectStocks } from 'src/_ezs/partials/select'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { SelectMembers } from 'src/_ezs/partials/select/SelectMembers'
import Select from 'react-select'

const OptionsStatus = [
  {
    value: 'XUAT',
    label: 'Đã xuất hoá đơn'
  },
  {
    value: 'CHUA_XUAT',
    label: 'Chưa xuất hoá đơn'
  }
]

function PickerFilter({
  children,
  initialValues,
  onChange,
  onExport,
  isExport
}) {
  const [visible, setVisible] = useState(false)

  const { thu_chi } = useRoles(['thu_chi'])

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset, setValue } = useForm({
    defaultValues: {
      ...initialValues
    }
  })

  useEffect(() => {
    if (initialValues) {
      reset({
        ...initialValues,
        timeStamp: new Date().getTime()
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
            className="font-number fixed inset-0 flex items-center justify-center z-[1013]"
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
              onClick={onHide}
            >
              <div
                onClick={e => e.stopPropagation()}
                className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside"
              >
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
                    <div className="mb-1 font-number">Cơ sở</div>
                    <Controller
                      name={`StockID`}
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <SelectStocks
                          isMulti
                          StockRoles={thu_chi?.StockRoles}
                          value={field.value}
                          onChange={val => field.onChange(val)}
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
                  <div className="mb-3.5 last:mb-0">
                    <div>Thời gian</div>
                    <div className="mt-1">
                      <Controller
                        name="From"
                        control={control}
                        rules={{ required: true }}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <InputDatePicker
                            placeholderText="Chọn thời gian"
                            autoComplete="off"
                            selected={
                              field.value ? new Date(field.value) : null
                            }
                            {...field}
                            onChange={e => {
                              field.onChange(e)
                              setValue('To', e)
                            }}
                            dateFormat="dd/MM/yyyy"
                            showTimeSelect
                            errorMessageForce={fieldState?.invalid}
                            //timeFormat="HH:mm"
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="mb-3.5 last:mb-0">
                    <div>Khách hàng</div>
                    <div className="mt-1">
                      <Controller
                        name="key"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectMembers
                            StockIDs={
                              thu_chi?.StockRoles
                                ? thu_chi?.StockRoles.map(x => x.value)
                                : []
                            }
                            value={field.value}
                            onChange={val => field.onChange(val)}
                            isMulti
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
                    <div>Trạng thái</div>
                    <div className="mt-1">
                      <Controller
                        name="Type"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Select
                            isClearable
                            value={OptionsStatus.filter(
                              x => field?.value === x.value
                            )}
                            className="select-control"
                            onChange={val => field.onChange(val?.value || '')}
                            classNamePrefix="select"
                            options={OptionsStatus}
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
                  <div>
                    <Button
                      loading={isExport}
                      disabled={isExport}
                      colorSpiner="text-primary"
                      onClick={onExport}
                      type="button"
                      className="relative flex items-center justify-center px-4 font-medium text-gray-700 transition bg-gray-200 border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                    >
                      Xuất Excel
                    </Button>
                  </div>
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
                      Lọc hoá đơn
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
