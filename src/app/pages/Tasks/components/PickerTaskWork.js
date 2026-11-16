import React, { Fragment, useState } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import ToDoAPI from 'src/_ezs/api/todo.api'
import { yupResolver } from '@hookform/resolvers/yup'
import { toast } from 'react-toastify'
import * as yup from 'yup'
import Select from 'react-select'
import moment from 'moment'
import { useAuth } from 'src/_ezs/core/Auth'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { Input } from 'src/_ezs/partials/forms/input/Input'
import { InputTextarea } from 'src/_ezs/partials/forms/input/InputTextarea'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import { Button } from 'src/_ezs/partials/button'
import { SelectStocks } from 'src/_ezs/partials/select/SelectStocks'
import { SelectUserParams } from 'src/_ezs/partials/select/SelectUserParams'
import { SelectTaskTags } from 'src/_ezs/partials/select/SelectTaskTags'
import TaskDetailsList, { createTaskDetail } from './TaskDetailsList'
import TaskWeekDays from './TaskWeekDays'

export const taskWorkSchema = yup
  .object({
    Title: yup.string().trim().required('Vui lòng nhập tên công việc.'),
    DetailJSON: yup.array().of(
      yup.object({
        Title: yup.string().trim().required('Vui lòng nhập tên công việc.')
      })
    ),
    ToDate: yup
      .string()
      .test(
        'date-range',
        'Đến ngày giờ phải bằng hoặc sau từ ngày giờ.',
        function (value) {
          const { FromDate } = this.parent
          return (
            !value || !FromDate || !moment(value).isBefore(moment(FromDate))
          )
        }
      )
  })
  .required()

export const createTaskWorkValues = stockID => ({
  ID: 0,
  UserID: 0,
  StockID: String(stockID || ''),
  CreateDate: moment().format('YYYY-MM-DD HH:mm:ss'),
  Title: '',
  Desc: '',
  Note: '',
  DetailJSON: [createTaskDetail()],
  ReceiverUserIDs: [],
  FromDate: '',
  ToDate: '',
  ApplyDayOfWeek: 'T2,T3,T4,T5,T6,T7',
  Type: 'CUNG_LAM',
  Status: 'CONG_KHAI',
  Tags: []
})

