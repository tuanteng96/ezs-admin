import React, { Fragment, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  CheckIcon,
  ChevronDoubleDownIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  Cog6ToothIcon,
  MagnifyingGlassIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm
} from 'react-hook-form'
import { SelectUserAdmin } from 'src/_ezs/partials/select'
import { Button } from 'src/_ezs/partials/button'
import { Disclosure, Listbox, Popover, Transition } from '@headlessui/react'
import clsx from 'clsx'
import { UserKPI } from './components/UserKPI/UserKPI'
import { useMutation, useQuery } from '@tanstack/react-query'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import Select from 'react-select'
import { toAbsoluteUrl } from 'src/_ezs/utils/assetPath'
import { toast } from 'react-toastify'
import KPIDaySettings from './KPIDaySettings'
import ConfigAPI from 'src/_ezs/api/config'
import { useAuth } from 'src/_ezs/core/Auth'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import PickerSettingsKPI from './components/PickerSettingsKPI'
import KPIDayDsSettings from './KPIDayDsSettings'
import KPIAdvanced from './KPIAdvanced'
import { PickerKPIAdvanced } from './components'

const Options = [
  {
    label: 'KPI Doanh số',
    value: 'MON'
  },
  {
    label: 'KPI Doanh số ngày',
    value: 'DAY'
  },
  {
    label: 'KPI Doanh số Tháng - Theo hoa hồng',
    value: 'DAYDS'
  },
  {
    label: 'KPI nâng cao',
    value: 'ADV'
  }
]

const getStockName = (Stocks, StockID) => {
  if (!StockID) return ''
  let index = Stocks && Stocks.findIndex(x => x.value === StockID)
  if (index > -1) {
    return ' - ' + Stocks[index].label
  }
  return ''
}

