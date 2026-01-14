import { FloatingPortal } from '@floating-ui/react'
import React, { useState } from 'react'
import { m } from 'framer-motion'
import {
  CheckIcon,
  QuestionMarkCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { useMutation, useQuery } from '@tanstack/react-query'
import SettingsAPI from 'src/_ezs/api/settings.api'
import clsx from 'clsx'
import Tooltip from 'rc-tooltip'
import { toast } from 'react-toastify'

function PickerSettingsKPI({ children }) {
  let [visible, setVisible] = useState(false)

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      Items: [],
      TLTTL: true,
      TINH_HOAHONG_LOAITRU_THETIEN: false,
      TUDONG_TINH_HOAHONG: false,
      TUDONG_TINH_DOANHSO: false,
      TINH_DOANHSO_LOAITRU_THETIEN: false
    }
  })

  const { isLoading, refetch } = useQuery({
    queryKey: ['PickerSettingsKPI'],
    queryFn: async () => {
      let { data } = await SettingsAPI.getKPIConfigs()

      return data?.data || null
    },
    onSuccess: data => {
      if (data) {
        reset(data)
      }
    },
    enabled: visible
  })

  const onHide = () => {
    setVisible(false)
  }

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.updateKPIConfigs(body)

      await refetch()
      return rs
    }
  })

  const onSubmit = values => {
    updateMutation.mutate(values, {
      onSuccess: () => {
        toast.success('Cập nhật cài đặt thành công')
      }
    })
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
            className="fixed inset-0 flex items-center justify-center z-[1000]"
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
                    Cài đặt cách tính KPI
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4 text-muted2 hover:text-gray-900"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="relative p-5 overflow-auto grow">
                  {isLoading && (
                    <div className="absolute top-0 left-0 z-10 flex items-center justify-center w-full h-full bg-white bg-opacity-90">
                      <div role="status">
                        <svg
                          aria-hidden="true"
                          className="w-8 h-8 text-gray-300 animate-spin fill-primary"
                          viewBox="0 0 100 101"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                            fill="currentColor"
                          />
                          <path
                            d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                            fill="currentFill"
                          />
                        </svg>
                        <span className="sr-only">Loading...</span>
                      </div>
                    </div>
                  )}
                  <div className="font-light text-muted2">
                    (*) Khi bán một đơn hàng khách chưa thanh toán hết nhân viên
                    được hưởng hoa hồng doanh số trên giá trị đơn hàng hay số
                    tiền thực thanh toán (bao gồm : thẻ tiền hoặc không)
                  </div>
                  <div className="mt-4">
                    <div className="mb-3.5 last:mb-0">
                      <Controller
                        name="TUDONG_TINH_HOAHONG"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div
                            className="inline-flex gap-2.5 cursor-pointer"
                            onClick={() => field.onChange(!field.value)}
                          >
                            <div
                              className={clsx(
                                'w-5 h-5 rounded relative transition-all',
                                field.value ? 'bg-primary' : 'bg-[#f1f1f4]'
                              )}
                            >
                              <CheckIcon
                                className={clsx(
                                  'w-5 text-white',
                                  field.value ? 'opacity-100' : 'opacity-0'
                                )}
                              />
                            </div>
                            <div className="flex">
                              Hoa hồng theo số tiền thanh toán
                              <Tooltip
                                overlayClassName="text-white dark:text-dark-light"
                                placement="top"
                                trigger={['hover']}
                                overlay={
                                  <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                    Khi bạn tick chọn hoa hồng theo số tiền
                                    thanh toán thì hệ thống sẽ tính phần trăm
                                    hoa hồng của nhân viên theo thực thu trên
                                    hóa đơn của khách hàng trừ lại những khoản
                                    nợ và lần thanh toán tiếp theo hệ thống sẽ
                                    tự động tính tiếp hoa hồng của nhân viên
                                    trên số tiền còn lại dựa theo tỉ lệ ban đầu.
                                    \A VD: tỉ lệ hoa hồng trên sản phẩm là 10%.
                                    Sản phẩm có giá 100k lần thanh toán lần đầu
                                    60k hệ thống sẽ tính hoa hồng cho nhân viên
                                    là 6k. Thanh toán lần 2 là 40k hệ thống sẽ
                                    tính hoa hồng cho nhân viên theo tỉ lệ ban
                                    đầu 10% là 4k
                                  </div>
                                }
                                align={{
                                  offset: [9, 0]
                                }}
                              >
                                <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                              </Tooltip>
                            </div>
                          </div>
                        )}
                      />
                    </div>
                    <div className="mb-3.5 last:mb-0">
                      <Controller
                        name="TUDONG_TINH_DOANHSO"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div
                            className="inline-flex gap-2.5 cursor-pointer"
                            onClick={() => field.onChange(!field.value)}
                          >
                            <div
                              className={clsx(
                                'w-5 h-5 rounded relative transition-all',
                                field.value ? 'bg-primary' : 'bg-[#f1f1f4]'
                              )}
                            >
                              <CheckIcon
                                className={clsx(
                                  'w-5 text-white',
                                  field.value ? 'opacity-100' : 'opacity-0'
                                )}
                              />
                            </div>
                            <div className="flex">
                              Doanh số theo số tiền thanh toán
                              <Tooltip
                                overlayClassName="text-white dark:text-dark-light"
                                placement="top"
                                trigger={['hover']}
                                overlay={
                                  <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                    Khi bạn tick chọn doanh số theo số tiền
                                    thanh toán thì hệ thống sẽ tính doanh số của
                                    nhân viên theo thực thu trên hóa đơn của
                                    khách hàng trừ lại những khoản nợ và lần
                                    thanh toán tiếp theo hệ thống sẽ tự động
                                    tính tiếp doanh số của nhân viên trên số
                                    tiền trong phần thanh toán còn lại của hóa
                                    đơn đó. \A VD: Sản phẩm có giá 100k lần
                                    thanh toán lần đầu 60k hệ thống sẽ tính
                                    doanh số cho nhân viên trên 60k. Thanh toán
                                    lần 2 là 40k hệ thống sẽ tính doanh số cho
                                    nhân viên trên 40k còn lại
                                  </div>
                                }
                                align={{
                                  offset: [9, 0]
                                }}
                              >
                                <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                              </Tooltip>
                            </div>
                          </div>
                        )}
                      />
                    </div>
                    <div className="mb-3.5 last:mb-0">
                      <Controller
                        name="TINH_HOAHONG_LOAITRU_THETIEN"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div
                            className="inline-flex gap-2.5 cursor-pointer"
                            onClick={() => field.onChange(!field.value)}
                          >
                            <div
                              className={clsx(
                                'w-5 h-5 rounded relative transition-all',
                                field.value ? 'bg-primary' : 'bg-[#f1f1f4]'
                              )}
                            >
                              <CheckIcon
                                className={clsx(
                                  'w-5 text-white',
                                  field.value ? 'opacity-100' : 'opacity-0'
                                )}
                              />
                            </div>
                            <div className="flex">
                              Tính hoa hồng loại trừ thanh toán bằng thẻ tiền
                              <Tooltip
                                overlayClassName="text-white dark:text-dark-light"
                                placement="top"
                                trigger={['hover']}
                                overlay={
                                  <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                    (*)Thẻ tiền là tiền trả trước của khách hàng
                                    và có giới hạn chi tiêu trên sản phẩm, dịch
                                    vụ \A Tính hoa hồng loại trừ thanh toán bằng
                                    thẻ tiền (Hoa hồng được tính trên giá trị đã
                                    thanh toán ngoại trừ phương thức thanh toán
                                    bằng thẻ tiền. Ví dụ: Hoa hồng 10%, đơn hàng
                                    1 triệu thanh toán 500.000 bằng thẻ tiền và
                                    500.000 bằng hình thức khác thì nhân viên
                                    chỉ được hưởng hoa hồng trên 500.000 thanh
                                    toán bằng hình thức khác .Tức là hoa hồng
                                    được hưởng thực tế là 50.000)
                                  </div>
                                }
                                align={{
                                  offset: [9, 0]
                                }}
                              >
                                <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                              </Tooltip>
                            </div>
                          </div>
                        )}
                      />
                    </div>
                    <div className="mb-3.5 last:mb-0">
                      <Controller
                        name="TINH_DOANHSO_LOAITRU_THETIEN"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div
                            className="inline-flex gap-2.5 cursor-pointer"
                            onClick={() => field.onChange(!field.value)}
                          >
                            <div
                              className={clsx(
                                'w-5 h-5 rounded relative transition-all',
                                field.value ? 'bg-primary' : 'bg-[#f1f1f4]'
                              )}
                            >
                              <CheckIcon
                                className={clsx(
                                  'w-5 text-white',
                                  field.value ? 'opacity-100' : 'opacity-0'
                                )}
                              />
                            </div>
                            <div className="flex">
                              Tính Doanh số loại trừ thanh toán bằng thẻ tiền
                              <Tooltip
                                overlayClassName="text-white dark:text-dark-light"
                                placement="top"
                                trigger={['hover']}
                                overlay={
                                  <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                    (*)Thẻ tiền là tiền trả trước của khách hàng
                                    và có giới hạn chi tiêu trên sản phẩm, dịch
                                    vụ \A Tính Doanh số loại trừ thanh toán bằng
                                    thẻ tiền (Doanh số được tính trên giá trị đã
                                    thanh toán ngoại trừ phương thức thanh toán
                                    bằng thẻ tiền). Ví dụ: Đơn hàng 1 triệu
                                    thanh toán 500.000 bằng thẻ tiền và 500.000
                                    bằng hình thức khác thì nhân viên chỉ được
                                    hưởng doanh số trên 500.000 thanh toán bằng
                                    hình thức khác .Tức là doanh số được hưởng
                                    thực tế là 500.000
                                  </div>
                                }
                                align={{
                                  offset: [9, 0]
                                }}
                              >
                                <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                              </Tooltip>
                            </div>
                          </div>
                        )}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                  <Button
                    onClick={onHide}
                    type="button"
                    className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Đóng
                  </Button>
                  <Button
                    disabled={updateMutation.isLoading}
                    loading={updateMutation.isLoading}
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

export default PickerSettingsKPI
