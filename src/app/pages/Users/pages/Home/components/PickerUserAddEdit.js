/* eslint-disable react/jsx-no-target-blank */

import React, { useState, useEffect } from 'react'
import {
  ArrowPathIcon,
  ArrowSmallLeftIcon,
  BanknotesIcon,
  ChevronDownIcon,
  Cog6ToothIcon,
  CursorArrowRaysIcon,
  EyeIcon,
  EyeSlashIcon,
  FingerPrintIcon,
  PencilIcon,
  QuestionMarkCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm
} from 'react-hook-form'
import { Checkbox, Input, InputNumber } from 'src/_ezs/partials/forms'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import {
  SelectGroupRoles,
  SelectStocks,
  SelectUserLevels,
  SelectUserShifts
} from 'src/_ezs/partials/select'
import clsx from 'clsx'
import UsersAPI from 'src/_ezs/api/users.api'
import useDebounceKey from 'src/_ezs/hooks/useDebounceKey'
import { useAuth } from 'src/_ezs/core/Auth'
import Tooltip from 'rc-tooltip'
import { PickerUserInfo } from '.'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { UploadFile } from 'src/_ezs/partials/files'
import StickyBox from 'react-sticky-box'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { toAbsolutePath } from 'src/_ezs/utils/assetPath'
import Select from 'react-select'
import Disclosure from 'src/_ezs/partials/Disclosure'

const OptionsContract = [
  {
    value: 'Thử việc',
    label: 'Thử việc'
  },
  {
    value: 'Part time',
    label: 'Part time'
  },
  {
    value: 'Chính thức',
    label: 'Chính thức'
  }
]

const OptionsContract2 = [
  {
    value: 'Kỹ thuật viên',
    label: 'Kỹ thuật viên'
  },
  {
    value: 'Lễ tân',
    label: 'Lễ tân'
  },
  {
    value: 'Chủ quán',
    label: 'Chủ quán'
  },
  {
    value: 'Cửa hàng trưởng',
    label: 'Cửa hàng trưởng'
  },
  {
    value: 'Bảo vệ',
    label: 'Bảo vệ'
  }
]

const OptionsContract3 = [
  {
    value: 'Kỹ thuật viên',
    label: 'Kỹ thuật viên'
  },
  {
    value: 'Lễ tân',
    label: 'Lễ tân'
  },
  {
    value: 'Tạp vụ',
    label: 'Tạp vụ'
  },
  {
    value: 'HO',
    label: 'HO'
  }
]

const schemaAddEdit = yup
  .object({
    fn: yup.string().required('Vui lòng nhập tên'),
    GroupIDs: yup
      .array()
      .min(1, 'Vui lòng chọn nhóm')
      .required('Vui lòng chọn nhóm')
  })
  .required()

