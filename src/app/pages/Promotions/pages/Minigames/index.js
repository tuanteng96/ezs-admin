import {
  ArrowPathIcon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  EllipsisHorizontalCircleIcon,
  GiftIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'
import { yupResolver } from '@hookform/resolvers/yup'
import { useMutation, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import moment from 'moment'
import React from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import PostsAPI from 'src/_ezs/api/posts.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { Button } from 'src/_ezs/partials/button'
import Disclosure from 'src/_ezs/partials/Disclosure'
import { Input, InputNumber, InputTextarea } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import * as yup from 'yup'

const schemaUpdate = yup.object({
  Titles: yup.object({
    Title: yup.string().required('Vui lòng nhập Title'),
    Title1: yup.string().required('Vui lòng nhập Title1'),
    Title2: yup.string().required('Vui lòng nhập Title2')
  }),
  options: yup.object({
    color: yup.string().required('color là bắt buộc'),
    ExpiredDate: yup
      .mixed()
      .test(
        'is-not-empty',
        'ExpiredDate không được để trống',
        value => value !== '' && value !== null && value !== undefined
      )
      .required('ExpiredDate là bắt buộc'),
    data: yup
      .array()
      .of(
        yup.object({
          option: yup.string().required('Option không được để trống'),
          percentage: yup
            .number()
            .typeError('Percentage phải là số')
            .min(0, 'Percentage không nhỏ hơn 0')
            .max(100, 'Percentage không lớn hơn 100')
            .required('Vui lòng nhập Percentage')
        })
      )
      .min(1, 'Phải có ít nhất 1 option')
  })
})

let options = {
  unlimitedTurns: true,
  copyrightWinner:
    'Quý khách liên hệ hotline {Phone} và qua địa chỉ {Address}!.',
  color: '#d51e1e',
  data: Array(10)
    .fill()
    .map(_ => ({
      option: '',
      percentage: ''
    })),
  ExpiredDate: '30',
  ExpiredDateType: 'NGAY_NHAN'
}

let initialValues = {
  options: options,
  ID: 0,
  Title: '',
  Desc: '',
  Content: '',
  Channels: '', //11609
  CreateDate: new Date(),
  IsPublic: true,
  Status: '1',
  Titles: {
    Title: 'Vòng quay may mắn',
    Title1: 'Quay là trúng - nghìn quà tặng',
    Title2: ''
  }
}

let NAME_CATE_MINIGAME = 'Minigame'
let PARENT_CATE_MINIGAME = 836

function Minigames(props) {
  const { CrStocks } = useAuth()
  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm({
    defaultValues: {
      ...initialValues
    },
    resolver: yupResolver(schemaUpdate)
  })

  const { fields } = useFieldArray({
    control,
    name: 'options.data'
  })

  const MiniGameConfigs = useQuery({
    queryKey: ['MinigameConfigs', CrStocks],
    queryFn: async () => {
      const cates = await PostsAPI.categories({
        pi: 1,
        ps: 50,
        filter: {
          ApplicationKey: 'article',
          ParentID: PARENT_CATE_MINIGAME,
          Title: NAME_CATE_MINIGAME
        }
      })

      let CateID = null
      if (cates?.data?.list && cates?.data?.list.length > 0) {
        CateID =
          cates?.data?.list.find(x => x.Title === NAME_CATE_MINIGAME)?.ID ||
          null
      }
      if (CateID) {
        const { data } = await PostsAPI.list({
          pi: 1,
          ps: 10,
          filter: {
            key: '',
            cateid: CateID
          }
        })

        return data?.list && data?.list.length > 0 ? data?.list[0] : null
      }
      return null
    },
    onSuccess: data => {
      if (data?.ID) {
        let Content = data?.Content.replace(/<[^>]*>/g, '')

        reset({
          ...initialValues,
          options: Content ? JSON.parse(Content) : options,

          Titles: {
            Title: data?.Title?.split(';')?.[0] || '',
            Title1: data?.Title?.split(';')?.[1] || '',
            Title2: data?.Title?.split(';')?.[2] || ''
          },
          ID: data?.ID,
          Status: data?.Status || '1',
          IsPublic: data?.IsPublic ? true : false,
          CreateDate: data?.CreateDate,
          Channels: data?.Channels
        })
      } else {
        reset({ ...initialValues })
      }
    }
  })

  const updateMutation = useMutation({
    mutationFn: async ({ body, Channels }) => {
      let newBody = { ...body }

      if (!Channels) {
        let rs = await PostsAPI.categoriesAddEdit({
          arr: [
            {
              ID: 0,
              Title: NAME_CATE_MINIGAME,
              Desc: '',
              IsPublic: 1,
              Order: 0,
              ApplicationKey: 'article',
              ParentID: PARENT_CATE_MINIGAME
            }
          ]
        })
        if (rs?.data?.lst && rs?.data?.lst.length > 0) {
          newBody.arr = newBody.arr.map(item => ({
            ...item,
            Channels: rs?.data?.lst[0]?.ID
          }))
        }
      }

      let data = await PostsAPI.edit(newBody)
      await MiniGameConfigs.refetch()
      return data
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      Title: `${values?.Titles?.Title};${values?.Titles?.Title1};${values?.Titles?.Title2}`,
      Content: JSON.stringify(values.options),
      CreateDate: values?.CreateDate
        ? moment(values?.CreateDate).format('HH:mm YYYY-MM-DD')
        : moment().format('HH:mm YYYY-MM-DD'),
      IsPublic: values?.IsPublic ? '1' : '0'
    }

    if (values.Status === '0') {
      newValues.Desc = `/hop-qua-may-man/22/${
        values?.options?.ExpiredDateType === 'NGAY_HET_HAN'
          ? moment(values?.options?.ExpiredDate).format('DD-MM-YYYY')
          : values?.options?.ExpiredDate
      }`
    } else {
      newValues.Desc = `/vong-quay/22/${
        values?.options?.ExpiredDateType === 'NGAY_HET_HAN'
          ? moment(values?.options?.ExpiredDate).format('DD-MM-YYYY')
          : values?.options?.ExpiredDate
      }`
    }

    delete newValues.Titles
    delete newValues.options

    updateMutation.mutate(
      {
        Channels: values.Channels,
        body: {
          arr: [newValues]
        }
      },
      {
        onSuccess: data => {
          toast.success(
            !values?.ID ? 'Thêm mới thành công.' : 'Cập nhật thành công.'
          )
        }
      }
    )
  }

  let { options } = watch()

  const anyItemError = !!errors?.options?.data?.some(Boolean)

  return (
    <div className="relative h-full">
      <form className="flex flex-col h-full" onSubmit={handleSubmit(onSubmit)}>
        <div className="w-full max-w-5xl px-8 py-8 mx-auto">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-3xl font-bold dark:text-white">
                Cài đặt Mini Game
              </div>
              <div className="mt-1.5">
                Quản lý cấu hình và giải thưởng cho mini game của bạn.
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                loading={updateMutation.isLoading}
                disabled={updateMutation.isLoading}
                type="submit"
                className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
              >
                Lưu thay đổi
              </Button>
            </div>
          </div>
        </div>
        <div className="overflow-auto grow font-number">
          <div className="flex flex-col max-w-5xl gap-5 px-8 pb-8 mx-auto">
            <div className="bg-white rounded-xl shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] border border-[#e5e5e5]">
              <div className="flex justify-between p-5">
                <div className="font-bold uppercase">Bật Mini Game</div>
                <Controller
                  name="IsPublic"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        {...field}
                        checked={field.value}
                      />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary" />
                    </label>
                  )}
                />
              </div>
              <div className="px-5 pb-5">
                <div className="mb-3.5 last:mb-0">
                  <div className="mb-px font-light">Tên chương trình</div>
                  <Controller
                    rules={{
                      required: true
                    }}
                    name={`Titles.Title2`}
                    control={control}
                    render={({
                      field: { ref, value, ...field },
                      fieldState
                    }) => (
                      <Input
                        {...field}
                        value={value}
                        placeholder="Nhập tên chương trình"
                        autoComplete="off"
                        type="text"
                        errorMessageForce={fieldState?.invalid}
                        errorMessage={fieldState?.error?.message}
                      />
                    )}
                  />
                </div>
                <div className="mb-3.5 last:mb-0">
                  {/* <div className="mb-px font-light">Loại</div> */}
                  <Controller
                    name="Status"
                    control={control}
                    render={({ field, fieldState }) => (
                      <div className="grid grid-cols-2 gap-4">
                        <div
                          className="relative flex items-center w-full gap-3 cursor-pointer"
                          onClick={() => {
                            field.onChange('1')
                            setValue('Titles.Title', 'Vòng quay may mắn')
                            setValue(
                              'Titles.Title1',
                              'Quay là trúng - nghìn quà tặng'
                            )
                          }}
                        >
                          <div
                            className={clsx(
                              'flex items-center justify-center w-5 h-5 rounded',
                              field.value === '1' ? 'bg-primary' : 'bg-gray-200'
                            )}
                          >
                            <CheckIcon
                              className={clsx(
                                'w-4 text-white',
                                field.value === '1'
                                  ? 'opacity-100'
                                  : 'opacity-0'
                              )}
                            />
                          </div>
                          <div className={clsx('flex-1 font-medium')}>
                            Vòng quay may mắn
                          </div>
                        </div>

                        <div
                          className="relative flex items-center w-full gap-3 cursor-pointer"
                          onClick={() => {
                            field.onChange('0')
                            setValue(
                              'Titles.Title',
                              'Mở hộp quà – Nhận bất ngờ'
                            )
                            setValue(
                              'Titles.Title1',
                              'Một lần mở – ngàn niềm vui'
                            )
                          }}
                        >
                          <div
                            className={clsx(
                              'flex items-center justify-center w-5 h-5 rounded',
                              field.value === '0' ? 'bg-primary' : 'bg-gray-200'
                            )}
                          >
                            <CheckIcon
                              className={clsx(
                                'w-4 text-white',
                                field.value === '0'
                                  ? 'opacity-100'
                                  : 'opacity-0'
                              )}
                            />
                          </div>
                          <div className={clsx('flex-1 font-medium')}>
                            Hộp quà bí ẩn
                          </div>
                        </div>
                      </div>
                    )}
                  />
                </div>
              </div>
            </div>
            <Disclosure initialState={true}>
              {({ isOpen, toggle }) => (
                <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-primarylight text-primary">
                        <GiftIcon className="w-[22px]" />
                      </div>

                      <div
                        className={clsx(
                          'shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]',
                          !isOpen && anyItemError && 'text-danger'
                        )}
                      >
                        Cài đặt giải thưởng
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
                    <div className="mt-5">
                      <div className="mb-px font-light">
                        Tên giải thưởng / Tỉ lệ trúng
                      </div>
                      {fields &&
                        fields.map((item, index) => (
                          <div
                            className="relative mb-3 rounded last:mb-0"
                            key={item.id}
                          >
                            <div>
                              <div className="flex gap-2">
                                <div className="flex-1">
                                  <Controller
                                    rules={{
                                      required: true
                                    }}
                                    name={`options.data[${index}].option`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => {
                                      return (
                                        <Input
                                          {...field}
                                          placeholder="Nhập tên giải thưởng"
                                          autoComplete="off"
                                          type="text"
                                          errorMessageForce={
                                            fieldState?.invalid
                                          }
                                          errorMessage={
                                            fieldState?.invalid &&
                                            'Vui lòng nhập tên giải thưởng'
                                          }
                                          value={field.value}
                                        />
                                      )
                                    }}
                                  />
                                </div>
                                <div className="w-[90px]">
                                  <Controller
                                    rules={{
                                      required: true
                                    }}
                                    name={`options.data[${index}].percentage`}
                                    control={control}
                                    render={({ field, fieldState }) => (
                                      <div className="relative">
                                        <InputNumber
                                          className={clsx(
                                            'w-full input-number-format border shadow-[0_4px_6px_0_rgba(16,25,40,.06)] rounded py-3 px-4 focus:border-primary',
                                            fieldState?.invalid
                                              ? 'border-danger'
                                              : 'border-[#d5d7da]'
                                          )}
                                          type="text"
                                          autoComplete="off"
                                          thousandSeparator={false}
                                          placeholder="Nhập"
                                          value={field.value}
                                          onValueChange={val => {
                                            field.onChange(
                                              typeof val?.floatValue ===
                                                'undefined'
                                                ? val?.value
                                                : val?.floatValue
                                            )
                                          }}
                                          isAllowed={values => {
                                            const { floatValue } = values
                                            return (
                                              floatValue === undefined ||
                                              floatValue <= 100
                                            )
                                          }}
                                        />
                                        <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-500 pointer-events-none">
                                          %
                                        </div>
                                      </div>
                                    )}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </Disclosure>

            <Disclosure initialState={false}>
              {({ isOpen, toggle }) => (
                <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg text-green-600 bg-green-50">
                        <CalendarDaysIcon className="w-[22px]" />
                      </div>
                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                        Hạn dùng giải thưởng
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
                    <div className="mt-5">
                      <div>
                        <Controller
                          name="options.ExpiredDateType"
                          control={control}
                          render={({ field, fieldState }) => (
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="font-light">
                                {field.value === 'NGAY_NHAN'
                                  ? 'Số ngày'
                                  : 'Ngày hết hạn'}
                              </div>
                              <div
                                onClick={() => {
                                  if (field.value === 'NGAY_NHAN') {
                                    field.onChange('NGAY_HET_HAN')
                                    setValue(
                                      'options.ExpiredDate',
                                      moment().toDate()
                                    )
                                  } else {
                                    field.onChange('NGAY_NHAN')
                                    setValue('options.ExpiredDate', '30')
                                  }
                                }}
                              >
                                <ArrowPathIcon className="w-5" />
                              </div>
                            </div>
                          )}
                        />

                        {options.ExpiredDateType === 'NGAY_NHAN' && (
                          <Controller
                            name="options.ExpiredDate"
                            control={control}
                            render={({
                              field: { ref, value, ...field },
                              fieldState
                            }) => {
                              const expiredDays =
                                value instanceof Date ? '' : value || ''

                              return (
                                <div>
                                  <div className="relative">
                                    <Input
                                      {...field}
                                      type="text"
                                      placeholder="Nhập số ngày"
                                      value={expiredDays}
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={
                                        fieldState?.invalid &&
                                        'Vui lòng nhập số ngày'
                                      }
                                    />
                                    <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full pr-4 text-gray-500 pointer-events-none">
                                      Ngày
                                    </div>
                                  </div>
                                  <div className="mt-2 text-gray-500">
                                    Giải thưởng được dùng trong
                                    <span className="px-1">
                                      {expiredDays || 0}
                                    </span>
                                    ngày kể từ ngày tham gia
                                  </div>
                                </div>
                              )
                            }}
                          />
                        )}
                        {options.ExpiredDateType === 'NGAY_HET_HAN' && (
                          <Controller
                            name="options.ExpiredDate"
                            control={control}
                            render={({
                              field: { ref, value, ...field },
                              fieldState
                            }) => (
                              <div>
                                <InputDatePicker
                                  placeholderText="Chọn ngày hết hạn"
                                  autoComplete="off"
                                  onChange={field.onChange}
                                  selected={value ? new Date(value) : null}
                                  {...field}
                                  dateFormat="dd/MM/yyyy"
                                />
                                {value && (
                                  <div className="mt-2 text-gray-500">
                                    Giải thưởng có giá trị đến ngày
                                    <span className="px-1">
                                      {moment(value).format('DD/MM/YYYY')}
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Disclosure>

            <Disclosure initialState={false}>
              {({ isOpen, toggle }) => (
                <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-successlight text-success">
                        <InformationCircleIcon className="w-[22px]" />
                      </div>
                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                        Thông tin khác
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
                    <div className="mt-5">
                      <div className="mb-3.5 last:mb-0">
                        <div className="mb-px font-light">
                          Nội dung quảng cáo
                        </div>
                        <div className="mb-2">
                          <Controller
                            rules={{
                              required: true
                            }}
                            name={`Titles.Title`}
                            control={control}
                            render={({
                              field: { ref, value, ...field },
                              fieldState
                            }) => (
                              <Input
                                {...field}
                                type="text"
                                placeholder="Nhập tiêu đề"
                                value={value}
                                errorMessage={
                                  fieldState?.invalid && 'Vui lòng nhập tiêu đề'
                                }
                                errorMessageForce={fieldState?.invalid}
                              />
                            )}
                          />
                        </div>
                        <Controller
                          rules={{
                            required: true
                          }}
                          name={`Titles.Title1`}
                          control={control}
                          render={({
                            field: { ref, value, ...field },
                            fieldState
                          }) => (
                            <Input
                              {...field}
                              type="text"
                              placeholder="Nhập mô tả"
                              value={value}
                              errorMessage={
                                fieldState?.invalid && 'Vui lòng nhập mô tả'
                              }
                              errorMessageForce={fieldState?.invalid}
                            />
                          )}
                        />
                      </div>
                      <div className="mb-3.5 last:mb-0">
                        <div className="mb-px font-light">
                          Thông tin liên hệ
                        </div>
                        <Controller
                          rules={{
                            required: true
                          }}
                          name={`options.copyrightWinner`}
                          control={control}
                          render={({
                            field: { ref, value, ...field },
                            fieldState
                          }) => (
                            <InputTextarea
                              {...field}
                              rows={3}
                              type="text"
                              placeholder="Nhập thông tin"
                              value={value}
                              errorMessageForce={fieldState?.invalid}
                            />
                          )}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Disclosure>

            <Disclosure initialState={false}>
              {({ isOpen, toggle }) => (
                <div className="bg-white p-6 border rounded-xl border-[#e5e5e5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] flex items-center justify-center w-10 h-10 rounded-lg bg-infolight text-info">
                        <EllipsisHorizontalCircleIcon className="w-[22px]" />
                      </div>
                      <div className="shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] font-bold font-number bg-[#f5f4f4] h-10 rounded-lg px-4 flex items-center uppercase pt-[2px]">
                        Khác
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
                    <div className="mt-5">
                      <div className="mb-3.5 last:mb-0 bg-white rounded-lg">
                        <Controller
                          name="options.unlimitedTurns"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <div>
                              <div
                                className="relative flex items-center w-full gap-3 mb-3.5"
                                onClick={() => {
                                  field.onChange(false)
                                }}
                              >
                                <div
                                  className={clsx(
                                    'flex items-center justify-center w-5 h-5 rounded',
                                    !field.value ? 'bg-primary' : 'bg-gray-200'
                                  )}
                                >
                                  <CheckIcon
                                    className={clsx(
                                      'w-4 text-white',
                                      !field.value ? 'opacity-100' : 'opacity-0'
                                    )}
                                  />
                                </div>
                                <div className={clsx('flex-1')}>
                                  Mỗi khách hàng quay 1 lần
                                </div>
                              </div>
                              <div
                                className="relative flex items-center gap-3 w-full last:after:hidden after:content-[''] after:w-[calc(100%-30px)] after:h-[1px] after:bg-[var(--f7-page-bg-color)] after:absolute after:right-0 after:bottom-0"
                                onClick={() => {
                                  field.onChange(true)
                                }}
                              >
                                <div
                                  className={clsx(
                                    'flex items-center justify-center w-5 h-5 rounded',
                                    field.value ? 'bg-primary' : 'bg-gray-200'
                                  )}
                                >
                                  <CheckIcon
                                    className={clsx(
                                      'w-4 text-white',
                                      field.value ? 'opacity-100' : 'opacity-0'
                                    )}
                                  />
                                </div>
                                <div className={clsx('flex-1')}>
                                  Không giới hạn lượt quay / mỗi khách
                                </div>
                              </div>
                            </div>
                          )}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Disclosure>
          </div>
        </div>
      </form>
    </div>
  )
}

export default Minigames