function SalesKPI(props) {
  const { Stocks } = useAuth()
  const { GlobalConfig } = useLayout()
  const { kpi_doanhso } = useRoles('kpi_doanhso')
  const [filters, setFilters] = useState()
  const { pathname } = useLocation()

  let [KPIDay, setKPIDay] = useState('MON')

  const methods = useForm({
    defaultValues: {
      updateList: [
        // {
        //   UserID: '',
        //   Configs: [
        //     {
        //       StockIDs: '',
        //       UserIDs: '',
        //       Threshold1: '',
        //       Threshold2: '',
        //       ProdTypes: '',
        //       BonusList: ''
        //     }
        //   ]
        // }
      ],
      KPIDayList: [],
      KPIDayListDs: []
    }
  })

  const { control, handleSubmit, setValue, watch } = methods

  const { fields, remove, insert } = useFieldArray({
    control,
    name: 'updateList'
  })

  const { isLoading, refetch } = useQuery({
    queryKey: [
      'ListSalesKPIs',
      { StockRoles: kpi_doanhso.StockRoles, filters }
    ],
    queryFn: async () => {
      const data = await SettingsAPI.getSalesKPI({
        StockIDs: !filters
          ? kpi_doanhso.StockRoles.map(x => x.value)
          : [filters.value]
      })
      return data
    },
    onSuccess: ({ data }) => {
      if (data && data.list && data.list.length > 0) {
        const newValues = data.list
          .map(item => ({
            order: item?.UserID === -1 ? 0 : item?.UserID === -2 ? 1 : 2,
            UserID: {
              label:
                item.UserName +
                getStockName(kpi_doanhso.StockRoles, item.Configs[0].StockID),
              value: item.UserID
            },
            Configs:
              item.Configs && item.Configs.length > 0
                ? item.Configs.map(x => ({
                    ...x,
                    isDisabled:
                      item.UserID === -1 && !kpi_doanhso.IsStocks ? true : false
                  }))
                : [],
            isDisabled:
              item.UserID === -1 && !kpi_doanhso.IsStocks ? true : false
          }))
          .sort((a, b) => a.order - b.order)
        setValue('updateList', newValues)
      } else {
        setValue('updateList', [])
      }
    },
    enabled: kpi_doanhso.StockRoles && kpi_doanhso.StockRoles.length > 0,
    cacheTime: 0
  })

  const ConfigsKPIDay = useQuery({
    queryKey: ['ListConfigKPIDay'],
    queryFn: async () => {
      let { data } = await ConfigAPI.getName('kpi_ngay')
      return data?.data && data?.data.length > 0 ? data?.data[0].Value : null
    },
    onSuccess: data => {
      if (data) {
        let newData = JSON.parse(data)
        let newResult = []

        for (let sk of Stocks) {
          let index = newData.findIndex(x => x.ID === sk?.ID)
          if (index > -1) {
            newData[index].Title = sk.Title
          } else {
            newData.push({
              ID: sk.ID,
              Title: sk.Title,
              Children: [
                {
                  FromValue: '',
                  ToValue: '',
                  Value: ''
                }
              ]
            })
          }
        }

        for (let sk of newData) {
          if (sk.ID === '-1') {
            newResult.push(sk)
          } else {
            let index = Stocks.findIndex(x => x.ID === sk?.ID)
            if (index > -1) {
              newResult.push(sk)
            }
          }
        }

        setValue(
          'KPIDayList',
          newResult.map(item => ({
            ...item,
            Children:
              item.Children && item.Children.length > 0
                ? item.Children
                : [
                    {
                      FromValue: '',
                      ToValue: '',
                      Value: ''
                    }
                  ]
          }))
        )
      } else {
        let newConfig = [
          {
            ID: '-1',
            Title: 'Tất cả cơ sở (Cấu hình chung)',
            Children: [
              {
                FromValue: '',
                ToValue: '',
                Value: ''
              }
            ]
          }
        ]

        for (let stock of Stocks) {
          newConfig.push({
            ID: stock?.ID,
            Title: stock.Title,
            Children: [
              {
                FromValue: '',
                ToValue: '',
                Value: ''
              }
            ]
          })
        }

        setValue('KPIDayList', newConfig)
      }
    }
  })

  const ConfigsKPIDayDs = useQuery({
    queryKey: ['ListConfigKPIDayDs'],
    queryFn: async () => {
      let { data } = await ConfigAPI.getName('kpi_doanhso_hoahong')
      return data?.data && data?.data.length > 0 ? data?.data[0].Value : null
    },
    onSuccess: data => {
      if (data) {
        let newData = JSON.parse(data)
        let newResult = []

        for (let sk of Stocks) {
          let index = newData.findIndex(x => x.ID === sk?.ID)
          if (index > -1) {
            newData[index].Title = sk.Title
          } else {
            newData.push({
              ID: sk.ID,
              Title: sk.Title,
              Children: [
                {
                  FromValue: '',
                  ToValue: '',
                  Value: ''
                }
              ]
            })
          }
        }

        for (let sk of newData) {
          if (sk.ID === '-1') {
            newResult.push(sk)
          } else {
            let index = Stocks.findIndex(x => x.ID === sk?.ID)
            if (index > -1) {
              newResult.push(sk)
            }
          }
        }

        setValue(
          'KPIDayListDs',
          newResult.map(item => ({
            ...item,
            Children:
              item.Children && item.Children.length > 0
                ? item.Children
                : [
                    {
                      FromValue: '',
                      ToValue: '',
                      Value: ''
                    }
                  ]
          }))
        )
      } else {
        let newConfig = [
          {
            ID: '-1',
            Title: 'Tất cả cơ sở (Cấu hình chung)',
            Children: [
              {
                FromValue: '',
                ToValue: '',
                Value: ''
              }
            ]
          }
        ]

        for (let stock of Stocks) {
          newConfig.push({
            ID: stock?.ID,
            Title: stock.Title,
            Children: [
              {
                FromValue: '',
                ToValue: '',
                Value: ''
              }
            ]
          })
        }

        setValue('KPIDayListDs', newConfig)
      }
    }
  })

  const updateKPIMutation = useMutation({
    mutationFn: async ({ KPIMon, KPIDay, KPIDayDs }) => {
      let rsMon = await SettingsAPI.updateSalesKPI(KPIMon)
      let rsDay = null

      if (GlobalConfig?.Admin?.kpi_ngay) {
        rsDay = await ConfigAPI.saveName({
          name: 'kpi_ngay',
          body: JSON.stringify(KPIDay)
        })
        await ConfigsKPIDay.refetch()
      }

      let rsDayDs = await ConfigAPI.saveName({
        name: 'kpi_doanhso_hoahong',
        body: JSON.stringify(KPIDayDs)
      })
      await ConfigsKPIDay.refetch()

      await refetch()

      return { rsMon, rsDay, rsDayDs }
    }
  })

  const onSubmit = values => {
    const dataUpdate = {
      updateList: values?.updateList
        ? values?.updateList
            .map(item => ({
              ...item,
              UserID: item?.UserID?.value || '',
              UserName: item?.UserID?.label || '',
              StockID:
                item?.UserID?.value === -2 ? item.Configs[0].StockID : '',
              Configs: item.Configs
                ? item.Configs.map(config => ({
                    ...config
                  }))
                : []
            }))
            .filter(x => x.UserID)
        : [],
      StockIDs: kpi_doanhso.StockRoles.map(x => x.value)
    }

    updateKPIMutation.mutate(
      {
        KPIMon: dataUpdate,
        KPIDay: values.KPIDayList.map(item => ({
          ...item,
          Children: item.Children
            ? item.Children.filter(
                x => x.FromValue !== '' || x.ToValue !== '' || x.Value !== ''
              )
            : []
        })),
        KPIDayDs: values.KPIDayListDs.map(item => ({
          ...item,
          Children: item.Children
            ? item.Children.filter(
                x => x.FromValue !== '' || x.ToValue !== '' || x.Value !== ''
              )
            : []
        }))
      },
      {
        onSuccess: data => {
          refetch().then(() => toast.success('Cập nhật thành công'))
        },
        onError: error => {
          console.log(error)
        }
      }
    )
  }

  return (
    <>
      <div
        className={clsx(
          'w-full bg-white dark:bg-dark-app px-4',
          KPIDay === 'ADV' ? 'h-full' : 'min-h-full'
        )}
      >
        <FormProvider {...methods}>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className={clsx(
              'max-w-screen-xl py-8 m-auto 2xl:max-w-screen-2xl',
              KPIDay === 'ADV' && 'flex flex-col h-full'
            )}
          >
            <div className="flex items-end justify-between w-full mb-8">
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
                          {Options?.find(x => x.value === KPIDay)?.label}
                        </span>
                      </div>
                    </li>
                  </ol>
                </nav>
                <div>
                  <div>
                    <Listbox
                      value={KPIDay}
                      onChange={val => {
                        setKPIDay(val)
                      }}
                    >
                      <div className="relative h-full">
                        <div className="flex items-center justify-center h-full">
                          <Listbox.Button
                            type="button"
                            className="flex items-center justify-center gap-2 text-3xl font-extrabold cursor-pointer dark:text-white"
                          >
                            {Options?.find(x => x.value === KPIDay)?.label}
                            <div className="mt-2">
                              <ChevronDownIcon className="relative w-6" />
                            </div>
                          </Listbox.Button>
                        </div>
                        <Transition
                          as={Fragment}
                          leave="transition ease-in duration-100"
                          leaveFrom="opacity-100"
                          leaveTo="opacity-0"
                        >
                          <Listbox.Options className="w-[350px] z-[1001] rounded px-0 py-2 border-0 bg-white shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow absolute left-0 max-h-[300px] overflow-auto">
                            {Options.filter(x =>
                              GlobalConfig?.Admin?.kpi_ngay
                                ? x
                                : x.value !== 'DAY'
                            ).map((item, index) => (
                              <Listbox.Option key={index} value={item.value}>
                                {({ selected }) => (
                                  <div
                                    className={clsx(
                                      'flex items-center px-5 py-3 text-sm hover:bg-[#F4F6FA] dark:hover:bg-dark-light hover:text-primary font-inter transition cursor-pointer dark:hover:text-primary dark:text-dark-gray font-medium',
                                      selected
                                        ? 'bg-[#F4F6FA] text-primary dark:text-primary dark:bg-dark-light'
                                        : 'text-site-color'
                                    )}
                                  >
                                    <div className="flex-1 truncate">
                                      {item?.label}
                                    </div>
                                    {selected && (
                                      <div className="flex justify-end w-8">
                                        <CheckIcon className="w-4 text-current" />
                                      </div>
                                    )}
                                  </div>
                                )}
                              </Listbox.Option>
                            ))}
                          </Listbox.Options>
                        </Transition>
                      </div>
                    </Listbox>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                {KPIDay !== 'ADV' && (
                  <>
                    <div className="flex">
                      <Popover className="relative">
                        <Popover.Button className="flex items-center justify-center w-12 h-12 font-semibold text-gray-900 transition bg-white border rounded border-light dark:bg-transparent dark:border-dark-separator dark:text-graydark-800 hover:text-primary dark:hover:text-primary">
                          <MagnifyingGlassIcon className="w-6" />
                        </Popover.Button>

                        <Popover.Panel className="absolute z-10 p-4 bg-white shadow-lg">
                          <div>
                            <Select
                              className="w-64 select-control"
                              classNamePrefix="select"
                              isLoading={false}
                              isClearable
                              isSearchable
                              placeholder="Lọc theo cơ sở"
                              options={kpi_doanhso.StockRoles}
                              value={filters}
                              onChange={val => setFilters(val)}
                            />
                          </div>
                        </Popover.Panel>
                      </Popover>
                    </div>
                    <PickerSettingsKPI>
                      {({ open }) => (
                        <button
                          type="button"
                          className="flex items-center justify-center w-12 h-12 font-semibold text-gray-900 transition bg-gray-100 border rounded border-light dark:bg-transparent dark:border-dark-separator dark:text-graydark-800 hover:text-primary dark:hover:text-primary"
                          onClick={open}
                        >
                          <Cog6ToothIcon className="w-6" />
                        </button>
                      )}
                    </PickerSettingsKPI>
                  </>
                )}

                <Link
                  to="classify"
                  state={{
                    prevFrom: pathname
                  }}
                  className="flex items-center h-12 px-4 font-semibold text-gray-900 transition bg-white border rounded border-light dark:bg-transparent dark:border-dark-separator dark:text-graydark-800 hover:text-primary dark:hover:text-primary"
                >
                  Phân loại KPI
                </Link>

                {KPIDay !== 'ADV' && (
                  <>
                    {KPIDay === 'MON' && (
                      <Button
                        type="button"
                        className="relative flex items-center h-12 px-4 font-medium text-white transition rounded shadow-lg bg-success hover:bg-success focus:outline-none focus:shadow-none disabled:opacity-70"
                        onClick={() =>
                          insert(0, {
                            UserID: '',
                            Configs: [
                              {
                                StockID: '',
                                UserIDs: [],
                                Threshold1: '',
                                Threshold2: '',
                                ProdTypes: [{ value: -1, label: 'Tất cả' }],
                                BonusList: ''
                              }
                            ]
                          })
                        }
                      >
                        Thêm mới
                      </Button>
                    )}
                    <Button
                      hideText={updateKPIMutation.isLoading}
                      type="sumbit"
                      className="relative flex items-center w-32 h-12 px-4 font-medium text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                      loading={updateKPIMutation.isLoading}
                      disabled={updateKPIMutation.isLoading}
                    >
                      Lưu thay đổi
                    </Button>
                  </>
                )}
                {KPIDay === 'ADV' && (
                  <PickerKPIAdvanced>
                    {({ open }) => (
                      <Button
                        onClick={() => {
                          open()
                        }}
                        type="button"
                        className="relative flex items-center h-12 px-4 font-medium text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        Thêm mới cấu hình
                      </Button>
                    )}
                  </PickerKPIAdvanced>
                )}
              </div>
            </div>
            {KPIDay === 'MON' && (
              <>
                {isLoading && (
                  <div>
                    {Array(3)
                      .fill()
                      .map((_, index) => (
                        <div
                          className="mb-5 border border-gray-200 rounded-md shadow-sm dark:border-gray-800 last:mb-0"
                          key={index}
                        >
                          <div className="flex justify-between p-4 animate-pulse">
                            <div>
                              <div className="h-[50px] bg-gray-200 rounded-sm dark:bg-gray-700 w-72"></div>
                            </div>
                            <ChevronDoubleDownIcon className="w-5" />
                          </div>
                        </div>
                      ))}
                  </div>
                )}
                {!isLoading && (
                  <>
                    {fields &&
                      fields.map((item, index) => (
                        <Disclosure
                          as="div"
                          className="mb-5 overflow-hidden border border-gray-200 rounded-md shadow-sm dark:border-gray-800 last:mb-0"
                          key={item.id}
                        >
                          {({ open }) => (
                            <>
                              <div
                                className={clsx(
                                  'flex justify-between p-4 hover:bg-gray-100 dark:hover:bg-gray-800 dark:bg-dark-app',
                                  open && 'bg-gray-100'
                                )}
                              >
                                <div className="flex">
                                  <Controller
                                    name={`updateList[${index}].UserID`}
                                    control={control}
                                    render={({
                                      field: { ref, ...field },
                                      fieldState
                                    }) => (
                                      <SelectUserAdmin
                                        isDisabled={item.isDisabled}
                                        StockRoles={kpi_doanhso?.StockRolesAll}
                                        isClearable
                                        value={field.value}
                                        onChange={val => {
                                          field.onChange(val)
                                          setValue(
                                            `updateList[${index}].Configs`,
                                            [
                                              {
                                                StockID: '',
                                                UserIDs:
                                                  val?.value &&
                                                  val?.value !== -1 &&
                                                  val?.value !== -2
                                                    ? [val?.value]
                                                    : [],
                                                Threshold1: '',
                                                Threshold2: '',
                                                ProdTypes: [
                                                  { value: -1, label: 'Tất cả' }
                                                ],
                                                BonusList: ''
                                              }
                                            ]
                                          )
                                        }}
                                        className="select-control w-80"
                                        menuPortalTarget={document.body}
                                        menuPosition="fixed"
                                        styles={{
                                          menuPortal: base => ({
                                            ...base,
                                            zIndex: 9999
                                          })
                                        }}
                                        allOption={
                                          kpi_doanhso.IsStocks
                                            ? [
                                                {
                                                  value: -1,
                                                  label: 'Tất cả hệ thống'
                                                },
                                                {
                                                  value: -2,
                                                  label: 'Theo cơ sở'
                                                }
                                              ]
                                            : [
                                                {
                                                  value: -2,
                                                  label: 'Theo cơ sở'
                                                }
                                              ]
                                        }
                                        removes={watch().updateList.map(
                                          x => x?.UserID?.value || ''
                                        )}
                                      />
                                    )}
                                  />
                                  <div className="flex items-center ml-2">
                                    <button
                                      className="w-8 h-8 flex justify-center items-center text-white rounded-full cursor-pointer bg-danger hover:bg-dangerhv ml-1.5"
                                      type="button"
                                      onClick={() => remove(index)}
                                    >
                                      <XMarkIcon className="w-5" />
                                    </button>
                                  </div>
                                </div>
                                <Disclosure.Button className="flex items-center justify-center w-16">
                                  <ChevronDoubleDownIcon
                                    className={clsx(
                                      'w-5 transition-all',
                                      open && 'rotate-180'
                                    )}
                                  />
                                </Disclosure.Button>
                              </div>
                              <Disclosure.Panel>
                                <UserKPI indexUser={index} />
                              </Disclosure.Panel>
                            </>
                          )}
                        </Disclosure>
                      ))}
                    {(!fields || fields.length === 0) && (
                      <div className="flex flex-col items-center justify-center pt-10">
                        <img
                          className="max-w-sm"
                          src={toAbsoluteUrl('/assets/svg/sketchy/4.png')}
                          alt="Chưa có cấu hình"
                        />
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            {KPIDay === 'DAY' && (
              <KPIDaySettings isLoading={ConfigsKPIDay?.isLoading} />
            )}

            {KPIDay === 'DAYDS' && (
              <KPIDayDsSettings isLoading={ConfigsKPIDayDs?.isLoading} />
            )}
            {KPIDay === 'ADV' && <KPIAdvanced />}
          </form>
        </FormProvider>
      </div>
      <Outlet />
    </>
  )
}

export default SalesKPI
