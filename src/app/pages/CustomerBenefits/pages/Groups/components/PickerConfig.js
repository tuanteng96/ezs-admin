import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { CheckIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { InputNumber } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import SettingsAPI from 'src/_ezs/api/settings.api'
import clsx from 'clsx'
import Select from 'react-select'

const ratioFields = [
  { key: 'he_so_san_pham', label: 'Hệ số sản phẩm' },
  { key: 'he_so_dich_vu', label: 'Hệ số dịch vụ' },
  { key: 'he_so_the_tien', label: 'Hệ số thẻ tiền' },
  { key: 'he_so_phu_phi', label: 'Hệ số phụ phí' },
  { key: 'he_so_nvl', label: 'Hệ số nguyên vật liệu' }
]

const methods = [
  { key: 'ap_dung_tmckqt', label: 'Tiền mặt, chuyển khoản, quẹt thẻ' },
  { key: 'ap_dung_vi', label: 'Ví' },
  { key: 'ap_dung_the_tien', label: 'Thẻ tiền' }
]

let Options = [
  { label: 'Không', value: 'KHONG' },
  { label: 'Có', value: 'CO' }
]

const schemaAddEdit = yup
  .object({
    //Title: yup.string().required('Vui lòng nhập tên nhóm.')
  })
  .required()

function PickerConfig({ children, data }) {
  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const queryClient = useQueryClient()

  const { control, handleSubmit, reset, watch } = useForm({
    defaultValues: {
      he_so_san_pham: '',
      he_so_dich_vu: '',
      he_so_the_tien: '',
      he_so_phu_phi: '',
      he_so_nvl: '',
      ap_dung_tmckqt: true,
      ap_dung_vi: false,
      ap_dung_the_tien: false,
      bool_thoi_gian_tinh: false,
      thoi_gian_tinh: null,
      tu_dong_ha_cap: 'KHONG'
    },
    resolver: yupResolver(schemaAddEdit)
  })

  useEffect(() => {
    if (visible && data) {
      reset({
        ...data,
        tu_dong_ha_cap: data?.tu_dong_ha_cap ? 'CO' : 'KHONG',
        bool_thoi_gian_tinh: !Boolean(data?.thoi_gian_tinh)
      })
    } else {
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const addEditMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.postMemberGroups(body)
      if (!rs?.data?.error) {
        await queryClient.invalidateQueries({ queryKey: ['ListMemberGroups'] })
      }
      return rs
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      tu_dong_ha_cap: values.tu_dong_ha_cap === 'CO'
    }

    delete newValues.bool_thoi_gian_tinh

    addEditMutation.mutate(
      {
        params: {
          cmd: 'saveCondt'
        },
        body: JSON.stringify({ data: newValues })
      },
      {
        onSuccess: rs => {
          if (rs?.data?.error) {
            toast.error(rs?.data?.error || 'Lỗi không xác định.')
          } else {
            onHide()
            reset()
            toast.success('Cập nhật thành công.')
          }
        }
      }
    )
  }

  let { bool_thoi_gian_tinh } = watch()

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      {visible && (
        <FloatingPortal root={document.body}>
          <form
            onSubmit={handleSubmit(onSubmit)}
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
                  <div className="text-2xl font-bold">
                    Cấu hình lên cấp tự động
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow flex flex-col gap-3.5">
                  <div className="border rounded border-separator">
                    <div className="font-semibold uppercase bg-gray-200 px-4 py-3.5">
                      Tỉ lệ tính
                    </div>
                    <div className="p-4 flex gap-3.5 flex-col">
                      {ratioFields.map((item, index) => (
                        <div className="flex items-center gap-3" key={index}>
                          <div className="flex-1 font-number">{item.label}</div>
                          <div className="w-[150px]">
                            <Controller
                              name={item.key}
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <InputNumber
                                  className="px-3.5 py-3 font-medium placeholder:font-normal text-right"
                                  thousandSeparator={false}
                                  value={field.value}
                                  placeholder="Nhập tỉ lệ"
                                  onValueChange={val => {
                                    field.onChange(
                                      typeof val.floatValue === 'undefined'
                                        ? val.value
                                        : val.floatValue
                                    )
                                  }}
                                  allowNegative={false}
                                />
                              )}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="border rounded border-separator">
                    <div className="font-semibold uppercase bg-gray-200 px-4 py-3.5">
                      Phương thức áp dụng
                    </div>
                    <div className="p-4 flex gap-3.5 flex-col">
                      {methods.map((item, index) => (
                        <Controller
                          key={index}
                          name={item.key}
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <div
                              className="flex items-center gap-2 cursor-pointer"
                              key={index}
                              onClick={() => field.onChange(!field.value)}
                            >
                              <div
                                className={clsx(
                                  'relative w-5 h-5 rounded',
                                  field.value ? 'bg-primary' : 'bg-gray-200'
                                )}
                              >
                                <CheckIcon
                                  className={clsx(
                                    'absolute w-[16px] left-[2px] top-[2px] text-white',
                                    !field.value ? 'opacity-0' : 'opacity-1'
                                  )}
                                />
                              </div>
                              <div className="flex-1 font-number">
                                {item.label}
                              </div>
                            </div>
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="border rounded border-separator">
                    <div className="font-semibold uppercase bg-gray-200 px-4 py-3.5">
                      Thời gian tính
                    </div>
                    <div className="p-4 flex gap-3.5 flex-col">
                      <Controller
                        name="bool_thoi_gian_tinh"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div
                            className="flex items-center gap-2 cursor-pointer"
                            onClick={() => field.onChange(true)}
                          >
                            <div
                              className={clsx(
                                'relative w-5 h-5 rounded',
                                field.value ? 'bg-primary' : 'bg-gray-200'
                              )}
                            >
                              <CheckIcon
                                className={clsx(
                                  'absolute w-[16px] left-[2px] top-[2px] text-white',
                                  !field.value ? 'opacity-0' : 'opacity-1'
                                )}
                              />
                            </div>
                            <div className="flex-1 font-number">
                              Tất cả thời gian
                            </div>
                          </div>
                        )}
                      />
                      <div className="flex items-center gap-3">
                        <Controller
                          name="bool_thoi_gian_tinh"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <div
                              className="flex items-center flex-1 gap-2 cursor-pointer"
                              onClick={() => field.onChange(false)}
                            >
                              <div
                                className={clsx(
                                  'relative w-5 h-5 rounded',
                                  !field.value ? 'bg-primary' : 'bg-gray-200'
                                )}
                              >
                                <CheckIcon
                                  className={clsx(
                                    'absolute w-[16px] left-[2px] top-[2px] text-white',
                                    field.value ? 'opacity-0' : 'opacity-1'
                                  )}
                                />
                              </div>
                              <div className="flex-1 font-number">
                                Giới hạn số ngày
                              </div>
                            </div>
                          )}
                        />
                        {!bool_thoi_gian_tinh && (
                          <div className="w-[150px]">
                            <Controller
                              name="thoi_gian_tinh"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <InputNumber
                                  className="px-3.5 py-3 font-medium placeholder:font-normal text-right"
                                  thousandSeparator={false}
                                  value={field.value}
                                  placeholder="Nhập số ngày"
                                  onValueChange={val => {
                                    field.onChange(
                                      typeof val.floatValue === 'undefined'
                                        ? val.value
                                        : val.floatValue
                                    )
                                  }}
                                  allowNegative={false}
                                />
                              )}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="border rounded border-separator">
                    <div className="font-semibold uppercase bg-gray-200 px-4 py-3.5">
                      Cấu hình hạ cấp
                    </div>
                    <div className="p-4 flex gap-3.5 flex-col">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 font-number">Tự động hạ cấp</div>
                        <div className="w-[150px]">
                          <Controller
                            name="tu_dong_ha_cap"
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <Select
                                onChange={val =>
                                  field.onChange(val?.value || '')
                                }
                                className="flex-1 select-control"
                                value={Options.filter(
                                  x => x.value === field?.value
                                )}
                                classNamePrefix="select"
                                options={Options || []}
                                placeholder="Chọn loại"
                                noOptionsMessage={() => 'Không có dữ liệu'}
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
                    </div>
                  </div>
                </div>
                <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                  <Button
                    onClick={onHide}
                    type="button"
                    className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Hủy
                  </Button>
                  <Button
                    loading={addEditMutation.isLoading}
                    disabled={addEditMutation.isLoading}
                    type="submit"
                    className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                  >
                    Lưu cài đặt
                  </Button>
                </div>
              </div>
            </m.div>
          </form>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerConfig
