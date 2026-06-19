import React from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import {
  SelectOriginalService,
  SelectProdsCombos
} from 'src/_ezs/partials/select'
import { Checkbox, InputNumber } from 'src/_ezs/partials/forms'
import { InformationCircleIcon, TrashIcon } from '@heroicons/react/24/outline'
import { Switch } from '@headlessui/react'
import clsx from 'clsx'
import Select from 'react-select'
import { useMutation } from '@tanstack/react-query'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import Swal from 'sweetalert2'
import moment from 'moment'
import { toast } from 'react-toastify'
import Tooltip from 'rc-tooltip'
import Disclosure from 'src/_ezs/partials/Disclosure'

const MaxOptions = [
  {
    label: 'Không giới hạn',
    value: '-1'
  },
  {
    label: 'Có giới hạn',
    value: '1'
  }
]

const MaxDateOptions = [
  {
    label: 'Bảo hành trọn đời',
    value: '-1'
  },
  {
    label: 'Có giới hạn',
    value: '1'
  }
]

let Options = [
  { label: 'Ngày kích hoạt', value: 'ngay_kich_hoat' },
  { label: 'Ngày mua hàng', value: 'ngay_mua_hang' },
  { label: 'Buổi đầu', value: 'buoi_dau' }
]

const SwitchFee = ({ i }) => {
  const { control, setValue } = useFormContext()

  const { GlobalConfig } = useLayout()

  const checkMutation = useMutation({
    mutationFn: async body => {
      let rs = await ProdsAPI.getProdSurchargeCard(body)
      return rs?.data?.data && rs?.data?.data.length > 0 ? rs?.data?.data : null
    }
  })

  let onSwitchFee = () => {
    if (!GlobalConfig?.Admin?.ppcd) return
    let NameFee = GlobalConfig?.Admin?.ppcd
    checkMutation.mutate(NameFee, {
      onSuccess: v => {
        let Free = v && v.find(x => x.text === NameFee)
        if (Free) {
          setValue(`Combo[${i}].addfee`, {
            ...Free,
            label: Free?.text,
            value: Free?.id
          })
        } else {
          let newValues = {
            Title_1: NameFee,
            IsPublic: '0',
            IsReady: 1,
            Type: '',
            Types: '',
            OnStocks: '*',
            Combo: '',
            IsService: 1,
            IsAddFee: 1,
            Bonus: '',
            IsDisplayPrice: '0',
            InDays: 365,
            IsMoney: false,
            IsNVL: false,
            BonusSale2: '',
            BonusSale2_1: '',
            DynamicID_1: '',
            StockUnit: 'Lần',
            PriceBase: '',
            Manu: '',
            Meta: '',
            PriceProduct: '',
            PriceProduct_1: '',
            BonusSaleJSON_1: [
              { Level: 'Thử việc', Salary: '' },
              { Level: 'Chính thức', Salary: '' },
              { Level: 'Chuyên viên', Salary: '' },
              { Level: 'Bác sĩ', Salary: '' },
              { Level: 'Chuyên gia', Salary: '' }
            ],
            BonusSale: '',
            BonusSale_1: '',
            KpiType: '',
            VAT: '',
            TIP: '',
            id: 0,
            Desc: '',
            Detail: '',
            PhotoList: [],
            _USERLEVEL: '',
            Status: '',
            RenewDate: moment().format('MM/DD/YYYY HH:mm'),
            Qty: '',
            TitleSEO: ''
          }

          Swal.fire({
            customClass: {
              confirmButton: '!bg-primary'
            },
            title: 'Tạo mới phụ phí ?',
            html: `Hiện tại chưa có ${NameFee}. Bạn có muốn tạo mới phụ phí này không ?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Tạo mới phụ phí',
            cancelButtonText: 'Đóng',
            reverseButtons: true,
            showLoaderOnConfirm: true,
            preConfirm: async () => {
              let rs = null

              let dataPost = {
                id: 0,
                '[Title]': '',
                '[IsPublic]': 0,
                '[IsReady]': 1,
                '[Type]': '',
                '[Types]': '',
                '[OnStocks]': '*',
                '[Combo]': '',
                '[IsService]': 1,
                '[IsAddFee]': 1,
                '[Bonus]': 0,
                '[IsDisplayPrice]': 1,
                '[InDays]': 365,
                '[IsMoney]': false,
                '[IsNVL]': false
              }

              var bodyFormInit = new FormData()
              for (const property in dataPost) {
                bodyFormInit.append(property, dataPost[property])
              }
              let { data: initial } = await ProdsAPI.getInitialProdId(
                bodyFormInit
              )
              if (initial?.data) {
                newValues.Type = initial?.data?.Type
                newValues.Types = initial?.data?.Types
                newValues.DynamicID_1 = initial?.data?.DynamicID_1

                var bodyFormData = new FormData()
                for (const property in newValues) {
                  if (property === 'id') {
                    bodyFormData.append(property, newValues[property])
                  } else if (typeof newValues[property] === 'object') {
                    bodyFormData.append(
                      `[${property}]`,
                      JSON.stringify(newValues[property])
                    )
                  } else if (property === 'Desc' || property === 'Detail') {
                    bodyFormData.append(
                      `[${property}]`,
                      encodeURI(newValues[property])
                    )
                  } else {
                    bodyFormData.append(`[${property}]`, newValues[property])
                  }
                }

                rs = await ProdsAPI.addEdit(bodyFormData)
              } else {
                rs = {
                  error: 'Không thể tạo DynamicID.'
                }
              }

              return rs
            },
            allowOutsideClick: () => !Swal.isLoading()
          }).then(result => {
            if (result.isConfirmed) {
              if (result?.value?.data?.data?.ID) {
                setValue(`Combo[${i}].addfee`, {
                  ...result?.value?.data?.data,
                  label: result?.value?.data?.data?.Title_1,
                  value: result?.value?.data?.data?.ID
                })
              } else {
                toast.error('Tạo mới phụ phí không thành công.')
              }
            }
          })
        }
      }
    })
  }

  //let { Combo } = watch()

  return (
    <>
      <div className="flex items-center gap-3">
        <Controller
          name={`Combo[${i}].isAddfee`}
          control={control}
          render={({ field: { ref, ...field }, fieldState }) => (
            <Switch
              checked={Boolean(field.value)}
              onChange={e => {
                field.onChange(Boolean(e))
                if (!e) {
                  setValue(`Combo[${i}].addfee`, null)
                } else {
                  onSwitchFee()
                }
              }}
              className={clsx(
                'relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2  focus-visible:ring-white/75',
                field.value ? 'bg-primary' : 'bg-[#d3d3d3]'
              )}
            >
              <span className="sr-only">Use setting</span>
              <span
                aria-hidden="true"
                className={clsx(
                  'pointer-events-none inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-lg ring-0 top-0 transition duration-200 ease-in-out',
                  field.value ? 'translate-x-[18px]' : 'translate-x-0'
                )}
              />
            </Switch>
          )}
        />

        <div className="flex items-center gap-2">
          <div className="text-[13px] text-gray-700">
            Cho phép chuyển đổi dịch vụ
          </div>
          <Tooltip
            overlayClassName="text-white dark:text-dark-light z-[1004]"
            placement="top"
            trigger={['hover']}
            overlay={
              <div className="px-3 py-2.5 bg-white dark:bg-dark-light rounded-sm shadow-lg text-gray-700 dark:text-graydark-800 max-w-[300px] text-center">
                Cho phép khách hàng chọn các dịch vụ từ 500.000đ trở xuống khi
                sử dụng. Trường hợp chọn các dịch vụ trên 500.000đ thì phải bù
                thêm chi phí qua phụ phí chuyển đổi dịch vụ ( 500.000 = giá trị
                buổi do bạn setup )
              </div>
            }
            align={{
              offset: [9, 0]
            }}
          >
            <div className="cursor-pointer">
              <InformationCircleIcon className="w-[22px] text-warning" />
            </div>
          </Tooltip>
        </div>
      </div>
      {/* {Combo[i].isAddfee && (
        <div className="mt-4">
          <div className="font-medium">Có thể chuyển qua</div>
          <div className="mt-1">
            <Controller
              name={`Combo[${i}].addfee`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <SelectProdsSurchargeCard
                  isLoading={checkMutation?.isLoading}
                  className="select-control"
                  isClearable
                  value={field.value || null}
                  onChange={val => {
                    field.onChange(val || null)
                  }}
                  placeholder="Chọn phụ phí"
                />
              )}
            />
          </div>
        </div>
      )} */}
    </>
  )
}

function RenderCombos({
  fieldsCombos,
  removeCombos,
  activeType,
  addMoreItemsToComboPrompt
}) {
  const { control, watch, clearErrors, setValue } = useFormContext()

  let { Combo } = watch()

  return (
    <div>
      {fieldsCombos &&
        fieldsCombos.map((item, i) => (
          <div
            className="border border-[#e5e5e5] rounded-lg mb-4 last:mb-0"
            key={item.id}
          >
            <Disclosure initialState={false}>
              {({ isOpen, toggle }) => (
                <div className="flex flex-wrap gap-4 p-5">
                  <div className="flex-1">
                    <Controller
                      name={`Combo[${i}].Id`}
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <>
                          <SelectProdsCombos
                            isAdvanced={isOpen}
                            className={clsx(
                              'select-control',
                              fieldState.invalid && 'select-control-error'
                            )}
                            isClearable
                            value={field.value}
                            onChange={val => {
                              if (fieldState.invalid) {
                                clearErrors(`Combo[${i}].Id`)
                              }
                              let ContextJSON = val?.ContextJSON
                                ? JSON.parse(val?.ContextJSON)
                                : null

                              field.onChange(val)

                              setValue(
                                `Combo[${i}].IsNail`,
                                val?.IsService && ContextJSON?.IsNail
                                  ? true
                                  : false
                              )

                              if (val) {
                                setValue(`Combo[${i}].qty`, 1)
                                if (val?.IsService) {
                                  setValue(`Combo[${i}].isService`, 1)
                                } else {
                                  setValue(`Combo[${i}].baohanh`, {
                                    bh: false,
                                    luong_bh: '',
                                    tg_bh: '-1',
                                    slg_bh_toi_da: '-1',
                                    tinh_han_bh: 'ngay_kich_hoat',
                                    unlimit: []
                                  })
                                }
                              } else {
                                setValue(`Combo[${i}].qty`, '')
                                setValue(`Combo[${i}].price`, '')
                                setValue(`Combo[${i}].isService`, 0)
                                setValue(`Combo[${i}].isAddfee`, false)
                                setValue(`Combo[${i}].addfee`, null)
                                setValue(`Combo[${i}].baohanh`, {
                                  bh: false,
                                  luong_bh: '',
                                  tg_bh: '-1',
                                  slg_bh_toi_da: '-1',
                                  tinh_han_bh: 'ngay_kich_hoat',
                                  unlimit: []
                                })
                              }
                            }}
                            placeholder="Nhập tên mặt hàng"
                          />
                          {/* {!item?.isOptions ? (
                            <>
                              <SelectProdsCombos
                                isAdvanced={isOpen}
                                className={clsx(
                                  'select-control',
                                  fieldState.invalid && 'select-control-error'
                                )}
                                isClearable
                                value={field.value}
                                onChange={val => {
                                  if (fieldState.invalid) {
                                    clearErrors(`Combo[${i}].Id`)
                                  }
                                  field.onChange(val)
                                  if (val) {
                                    setValue(`Combo[${i}].qty`, 1)
                                    if (val?.IsService) {
                                      setValue(`Combo[${i}].isService`, 1)
                                    } else {
                                      setValue(`Combo[${i}].baohanh`, {
                                        bh: false,
                                        luong_bh: '',
                                        tg_bh: '-1',
                                        slg_bh_toi_da: '-1',
                                        tinh_han_bh: 'ngay_kich_hoat',
                                        unlimit: []
                                      })
                                    }
                                  } else {
                                    setValue(`Combo[${i}].qty`, '')
                                    setValue(`Combo[${i}].price`, '')
                                    setValue(`Combo[${i}].isService`, 0)
                                    setValue(`Combo[${i}].isAddfee`, false)
                                    setValue(`Combo[${i}].addfee`, null)
                                    setValue(`Combo[${i}].baohanh`, {
                                      bh: false,
                                      luong_bh: '',
                                      tg_bh: '-1',
                                      slg_bh_toi_da: '-1',
                                      tinh_han_bh: 'ngay_kich_hoat',
                                      unlimit: []
                                    })
                                  }
                                }}
                                placeholder="Nhập tên mặt hàng"
                              />
                            </>
                          ) : (
                            <>
                              <SelectOriginalService
                                className={clsx(
                                  'select-control',
                                  fieldState.invalid && 'select-control-error'
                                )}
                                isClearable
                                value={field.value}
                                onChange={val => {
                                  if (fieldState.invalid) {
                                    clearErrors(`Combo[${i}].Id`)
                                  }
                                  field.onChange(val)
                                  if (val) {
                                    setValue(`Combo[${i}].qty`, 1)
                                    if (val?.IsService) {
                                      setValue(`Combo[${i}].isService`, 1)
                                    } else {
                                      setValue(`Combo[${i}].baohanh`, {
                                        bh: false,
                                        luong_bh: '',
                                        tg_bh: '-1',
                                        slg_bh_toi_da: '-1',
                                        tinh_han_bh: 'ngay_kich_hoat',
                                        unlimit: []
                                      })
                                    }
                                  } else {
                                    setValue(`Combo[${i}].qty`, '')
                                    setValue(`Combo[${i}].price`, '')
                                    setValue(`Combo[${i}].isService`, 0)
                                    setValue(`Combo[${i}].isAddfee`, false)
                                    setValue(`Combo[${i}].addfee`, null)
                                    setValue(`Combo[${i}].baohanh`, {
                                      bh: false,
                                      luong_bh: '',
                                      tg_bh: '-1',
                                      slg_bh_toi_da: '-1',
                                      tinh_han_bh: 'ngay_kich_hoat',
                                      unlimit: []
                                    })
                                  }
                                  if (activeType && i === 0) {
                                    setValue(
                                      'Type',
                                      val
                                        ? {
                                            label: val?.TypeTitle,
                                            value: val?.Type
                                          }
                                        : ''
                                    )
                                  }
                                }}
                                placeholder="Nhập tên mặt hàng"
                              />
                            </>
                          )} */}
                        </>
                      )}
                    />
                  </div>
                  <div className="w-[120px]">
                    <Controller
                      name={`Combo[${i}].qty`}
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <div className="relative">
                          <InputNumber
                            className="pl-3.5 pr-12 py-3 font-medium placeholder:font-normal"
                            errorMessageForce={fieldState.invalid}
                            placeholder="SL"
                            value={field.value}
                            onValueChange={val => {
                              field.onChange(
                                typeof val.floatValue !== 'undefined'
                                  ? val.floatValue
                                  : ''
                              )
                            }}
                            allowNegative={false}
                            // isAllowed={inputObj => {
                            //   const { floatValue } = inputObj
                            //   if (floatValue < 0) return
                            //   return true
                            // }}
                          />
                          {Combo && Combo[i]?.isService === 1 && (
                            <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-xs pointer-events-none text-muted2">
                              Buổi
                            </div>
                          )}
                        </div>
                      )}
                    />
                  </div>

                  {((Combo && Combo.length > 1) || Combo[i]?.isAddfee) && (
                    <div className="w-[200px]">
                      <Controller
                        name={`Combo[${i}].price`}
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div className="relative">
                            <InputNumber
                              thousandSeparator={true}
                              errorMessageForce={fieldState.invalid}
                              placeholder={
                                fieldsCombos.length === 1
                                  ? 'Giá buổi tự tính'
                                  : 'Giá buổi theo Combo'
                              }
                              value={field.value}
                              onValueChange={val => {
                                field.onChange(
                                  typeof val.floatValue !== 'undefined'
                                    ? val.floatValue
                                    : ''
                                )
                              }}
                              allowNegative={false}
                              isAllowed={inputObj => {
                                const { floatValue } = inputObj
                                if (floatValue < 0) return
                                return true
                              }}
                              disabled={
                                !Combo[i]?.isAddfee && fieldsCombos.length === 1
                              }
                            />
                          </div>
                        )}
                      />
                    </div>
                  )}

                  <div
                    className="min-w-12 w-12 h-12 bg-[#f6f6f6] rounded flex items-center justify-center cursor-pointer text-danger"
                    onClick={() => removeCombos(i)}
                  >
                    <TrashIcon className="w-5" />
                  </div>
                  {addMoreItemsToComboPrompt && (
                    <div className="flex items-center justify-between w-full gap-2.5">
                      <div>
                        <Checkbox
                          labelText={addMoreItemsToComboPrompt}
                          id="addMoreItemsToComboPrompt"
                          labelClassName="text-[13px] pl-2 font-light text-muted2"
                          className="checked:!bg-primary border-0"
                          checked={isOpen}
                          onChange={event => {
                            toggle()
                          }}
                        />
                      </div>
                      {Combo && Combo[i]?.isService === 1 && (
                        <div className="flex gap-4">
                          <div className="flex items-center gap-3">
                            <Controller
                              name={`Combo[${i}].baohanh.bh`}
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <Switch
                                  checked={field.value}
                                  onChange={e => {
                                    field.onChange(e)
                                  }}
                                  className={clsx(
                                    'relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2  focus-visible:ring-white/75',
                                    field.value ? 'bg-primary' : 'bg-[#d3d3d3]'
                                  )}
                                >
                                  <span className="sr-only">Use setting</span>
                                  <span
                                    aria-hidden="true"
                                    className={clsx(
                                      'pointer-events-none inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-lg ring-0 top-0 transition duration-200 ease-in-out',
                                      field.value
                                        ? 'translate-x-[18px]'
                                        : 'translate-x-0'
                                    )}
                                  />
                                </Switch>
                              )}
                            />

                            <div className="text-[13px] text-gray-700 font-number">
                              Dịch vụ có bảo hành
                            </div>
                          </div>
                          <SwitchFee i={i} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </Disclosure>
            {Combo && Combo[i]?.isService === 1 && (
              <>
                {Combo[i].baohanh.bh && (
                  <div className="grid grid-cols-2 col-span-2 gap-4 px-5 pb-5 mt-2">
                    <div>
                      <div className="mb-1 font-number">Lương bảo hành</div>
                      <div>
                        <Controller
                          name={`Combo[${i}].baohanh.luong_bh`}
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <div className="relative">
                              <InputNumber
                                thousandSeparator={true}
                                errorMessageForce={fieldState.invalid}
                                placeholder="Nhập số tiền"
                                value={field.value}
                                onValueChange={val => {
                                  field.onChange(
                                    typeof val.floatValue !== 'undefined'
                                      ? val.floatValue
                                      : ''
                                  )
                                }}
                              />
                            </div>
                          )}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 font-number">
                        Cách tính hạn bảo hành
                      </div>
                      <div>
                        <Controller
                          name={`Combo[${i}].baohanh.tinh_han_bh`}
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <Select
                              onChange={val => field.onChange(val?.value || '')}
                              className="flex-1 select-control"
                              value={Options.filter(
                                x => x.value === field?.value
                              )}
                              classNamePrefix="select"
                              options={Options || []}
                              placeholder="Chọn cách tính"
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
                    <div>
                      <div className="mb-1 font-number">Số ngày bảo hành</div>
                      <div className="flex gap-3">
                        <Controller
                          name={`Combo[${i}].baohanh.max_bh`}
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <>
                              <Select
                                menuPortalTarget={document.body}
                                menuPosition="fixed"
                                styles={{
                                  menuPortal: base => ({
                                    ...base,
                                    zIndex: 9999
                                  })
                                }}
                                onChange={val => {
                                  field.onChange(val?.value || '')

                                  setValue(
                                    `Combo[${i}].baohanh.tg_bh`,
                                    val?.value === '1' ? 365 : ''
                                  )
                                }}
                                className="flex-1 select-control"
                                value={MaxDateOptions.filter(
                                  x => x.value === field?.value
                                )}
                                classNamePrefix="select"
                                options={MaxDateOptions || []}
                                placeholder="Chọn loại"
                                noOptionsMessage={() => 'Không có dữ liệu'}
                              />
                            </>
                          )}
                        />
                        {Combo[i].baohanh.max_bh !== '-1' && (
                          <Controller
                            name={`Combo[${i}].baohanh.tg_bh`}
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <>
                                <div className="relative w-[140px]">
                                  <InputNumber
                                    className="pl-3.5 pr-12 py-3 font-medium placeholder:font-normal"
                                    thousandSeparator={false}
                                    errorMessageForce={fieldState.invalid}
                                    placeholder="Số ngày"
                                    value={field.value}
                                    onValueChange={val => {
                                      field.onChange(
                                        typeof val.floatValue !== 'undefined'
                                          ? val.floatValue
                                          : ''
                                      )
                                    }}
                                    disabled={field.value === '-1'}
                                  />
                                  <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-xs pointer-events-none text-muted2">
                                    Ngày
                                  </div>
                                </div>
                              </>
                            )}
                          />
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 font-number">Số buổi bảo hành</div>
                      <div className="flex gap-3">
                        <Controller
                          name={`Combo[${i}].baohanh.max_buoi`}
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <>
                              <Select
                                menuPortalTarget={document.body}
                                menuPosition="fixed"
                                styles={{
                                  menuPortal: base => ({
                                    ...base,
                                    zIndex: 9999
                                  })
                                }}
                                onChange={val => {
                                  field.onChange(val?.value || '')
                                  if (val?.value !== '-1') {
                                    setValue(
                                      `Combo[${i}].baohanh.slg_bh_toi_da`,
                                      1
                                    )
                                  } else {
                                    setValue(
                                      `Combo[${i}].baohanh.slg_bh_toi_da`,
                                      -1
                                    )
                                  }
                                }}
                                className="flex-1 select-control"
                                value={MaxOptions.filter(
                                  x => x.value === field?.value
                                )}
                                classNamePrefix="select"
                                options={MaxOptions || []}
                                placeholder="Chọn loại"
                                noOptionsMessage={() => 'Không có dữ liệu'}
                              />
                            </>
                          )}
                        />
                        {Combo[i].baohanh.max_buoi !== '-1' && (
                          <Controller
                            name={`Combo[${i}].baohanh.slg_bh_toi_da`}
                            control={control}
                            render={({
                              field: { ref, ...field },
                              fieldState
                            }) => (
                              <>
                                <div className="relative w-[140px]">
                                  <InputNumber
                                    className="pl-3.5 pr-12 py-3 font-medium placeholder:font-normal"
                                    thousandSeparator={false}
                                    errorMessageForce={fieldState.invalid}
                                    placeholder="Số ngày"
                                    value={field.value}
                                    onValueChange={val => {
                                      field.onChange(
                                        typeof val.floatValue !== 'undefined'
                                          ? val.floatValue
                                          : ''
                                      )
                                    }}
                                    disabled={field.value === '-1'}
                                  />

                                  <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full text-xs pointer-events-none text-muted2">
                                    Buổi
                                  </div>
                                </div>
                              </>
                            )}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ))}
    </div>
  )
}

export default RenderCombos