function PickerUserAddEdit({ children, initialValues, onClose }) {
  const [visible, setVisible] = useState(false)
  const [suggestLoading, setSuggestLoading] = useState(false)
  const [isEditPwd, setIsEditPwd] = useState(false)
  const [isShowPwd, setIsShowPwd] = useState(true)
  const [isSoNgayTooltipVisible, setIsSoNgayTooltipVisible] = useState(false)
  const [isAdvance, setIsAdvance] = useState(false)

  const { CrStocks } = useAuth()
  const { GlobalConfig } = useLayout()

  const { usrmng, cong_ca, csluong_bangluong } = useRoles([
    'usrmng',
    'cong_ca',
    'csluong_bangluong'
  ])

  const queryClient = useQueryClient()

  const methods = useForm({
    defaultValues: {
      Avatar: '',
      id: 0,
      fn: '',
      pwd: 1234,
      usn: '',
      chk: '',
      unchk: '',
      disabled: '',
      stockid: CrStocks?.ID,
      IsOPTLogin: '',
      chamcong: {
        ShiftName: '',
        ShiftID: '',
        SalaryHours: '',
        UserID: 0
      }, //[{"ShiftName":"Ca hành chính","ShiftID":"a05a7af3-fa5c-8510-66c8-851574b0e960","SalaryHours":1,"UserID":0}]
      chluongData: '', //[{"id":0,"StockID":0,"LUONG":6000000},{"id":0,"StockID":0,"PHU_CAP":300000},{"id":0,"StockID":0,"GIU_LUONG":10},{"id":0,"StockID":0,"SO_THANG_GIU_LUONG":8},{"id":0,"StockID":0,"NGAY_NGHI":4},{"id":0,"StockID":0,"TRO_CAP_NGAY":20000},{"id":0,"StockID":0,"NGAY_PHEP":2}]
      chluongLevels: '', // [{"id":0,"Level":"Thử việc"}]
      chluongGr: '',
      LUONG: '',
      PHU_CAP: '',
      GIU_LUONG: '',
      SO_THANG_GIU_LUONG: '',
      NGAY_NGHI: '',
      TRO_CAP_NGAY: '',
      NGAY_PHEP: '',
      LOAI_TINH_LUONG: 'NGAY_CONG',
      SO_NGAY: '',
      GroupIDs: null,
      PhotoJSON: [],
      UnknownKeysConfigs: [],
      Gender: 1,
      YahooID: '',
      Address: '',
      AverRate: '',
      SoCaYeuCau: '',
      Order: ''
    },
    resolver: yupResolver(schemaAddEdit)
  })

  const { control, handleSubmit, reset, setValue, watch } = methods

  useEffect(() => {
    if (initialValues) {
      setValue('id', initialValues?.ID)
      setValue('Avatar', initialValues?.Avatar)
      setValue('fn', initialValues?.FullName)
      setValue('usn', initialValues?.UserName)
      setValue('Order', initialValues?.Order)
      setValue('SoCaYeuCau', initialValues?.SoCaYeuCau)
      setValue('AverRate', initialValues?.AverRate)
      setValue('Gender', initialValues?.Gender)
      setValue('YahooID', initialValues?.YahooID)
      setValue('stockid', initialValues?.StockID)
      setValue('IsOPTLogin', initialValues?.IsOPTLogin)
      setValue('pwd', '')
      setValue(
        'GroupIDs',
        initialValues?.GroupList && initialValues?.GroupList.length > 0
          ? initialValues?.GroupList.map(x => x.GroupID)
          : null
      )
      let newPhotoJSON = initialValues?.PhotoJSON
        ? JSON.parse(initialValues?.PhotoJSON)
        : []
      setValue(
        'PhotoJSON',
        newPhotoJSON.map(x => ({ image: x }))
      )
    } else {
      reset()
    }
    setIsEditPwd(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'PhotoJSON'
  })

  const onHide = () => {
    setIsShowPwd(true)
    //
    setVisible(false)
  }

  useQuery({
    queryKey: ['getSalaryUserRoles', initialValues],
    queryFn: async () => {
      let { data } = await UsersAPI.getRolesUserId({
        UserID: initialValues?.ID
      })
      return data
    },
    onSuccess: data => {
      if (data?.salaryConfig) {
        const knownKeys = [
          'LUONG',
          'PHU_CAP',
          'GIU_LUONG',
          'SO_THANG_GIU_LUONG',
          'TRO_CAP_NGAY',
          'NGAY_NGHI',
          'NGAY_CONG',
          'NGAY_PHEP'
        ]

        const unknownKeys = []

        for (let key of data?.salaryConfig || []) {
          if (['NGAY_NGHI', 'NGAY_CONG'].includes(key.Name)) {
            setValue('LOAI_TINH_LUONG', key.Name)
            setValue('SO_NGAY', key.Value)
          } else if (knownKeys.includes(key.Name)) {
            setValue(key.Name, key.Value)
          } else {
            unknownKeys.push(key)
          }
        }
        setValue('UnknownKeysConfigs', unknownKeys)
      }
      if (data?.User) {
        setValue('chluongLevels', data?.User?.Level)
        setValue('Gender', data?.User?.Gender)
        setValue('Address', data?.User?.Address)
        setValue('YahooID', data?.User?.YahooID)
        let WorkTimeSetting = data?.User?.WorkTimeSetting
          ? JSON.parse(data?.User?.WorkTimeSetting)
          : null
        setValue('chamcong.SalaryHours', WorkTimeSetting?.SalaryHours || '')
        setValue(
          `chamcong.ShiftID`,
          WorkTimeSetting?.ShiftID
            ? {
                label: WorkTimeSetting?.ShiftName,
                value: WorkTimeSetting?.ShiftID
              }
            : ''
        )
      }
    },
    enabled: Boolean(initialValues?.ID && visible)
  })

  const addEditMutation = useMutation({
    mutationFn: async ({ data, GroupIDs }) => {
      let rs = await UsersAPI.addEditUser(data)
      let rsRoles = await UsersAPI.addEditUser2({
        updates:
          GroupIDs.updates && GroupIDs.updates.length > 0
            ? GroupIDs.updates.map(x => ({
                ...x,
                UserID: x.UserID || rs?.data?.data?.UserID
              }))
            : null
      })

      await queryClient.invalidateQueries({
        queryKey: ['ListUserRoles']
      })
      return {
        rs,
        rsRoles
      }
    }
  })

  const suggestMutation = useMutation({
    mutationFn: body => UsersAPI.suggestUsername(body)
  })

  const onSubmit = ({ values, open }) => {
    var bodyFormData = new FormData()
    bodyFormData.append('id', values?.id)
    bodyFormData.append('Avatar', values?.Avatar)
    bodyFormData.append('fn', values?.fn)
    bodyFormData.append('pwd', values?.pwd)
    bodyFormData.append('usn', values?.usn)
    bodyFormData.append('order', values?.order)
    bodyFormData.append('chk', '')
    bodyFormData.append('unchk', '')
    bodyFormData.append('SoCaYeuCau', values?.SoCaYeuCau || '')
    bodyFormData.append('AverRate', values?.AverRate || '')
    bodyFormData.append('Order', values?.Order || '')
    bodyFormData.append('stockid', values?.stockid || '')
    bodyFormData.append('IsOPTLogin', values?.IsOPTLogin ? '1' : '0')
    bodyFormData.append('disabled', values?.disabled ? '1' : '0')
    bodyFormData.append('Gender', values?.Gender)
    bodyFormData.append('YahooID', values?.YahooID || '')
    bodyFormData.append('Address', values?.Address || '')
    bodyFormData.append(
      'chamcong',
      JSON.stringify([
        {
          ShiftName: values?.chamcong?.ShiftID?.label,
          ShiftID: values?.chamcong?.ShiftID?.value || '',
          SalaryHours: values?.chamcong?.SalaryHours || 0,
          UserID: 0
        }
      ])
    )
    bodyFormData.append(
      'chluongLevels',
      JSON.stringify([
        { id: values?.id || 0, Level: values?.chluongLevels || '' }
      ])
    )

    let newchluongData = []
    if (values?.LUONG) {
      newchluongData.push({
        id: values?.id || 0,
        StockID: 0,
        LUONG: values?.LUONG
      })
    }
    if (values?.PHU_CAP) {
      newchluongData.push({
        id: values?.id || 0,
        StockID: 0,
        PHU_CAP: values?.PHU_CAP
      })
    }
    if (values?.GIU_LUONG) {
      newchluongData.push({
        id: values?.id || 0,
        StockID: 0,
        GIU_LUONG: values?.GIU_LUONG
      })
    }
    if (values?.SO_THANG_GIU_LUONG) {
      newchluongData.push({
        id: values?.id || 0,
        StockID: 0,
        SO_THANG_GIU_LUONG: values?.SO_THANG_GIU_LUONG
      })
    }
    if (values?.NGAY_NGHI) {
      newchluongData.push({
        id: values?.id || 0,
        StockID: 0,
        NGAY_NGHI: values?.NGAY_NGHI
      })
    }
    if (values?.TRO_CAP_NGAY) {
      newchluongData.push({
        id: values?.id || 0,
        StockID: 0,
        TRO_CAP_NGAY: values?.TRO_CAP_NGAY
      })
    }
    if (values?.LOAI_TINH_LUONG) {
      if (values?.LOAI_TINH_LUONG === 'NGAY_NGHI') {
        newchluongData.push({
          id: values?.id || 0,
          StockID: 0,
          NGAY_NGHI: values?.SO_NGAY || 0
        })
      } else {
        newchluongData.push({
          id: values?.id || 0,
          StockID: 0,
          NGAY_CONG: values?.SO_NGAY || 0
        })
      }
    }

    if (values.UnknownKeysConfigs && values.UnknownKeysConfigs.length > 0) {
      for (let key of values.UnknownKeysConfigs) {
        newchluongData.push({
          id: values?.id || 0,
          StockID: 0,
          [key.Name]: key.Value || 0
        })
      }
    }

    bodyFormData.append('chluongData', JSON.stringify(newchluongData))
    bodyFormData.append('chluongGr', JSON.stringify([]))

    bodyFormData.append(
      'PhotoJSON',
      JSON.stringify(
        values?.PhotoJSON ? values?.PhotoJSON.map(x => x.image) : ''
      )
    )

    addEditMutation.mutate(
      {
        data: bodyFormData,
        GroupIDs: {
          updates: [
            {
              UserID: values?.id,
              GroupIDs: values.GroupIDs
            }
          ]
        }
      },
      {
        onSuccess: ({ rs, rsRoles }) => {
          if (rs?.data?.error) {
            toast.error(rs?.data?.error)
          } else {
            toast.success(
              initialValues?.ID
                ? 'Cập nhật thành công.'
                : 'Thêm mới thành công.'
            )
            onHide()
            if (!initialValues?.ID) {
              open({ FullName: values?.fn, UserName: values?.usn })
            }
          }
        }
      }
    )
  }

  const debounce = useDebounceKey(e => {
    var bodyFormData = new FormData()
    bodyFormData.append('fullname', e)

    suggestMutation.mutate(bodyFormData, {
      onSuccess: rs => {
        setValue('usn', rs?.data?.data || '')
        setSuggestLoading(false)
      }
    })
  }, 500)

  let { stockid, Avatar, chamcong, GIU_LUONG, SO_THANG_GIU_LUONG, usn } =
    watch()

  return (
    <PickerUserInfo>
      {props => (
        <>
          {children({
            open: () => setVisible(true)
          })}
          {visible && (
            <FloatingPortal root={document.body}>
              <FormProvider {...methods}>
                <form
                  onSubmit={handleSubmit(values =>
                    onSubmit({
                      values,
                      open: props.open
                    })
                  )}
                  className="fixed top-0 left-0 z-[1003] bg-[#f5f5f5] h-full w-full flex flex-col"
                  autoComplete="off"
                  onKeyDown={e => {
                    if (e.key === 'Enter') e.preventDefault()
                  }}
                >
                  <div className="flex justify-between p-4 bg-white border-b sm:px-8 sm:py-6 border-separator">
                    <div className="flex items-center">
                      <div
                        className="flex items-center justify-center h-full pr-4 cursor-pointer"
                        onClick={onHide}
                      >
                        <ArrowSmallLeftIcon className="w-7 md:w-8" />
                      </div>
                      <div className="flex items-center text-2xl font-semibold md:text-3xl">
                        {initialValues?.ID
                          ? 'Cập nhật nhân viên'
                          : 'Thêm mới nhân viên'}
                      </div>
                    </div>
                    <div className="hidden gap-3 md:flex">
                      <Button
                        onClick={onHide}
                        type="button"
                        className="relative flex items-center h-12 px-6 font-bold transition border border-gray-300 rounded dark:border-gray-700 hover:border-gray-800 focus:outline-none focus:shadow-none"
                      >
                        Hủy
                      </Button>
                      <Button
                        loading={addEditMutation.isLoading}
                        disabled={addEditMutation.isLoading}
                        type="submit"
                        className="relative flex items-center h-12 px-6 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                      </Button>
                    </div>
                  </div>
                  <div className="px-4 py-4 overflow-auto md:py-10 grow font-number">
                    <div className="max-w-[1000px] w-full mx-auto flex flex-col xl:flex-row sm:gap-4 xl:gap-6">
                      <div className="flex flex-col flex-1 order-last gap-5 xl:order-first">
                        <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                          <div className="mb-4">
                            <div className="mb-1 text-lg font-semibold md:text-2xl">
                              Thông tin tài khoản
                            </div>
                          </div>
                          <div>
                            <div>
                              <div className="grid grid-cols-1 gap-4 mb-4 md:grid-cols-2">
                                <div>
                                  <div>Tên nhân viên *</div>
                                  <div className="mt-1">
                                    <Controller
                                      name="fn"
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <Input
                                          placeholder="Nhập họ và tên"
                                          value={field.value}
                                          errorMessageForce={
                                            fieldState?.invalid
                                          }
                                          //errorMessage={fieldState?.error?.message}
                                          {...field}
                                          onChange={e => {
                                            field.onChange(e.target.value)
                                            if (!initialValues?.ID) {
                                              setSuggestLoading(true)
                                              debounce(e.target.value, 1000)
                                            }
                                          }}
                                        />
                                      )}
                                    />
                                  </div>
                                </div>
                                <div>
                                  <div>Mật khẩu</div>
                                  <div className="mt-1">
                                    <Controller
                                      name="pwd"
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <>
                                          {initialValues?.ID && (
                                            <div className="relative">
                                              <Input
                                                {...field}
                                                disabled={!isEditPwd}
                                                placeholder="Nhập mật khẩu"
                                                value={
                                                  isEditPwd
                                                    ? field.value
                                                    : '********'
                                                }
                                                errorMessageForce={
                                                  fieldState?.invalid
                                                }
                                                errorMessage={
                                                  fieldState?.error?.message
                                                }
                                                type={
                                                  isShowPwd
                                                    ? 'text'
                                                    : 'password'
                                                }
                                              />
                                              {!isEditPwd ? (
                                                <div
                                                  className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-800 cursor-pointer"
                                                  onClick={() => {
                                                    setIsEditPwd(!isEditPwd)
                                                  }}
                                                >
                                                  <PencilIcon className="w-5" />
                                                </div>
                                              ) : (
                                                <div
                                                  className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-500 cursor-pointer"
                                                  onClick={() =>
                                                    setIsShowPwd(!isShowPwd)
                                                  }
                                                >
                                                  {isShowPwd && (
                                                    <EyeSlashIcon className="w-5" />
                                                  )}
                                                  {!isShowPwd && (
                                                    <EyeIcon className="w-5" />
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          )}
                                          {!initialValues?.ID && (
                                            <div className="relative">
                                              <Input
                                                placeholder="Nhập mật khẩu"
                                                value={field.value}
                                                errorMessageForce={
                                                  fieldState?.invalid
                                                }
                                                errorMessage={
                                                  fieldState?.error?.message
                                                }
                                                {...field}
                                                type={
                                                  isShowPwd
                                                    ? 'text'
                                                    : 'password'
                                                }
                                              />
                                              <div
                                                className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-500 cursor-pointer"
                                                onClick={() =>
                                                  setIsShowPwd(!isShowPwd)
                                                }
                                              >
                                                {isShowPwd && (
                                                  <EyeSlashIcon className="w-5" />
                                                )}
                                                {!isShowPwd && (
                                                  <EyeIcon className="w-5" />
                                                )}
                                              </div>
                                            </div>
                                          )}
                                        </>
                                      )}
                                    />
                                  </div>
                                </div>
                              </div>

                              {suggestLoading || suggestMutation.isLoading ? (
                                <div className="flex items-center gap-2 text-muted2">
                                  <div role="status">
                                    <svg
                                      aria-hidden="true"
                                      className="w-6 text-gray-300 animate-spin fill-primary"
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
                                  Đang tạo tài khoản đăng nhập...
                                </div>
                              ) : (
                                <>
                                  {usn && (
                                    <div className="italic">
                                      Tài khoản đăng nhập của bạn là :
                                      <b className="pl-1 text-primary">{usn}</b>
                                    </div>
                                  )}
                                </>
                              )}
                              {(GlobalConfig?.Admin?.chinhsachluongchitiet ||
                                GlobalConfig?.Admin
                                  ?.Nola_chinhsachluongchitiet) && (
                                <>
                                  <div className="grid grid-cols-1 gap-4 mt-4 mb-4 md:grid-cols-2">
                                    <div>
                                      <div>Mã nhân viên</div>
                                      <div className="mt-1">
                                        <Controller
                                          name="YahooID"
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <Input
                                              placeholder="Nhập mã nhân viên"
                                              value={field.value}
                                              errorMessageForce={
                                                fieldState?.invalid
                                              }
                                              //errorMessage={fieldState?.error?.message}
                                              {...field}
                                              onChange={e => {
                                                field.onChange(e.target.value)
                                              }}
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <div>Hiện bảng lương</div>
                                      <div className="mt-1">
                                        <div className="relative px-4 py-3 border border-gray-300 border-dashed rounded">
                                          <Controller
                                            name="Gender"
                                            control={control}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <Checkbox
                                                labelText="Tích để hiển thị bảng lương"
                                                labelClassName="pl-2 font-normal text-muted2"
                                                htmlFor="Gender"
                                                {...field}
                                                checked={
                                                  Number(field?.value) === 1
                                                }
                                                onChange={e => {
                                                  field.onChange(
                                                    e.target.checked ? 1 : 0
                                                  )
                                                }}
                                              />
                                            )}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="mb-4 last:mb-0">
                                    <div>Loại hợp đồng</div>
                                    <div className="mt-1">
                                      <Controller
                                        name="Address"
                                        control={control}
                                        render={({
                                          field: { ref, ...field },
                                          fieldState
                                        }) => {
                                          let Options = OptionsContract

                                          if (
                                            GlobalConfig?.Admin
                                              ?.Nola_chinhsachluongchitiet
                                          ) {
                                            Options = OptionsContract3
                                          }
                                          return (
                                            <Select
                                              isClearable
                                              value={Options.filter(
                                                x => field?.value === x?.value
                                              )}
                                              className="select-control"
                                              onChange={val => {
                                                field.onChange(val?.value || '')
                                              }}
                                              classNamePrefix="select"
                                              options={Options}
                                              placeholder="Chọn loại"
                                              noOptionsMessage={() =>
                                                'Không có dữ liệu'
                                              }
                                              menuPosition="fixed"
                                              styles={{
                                                menuPortal: base => ({
                                                  ...base,
                                                  zIndex: 9999
                                                })
                                              }}
                                              menuPortalTarget={document.body}
                                            />
                                          )
                                        }}
                                      />
                                    </div>
                                  </div>
                                </>
                              )}
                              {GlobalConfig?.Admin
                                ?.queen_chinhsachluongchitiet && (
                                <div className="mb-4 last:mb-0">
                                  <div>Loại hợp đồng</div>
                                  <div className="mt-1">
                                    <Controller
                                      name="Address"
                                      control={control}
                                      render={({
                                        field: { ref, ...field },
                                        fieldState
                                      }) => (
                                        <Select
                                          isClearable
                                          value={OptionsContract2.filter(
                                            x => field?.value === x?.value
                                          )}
                                          className="select-control"
                                          onChange={val => {
                                            field.onChange(val?.value || '')
                                          }}
                                          classNamePrefix="select"
                                          options={OptionsContract2}
                                          placeholder="Chọn loại"
                                          noOptionsMessage={() =>
                                            'Không có dữ liệu'
                                          }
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
                              )}

                              {GlobalConfig?.Admin?.OTP_USER && (
                                <div className="relative px-4 py-4 mt-5 border border-gray-300 border-dashed rounded">
                                  <Controller
                                    name="IsOPTLogin"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <Checkbox
                                        labelText="Kiểm soát đăng nhập qua OTP"
                                        htmlFor="IsOPTLogin"
                                        {...field}
                                        checked={field?.value}
                                      />
                                    )}
                                  />
                                  <Tooltip
                                    overlayClassName="text-white dark:text-dark-light !z-[1012]"
                                    placement="top"
                                    trigger={['hover']}
                                    overlay={
                                      <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                        Mỗi lần đăng nhập nhân viên sẽ có 1 mã
                                        OTP gửi về Email của quản lý, Nhân viên
                                        sẽ phải xin OTP này để đăng nhập tránh
                                        việc tự do đăng nhập tại nhiều nơi.
                                      </div>
                                    }
                                    align={{
                                      offset: [9, 0]
                                    }}
                                  >
                                    <QuestionMarkCircleIcon className="absolute w-6 cursor-pointer text-warning right-4 top-2/4 -translate-y-2/4" />
                                  </Tooltip>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="pt-5 mt-5 border-t border-t-separator">
                            <div>
                              <div className="mb-4 last:mb-0">
                                <div>Nhân viên thuộc cơ sở</div>
                                <div className="mt-1">
                                  <Controller
                                    name={`stockid`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectStocks
                                        allOption={
                                          usrmng?.IsStocks
                                            ? [
                                                {
                                                  label: 'Hệ thống',
                                                  value: '0'
                                                }
                                              ]
                                            : []
                                        }
                                        StockRoles={usrmng.StockRoles}
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(
                                            val?.value !== '' ? val?.value : ''
                                          )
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
                                <div>
                                  Vai trò nhân viên (Chọn 1 hoặc nhiều) *
                                </div>
                                <div className="mt-1">
                                  <Controller
                                    name={`GroupIDs`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectGroupRoles
                                        isMulti
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(
                                            val ? val.map(x => x.value) : null
                                          )
                                        }}
                                        className={clsx(
                                          'select-control',
                                          fieldState?.invalid &&
                                            'select-control-error'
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
                                        errorMessage={
                                          fieldState?.error?.message
                                        }
                                        StockRoles={usrmng.StockRolesAll}
                                        Params={{
                                          StockID: stockid
                                        }}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                        {csluong_bangluong?.hasRight && (
                          <Disclosure
                            initialState={
                              initialValues?.ID
                                ? Boolean(GIU_LUONG || SO_THANG_GIU_LUONG)
                                : false
                            }
                            className="mt-5"
                          >
                            {({ isOpen, toggle }) => (
                              <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-primarylight text-primary">
                                      <BanknotesIcon className="w-[22px]" />
                                    </div>
                                    <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                      Cài đặt chính sách lương
                                    </div>
                                  </div>
                                  <div
                                    className={clsx(
                                      'relative flex items-center justify-center w-10 h-10 border border-[#e5e5e5] rounded-full cursor-pointer hover:bg-gray-100 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                                      isOpen && 'bg-gray-50'
                                    )}
                                    onClick={toggle}
                                  >
                                    <ChevronDownIcon
                                      className={clsx(
                                        'absolute w-5 top-2.5 transform transition-transform duration-200',
                                        isOpen ? 'rotate-180' : ''
                                      )}
                                    />
                                  </div>
                                </div>

                                <div className="mt-4">
                                  <SelectUserLevels
                                    isClearable={true}
                                    className="select-control"
                                    menuPosition="fixed"
                                    styles={{
                                      menuPortal: base => ({
                                        ...base,
                                        zIndex: 9999
                                      })
                                    }}
                                    menuPortalTarget={document.body}
                                    // onSuccess={rs => {
                                    //   if (!initialValues?.ID && rs.length > 0) {
                                    //     setValue('chluongLevels', rs[0].value)
                                    //   }
                                    // }}
                                    label="Cấp bậc"
                                    name="chluongLevels"
                                    wrapClassName="mb-4"
                                  />
                                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div>
                                      <div>Lương cơ bản</div>
                                      <div className="mt-1">
                                        <Controller
                                          name={`LUONG`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <InputNumber
                                              thousandSeparator={true}
                                              value={field.value}
                                              placeholder="Nhập số tiền"
                                              onValueChange={val =>
                                                field.onChange(
                                                  val.floatValue || ''
                                                )
                                              }
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <div className="flex items-end">
                                        <span>Phụ cấp ngày (Ăn trưa)</span>
                                        <Tooltip
                                          overlayClassName="text-white dark:text-dark-light !z-[1012]"
                                          placement="top"
                                          trigger={['hover']}
                                          overlay={
                                            <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                              Tính theo số ngày chấm công
                                            </div>
                                          }
                                          align={{
                                            offset: [9, 0]
                                          }}
                                        >
                                          <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                        </Tooltip>
                                      </div>
                                      <div className="mt-1">
                                        <Controller
                                          name={`TRO_CAP_NGAY`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <InputNumber
                                              thousandSeparator={true}
                                              value={field.value}
                                              placeholder="Nhập số tiền"
                                              onValueChange={val =>
                                                field.onChange(
                                                  val.floatValue || ''
                                                )
                                              }
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
                                    <div className="col-span-2">
                                      <div className="flex justify-between">
                                        <Controller
                                          name={`LOAI_TINH_LUONG`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <>
                                              <span>
                                                {field.value === 'NGAY_CONG'
                                                  ? 'Ngày công cố định'
                                                  : 'Ngày nghỉ cố định'}
                                                <span className="pl-1">
                                                  / tháng
                                                </span>
                                              </span>
                                              <div
                                                className="cursor-pointer"
                                                onClick={() => {
                                                  field.onChange(
                                                    field.value === 'NGAY_CONG'
                                                      ? 'NGAY_NGHI'
                                                      : 'NGAY_CONG'
                                                  )
                                                  setValue('SO_NGAY', '')
                                                }}
                                              >
                                                <ArrowPathIcon className="w-5" />
                                              </div>
                                            </>
                                          )}
                                        />
                                      </div>
                                      <div className="mt-1">
                                        <Controller
                                          name={`SO_NGAY`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <Tooltip
                                              overlayClassName="text-white dark:text-dark-light !z-[1012]"
                                              placement="right"
                                              trigger={[]}
                                              visible={isSoNgayTooltipVisible}
                                              overlay={
                                                <div className="font-number bg-white dark:bg-dark-light rounded-xl shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px]">
                                                  <div className="w-full">
                                                    <div className="px-3 py-3.5 text-sm font-semibold text-center text-black uppercase border-b border-gray-200">
                                                      Hướng dẫn cách nhập
                                                    </div>
                                                    <div className="p-3 space-y-2.5">
                                                      {/* KHỐI 1: CHẾ ĐỘ NGÀY CÔNG CỐ ĐỊNH */}
                                                      <div className="relative bg-[#fcfdff] border border-[#dbeafe] border-l-0 rounded-lg pr-3.5 pl-4 py-2.5">
                                                        <div className="absolute top-0 left-[1px] w-[3px] h-full rounded-l-xl bg-primary" />
                                                        <div className="flex items-center space-x-1.5 mb-1">
                                                          <span className="flex items-center justify-center w-4 h-4 rounded-full bg-primary text-white text-[12px] font-bold shrink-0">
                                                            1
                                                          </span>
                                                          <h2 className="text-sm font-semibold text-primary">
                                                            Ngày công / tháng cố
                                                            định
                                                          </h2>
                                                        </div>
                                                        <div className="leading-relaxed text-slate-700">
                                                          <p className="text-[13px]">
                                                            Dù tháng có{' '}
                                                            <span className="font-semibold text-primary">
                                                              28 ngày
                                                            </span>{' '}
                                                            hay{' '}
                                                            <span className="font-semibold text-primary">
                                                              31 ngày
                                                            </span>
                                                            , nhân sự vẫn phải
                                                            đi làm đủ{' '}
                                                            <span className="px-1 py-px font-semibold rounded text-primary bg-primarylight">
                                                              27 công
                                                            </span>
                                                            .
                                                          </p>
                                                        </div>
                                                      </div>
                                                      {/* KHỐI 2: CHẾ ĐỘ NGÀY NGHỈ / THÁNG CỐ ĐỊNH */}
                                                      <div className="relative bg-[#fdfffe] border border-[#d1fae5] border-l-0 rounded-lg pr-2.5 pl-3 py-1.5">
                                                        <div className="absolute top-0 left-[1px] w-[3px] h-full rounded-l-xl bg-[#30b981]" />
                                                        <div className="flex items-center space-x-1.5 mb-1">
                                                          <span className="flex items-center justify-center w-4 h-4 rounded-full bg-[#30b981] text-white text-[12px] font-bold shrink-0">
                                                            2
                                                          </span>
                                                          <h2 className="font-semibold text-[#30b981] text-sm">
                                                            Ngày nghỉ / tháng cố
                                                            định
                                                          </h2>
                                                        </div>
                                                        <div className="space-y-1 leading-relaxed text-slate-700">
                                                          <p className="text-[13px]">
                                                            Số ngày nghỉ cố
                                                            định:{' '}
                                                            <span className="font-semibold text-[#30b981]">
                                                              3 ngày / tháng
                                                            </span>
                                                          </p>
                                                          <ul className="space-y-0.5 pl-3 list-disc text-slate-600 text-[13px]">
                                                            <li>
                                                              Tháng{' '}
                                                              <span className="font-medium text-slate-800">
                                                                31 ngày
                                                              </span>
                                                              : Đi làm{' '}
                                                              <span className="font-semibold text-[#30b981]">
                                                                28 ngày
                                                              </span>
                                                              .
                                                            </li>
                                                            <li>
                                                              Tháng{' '}
                                                              <span className="font-medium text-slate-800">
                                                                28 ngày
                                                              </span>
                                                              : Đi làm{' '}
                                                              <span className="font-semibold text-[#30b981]">
                                                                25 ngày
                                                              </span>
                                                              .
                                                            </li>
                                                          </ul>
                                                        </div>
                                                      </div>
                                                      {/* KHỐI ĐỒ HỌA HOẠT HỌA: MÔ PHỎNG ICON CHUYỂN ĐỔI (Vừa khít với độ rộng của thẻ) */}
                                                      <div className="p-2 border rounded-lg bg-[#f8fafc] border-[#ebeff4]">
                                                        {/* Mô phỏng thực tế widget nhập liệu - Chiều rộng tự động co giãn theo thẻ ngoài */}
                                                        <div className="relative w-full p-2 bg-white border rounded-lg shadow-sm border-[#ebeff4]">
                                                          {/* Phần Tiêu đề + Icon xoay chiều */}
                                                          <div className="flex items-center justify-between mb-1.5 relative z-10">
                                                            <div className="relative h-5 overflow-hidden w-[80%]">
                                                              {/* Label Chế độ 1 */}
                                                              <span className="absolute top-0 left-0 text-sm transition-all duration-300 anim-mode-1 text-slate-800 whitespace-nowrap">
                                                                Ngày công cố
                                                                định / tháng
                                                              </span>
                                                              {/* Label Chế độ 2 */}
                                                              <span className="absolute top-0 left-0 text-sm transition-all duration-300 anim-mode-2 text-slate-800 whitespace-nowrap">
                                                                Ngày nghỉ cố
                                                                định / tháng
                                                              </span>
                                                            </div>
                                                            {/* Nút Xoay Chiều hoạt họa */}
                                                            <div className="relative">
                                                              <ArrowPathIcon className="anim-swap-icon w-3.5 h-3.5 text-slate-600 cursor-pointer" />
                                                              {/* Vòng sóng lan tỏa (Ripple) */}
                                                              <span className="absolute z-10 w-5 h-5 -translate-x-1/2 -translate-y-1/2 border border-indigo-500 rounded-full pointer-events-none anim-ripple top-1/2 left-1/2 bg-indigo-500/10" />
                                                              {/* Ngón tay trỏ hoạt họa */}
                                                              <div className="absolute z-20 flex flex-col items-center pointer-events-none -right-1 anim-pointer -bottom-1">
                                                                <CursorArrowRaysIcon className="w-6 text-primary filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)]" />
                                                              </div>
                                                            </div>
                                                          </div>
                                                          {/* Phần Input hiển thị số thay đổi hoạt họa */}
                                                          <div className="relative border border-[#ebeff4] rounded px-2 py-2.5 bg-[#f8fafc] text-slate-800 font-semibold text-sm h-9 flex items-center overflow-hidden">
                                                            <span className="absolute transition-all duration-300 anim-mode-1">
                                                              28
                                                            </span>
                                                            <span className="absolute transition-all duration-300 anim-mode-2">
                                                              3
                                                            </span>
                                                          </div>
                                                        </div>
                                                      </div>
                                                    </div>
                                                  </div>
                                                </div>
                                              }
                                              align={{
                                                offset: [9, 0]
                                              }}
                                            >
                                              <InputNumber
                                                thousandSeparator={true}
                                                value={field.value}
                                                placeholder="Nhập số ngày"
                                                onFocus={() =>
                                                  setIsSoNgayTooltipVisible(
                                                    true
                                                  )
                                                }
                                                onBlur={() =>
                                                  setIsSoNgayTooltipVisible(
                                                    false
                                                  )
                                                }
                                                onValueChange={val =>
                                                  field.onChange(
                                                    val.floatValue || ''
                                                  )
                                                }
                                              />
                                            </Tooltip>
                                          )}
                                        />
                                      </div>
                                    </div>
                                  </div>
                                  {isOpen && (
                                    <>
                                      <div className="mt-4">
                                        <div className="flex items-end">
                                          <span>Phụ cấp tháng</span>
                                          <Tooltip
                                            overlayClassName="text-white dark:text-dark-light !z-[1012]"
                                            placement="top"
                                            trigger={['hover']}
                                            overlay={
                                              <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                Không phụ thuộc vào ngày chấm
                                                công
                                              </div>
                                            }
                                            align={{
                                              offset: [9, 0]
                                            }}
                                          >
                                            <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                          </Tooltip>
                                        </div>
                                        <div className="mt-1">
                                          <Controller
                                            name={`PHU_CAP`}
                                            control={control}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <InputNumber
                                                thousandSeparator={true}
                                                value={field.value}
                                                placeholder="Nhập số tiền"
                                                onValueChange={val =>
                                                  field.onChange(
                                                    val.floatValue || ''
                                                  )
                                                }
                                              />
                                            )}
                                          />
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-1 gap-4 mt-4 md:grid-cols-2 ">
                                        <div>
                                          <div className="flex items-end mb-1">
                                            <span>Giữ lương hàng tháng</span>
                                            <Tooltip
                                              overlayClassName="text-white dark:text-dark-light !z-[1012]"
                                              placement="top"
                                              trigger={['hover']}
                                              overlay={
                                                <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                                  Trường hợp nhân viên bị cam
                                                  kết làm 12 tháng thì bạn có
                                                  thể cài đặt giữ lương theo số
                                                  tiền cố định hàng tháng hoặc
                                                  theo % lương thu nhập trong 1
                                                  khoảng thời gian 6 tháng, 1
                                                  năm. Lương sẽ được giữ lại và
                                                  thanh toán cho nhân viên khi
                                                  đủ thời gian
                                                </div>
                                              }
                                              align={{
                                                offset: [9, 0]
                                              }}
                                            >
                                              <QuestionMarkCircleIcon className="w-[22px] ml-1.5 text-warning cursor-pointer" />
                                            </Tooltip>
                                          </div>
                                          <Controller
                                            name={`GIU_LUONG`}
                                            control={control}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <div className="relative">
                                                <InputNumber
                                                  thousandSeparator={true}
                                                  value={field.value}
                                                  placeholder="Nhập số tiền giữ lương"
                                                  onValueChange={val =>
                                                    field.onChange(
                                                      val.floatValue || ''
                                                    )
                                                  }
                                                />
                                                {field.value !== '' && (
                                                  <div className="absolute top-0 right-0 flex items-center justify-center w-10 h-12 pointer-events-none font-number">
                                                    {field.value > 100
                                                      ? 'đ'
                                                      : '%'}
                                                  </div>
                                                )}
                                              </div>
                                            )}
                                          />
                                        </div>
                                        <div>
                                          <div className="mb-1">
                                            Số tháng giữ lương
                                          </div>
                                          <Controller
                                            name={`SO_THANG_GIU_LUONG`}
                                            control={control}
                                            render={({
                                              field: { ref, ...field },
                                              fieldState
                                            }) => (
                                              <InputNumber
                                                thousandSeparator={true}
                                                value={field.value}
                                                placeholder="Nhập số tháng"
                                                onValueChange={val =>
                                                  field.onChange(
                                                    val.floatValue || ''
                                                  )
                                                }
                                              />
                                            )}
                                          />
                                        </div>
                                      </div>
                                    </>
                                  )}
                                </div>
                              </div>
                            )}
                          </Disclosure>
                        )}

                        {cong_ca?.hasRight && (
                          <Disclosure
                            initialState={
                              initialValues?.ID
                                ? Boolean(
                                    chamcong.SalaryHours || chamcong.ShiftID
                                  )
                                : true
                            }
                            className="mt-5"
                          >
                            {({ isOpen, toggle }) => (
                              <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 text-green-600 rounded-lg bg-green-50">
                                      <FingerPrintIcon className="w-[22px]" />
                                    </div>
                                    <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                      Cài đặt chấm công
                                    </div>
                                  </div>
                                  <div
                                    className={clsx(
                                      'relative flex items-center justify-center w-10 h-10 border border-[#e5e5e5] rounded-full cursor-pointer hover:bg-gray-100 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]',
                                      isOpen && 'bg-gray-50'
                                    )}
                                    onClick={toggle}
                                  >
                                    <ChevronDownIcon
                                      className={clsx(
                                        'absolute w-5 top-2.5 transform transition-transform duration-200',
                                        isOpen ? 'rotate-180' : ''
                                      )}
                                    />
                                  </div>
                                </div>
                                {isOpen && (
                                  <div className="grid grid-cols-1 gap-4 mt-4 md:grid-cols-2">
                                    <div>
                                      <div>Ca làm việc</div>
                                      <div className="mt-1">
                                        <Controller
                                          name={`chamcong.ShiftID`}
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <>
                                              <SelectUserShifts
                                                isClearable={true}
                                                value={field.value}
                                                onChange={val =>
                                                  field.onChange(val)
                                                }
                                                className="select-control"
                                                menuPosition="fixed"
                                                styles={{
                                                  menuPortal: base => ({
                                                    ...base,
                                                    zIndex: 9999
                                                  })
                                                }}
                                                menuPortalTarget={document.body}
                                                placeholder="Tự chọn ca khi chấm công"
                                              />
                                            </>
                                          )}
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <div>
                                        Lương theo giờ (Tính tăng ca, phạt)
                                      </div>
                                      <div className="mt-1">
                                        <Controller
                                          name="chamcong.SalaryHours"
                                          control={control}
                                          render={({
                                            field: { ref, ...field },
                                            fieldState
                                          }) => (
                                            <InputNumber
                                              thousandSeparator={true}
                                              value={field.value}
                                              placeholder="Nhập số tiền"
                                              onValueChange={val =>
                                                field.onChange(
                                                  val.floatValue || ''
                                                )
                                              }
                                            />
                                          )}
                                        />
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </Disclosure>
                        )}

                        {isAdvance && (
                          <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                            <div className="flex items-center gap-2">
                              <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-[#f5f4f4] text-[#222]">
                                <Cog6ToothIcon className="w-[22px]" />
                              </div>
                              <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                                Cài đặt nâng cao
                              </div>
                            </div>
                            <div className="flex flex-col gap-4 mt-6">
                              <div>
                                <div>Giá trị đánh giá</div>
                                <div className="mt-1">
                                  <Controller
                                    name="AverRate"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <div className="relative">
                                        <InputNumber
                                          thousandSeparator={false}
                                          value={field.value}
                                          placeholder="Nhập giá trị"
                                          onValueChange={val => {
                                            field.onChange(val.value)
                                          }}
                                          allowNegative={false}
                                        />
                                        <div className="absolute top-0 right-0 flex items-center h-full gap-1 px-4 cursor-pointer">
                                          {[1, 2, 3, 4, 5].map((item, i) => (
                                            <svg
                                              onClick={() =>
                                                field.onChange(item)
                                              }
                                              key={i}
                                              className={clsx(
                                                'w-5',
                                                Number(field.value) < item
                                                  ? 'text-gray-300'
                                                  : 'text-warning'
                                              )}
                                              aria-hidden="true"
                                              xmlns="http://www.w3.org/2000/svg"
                                              fill="currentColor"
                                              viewBox="0 0 22 20"
                                            >
                                              <path d="M20.924 7.625a1.523 1.523 0 0 0-1.238-1.044l-5.051-.734-2.259-4.577a1.534 1.534 0 0 0-2.752 0L7.365 5.847l-5.051.734A1.535 1.535 0 0 0 1.463 9.2l3.656 3.563-.863 5.031a1.532 1.532 0 0 0 2.226 1.616L11 17.033l4.518 2.375a1.534 1.534 0 0 0 2.226-1.617l-.863-5.03L20.537 9.2a1.523 1.523 0 0 0 .387-1.575Z" />
                                            </svg>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  />
                                </div>
                              </div>
                              <div>
                                <div>Số ca yêu cầu trong tháng</div>
                                <div className="mt-1">
                                  <Controller
                                    name="SoCaYeuCau"
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={false}
                                        value={field.value}
                                        placeholder="Nhập số ca"
                                        onValueChange={val =>
                                          field.onChange(val.value)
                                        }
                                        allowNegative={false}
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                              <div>
                                <div>Số thứ tự</div>
                                <div className="mt-1">
                                  <Controller
                                    name={`Order`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <InputNumber
                                        thousandSeparator={false}
                                        value={field.value}
                                        placeholder="Nhập số thứ tự"
                                        onValueChange={val =>
                                          field.onChange(
                                            typeof val.floatValue !==
                                              'undefined'
                                              ? val.floatValue
                                              : ''
                                          )
                                        }
                                      />
                                    )}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        <div
                          className="flex items-center font-medium cursor-pointer text-primary font-number"
                          onClick={() => setIsAdvance(prev => !prev)}
                        >
                          {isAdvance
                            ? 'Thu gọn cài đặt nâng cao'
                            : 'Cài đặt nâng cao'}
                          <div className="pt-1">
                            <ChevronDownIcon
                              className={clsx(
                                'w-5 ml-1',
                                isAdvance && 'rotate-180'
                              )}
                            />
                          </div>
                        </div>
                      </div>
                      <StickyBox
                        className="!relative xl:!sticky"
                        style={{ zIndex: 1000 }}
                      >
                        <div className="xl:w-[280px] lg:w-[300px] w-full xl:sticky z-10 top-0 xl:order-last order-first">
                          <div className="bg-white shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] border border-[#e5e5e5] rounded-xl xl:border">
                            <div className="mb-1 border-[#e5e5e5] xl:py-4 xl:px-5 xl:border-b xl:mb-0">
                              <div className="mb-px font-semibold xl:text-xl">
                                Ảnh nhân viên
                              </div>
                            </div>
                            <div className="xl:px-5 xl:py-4">
                              <Controller
                                name="Avatar"
                                control={control}
                                render={({ field }) => (
                                  <UploadFile
                                    className="aspect-square"
                                    width="w-auto"
                                    height="h-auto"
                                    value={field.value}
                                    onChange={val => {
                                      field.onChange(val)
                                    }}
                                    buttonText="Upload ảnh"
                                  />
                                )}
                              />
                              {(Avatar ||
                                (!Avatar && fields && fields.length > 0)) && (
                                <div className="grid grid-cols-3 gap-3 mt-3">
                                  {fields && fields.length > 0 && (
                                    <>
                                      {fields.map((image, i) => (
                                        <div
                                          className="relative"
                                          key={image.id}
                                        >
                                          <a
                                            href={toAbsolutePath(image.image)}
                                            target="_blank"
                                            rel="noopener"
                                          >
                                            <img
                                              className="object-cover object-top rounded aspect-square"
                                              src={toAbsolutePath(image.image)}
                                              alt={image.image}
                                            />
                                          </a>
                                          <div
                                            className="absolute z-10 flex items-center justify-center w-6 h-6 text-gray-700 transition bg-white rounded-full shadow-lg cursor-pointer dark:text-darkgray-800 dark:bg-graydark-200 -top-2 -right-2 hover:text-primary"
                                            onClick={() => remove(i)}
                                          >
                                            <XMarkIcon className="w-4" />
                                          </div>
                                        </div>
                                      ))}
                                    </>
                                  )}

                                  <UploadFile
                                    className="aspect-square"
                                    width="w-auto"
                                    height="h-auto"
                                    onChange={val => {
                                      append({ image: val })
                                    }}
                                    size="xs"
                                    buttonText="Thêm ảnh"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </StickyBox>
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 p-4 border-t border-t-separator md:hidden">
                    <Button
                      onClick={onHide}
                      type="button"
                      className="relative flex items-center h-12 px-6 font-bold transition border border-gray-300 rounded dark:border-gray-700 hover:border-gray-800 focus:outline-none focus:shadow-none"
                    >
                      Hủy
                    </Button>
                    <Button
                      loading={addEditMutation.isLoading}
                      disabled={addEditMutation.isLoading}
                      type="submit"
                      className="relative flex items-center h-12 px-6 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                    </Button>
                  </div>
                </form>
              </FormProvider>
            </FloatingPortal>
          )}
        </>
      )}
    </PickerUserInfo>
  )
}

export default PickerUserAddEdit