export default function PickerTaskWork({ children, initialValues }) {
  const [visible, setVisible] = useState(false)
  const queryClient = useQueryClient()
  const { CrStocks, auth } = useAuth() || {}
  const { usertodo_usertodo } = useRoles('usertodo_usertodo')

  const { control, handleSubmit, reset, setValue, formState } = useForm({
    defaultValues: createTaskWorkValues(CrStocks?.ID),
    resolver: yupResolver(taskWorkSchema)
  })
  const stockID = useWatch({ control, name: 'StockID' })
  const fromDate = useWatch({ control, name: 'FromDate' })

  const open = () => {
    try {
      const values = { ...createTaskWorkValues(CrStocks?.ID), ...initialValues }
      if (initialValues?.ID)
        values.ApplyDayOfWeek = initialValues.ApplyDayOfWeek ?? ''
      if (!Array.isArray(values.Tags))
        values.Tags = String(values.Tags || '')
          .split(',')
          .map(name => name.trim())
          .filter(Boolean)
          .map(name => ({ label: name, value: name }))
      if (Array.isArray(initialValues?.ReceiverUsers))
        values.ReceiverUserIDs = initialValues.ReceiverUsers.map(user => ({
          value: user.ID,
          label: user.FullName
        }))
      delete values.ReceiverUsers
      values.StockID = String(values.StockID ?? '')
      if (typeof values.DetailJSON === 'string')
        values.DetailJSON = JSON.parse(values.DetailJSON || '[]')
      if (!Array.isArray(values.DetailJSON))
        throw new Error('Invalid DetailJSON')
      values.DetailJSON = values.DetailJSON.map(
        ({ Date: legacyDate, ...detail }) => ({
          ...detail,
          DoneTime: detail.DoneTime ?? legacyDate ?? ''
        })
      )
      reset(values)
      setVisible(true)
    } catch {
      toast.error('Không thể mở công việc. Vui lòng thử lại.')
    }
  }

  const close = () => {
    if (!formState.isSubmitting) setVisible(false)
  }
  const onSubmit = async values => {
    const receiverIDs = Array.isArray(values.ReceiverUserIDs)
      ? values.ReceiverUserIDs.map(option => String(option.value))
      : String(values.ReceiverUserIDs || '').split(',')
    const body = {
      ...values,
      UserID: auth?.User?.ID,
      StockID: Number(values.StockID || 0),
      DetailJSON: JSON.stringify(values.DetailJSON),
      Tags: (values.Tags || []).map(option => option.value).join(','),
      ReceiverUserIDs: [
        ...new Set(receiverIDs.map(id => id.trim()).filter(Boolean))
      ].join(',')
    }
    try {
      const { data } = await ToDoAPI.edit({ arr: [body] })
      if (data?.error) {
        toast.error(data.error)
        return
      }
      await queryClient.invalidateQueries({ queryKey: ['ToDoList'] })
      toast.success(
        initialValues?.ID
          ? 'Cập nhật công việc thành công.'
          : 'Thêm mới công việc thành công.'
      )
      setVisible(false)
    } catch {
      toast.error('Không thể lưu công việc. Vui lòng thử lại.')
    }
  }

  return (
    <>
      {children({ open })}
      <Transition show={visible} as={Fragment}>
        <Dialog onClose={close} className="relative z-[1003]">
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
                    {initialValues?.ID
                      ? 'Chỉnh sửa công việc'
                      : 'Thêm mới công việc'}
                  </Dialog.Title>
                  <button
                    type="button"
                    aria-label="Đóng"
                    onClick={close}
                    disabled={formState.isSubmitting}
                    className="absolute flex items-center justify-center w-12 h-12 -translate-y-1/2 rounded right-2 top-1/2 hover:bg-gray-100 dark:hover:bg-dark-light"
                  >
                    <XMarkIcon className="w-8 h-8" aria-hidden="true" />
                  </button>
                </div>
                <form
                  className="flex flex-col flex-1 min-h-0 overflow-hidden"
                  autoComplete="off"
                  onSubmit={handleSubmit(onSubmit)}
                >
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    <fieldset
                      disabled={formState.isSubmitting}
                      className="min-w-0 p-5"
                    >
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        {[
                          { name: 'Title', label: 'Tên công việc', wide: true },
                          {
                            name: 'StockID',
                            label: 'Cơ sở',
                            wide: true
                          },
                          {
                            name: 'ReceiverUserIDs',
                            label: 'Nhân viên nhận việc',
                            wide: true
                          },
                          { name: 'FromDate', label: 'Từ ngày', date: true },
                          { name: 'ToDate', label: 'Đến ngày', date: true },
                          {
                            name: 'ApplyDayOfWeek',
                            label: 'Thứ áp dụng',
                            wide: true
                          },
                          {
                            name: 'Type',
                            label: 'Loại',
                            options: [
                              { value: 'CUNG_LAM', label: 'Cùng làm' },
                              { value: 'VIEC_RIENG', label: 'Việc riêng' }
                            ]
                          },
                          {
                            name: 'Status',
                            label: 'Trạng thái',
                            options: [
                              { value: 'CONG_KHAI', label: 'Đang áp dụng' },
                              { value: 'NHAP', label: 'Chưa áp dụng' }
                            ]
                          },
                          {
                            name: 'Tags',
                            label: 'Phân loại',
                            wide: true
                          },
                          {
                            name: 'DetailJSON',
                            label: 'Danh sách công việc',
                            wide: true
                          },
                          {
                            name: 'Desc',
                            label: 'Mô tả',
                            textarea: true,
                            wide: true
                          },
                          {
                            name: 'Note',
                            label: 'Ghi chú',
                            textarea: true,
                            wide: true
                          }
                        ].map(item =>
                          item.name === 'DetailJSON' ? (
                            <TaskDetailsList
                              key={item.name}
                              control={control}
                            />
                          ) : (
                            <div
                              key={item.name}
                              className={item.wide ? 'sm:col-span-2' : ''}
                            >
                              <label
                                htmlFor={`task-work-${item.name}`}
                                className="block mb-1 font-number"
                                onClick={
                                  item.date
                                    ? event => event.preventDefault()
                                    : undefined
                                }
                              >
                                {item.label}
                                {item.name === 'Title' && ' *'}
                              </label>
                              <Controller
                                name={item.name}
                                control={control}
                                render={({
                                  field: { ref, ...field },
                                  fieldState
                                }) => {
                                  const props = {
                                    ...field,
                                    id: `task-work-${item.name}`,
                                    'aria-invalid': fieldState.invalid,
                                    'aria-describedby': fieldState.error
                                      ? `task-work-${item.name}-error`
                                      : undefined
                                  }
                                  return (
                                    <>
                                      {item.name === 'StockID' ? (
                                        <SelectStocks
                                          className="select-control font-number"
                                          classNamePrefix="select"
                                          menuPosition="fixed"
                                          menuPortalTarget={document.body}
                                          styles={{
                                            menuPortal: base => ({
                                              ...base,
                                              zIndex: 9999,
                                              fontFamily: 'Inter, sans-serif'
                                            }),
                                            option: base => ({
                                              ...base,
                                              fontFamily: 'inherit'
                                            })
                                          }}
                                          inputId={props.id}
                                          name={field.name}
                                          onBlur={field.onBlur}
                                          StockRoles={
                                            usertodo_usertodo?.StockRolesSystem ||
                                            []
                                          }
                                          value={field.value}
                                          isClearable={false}
                                          isDisabled={formState.isSubmitting}
                                          onChange={option => {
                                            const nextStockID = String(
                                              option?.value ?? ''
                                            )
                                            if (nextStockID === field.value)
                                              return
                                            field.onChange(nextStockID)
                                            setValue('ReceiverUserIDs', [], {
                                              shouldDirty: true,
                                              shouldValidate: true
                                            })
                                          }}
                                        />
                                      ) : item.name === 'ReceiverUserIDs' ? (
                                        <SelectUserParams
                                          className="select-control font-number"
                                          classNamePrefix="select"
                                          menuPosition="fixed"
                                          menuPortalTarget={document.body}
                                          styles={{
                                            menuPortal: base => ({
                                              ...base,
                                              zIndex: 9999,
                                              fontFamily: 'Inter, sans-serif'
                                            }),
                                            option: base => ({
                                              ...base,
                                              fontFamily: 'inherit'
                                            })
                                          }}
                                          inputId={props.id}
                                          name={field.name}
                                          onBlur={field.onBlur}
                                          StockID={stockID}
                                          params={{
                                            cmd: 'user',
                                            crstockid: stockID,
                                            includeSource: 1
                                          }}
                                          loadOptionsOnMenuOpen
                                          isMulti
                                          isClearable
                                          isDisabled={
                                            !stockID || formState.isSubmitting
                                          }
                                          placeholder="Chọn nhân viên nhận việc"
                                          value={
                                            Array.isArray(field.value)
                                              ? field.value
                                              : []
                                          }
                                          onChange={options =>
                                            field.onChange(options || [])
                                          }
                                        />
                                      ) : item.name === 'Tags' ? (
                                        <SelectTaskTags
                                          className="select-control font-number"
                                          classNamePrefix="select"
                                          menuPosition="fixed"
                                          menuPortalTarget={document.body}
                                          styles={{
                                            menuPortal: base => ({
                                              ...base,
                                              zIndex: 9999,
                                              fontFamily: 'Inter, sans-serif'
                                            }),
                                            option: base => ({
                                              ...base,
                                              fontFamily: 'inherit'
                                            })
                                          }}
                                          inputId={props.id}
                                          name={field.name}
                                          onBlur={field.onBlur}
                                          enabled={visible}
                                          isMulti
                                          isClearable
                                          isDisabled={formState.isSubmitting}
                                          value={field.value}
                                          onChange={options =>
                                            field.onChange(options || [])
                                          }
                                        />
                                      ) : item.name === 'ApplyDayOfWeek' ? (
                                        <TaskWeekDays
                                          value={field.value}
                                          name={field.name}
                                          onChange={field.onChange}
                                          onBlur={field.onBlur}
                                          disabled={formState.isSubmitting}
                                        />
                                      ) : item.options ? (
                                        <Select
                                          className="select-control font-number"
                                          classNamePrefix="select"
                                          menuPosition="fixed"
                                          menuPortalTarget={document.body}
                                          styles={{
                                            menuPortal: base => ({
                                              ...base,
                                              zIndex: 9999,
                                              fontFamily: 'Inter, sans-serif'
                                            }),
                                            option: base => ({
                                              ...base,
                                              fontFamily: 'inherit'
                                            })
                                          }}
                                          inputId={props.id}
                                          name={field.name}
                                          onBlur={field.onBlur}
                                          isClearable={false}
                                          isDisabled={formState.isSubmitting}
                                          options={item.options}
                                          value={
                                            item.options.find(
                                              option =>
                                                option.value === field.value
                                            ) || null
                                          }
                                          onChange={options =>
                                            field.onChange(options?.value || '')
                                          }
                                          placeholder={`Chọn ${item.label.toLowerCase()}`}
                                          noOptionsMessage={() =>
                                            'Không có dữ liệu'
                                          }
                                        />
                                      ) : item.date ? (
                                        <div
                                          className={`relative [&_input]:pr-11 ${
                                            fieldState.invalid
                                              ? '[&_input]:!border-danger'
                                              : ''
                                          }`}
                                        >
                                          <InputDatePicker
                                            {...props}
                                            value={undefined}
                                            calendarClassName="!font-number [&_*]:!font-number"
                                            selected={
                                              field.value
                                                ? moment(
                                                    field.value,
                                                    'YYYY-MM-DD HH:mm:ss'
                                                  ).toDate()
                                                : null
                                            }
                                            minDate={
                                              item.name === 'ToDate' && fromDate
                                                ? moment(
                                                    fromDate,
                                                    'YYYY-MM-DD HH:mm:ss'
                                                  )
                                                    .startOf('day')
                                                    .toDate()
                                                : undefined
                                            }
                                            onChange={date => {
                                              if (!date) {
                                                field.onChange('')
                                                return
                                              }
                                              const selectedDate = moment(date)
                                              field.onChange(
                                                selectedDate.format(
                                                  'YYYY-MM-DD HH:mm:ss'
                                                )
                                              )
                                              if (item.name === 'FromDate') {
                                                setValue(
                                                  'ToDate',
                                                  selectedDate
                                                    .clone()
                                                    .hour(23)
                                                    .minute(59)
                                                    .second(0)
                                                    .millisecond(0)
                                                    .format(
                                                      'YYYY-MM-DD HH:mm:ss'
                                                    ),
                                                  {
                                                    shouldDirty: true,
                                                    shouldValidate: true
                                                  }
                                                )
                                              }
                                            }}
                                            showTimeSelect
                                            timeFormat="HH:mm"
                                            filterTime={date =>
                                              item.name !== 'ToDate' ||
                                              !fromDate ||
                                              !moment(date).isBefore(
                                                moment(
                                                  fromDate,
                                                  'YYYY-MM-DD HH:mm:ss'
                                                )
                                              )
                                            }
                                            dateFormat="dd/MM/yyyy HH:mm"
                                            placeholderText="Chọn ngày giờ"
                                          />
                                          {field.value && (
                                            <button
                                              type="button"
                                              aria-label={`Xóa ${item.label.toLowerCase()}`}
                                              disabled={formState.isSubmitting}
                                              onClick={() => field.onChange('')}
                                              className="absolute flex items-center justify-center text-gray-500 transition -translate-y-1/2 rounded right-1 top-1/2 w-9 h-9 hover:bg-gray-100 hover:text-danger dark:text-dark-muted dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                            >
                                              <XMarkIcon
                                                className="w-4 h-4"
                                                aria-hidden="true"
                                              />
                                            </button>
                                          )}
                                        </div>
                                      ) : item.textarea ? (
                                        <InputTextarea
                                          {...props}
                                          rows={3}
                                          placeholder={`Nhập ${item.label.toLowerCase()}`}
                                        />
                                      ) : (
                                        <Input
                                          {...props}
                                          className={
                                            fieldState.invalid
                                              ? '!border-danger focus:!border-danger'
                                              : undefined
                                          }
                                          readOnly={item.readOnly}
                                          placeholder={
                                            item.readOnly
                                              ? ''
                                              : `Nhập ${item.label.toLowerCase()}`
                                          }
                                        />
                                      )}
                                      {fieldState.error && (
                                        <p
                                          id={`task-work-${item.name}-error`}
                                          role="alert"
                                          className="mt-1 text-sm text-danger"
                                        >
                                          {fieldState.error.message}
                                        </p>
                                      )}
                                    </>
                                  )
                                }}
                              />
                            </div>
                          )
                        )}
                      </div>
                    </fieldset>
                  </div>
                  <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator shrink-0">
                    <Button
                      type="button"
                      onClick={close}
                      disabled={formState.isSubmitting}
                      className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                    >
                      Hủy
                    </Button>
                    <Button
                      type="submit"
                      disabled={formState.isSubmitting}
                      loading={formState.isSubmitting}
                      className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                    >
                      {initialValues?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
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
