import { useMutation, useQuery } from '@tanstack/react-query'
import moment from 'moment'
import React, { useEffect, useRef, useState } from 'react'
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

function formatExpire(expireTime) {
  const m = moment(expireTime)

  // Nếu giờ === 23 → set 23:00
  if (m.hour() === 23) {
    m.minute(0).second(0) // đưa phút/giây về 00
  }

  return m.format('HH:mm DD/MM/YYYY')
}

function EInvoice() {
  const { id, timestamp } = useParams()
  const [expired, setExpired] = useState(false)

  const { GlobalConfig, isGlobalConfigLoading } = useLayout()

  const intervalRef = useRef(null)

  const { control, handleSubmit } = useForm({
    defaultValues: {
      CompanyName: '',
      CompanyTaxCode: '',
      CompanyAddress: '',
      CompanyEmail: ''
    },
    resolver: yupResolver(schemaAdd)
  })

  // Format timestamp
  const createdAt = Number(timestamp)
  const configuredHours = Number(
    String(GlobalConfig?.Admin?.Print?.so_gio_het_han_xuat_hd ?? '').trim() || 3
  )
  const expireHours =
    Number.isFinite(configuredHours) && configuredHours >= 0
      ? configuredHours
      : 3
  const expireTime = createdAt + expireHours * 60 * 60 * 1000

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

    // Clear interval nếu đang chạy
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    // Nếu không có param => expired
    if (!id || !timestamp || (data && !data.CreateDate)) {
      setExpired(true)
      return
    }

    // Nếu data đã load và timestamp không trùng => expired

    if (
      data?.CreateDate &&
      moment(data.CreateDate).valueOf() !== Number(timestamp)
    ) {
      setExpired(true)
      return
    }

    function checkExpire() {
      const now = Date.now()

      if (now >= expireTime) {
        setExpired(true)
        return null
      }

      const timeLeft = expireTime - now

      if (timeLeft <= 10 * 60 * 1000) return 60 * 1000 // <10 phút → 1 phút check
      return Math.floor(timeLeft / 3)
    }

    let intervalTime = checkExpire()
    if (intervalTime === null) return
    setExpired(false)

    intervalRef.current = setInterval(() => {
      const nextTime = checkExpire()

      // Nếu hết hạn hoặc sai timestamp => dừng interval
      if (nextTime === null) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }, intervalTime)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [expireTime, id, timestamp, data, isGlobalConfigLoading])

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await InvoiceAPI.orderCompany(body)
      await refetch()
      return rs
    }
  })

  if (isGlobalConfigLoading) return <div className="p-4">Đang tải ...</div>

  if (expired) {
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
            Hệ thống nhập thông tin hóa đơn hết hiệu lực sau 120 phút kể từ khi
            thanh toán và không muộn hơn 23:00 cùng ngày.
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
            kết này sẽ hết hạn lúc
            <span className="pl-1">{formatExpire(expireTime)}</span>.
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
