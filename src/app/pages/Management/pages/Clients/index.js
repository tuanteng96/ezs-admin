import { CheckIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { FunnelIcon } from '@heroicons/react/24/solid'
import React from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useAuth } from 'src/_ezs/core/Auth'
import { Button } from 'src/_ezs/partials/button'
import { Input } from 'src/_ezs/partials/forms'
import {
  SelectClientGroup,
  SelectOriginalService,
  SelectProds,
  SelectStocks,
  SelectTypeGenerate
} from 'src/_ezs/partials/select'
import Select from 'react-select'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import clsx from 'clsx'

const DateOptions = [
  {
    label: 'Hôm nay',
    value: 'today'
  },
  {
    label: 'Hôm qua',
    value: 'yesterday'
  },
  {
    label: 'Tuần này',
    value: 'this_week'
  },
  {
    label: 'Tháng này',
    value: 'this_month'
  },
  {
    label: 'Năm nay',
    value: 'this_year'
  },
  {
    label: 'Tùy chọn ngày',
    value: 'custom'
  }
]

let TypeAdvancedOptions = [
  {
    label: 'Theo sản phẩm, dịch vụ đã mua',
    value: 1
  },
  {
    label: 'Theo Dịch vụ sử dụng',
    value: 2
  },
  {
    label: 'Theo chi tiêu',
    value: 3
  },
  {
    label: 'Theo công nợ',
    value: 4
  },
  {
    label: 'Lâu không đến',
    value: 5
  }
]

