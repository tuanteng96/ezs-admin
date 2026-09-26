import {
  ChevronRightIcon,
  InformationCircleIcon,
  PlusCircleIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import { useMutation, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import React, { useRef } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import ConfigAPI from 'src/_ezs/api/config'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { Button } from 'src/_ezs/partials/button'
import { InputNumber } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import Select from 'react-select'
import moment from 'moment'
import { toast } from 'react-toastify'
import Tooltip from 'rc-tooltip'

const Options = [
  {
    label: 'Thưởng Tour',
    value: 1
  },
  {
    label: 'KPI Tour',
    value: 2
  }
]

function TourKPIConfig(props) {
  const submitSourceRef = useRef('')

  const { control, handleSubmit, reset, setValue, watch } = useForm({
    defaultValues: {
      SalarySettings: {
        Items: [],
        TINH_DOANHSO_LOAITRU_THETIEN: false,
        TINH_HOAHONG_LOAITRU_THETIEN: false,
        TLTTL: true,
        TUDONG_TINH_DOANHSO: false,
        TUDONG_TINH_HOAHONG: false
      },
      TourKPIConfig: {
        Condts: [],
        Type: 1
      },
      KPI_CHI_TIEU_THAO_TAC: []
    }
  })

  const {
    fields: fieldsS,
    append: appendS,
    remove: removeS
  } = useFieldArray({
    control,
    name: 'SalarySettings.Items'
  })

  const {
    fields: fieldsT,
    append: appendT,
    remove: removeT
  } = useFieldArray({
    control,
    name: 'TourKPIConfig.Condts'
  })

  const {
    fields: fieldsCTTT,
    append: appendCTTT,
    remove: removeCTTT
  } = useFieldArray({
    control,
    name: 'KPI_CHI_TIEU_THAO_TAC'
  })

  let { isLoading, refetch } = useQuery({
    queryKey: ['TourKPIConfig'],
    queryFn: async () => {
      let { data } = await SettingsAPI.getKPIConfigs()
      let { data: rsKPI } = await ConfigAPI.getName(
        'kpi_tour,kpichitieuthaotac'
      )
      let TourKPIConfig = {
        Condts: [], //{From: 1, To: 50, Value: 0}
        Type: 1
      }

      let KPI_CHI_TIEU_THAO_TAC = []

      if (rsKPI?.data && rsKPI?.data.length > 0) {
        let newKPI = rsKPI?.data?.find(x => x.Name === 'kpi_tour')?.Value
        newKPI = newKPI ? JSON.parse(newKPI) : null

        if (newKPI) {
          TourKPIConfig.Type = newKPI?.Type || 1
          TourKPIConfig.Condts = newKPI?.Condts || []
        }
        //
        let newKPI_CHI_TIEU = rsKPI?.data?.find(
          x => x.Name === 'kpichitieuthaotac'
        )?.Value
        newKPI_CHI_TIEU = newKPI_CHI_TIEU ? JSON.parse(newKPI_CHI_TIEU) : []
        if (newKPI_CHI_TIEU) {
          KPI_CHI_TIEU_THAO_TAC = newKPI_CHI_TIEU
        }
      }

      return {
        SalarySettings: data?.data,
        TourKPIConfig,
        KPI_CHI_TIEU_THAO_TAC
      }
    },
    onSuccess: rs => {
      reset(rs)
    }
  })

  const updateConfigMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.updateKPIConfigs(body)

      await refetch()
      return rs
    }
  })

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await ConfigAPI.saveName(body)

      await refetch()
      return rs
    }
  })

  const onSubmit = async values => {
    const submitSource = submitSourceRef.current

    if (submitSource === 'SalarySettings') {
      let newValues = {
        ...values.SalarySettings,
        Items: values.SalarySettings.Items.map(x => ({
          ...x,
          From: moment(x.From).format('YYYY-MM-DD HH:mm'),
          To: moment(x.To).format('YYYY-MM-DD HH:mm')
        }))
      }

      updateConfigMutation.mutate(newValues, {
        onSuccess: () => {
          toast.success('Lưu thay đổi thành công.')
        }
      })
    } else if (submitSource === 'TourKPIConfig') {
      let newValues = values.TourKPIConfig

      updateMutation.mutate(
        {
          name: 'kpi_tour',
          body: newValues
        },
        {
          onSuccess: () => {
            toast.success('Lưu thay đổi thành công.')
          }
        }
      )
    } else if (submitSource === 'KPI_CHI_TIEU_THAO_TAC') {
      let newValues = values.KPI_CHI_TIEU_THAO_TAC

      updateMutation.mutate(
        {
          name: 'kpichitieuthaotac',
          body: newValues
        },
        {
          onSuccess: () => {
            toast.success('Lưu thay đổi thành công.')
          }
        }
      )
    }
    submitSourceRef.current = ''
  }

  let { TourKPIConfig: TourKPIConfigWacth } = watch()

  return (
    <div
      className={clsx('w-full bg-site-app dark:bg-dark-app min-h-full px-4')}
    >
      <form
        className="max-w-screen-xl py-8 m-auto 2xl:max-w-screen-2xl"
        onSubmit={handleSubmit(onSubmit)}
        autoComplete="off"
      >
        <div className="flex items-end justify-between mb-8">
          <div>
            <nav className="flex mb-2" aria-label="Breadcrumb">
              <ol className="inline-flex items-center space-x-1 md:space-x-2">
                <li className="inline-flex items-center">
                  <Link
                    to=""
                    className="inline-flex items-center text-sm font-medium text-gray-700 hover:text-blue-600 dark:text-gray-400 dark:hover:text-white"
                  >
                    Cài đặt
                  </Link>
                </li>
                <li>
                  <div className="flex items-center">
                    <ChevronRightIcon className="w-3.5 text-muted2" />
                    <span className="ml-1 text-sm font-medium md:ml-2 dark:text-white">
                      KPI lương Tour
                    </span>
                  </div>
                </li>
              </ol>
            </nav>
            <div className="text-3xl font-extrabold dark:text-white">
              Cài đặt KPI lương Tour
            </div>
          </div>
        </div>
        <div>
          <div className="mb-5 bg-white border rounded-lg border-separator last:mb-0">
            <div className="flex items-center justify-between px-5 py-4 border-b border-separator">
              <div className="text-xl font-extrabold ">Hệ số lương Tour</div>
              <Button
                type="submit"
                loading={updateConfigMutation.isLoading}
                disabled={updateConfigMutation.isLoading || isLoading}
                className={clsx(
                  'relative flex items-center justify-center h-12 px-4 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70'
                )}
                onClick={() => {
                  submitSourceRef.current = 'SalarySettings'
                }}
              >
                Lưu thay đổi
              </Button>
            </div>
            <div className="px-5 py-5">
              <div className="w-full">
                <div className="overflow-x-auto border border-[#eee] relative h-full rounded-lg">
                  <table className="min-w-full border-separate border-spacing-0">
                    <thead className="bg-[#f8f8f8] z-[10] border-b border-b-[#eee]">
                      <tr>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Dịch vụ giảm giá từ
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Dịch vụ giảm giá đến
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Từ ngày
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Đến ngày
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Lương ca giảm còn (%)
                        </th>
                        <th className="py-3.5 px-4 font-semibold min-w-[70px] max-w-[70px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px] text-center">
                          #
                        </th>
                      </tr>
                    </thead>

                    <tbody className="bg-white divide-y divide-gray-200">
                      {isLoading && (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"
                          >
                            <div className="flex items-center gap-3">
                              <div role="status">
                                <svg
                                  aria-hidden="true"
                                  className="text-gray-300 w-7 animate-spin fill-primary"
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

                              <div>Đang tải dữ liệu ...</div>
                            </div>
                          </td>
                        </tr>
                      )}
                      {fieldsS &&
                        fieldsS.map((item, index) => (
                          <tr key={item.id}>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`SalarySettings.Items[${index}].ValueFrom`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={false}
                                      allowNegative={true}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      isAllowed={({ floatValue, value }) =>
                                        floatValue <= 100 || value === ''
                                      }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                    <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-400 pointer-events-none">
                                      %
                                    </div>
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`SalarySettings.Items[${index}].ValueTo`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={false}
                                      allowNegative={true}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      isAllowed={({ floatValue, value }) =>
                                        floatValue <= 100 || value === ''
                                      }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                    <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-400 pointer-events-none">
                                      %
                                    </div>
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`SalarySettings.Items[${index}].From`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <InputDatePicker
                                    placeholderText="Chọn ngày"
                                    selected={
                                      field.value ? new Date(field.value) : null
                                    }
                                    onChange={field.onChange}
                                    errorMessageForce={fieldState?.invalid}
                                    errorMessage={fieldState?.error?.message}
                                    dateFormat="dd/MM/yyyy"
                                  />
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`SalarySettings.Items[${index}].To`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <InputDatePicker
                                    placeholderText="Chọn ngày"
                                    selected={
                                      field.value ? new Date(field.value) : null
                                    }
                                    onChange={field.onChange}
                                    errorMessageForce={fieldState?.invalid}
                                    errorMessage={fieldState?.error?.message}
                                    dateFormat="dd/MM/yyyy"
                                  />
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`SalarySettings.Items[${index}].Percent`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={false}
                                      allowNegative={true}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      isAllowed={({ floatValue, value }) =>
                                        floatValue <= 100 || value === ''
                                      }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                    <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-400 pointer-events-none">
                                      %
                                    </div>
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[70px] min-w-[70px] w-[70px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <div className="flex justify-center">
                                <button
                                  onClick={() => removeS(index)}
                                  type="button"
                                  className="flex items-center h-12 px-3 rounded cursor-pointer text-danger hover:text-white bg-dangerlight hover:bg-dangerhv"
                                >
                                  <TrashIcon className="w-5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      <tr>
                        <td
                          colSpan={6}
                          className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"
                        >
                          <div className="flex justify-end">
                            <button
                              disabled={isLoading}
                              className="flex items-center justify-center px-3 text-sm text-white border rounded-full h-11 bg-success disabled:opacity-70"
                              type="button"
                              onClick={() => {
                                appendS({
                                  From: new Date(),
                                  Percent: '',
                                  To: new Date(),
                                  ValueFrom: '',
                                  ValueTo: ''
                                })
                              }}
                            >
                              <PlusCircleIcon className="w-5" />
                              <span className="pl-1.5">
                                Thêm cấu hình hệ số
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-5 bg-white border rounded-lg border-separator last:mb-0">
            <div className="flex items-center justify-between px-5 py-4 border-b border-separator">
              <div className="text-xl font-extrabold ">KPI Tour</div>
              <div className="flex gap-3">
                <Controller
                  name="TourKPIConfig.Type"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <Select
                      classNamePrefix="select"
                      className="select-control w-[200px]"
                      onChange={val => {
                        field.onChange(val?.value)
                        setValue('TourKPIConfig.Condts', [
                          {
                            From: '',
                            To: '',
                            Value: ''
                          }
                        ])
                      }}
                      placeholder="Chọn loại Tour KPI"
                      value={Options.find(x => x.value === field.value)}
                      options={Options}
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
                <Button
                  type="submit"
                  loading={updateMutation.isLoading}
                  disabled={updateMutation.isLoading || isLoading}
                  className={clsx(
                    'relative flex items-center justify-center h-12 px-4 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70'
                  )}
                  onClick={() => {
                    submitSourceRef.current = 'TourKPIConfig'
                  }}
                >
                  Lưu thay đổi
                </Button>
              </div>
            </div>
            <div className="px-5 py-5">
              <div className="w-full">
                <div className="overflow-x-auto border border-[#eee] relative h-full rounded-lg">
                  <table className="min-w-full border-separate border-spacing-0">
                    <thead className="bg-[#f8f8f8] z-[10] border-b border-b-[#eee]">
                      <tr>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Từ ca thứ
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Đến ca thứ
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          <div className="flex justify-between">
                            <div>
                              {TourKPIConfigWacth.Type === 1
                                ? 'Mỗi ca được cộng thêm'
                                : 'Mỗi ca bị trừ'}
                            </div>
                            <Tooltip
                              overlayClassName="text-white dark:text-dark-light"
                              placement="top"
                              trigger={['hover']}
                              overlay={
                                <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                                  {TourKPIConfigWacth.Type === 1 ? (
                                    <>
                                      <span className="pr-1">(*)</span>
                                      Nhập âm nếu mỗi ca bị trừ.
                                    </>
                                  ) : (
                                    <>
                                      <span className="pr-1">(*)</span>
                                      Nhập âm nếu mỗi ca được cộng thêm.
                                    </>
                                  )}
                                </div>
                              }
                              align={{
                                offset: [9, 0]
                              }}
                            >
                              <InformationCircleIcon className="w-6 cursor-pointer text-warning" />
                            </Tooltip>
                          </div>
                        </th>
                        <th className="py-3.5 px-4 font-semibold min-w-[70px] max-w-[70px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px] text-center">
                          #
                        </th>
                      </tr>
                    </thead>

                    <tbody className="bg-white divide-y divide-gray-200">
                      {isLoading && (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"
                          >
                            <div className="flex items-center gap-3">
                              <div role="status">
                                <svg
                                  aria-hidden="true"
                                  className="text-gray-300 w-7 animate-spin fill-primary"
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

                              <div>Đang tải dữ liệu ...</div>
                            </div>
                          </td>
                        </tr>
                      )}
                      {fieldsT &&
                        fieldsT.map((item, index) => (
                          <tr key={item.id}>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`TourKPIConfig.Condts[${index}].From`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={false}
                                      allowNegative={true}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      // isAllowed={({ floatValue, value }) =>
                                      //   floatValue <= 100 || value === ''
                                      // }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`TourKPIConfig.Condts[${index}].To`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={false}
                                      allowNegative={true}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      // isAllowed={({ floatValue, value }) =>
                                      //   floatValue <= 100 || value === ''
                                      // }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`TourKPIConfig.Condts[${index}].Value`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={false}
                                      allowNegative={true}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      isAllowed={({ floatValue, value }) =>
                                        TourKPIConfigWacth.Type === 2
                                          ? value === '' ||
                                            value === '-' ||
                                            floatValue <= 100
                                          : true
                                      }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                    <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-400 pointer-events-none">
                                      {TourKPIConfigWacth.Type === 1
                                        ? 'đ'
                                        : '%'}
                                    </div>
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[70px] min-w-[70px] w-[70px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <div className="flex justify-center">
                                <button
                                  onClick={() => removeT(index)}
                                  type="button"
                                  className="flex items-center h-12 px-3 rounded cursor-pointer text-danger hover:text-white bg-dangerlight hover:bg-dangerhv"
                                >
                                  <TrashIcon className="w-5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      <tr>
                        <td
                          colSpan={6}
                          className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"
                        >
                          <div className="flex justify-end">
                            <button
                              disabled={isLoading}
                              className="flex items-center justify-center px-3 text-sm text-white border rounded-full h-11 bg-success disabled:opacity-70"
                              type="button"
                              onClick={() => {
                                appendT({
                                  From: '',
                                  To: '',
                                  Value: ''
                                })
                              }}
                            >
                              <PlusCircleIcon className="w-5" />
                              <span className="pl-1.5">
                                Thêm cấu hình
                                <span className="pl-1">
                                  {TourKPIConfigWacth.Type === 1
                                    ? 'Thưởng Tour'
                                    : 'KPI Tour'}
                                </span>
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-5 bg-white border rounded-lg border-separator last:mb-0">
            <div className="flex items-center justify-between px-5 py-4 border-b border-separator">
              <div className="text-xl font-extrabold ">Chỉ tiêu thao tác</div>
              <Button
                type="submit"
                loading={updateMutation.isLoading}
                disabled={updateMutation.isLoading || isLoading}
                className={clsx(
                  'relative flex items-center justify-center h-12 px-4 font-semibold text-white transition rounded bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70'
                )}
                onClick={() => {
                  submitSourceRef.current = 'KPI_CHI_TIEU_THAO_TAC'
                }}
              >
                Lưu thay đổi
              </Button>
            </div>
            <div className="px-5 py-5">
              <div className="w-full">
                <div className="overflow-x-auto border border-[#eee] relative h-full rounded-lg">
                  <table className="min-w-full border-separate border-spacing-0">
                    <thead className="bg-[#f8f8f8] z-[10] border-b border-b-[#eee]">
                      <tr>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Chỉ tiêu từ
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Chỉ tiêu đến
                        </th>
                        <th className="py-3.5 px-4 font-semibold text-left min-w-[200px] max-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px]">
                          Mỗi ca được thưởng / phạt (%)
                        </th>
                        <th className="py-3.5 px-4 font-semibold min-w-[70px] max-w-[70px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0 font-number text-sm uppercase h-[50px] text-center">
                          #
                        </th>
                      </tr>
                    </thead>

                    <tbody className="bg-white divide-y divide-gray-200">
                      {isLoading && (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"
                          >
                            <div className="flex items-center gap-3">
                              <div role="status">
                                <svg
                                  aria-hidden="true"
                                  className="text-gray-300 w-7 animate-spin fill-primary"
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

                              <div>Đang tải dữ liệu ...</div>
                            </div>
                          </td>
                        </tr>
                      )}
                      {fieldsCTTT &&
                        fieldsCTTT.map((item, index) => (
                          <tr key={item.id}>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`KPI_CHI_TIEU_THAO_TAC[${index}].ValueFrom`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={true}
                                      allowNegative={false}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`KPI_CHI_TIEU_THAO_TAC[${index}].ValueTo`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={true}
                                      allowNegative={false}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <Controller
                                name={`KPI_CHI_TIEU_THAO_TAC[${index}].Percent`}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => (
                                  <div className="relative">
                                    <InputNumber
                                      placeholder="Nhập giá trị"
                                      thousandSeparator={false}
                                      allowNegative={true}
                                      value={field.value}
                                      onValueChange={val =>
                                        field.onChange(
                                          typeof val.floatValue === 'undefined'
                                            ? val.value
                                            : val.floatValue
                                        )
                                      }
                                      isAllowed={({ floatValue, value }) =>
                                        floatValue <= 100 || value === ''
                                      }
                                      errorMessageForce={fieldState?.invalid}
                                      errorMessage={fieldState?.error?.message}
                                    />
                                    <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-gray-400 pointer-events-none">
                                      %
                                    </div>
                                  </div>
                                )}
                              />
                            </td>
                            <td className="py-3.5 px-4 bg-white max-w-[70px] min-w-[70px] w-[70px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0">
                              <div className="flex justify-center">
                                <button
                                  onClick={() => removeCTTT(index)}
                                  type="button"
                                  className="flex items-center h-12 px-3 rounded cursor-pointer text-danger hover:text-white bg-dangerlight hover:bg-dangerhv"
                                >
                                  <TrashIcon className="w-5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      <tr>
                        <td
                          colSpan={6}
                          className="py-3.5 px-4 bg-white max-w-[200px] min-w-[200px] border-b border-b-[#eee] border-r border-r-[#eee] last:border-r-0"
                        >
                          <div className="flex justify-end">
                            <button
                              disabled={isLoading}
                              className="flex items-center justify-center px-3 text-sm text-white border rounded-full h-11 bg-success disabled:opacity-70"
                              type="button"
                              onClick={() => {
                                appendCTTT({
                                  Percent: '',
                                  ValueFrom: '',
                                  ValueTo: ''
                                })
                              }}
                            >
                              <PlusCircleIcon className="w-5" />
                              <span className="pl-1.5">
                                Thêm cấu hình hệ số
                              </span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}

export default TourKPIConfig
