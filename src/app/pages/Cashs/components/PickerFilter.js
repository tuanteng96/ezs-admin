import React, { useState, useEffect } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import {
  SelectClassifyCash,
  SelectPaymentMethods,
  SelectStocks,
  SelectUserAdmin
} from 'src/_ezs/partials/select'
import { Input } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import clsx from 'clsx'
import Select from 'react-select'
import { useCashs } from '../CashsContext'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'

function PickerFilter({ children, initialValues, onChange }) {
  const [visible, setVisible] = useState(false)

  const { GlobalConfig } = useLayout()

  const { TagCash } = useCashs()

  const { thu_chi, tong_hop_cash } = useRoles(['thu_chi', 'tong_hop_cash'])

  let remove_classify = ''
  if (
    !tong_hop_cash?.hasRight &&
    GlobalConfig?.Admin?.isCalendarKaraoke &&
    GlobalConfig?.Admin?.Karaoke_phan_loai_co_ban_an
  ) {
    remove_classify = GlobalConfig?.Admin?.Karaoke_phan_loai_co_ban_an
  }

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      From: null,
      To: null,
      keyValue: '',
      CustomType: '',
      StockID: '',
      tag: '',
      MethodID: '',
      OrderOrMMID: ''
    }
  })

  useEffect(() => {
    if (initialValues) {
      reset({
        From: initialValues?.From || null,
        To: initialValues?.To || null,
        keyValue: initialValues?.keyValue || '',
        CustomType: initialValues?.CustomType || '',
        StockID: initialValues?.StockID || '',
        tag: initialValues?.tag || '',
        MethodID: initialValues?.MethodID || '',
        OrderOrMMID: initialValues?.OrderOrMMID || ''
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

  let Options = TagCash
    ? TagCash.filter(x => x.Options).map(x => ({
        label: x.Title,
        options: x.Options
      }))
    : []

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
                      <div className="font-number">Từ khoá</div>
                      <div className="mt-1">
                        <Controller
                          name="keyValue"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <Input
                              placeholder="Tìm kiếm theo nội dung"
                              value={field.value}
                              {...field}
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div className="mb-4 last:mb-0">
                      <div className="font-number">Đơn hàng & ví</div>
                      <div className="mt-1">
                        <Controller
                          name="OrderOrMMID"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <Input
                              placeholder="Nhập ĐH"
                              value={field.value}
                              {...field}
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div className="mb-4 last:mb-0">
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
                              isClearable={false}
                              StockRoles={
                                thu_chi?.StockRolesAll
                                  ? thu_chi?.StockRolesAll.map(x => ({
                                      label: !x.value
                                        ? 'Tất cả cơ sở'
                                        : x.Title,
                                      value: x.value || 778
                                    }))
                                  : []
                              }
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
                              isMulti
                              isClearable
                              value={field.value}
                              className="select-control"
                              onChange={val => {
                                field.onChange(val)
                              }}
                              classNamePrefix="select"
                              options={Options}
                              placeholder="Chọn tag"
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
                      <div className="mb-1 font-number">Phân loại</div>
                      <Controller
                        name="CustomType"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <SelectClassifyCash
                            remove_classify={remove_classify}
                            isMulti
                            isClearable
                            Type="THU,CHI"
                            className="select-control"
                            value={field.value}
                            onChange={val => field.onChange(val)}
                          />
                        )}
                      />
                    </div>
                    <div className="mb-4 last:mb-0">
                      <div className="mb-1 font-number">
                        Phương thức thanh toán
                      </div>
                      <div>
                        <Controller
                          name="MethodID"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <SelectPaymentMethods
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

                    <div className="grid grid-cols-2 gap-4 mb-4 last:mb-0">
                      <div>
                        <div className="font-number">Từ ngày</div>
                        <div className="mt-1">
                          <Controller
                            name="From"
                            control={control}
                            render={({
                              field: { ref, value, ...field },
                              fieldState
                            }) => (
                              <InputDatePicker
                                placeholderText="Chọn thời gian"
                                autoComplete="off"
                                selected={value ? new Date(value) : null}
                                {...field}
                                onChange={e => {
                                  field.onChange(e)
                                }}
                                dateFormat="dd/MM/yyyy"
                                //showTimeSelect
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
                            name="To"
                            control={control}
                            render={({
                              field: { ref, value, ...field },
                              fieldState
                            }) => (
                              <InputDatePicker
                                placeholderText="Chọn thời gian"
                                autoComplete="off"
                                selected={value ? new Date(value) : null}
                                {...field}
                                onChange={e => {
                                  field.onChange(e)
                                }}
                                dateFormat="dd/MM/yyyy"
                                //showTimeSelect
                                errorMessageForce={fieldState?.invalid}
                                //timeFormat="HH:mm"
                              />
                            )}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="mb-4 last:mb-0">
                      <div className="mb-1 font-number">Người tạo</div>
                      <Controller
                        name="UserID"
                        control={control}
                        render={({ field, fieldState }) => (
                          <SelectUserAdmin
                            className={clsx(
                              'select-control',
                              fieldState?.invalid && 'select-control-error'
                            )}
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

                    <div className="mb-4 last:mb-0">
                      <div className="mb-1 font-number">Người nhận</div>
                      <Controller
                        name="ReceiverUserID"
                        control={control}
                        render={({ field, fieldState }) => (
                          <SelectUserAdmin
                            className={clsx(
                              'select-control',
                              fieldState?.invalid && 'select-control-error'
                            )}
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
      </AnimatePresence>
    </>
  )
}

export default PickerFilter
