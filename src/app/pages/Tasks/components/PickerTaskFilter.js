import React, { Fragment, useEffect, useState } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import moment from 'moment'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import Select from 'react-select'
import { useAuth } from 'src/_ezs/core/Auth'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { SelectStocks } from 'src/_ezs/partials/select/SelectStocks'
import { Input } from 'src/_ezs/partials/forms/input/Input'
import { SelectTaskTags } from 'src/_ezs/partials/select/SelectTaskTags'
import { SelectUserParams } from 'src/_ezs/partials/select/SelectUserParams'
import { Button } from 'src/_ezs/partials/button'

export const getToDoMonthRange = (date = new Date()) => {
  const month = moment(date)
  return {
    FromDate: month.clone().startOf('month').format('YYYY-MM-DD HH:mm:ss'),
    ToDate: month.clone().endOf('month').format('YYYY-MM-DD HH:mm:ss')
  }
}

const taskStatuses = [
  { value: 'CONG_KHAI', label: 'Đang áp dụng' },
  { value: 'NHAP', label: 'Chưa áp dụng' }
]

const schema = yup.object({
  From: yup.date().nullable().required('Vui lòng chọn từ ngày.'),
  To: yup
    .date()
    .nullable()
    .required('Vui lòng chọn đến ngày.')
    .test(
      'date-range',
      'Đến ngày phải bằng hoặc sau từ ngày.',
      function (value) {
        return !value || !this.parent.From || value >= this.parent.From
      }
    )
})

function readRange(fromDate, toDate) {
  const from = moment(fromDate, 'YYYY-MM-DD HH:mm:ss', true)
  const to = moment(toDate, 'YYYY-MM-DD HH:mm:ss', true)
  return {
    From: from.isValid() ? from.startOf('day').toDate() : null,
    To: to.isValid() ? to.startOf('day').toDate() : null
  }
}

