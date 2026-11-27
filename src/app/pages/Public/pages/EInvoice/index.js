import { useMutation, useQuery } from '@tanstack/react-query'
import moment from 'moment'
import React, { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useParams } from 'react-router'
import InvoiceAPI from 'src/_ezs/api/invoice.api'
import { Button } from 'src/_ezs/partials/button'
import { Input, InputTextarea } from 'src/_ezs/partials/forms'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { toast } from 'react-toastify'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'

const schemaAdd = yup
  .object({
    CompanyName: yup.string().required('Vui lòng nhập tên cá nhân / công ty'),
    CompanyTaxCode: yup.string().required('Vui lòng nhập mã số thuế'),
    CompanyAddress: yup.string().required('Vui lòng nhập địa chỉ')
  })
  .required()

const DEFAULT_EXPIRE_MINUTES = 180

function EInvoice() {
  const { id, timestamp } = useParams()
  const [remainingMinutes, setRemainingMinutes] = useState(null)

  const { GlobalConfig, isGlobalConfigLoading } = useLayout()

  const { control, handleSubmit } = useForm({
    defaultValues: {
      CompanyName: '',
      CompanyTaxCode: '',
      CompanyAddress: '',
      CompanyEmail: ''
    },
    resolver: yupResolver(schemaAdd)
  })

  const createdAt = Number(timestamp)
  const configuredMinutes = Number(
    String(GlobalConfig?.Print?.so_phut_het_han_xuat_hd ?? '').trim() ||
      DEFAULT_EXPIRE_MINUTES
  )

  const expireMinutes =
    Number.isFinite(configuredMinutes) && configuredMinutes >= 0
      ? configuredMinutes
      : DEFAULT_EXPIRE_MINUTES
  const expireTime = createdAt + expireMinutes * 60 * 1000

  let { data, isLoading, refetch } = useQuery({
    queryKey: ['EInvoice', id],
    queryFn: async () => {
      let { data } = await InvoiceAPI.orderCompany(
        JSON.stringify({
          OrderID: id.split('-')[0]
        })
      )
      return data
    },
    enabled: Boolean(id),
    onSuccess: data => {
      console.log(data)
    }
  })

  useEffect(() => {
    if (isGlobalConfigLoading) return

    if (
      !id ||
      !timestamp ||
      expireMinutes === 0 ||
      !Number.isFinite(expireTime) ||
      (data && !data.CreateDate)
    ) {
      setRemainingMinutes(0)
      return
    }

    // Nếu data đã load và timestamp không trùng => expired

    if (
      data?.CreateDate &&
      moment(data.CreateDate).valueOf() !== Number(timestamp)
    ) {
      setRemainingMinutes(0)
      return
    }

    let expireTimer
    function checkExpire() {
      const timeLeft = Math.max(0, expireTime - Date.now())
      const minutesLeft = Math.ceil(timeLeft / 60_000)
      setRemainingMinutes(minutesLeft)
      if (timeLeft > 0) {
        const timeUntilNextMinute = timeLeft - (minutesLeft - 1) * 60_000
        expireTimer = setTimeout(checkExpire, Math.ceil(timeUntilNextMinute))
      }
    }

    checkExpire()
    return () => clearTimeout(expireTimer)
  }, [expireMinutes, expireTime, id, timestamp, data, isGlobalConfigLoading])

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await InvoiceAPI.orderCompany(body)
      await refetch()
      return rs
    }
  })

  if (isGlobalConfigLoading || remainingMinutes === null)
    return <div className="p-4">Đang tải ...</div>

  if (remainingMinutes === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="max-w-md px-6 py-8 text-center bg-white border border-gray-200 shadow-lg rounded-2xl">
          <div className="flex justify-center mb-5 text-[64px] leading-[70px] animate-ring-bell">
            ⏰
          </div>

          <div className="mb-2 font-bold text-gray-800 uppercase">
            Liên kết hóa đơn đã hết hạn
          </div>

          <div className="text-sm leading-relaxed text-gray-600">
            Liên kết nhập thông tin hóa đơn có hiệu lực trong {expireMinutes}{' '}
            phút kể từ lúc tạo đơn.
          </div>
        </div>
      </div>
      // <div>
      //   <div>⏰</div>
      //   <div>Liên kết hóa đơn đã hết hạn.</div>
      // </div>
    )
  }

  if (isLoading) return <div className="p-4">Đang tải ...</div>

  if (data?.InvoiceInfo?.CompanyName && data?.InvoiceInfo?.CompanyTaxCode) {
    return (
      <div className="flex items-center justify-center min-h-screen px-4 bg-gradient-to-br from-indigo-600 via-violet-600 to-rose-500">
        <div className="max-w-md px-6 py-8 text-center bg-white border border-gray-200 shadow-lg rounded-2xl">
          <div className="flex justify-center mb-5 text-[50px] leading-[70px]">
            📄
          </div>

          <div className="mb-2 font-bold text-gray-800 uppercase">
            Hoá đơn đã được cập nhật
          </div>

          <div className="text-sm leading-relaxed text-gray-600">
            Thông tin hoá đơn của bạn đã được cập nhật thành công. Bạn có thể
            đóng trang này.
          </div>
        </div>
      </div>
    )
  }

  const onSubmit = values => {
    updateMutation.mutate(
      JSON.stringify({
        OrderID: id.split('-')[0],
        InvoiceInfo: values
      }),
      {
        onSuccess: () => {
          toast.success('Lưu thông tin thành công.')
        }
      }
    )
  }

  const countdownHours = Math.floor(remainingMinutes / 60)
  const countdownMinutes = remainingMinutes % 60
  const countdown = [countdownHours, countdownMinutes]
    .map(value => String(value).padStart(2, '0'))
    .join(':')

  return (
    <div className="flex items-center justify-center min-h-full px-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full px-4 py-6 bg-white rounded-xl"
      >
        <div className="mb-4 text-center">
          <div className="mb-2 text-base font-bold uppercase">
            Thông tin hoá đơn
          </div>
          <div className="text-sm text-site-muted font-number">
            Bạn vui lòng nhập đầy đủ thông tin hoá đơn công ty bên dưới. Liên
            kết này sẽ hết hạn lúc{' '}
            {moment(expireTime).format('HH:mm DD/MM/YYYY')} (
            <span role="timer">còn {countdown}</span> phút).
          </div>
        </div>
        <div>
          <div className="mb-3.5">
            <div className="font-medium font-number">Tên công ty</div>
            <div className="mt-1">
              <Controller
                name="CompanyName"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Input
                    placeholder="Nhập tên công ty"
                    autoComplete="off"
                    type="text"
                    errorMessageForce={fieldState?.invalid}
                    errorMessage={fieldState?.error?.message}
                    {...field}
                  />
                )}
              />
            </div>
          </div>
          <div className="mb-3.5">
            <div className="font-medium font-number">Địa chỉ</div>
            <div className="mt-1">
              <Controller
                name="CompanyAddress"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <InputTextarea
                    placeholder="Nhập địa chỉ"
                    autoComplete="off"
                    type="text"
                    errorMessageForce={fieldState?.invalid}
                    errorMessage={fieldState?.error?.message}
                    {...field}
                  />
                )}
              />
            </div>
          </div>
          <div className="mb-3.5">
            <div className="font-medium font-number">Mã số thuế</div>
            <div className="mt-1">
              <Controller
                name="CompanyTaxCode"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Input
                    placeholder="Nhập mã số thuế"
                    autoComplete="off"
                    type="text"
                    errorMessageForce={fieldState?.invalid}
                    errorMessage={fieldState?.error?.message}
                    {...field}
                  />
                )}
              />
            </div>
          </div>
          <div className="mb-3.5">
            <div className="font-medium font-number">Email nhận</div>
            <div className="mt-1">
              <Controller
                name="CompanyEmail"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Input
                    placeholder="Nhập Email"
                    autoComplete="off"
                    type="text"
                    errorMessageForce={fieldState?.invalid}
                    errorMessage={fieldState?.error?.message}
                    {...field}
                  />
                )}
              />
            </div>
          </div>
          <div>
            <Button
              loading={updateMutation.isLoading}
              disabled={updateMutation.isLoading}
              type="submit"
              className="relative flex items-center w-full px-4 text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
            >
              Cập nhật thông tin
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default EInvoice