function ManagementClients(props) {
  let { auth } = useAuth()
  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      TypeAdvanced: ''
    }
  })
  return (
    <div className="flex flex-col h-full sm:p-5 p-4 max-w-[1920px] mx-auto font-number">
      <div className="flex flex-col w-[370px] bg-white border border-[#e2e8f0] rounded-2xl shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] h-full py-5">
        <div className="border-b border-[#e2e8f0] flex gap-1.5 pb-4 text-primary px-5">
          <FunnelIcon className="w-5" />
          <div className="font-semibold uppercase">Bộ lọc tìm kiếm</div>
        </div>
        <div className="p-5 overflow-auto grow">
          <div className="flex flex-col gap-4">
            <div>
              <div className="mb-px text-sm">Từ khóa tìm kiếm</div>
              <div>
                <Controller
                  name="Key"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <div className="relative">
                      <div className="absolute top-0 left-0 z-10 flex items-center justify-center h-full pointer-events-none w-11 text-muted">
                        <MagnifyingGlassIcon className="w-5" />
                      </div>
                      <Input
                        className="pl-11"
                        placeholder="Nhập tên hoặc số điện thoại"
                        autoComplete="off"
                        type="text"
                        {...field}
                      />
                    </div>
                  )}
                />
              </div>
            </div>
            <div>
              <div className="mb-px text-sm">Cơ sở / Chi nhánh</div>
              <Controller
                name={`StockID`}
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <SelectStocks
                    isClearable={false}
                    StockRoles={
                      auth?.Stocks
                        ? auth?.Stocks.map(x => ({
                            label: x.ID === 778 ? 'Tất cả cơ sở' : x.Title,
                            value: x.ID
                          }))
                        : []
                    }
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
            <div>
              <div className="mb-px text-sm">Nhóm thành viên</div>
              <Controller
                name={`GroupMemberID`}
                control={control}
                render={({ field, fieldState }) => (
                  <SelectClientGroup
                    placeholder="Chọn nhóm thành viên"
                    className="select-control"
                    menuPosition="fixed"
                    styles={{
                      menuPortal: base => ({
                        ...base,
                        zIndex: 9999
                      })
                    }}
                    menuPortalTarget={document.body}
                    isClearable
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>
            <div>
              <div>
                <div className="mb-px text-sm">Sinh nhật</div>
                <Controller
                  name="KpiType"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <SelectTypeGenerate
                      appendOption={[
                        { label: 'Tự nhập Ngày/Tháng/Năm', value: -1 }
                      ]}
                      label="Tháng"
                      Total={12}
                      placeholder="Chọn tháng sinh nhật"
                      isClearable
                      value={field.value}
                      onChange={val => {
                        field.onChange(val)
                      }}
                      className="select-control"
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
              <div className="grid grid-cols-3 gap-3 mt-3">
                <div>
                  <div>
                    <Controller
                      name="Key"
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <Input
                          placeholder="DD"
                          autoComplete="off"
                          type="text"
                          {...field}
                        />
                      )}
                    />
                  </div>
                </div>
                <div>
                  <div>
                    <Controller
                      name="Key"
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <Input
                          placeholder="MM"
                          autoComplete="off"
                          type="text"
                          {...field}
                        />
                      )}
                    />
                  </div>
                </div>
                <div>
                  <div>
                    <Controller
                      name="Key"
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <Input
                          placeholder="YYYY"
                          autoComplete="off"
                          type="text"
                          {...field}
                        />
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div>
              <div>
                <div className="mb-1 text-sm">Ngày tạo</div>
                <Controller
                  name="KpiType"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <Select
                      options={DateOptions}
                      classNamePrefix="select"
                      placeholder="Chọn ngày"
                      isClearable
                      value={field.value}
                      onChange={val => {
                        field.onChange(val)
                      }}
                      className="select-control"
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
              <div className="grid grid-cols-2 gap-3 mt-3">
                <Controller
                  name="CreateDate"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <InputDatePicker
                      placeholderText="Từ ngày"
                      autoComplete="off"
                      onChange={field.onChange}
                      selected={field.value ? new Date(field.value) : null}
                      {...field}
                      dateFormat="dd/MM/yyyy"
                    />
                  )}
                />
                <Controller
                  name="CreateDate"
                  control={control}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <InputDatePicker
                      placeholderText="Đến ngày"
                      autoComplete="off"
                      onChange={field.onChange}
                      selected={field.value ? new Date(field.value) : null}
                      {...field}
                      dateFormat="dd/MM/yyyy"
                    />
                  )}
                />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 mt-5">
            <Controller
              name="TypeAdvanced"
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <>
                  {TypeAdvancedOptions.map((item, index) => (
                    <div
                      className="border border-[oklch(92%_0.004_286.32)] rounded overflow-hidden shadow-[0_1px_2px_0_color-mix(in_oklab,rgba(0,0,0,0.05)_100%,transparent)]"
                      key={index}
                    >
                      <div
                        className={clsx(
                          'flex items-center gap-2.5 px-4 py-3.5 cursor-pointer hover:bg-[oklch(96.7%_0.003_264.542)] transition-all group',
                          field.value === item.value &&
                            '!bg-[oklch(96.7%_0.003_264.542)]'
                        )}
                        onClick={() =>
                          field.onChange(
                            item?.value === field.value ? '' : item?.value
                          )
                        }
                      >
                        <div
                          className={clsx(
                            'w-[22px] h-[22px] rounded group-hover:bg-white relative',
                            field.value === item.value
                              ? '!bg-primary'
                              : 'bg-gray-200'
                          )}
                        >
                          <CheckIcon
                            className={clsx(
                              'absolute w-5 text-white top-px left-px',
                              field.value === item.value
                                ? 'opacity-100'
                                : 'opacity-0'
                            )}
                          />
                        </div>
                        <div className="text-sm font-medium">{item.label}</div>
                      </div>
                      <div className="flex flex-col gap-4 p-4">
                        <div>
                          <div className="text-sm">Sản phẩm, dịch vụ, ...</div>
                          <div className="mt-1">
                            <Controller
                              name="ProdID"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <SelectProds
                                  isClearable
                                  placeholder="Chọn sản phẩm, dịch vụ ..."
                                  value={field.value}
                                  onChange={val => {
                                    field.onChange(val)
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
                                  Params={
                                    {
                                      //StockID: StockIDs
                                    }
                                  }
                                  menuPortalTarget={document.body}
                                  errorMessageForce={fieldState?.invalid}
                                  errorMessage={fieldState?.error?.message}
                                />
                              )}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="text-sm">Dịch vụ gốc</div>
                          <div className="mt-1">
                            <Controller
                              name="ProdID"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <SelectOriginalService
                                  className={clsx(
                                    'select-control',
                                    fieldState.invalid && 'select-control-error'
                                  )}
                                  isClearable
                                  value={field.value}
                                  onChange={val => {
                                    field.onChange(val)
                                  }}
                                  placeholder="Nhập tên mặt hàng"
                                />
                              )}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="text-sm">Thẻ dịch vụ</div>
                          <div className="mt-1">
                            <Controller
                              name="ProdID"
                              control={control}
                              render={({
                                field: { ref, ...field },
                                fieldState
                              }) => (
                                <SelectProds
                                  isClearable
                                  placeholder="Chọn thẻ dịch vụ"
                                  value={field.value}
                                  onChange={val => {
                                    field.onChange(val)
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
                                  Params={{
                                    cates: '795'
                                    //StockID: StockIDs
                                  }}
                                  menuPortalTarget={document.body}
                                  errorMessageForce={fieldState?.invalid}
                                  errorMessage={fieldState?.error?.message}
                                />
                              )}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            />
          </div>
        </div>
        <div className="px-5 border-t border-[#e2e8f0] pt-4">
          <button
            type="submit"
            className="relative flex items-center justify-center w-full gap-2 px-4 font-medium text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
          >
            <MagnifyingGlassIcon className="w-5" />
            Tìm kiếm ngay
          </button>
        </div>
      </div>
    </div>
  )
}

export default ManagementClients
