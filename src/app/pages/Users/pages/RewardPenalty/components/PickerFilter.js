import React, { useState, useEffect } from 'react'
import { m, AnimatePresence } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
// import { Input } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import {
  SelectClassifyReward,
  SelectStocks,
  SelectUserAdmin
} from 'src/_ezs/partials/select'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import Select from 'react-select'

const Options = [
  {
    label: 'Cộng tiền cho nhân viên',
    value: 2051
  },
  {
    label: 'Thu tiền từ nhân viên',
    value: 2043
  }
]

function PickerFilter({ children, initialValues, onChange }) {
  const [visible, setVisible] = useState(false)

  const { thuong_phat } = useRoles(['thuong_phat'])

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      ...initialValues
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

  let { tag } = watch()

  let StocksRoles = thuong_phat?.StockRolesSystem || []
  if (thuong_phat?.IsStocks) {
    StocksRoles = [{ label: 'Hệ thống', value: 0 }, ...StocksRoles]
  }
  return (
    <>
      {children({
        open: () => setVisible(true)
      })}

      <FloatingPortal root={document.body}>
        <AnimatePresence>
          {visible && (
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
                    <div className="mb-3.5">
                      <div className="font-number">Cơ sở</div>
                      <div className="mt-1">
                        <Controller
                          name="StockID"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <SelectStocks
                              isClearable
                              StockRoles={
                                thuong_phat?.StockRolesSystem
                                  ? thuong_phat.StockRolesSystem.map(x => ({
                                      ...x,
                                      label:
                                        x.value === 778 ? 'Hệ thống' : x.label
                                    }))
                                  : []
                              }
                              value={field.value}
                              onChange={val => field.onChange(val?.value || '')}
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
                    <div className="mb-3.5 last:mb-0 grid grid-cols-2 gap-4">
                      <div>
                        <div className="font-number">Từ ngày</div>
                        <div className="mt-1">
                          <Controller
                            name="from"
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <InputDatePicker
                                placeholderText="Chọn thời gian"
                                autoComplete="off"
                                selected={
                                  field.value ? new Date(field.value) : null
                                }
                                {...field}
                                onChange={e => {
                                  field.onChange(e)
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
                      <div>
                        <div className="font-number">Đến ngày</div>
                        <div className="mt-1">
                          <Controller
                            name="to"
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <InputDatePicker
                                placeholderText="Chọn thời gian"
                                autoComplete="off"
                                selected={
                                  field.value ? new Date(field.value) : null
                                }
                                {...field}
                                onChange={e => {
                                  field.onChange(e)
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
                    </div>
                    <div className="mb-3.5">
                      <div className="font-number">Tags</div>
                      <div className="mt-1">
                        <Controller
                          name="tag"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <Select
                              isClearable
                              className="select-control"
                              classNamePrefix="select"
                              menuPosition="fixed"
                              styles={{
                                menuPortal: base => ({
                                  ...base,
                                  zIndex: 9999
                                })
                              }}
                              menuPortalTarget={document.body}
                              options={Options}
                              value={Options.find(x => x.value === field.value)}
                              onChange={val => {
                                field.onChange(val?.value || '')
                                setValue('CustomType', '')
                              }}
                              placeholder="Chọn tags"
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div className="mb-4 last:mb-0">
                      <div className="mb-1 font-number">Phân loại</div>
                      <Controller
                        name="CustomType"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectClassifyReward
                            isMulti
                            isClearable
                            Type={
                              !tag
                                ? 'phanloai_congtien,phanloai_trutien'
                                : Number(tag) === 2051
                                ? 'phanloai_congtien'
                                : 'phanloai_trutien'
                            }
                            className="select-control"
                            value={field.value}
                            onChange={val => field.onChange(val)}
                          />
                        )}
                      />
                    </div>
                    <div className="mb-3.5 last:mb-0">
                      <div className="mb-1 font-number">Người tạo</div>
                      <Controller
                        name="UserID"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectUserAdmin
                            StockRoles={StocksRoles || []}
                            className="select-control"
                            isClearable
                            value={field.value}
                            onChange={val => field.onChange(val)}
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
                    <div className="mb-3.5 last:mb-0">
                      <div className="mb-1 font-number">Người nhận</div>
                      <Controller
                        name="ReceiverUserID"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectUserAdmin
                            StockRoles={StocksRoles || []}
                            className="select-control"
                            isClearable
                            value={field.value}
                            onChange={val => field.onChange(val)}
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
                  <div className="flex justify-between p-5 border-t border-separator dark:border-dark-separator">
                    <div></div>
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
          )}
        </AnimatePresence>
      </FloatingPortal>
    </>
  )
}

export default PickerFilter