export default function PickerTaskFilter({
  children,
  isAssigned = false,
  filters = {},
  receiverUsers,
  fromDate,
  toDate,
  onApply
}) {
  const [visible, setVisible] = useState(false)
  const { CrStocks } = useAuth() || {}
  const { usertodo_usertodo } = useRoles('usertodo_usertodo')
  const stockID = String(filters.StockID ?? CrStocks?.ID ?? '')
  const title = filters.Title || ''
  const tags = filters.Tags || ''
  const receiverIDs = filters.ReceiverUserIDs || ''
  const status = filters.Status || ''
  const readValues = () => {
    const receivers = Array.isArray(receiverUsers) ? receiverUsers : []
    return {
      ...readRange(fromDate, toDate),
      Title: title,
      StockID: stockID,
      Tags: tags
        .split(',')
        .filter(Boolean)
        .map(name => ({ label: name, value: name })),
      ReceiverUserIDs: receiverIDs
        .split(',')
        .filter(Boolean)
        .map(
          id =>
            receivers.find(option => String(option.value) === id) || {
              value: id,
              label: id
            }
        ),
      Status: status
    }
  }
  const { control, reset, handleSubmit, watch, setValue } = useForm({
    defaultValues: readValues(),
    resolver: yupResolver(schema)
  })
  const from = watch('From')
  const selectedStockID = watch('StockID')
  useEffect(() => {
    reset(readValues())
    // Only applied filter changes reset the draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    fromDate,
    toDate,
    title,
    stockID,
    tags,
    receiverIDs,
    receiverUsers,
    status,
    reset
  ])

  const onSubmit = values => {
    onApply({
      FromDate: moment(values.From)
        .startOf('day')
        .format('YYYY-MM-DD HH:mm:ss'),
      ToDate: moment(values.To).endOf('day').format('YYYY-MM-DD HH:mm:ss'),
      Title: values.Title.trim(),
      StockID: values.StockID === '' ? '' : Number(values.StockID),
      Tags: values.Tags.map(option => option.value).join(','),
      ReceiverUserIDs: values.ReceiverUserIDs.map(option => option.value).join(
        ','
      ),
      ReceiverUsers: values.ReceiverUserIDs,
      ...(isAssigned ? { Status: values.Status } : {})
    })
    setVisible(false)
  }

  return (
    <>
      {children({
        open: () => {
          reset(readValues())
          setVisible(true)
        }
      })}
      <Transition show={visible} as={Fragment}>
        <Dialog onClose={() => setVisible(false)} className="relative z-[1003]">
          <Transition.Child
            as={Fragment}
            enter="transition-opacity duration-200 motion-reduce:duration-0"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity duration-150 motion-reduce:duration-0"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div
              className="fixed inset-0 bg-black/[.2] dark:bg-black/[.4]"
              aria-hidden="true"
            />
          </Transition.Child>
          <div className="fixed inset-0 flex items-center justify-center px-4 py-8">
            <Transition.Child
              as={Fragment}
              enter="transition duration-200 ease-out motion-reduce:duration-0"
              enterFrom="opacity-0 translate-y-6 motion-reduce:translate-y-0"
              enterTo="opacity-100 translate-y-0"
              leave="transition duration-150 ease-in motion-reduce:duration-0"
              leaveFrom="opacity-100 translate-y-0"
              leaveTo="opacity-0 translate-y-6 motion-reduce:translate-y-0"
            >
              <Dialog.Panel className="flex flex-col w-[500px] max-w-full max-h-[calc(100dvh-4rem)] overflow-hidden bg-white rounded shadow-lg font-number dark:bg-dark-aside dark:text-white">
                <div className="relative px-5 py-4 border-b border-separator dark:border-dark-separator shrink-0">
                  <Dialog.Title className="pr-10 text-2xl font-bold">
                    Bộ lọc
                  </Dialog.Title>
                  <button
                    type="button"
                    aria-label="Đóng bộ lọc"
                    onClick={() => setVisible(false)}
                    className="absolute flex items-center justify-center w-12 h-12 -translate-y-1/2 rounded right-2 top-1/2 hover:bg-gray-100 dark:hover:bg-dark-light"
                  >
                    <XMarkIcon className="w-8 h-8" aria-hidden="true" />
                  </button>
                </div>
                <form
                  aria-label="Lọc ngày công việc"
                  onSubmit={handleSubmit(onSubmit)}
                  className="flex flex-col min-h-0 overflow-hidden"
                >
                  <div className="flex flex-col gap-3.5 p-5 overflow-y-auto">
                    <div>
                      <label htmlFor="todo-filter-Title" className="block mb-1">
                        {isAssigned ? 'Tên công việc' : 'Tên kế hoạch'}
                      </label>
                      <Controller
                        name="Title"
                        control={control}
                        render={({ field: { ref, ...field } }) => (
                          <Input
                            {...field}
                            id="todo-filter-Title"
                            placeholder={
                              isAssigned
                                ? 'Nhập tên công việc'
                                : 'Nhập tên kế hoạch'
                            }
                          />
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { name: 'From', label: 'Từ ngày' },
                        { name: 'To', label: 'Đến ngày' }
                      ].map(item => (
                        <div key={item.name} className="min-w-0">
                          <label
                            htmlFor={`todo-filter-${item.name}`}
                            onClick={event => event.preventDefault()}
                            className="block mb-1"
                          >
                            {item.label}
                          </label>
                          <Controller
                            name={item.name}
                            control={control}
                            render={({
                              field: { ref, value, ...field },
                              fieldState
                            }) => (
                              <>
                                <div
                                  className={
                                    fieldState.invalid
                                      ? '[&_input]:!border-danger'
                                      : ''
                                  }
                                >
                                  <InputDatePicker
                                    {...field}
                                    id={`todo-filter-${item.name}`}
                                    selected={value}
                                    dateFormat="dd/MM/yyyy"
                                    placeholderText="Chọn ngày"
                                    minDate={
                                      item.name === 'To' ? from : undefined
                                    }
                                    calendarClassName="!font-number [&_*]:!font-number"
                                    aria-invalid={fieldState.invalid}
                                    aria-describedby={
                                      fieldState.error
                                        ? `todo-filter-${item.name}-error`
                                        : undefined
                                    }
                                  />
                                </div>
                                {fieldState.error && (
                                  <p
                                    role="alert"
                                    id={`todo-filter-${item.name}-error`}
                                    className="mt-1 text-sm text-danger"
                                  >
                                    {fieldState.error.message}
                                  </p>
                                )}
                              </>
                            )}
                          />
                        </div>
                      ))}
                    </div>
                    <div>
                      <label
                        htmlFor="todo-filter-StockID"
                        className="block mb-1"
                      >
                        Cơ sở
                      </label>
                      <Controller
                        name="StockID"
                        control={control}
                        render={({ field }) => (
                          <SelectStocks
                            inputId="todo-filter-StockID"
                            name={field.name}
                            value={field.value}
                            onBlur={field.onBlur}
                            onChange={option => {
                              if (!option) return
                              const nextStockID = String(option.value)
                              if (nextStockID === field.value) return
                              field.onChange(nextStockID)
                              setValue('ReceiverUserIDs', [], {
                                shouldDirty: true
                              })
                            }}
                            StockRoles={
                              usertodo_usertodo?.StockRolesSystem || []
                            }
                            isClearable={false}
                            placeholder="Chọn cơ sở"
                            className="select-control font-number"
                            classNamePrefix="select"
                            menuPosition="fixed"
                            menuPortalTarget={document.body}
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999,
                                fontFamily: 'Inter, sans-serif'
                              })
                            }}
                          />
                        )}
                      />
                    </div>
                    <div>
                      <label htmlFor="todo-filter-Tags" className="block mb-1">
                        Phân loại
                      </label>
                      <Controller
                        name="Tags"
                        control={control}
                        render={({ field }) => (
                          <SelectTaskTags
                            inputId="todo-filter-Tags"
                            name={field.name}
                            value={field.value}
                            onChange={options => field.onChange(options || [])}
                            onBlur={field.onBlur}
                            isMulti
                            isClearable
                          />
                        )}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="todo-filter-Receivers"
                        className="block mb-1"
                      >
                        Nhân viên
                      </label>
                      <Controller
                        name="ReceiverUserIDs"
                        control={control}
                        render={({ field }) => (
                          <SelectUserParams
                            inputId="todo-filter-Receivers"
                            name={field.name}
                            value={field.value}
                            onChange={options => field.onChange(options || [])}
                            onBlur={field.onBlur}
                            StockID={selectedStockID || CrStocks?.ID || ''}
                            params={{
                              cmd: 'user',
                              crstockid: selectedStockID || CrStocks?.ID || '',
                              includeGlobalUsers:
                                Number(selectedStockID || CrStocks?.ID) === 778
                                  ? 1
                                  : ''
                            }}
                            loadOptionsOnMenuOpen
                            isMulti
                            isClearable
                            placeholder="Chọn nhân viên"
                            className="select-control font-number"
                            classNamePrefix="select"
                            menuPosition="fixed"
                            menuPortalTarget={document.body}
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999,
                                fontFamily: 'Inter, sans-serif'
                              })
                            }}
                          />
                        )}
                      />
                    </div>
                    {isAssigned && (
                      <div>
                        <label
                          htmlFor="todo-filter-Status"
                          className="block mb-1"
                        >
                          Trạng thái
                        </label>
                        <Controller
                          name="Status"
                          control={control}
                          render={({ field }) => (
                            <Select
                              inputId="todo-filter-Status"
                              name={field.name}
                              value={
                                taskStatuses.find(
                                  option => option.value === field.value
                                ) || null
                              }
                              onChange={option =>
                                field.onChange(option?.value || '')
                              }
                              onBlur={field.onBlur}
                              options={taskStatuses}
                              isClearable
                              placeholder="Tất cả trạng thái"
                              noOptionsMessage={() => 'Không có dữ liệu'}
                              className="select-control font-number"
                              classNamePrefix="select"
                              menuPosition="fixed"
                              menuPortalTarget={document.body}
                              styles={{
                                menuPortal: base => ({
                                  ...base,
                                  zIndex: 9999,
                                  fontFamily: 'Inter, sans-serif'
                                })
                              }}
                            />
                          )}
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator shrink-0">
                    <Button
                      type="button"
                      onClick={() => setVisible(false)}
                      className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800"
                    >
                      Hủy
                    </Button>
                    <Button
                      type="submit"
                      className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11"
                    >
                      Tìm kiếm
                    </Button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition>
    </>
  )
}
