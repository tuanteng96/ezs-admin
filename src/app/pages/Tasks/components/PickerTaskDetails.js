import React, { Fragment, useEffect, useRef, useState } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { CameraIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as yup from 'yup'
import moment from 'moment'
import { toast } from 'react-toastify'
import { useAuth } from 'src/_ezs/core/Auth'
import ToDoAPI from 'src/_ezs/api/todo.api'
import UploadsAPI from 'src/_ezs/api/uploads.api'
import { toAbsoluteAvatar } from 'src/_ezs/utils/assetPath'
import { Button } from 'src/_ezs/partials/button'
import { Checkbox } from 'src/_ezs/partials/forms/checkbox/Checkbox'
import { createTaskDetail } from './TaskDetailsList'

const schema = yup.object({
  DetailJSON: yup.array().of(
    yup.object({
      Title: yup.string().trim().required('Vui lòng nhập tên công việc.')
    })
  )
})
const imageUrl = path =>
  /^https?:\/\//i.test(path)
    ? path
    : toAbsoluteAvatar(path, path.startsWith('/') ? '' : '/upload/image/')

export default function PickerTaskDetails({ children, initialValues }) {
  const [visible, setVisible] = useState(false)
  const contentRef = useRef(null)
  const lastCheckedTime = useRef('')
  const { auth } = useAuth() || {}
  const queryClient = useQueryClient()
  const { control, reset, setValue, getValues, handleSubmit, formState } =
    useForm({
      defaultValues: { DetailJSON: [] },
      resolver: yupResolver(schema)
    })
  const details = useWatch({ control, name: 'DetailJSON' })
  useEffect(() => {
    if (!visible) return
    const frame = requestAnimationFrame(() => {
      contentRef.current?.querySelectorAll('textarea').forEach(element => {
        element.style.height = 'auto'
        element.style.height = `${Math.max(40, element.scrollHeight + 2)}px`
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [visible, details])
  const uploadMutation = useMutation({
    mutationFn: async ({ files, index }) => {
      const paths = []
      for (const file of files) {
        const body = new FormData()
        body.append('file', file)
        const { data } = await UploadsAPI.sendFile(body)
        if (data?.error || typeof data?.data !== 'string' || !data.data) {
          throw new Error('Upload failed')
        }
        paths.push(data.data)
      }
      return { paths, index }
    },
    onSuccess: ({ paths, index }) => {
      const current = getValues(`DetailJSON.${index}`)
      updateDetail(index, { Images: [...(current.Images || []), ...paths] })
    },
    onError: () => toast.error('Không thể tải ảnh. Vui lòng thử lại.')
  })
  const busy = formState.isSubmitting || uploadMutation.isLoading
  const completed = details.filter(item => item.Status === 'completed').length
  const open = () => {
    try {
      const parsed =
        typeof initialValues.DetailJSON === 'string'
          ? JSON.parse(initialValues.DetailJSON || '[]')
          : initialValues.DetailJSON || []
      if (
        !Array.isArray(parsed) ||
        parsed.some(
          item => !item || typeof item !== 'object' || Array.isArray(item)
        )
      ) {
        throw new Error('Invalid DetailJSON')
      }
      lastCheckedTime.current =
        initialValues.DoneTime ||
        parsed.reduce((latest, item) => {
          const time = item.DoneTime ?? item.Date ?? ''
          return item.Status === 'completed' &&
            moment(time).isValid() &&
            (!latest || moment(time).isAfter(moment(latest)))
            ? moment(time).format('YYYY-MM-DD HH:mm:ss')
            : latest
        }, '')
      reset({
        DetailJSON: parsed.map(({ Date: legacyDate, ...item }) => ({
          ...item,
          Title: item.Title || '',
          DoneTime: item.DoneTime ?? legacyDate ?? '',
          Images: Array.isArray(item.Images) ? [...item.Images] : []
        }))
      })
      setVisible(true)
    } catch {
      toast.error('Không thể đọc danh sách công việc. Vui lòng thử lại.')
    }
  }
  const close = () => {
    if (!busy) setVisible(false)
  }
  const updateDetail = (index, change) => {
    setValue(
      `DetailJSON.${index}`,
      {
        ...getValues(`DetailJSON.${index}`),
        UserID: auth?.User?.ID || 0,
        UserName: auth?.User?.FullName || auth?.User?.UserName || '',
        DoneTime: moment().format('YYYY-MM-DD HH:mm:ss'),
        ...change
      },
      { shouldDirty: true }
    )
  }
  const onSubmit = async values => {
    if (uploadMutation.isLoading) return
    try {
      const { data } = await ToDoAPI.edit({
        arr: [
          {
            ...initialValues,
            DoneTime:
              values.DetailJSON.length > 0 &&
              values.DetailJSON.every(item => item.Status === 'completed')
                ? lastCheckedTime.current
                : '',
            DetailJSON: JSON.stringify(values.DetailJSON)
          }
        ]
      })
      if (data?.error) throw new Error('Save failed')
      await queryClient.invalidateQueries({ queryKey: ['ToDoList'] })
      toast.success('Lưu chi tiết công việc thành công.')
      setVisible(false)
    } catch {
      toast.error('Không thể lưu chi tiết công việc. Vui lòng thử lại.')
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
              enter="transition duration-200 motion-reduce:duration-0"
              enterFrom="opacity-0 translate-y-6"
              enterTo="opacity-100 translate-y-0"
              leave="transition duration-150 motion-reduce:duration-0"
              leaveFrom="opacity-100 translate-y-0"
              leaveTo="opacity-0 translate-y-6"
            >
              <Dialog.Panel className="flex flex-col w-[500px] max-w-full max-h-[calc(100dvh-4rem)] overflow-hidden bg-white rounded shadow-lg font-number dark:bg-dark-aside dark:text-white">
                <div className="relative px-5 py-4 border-b border-separator dark:border-dark-separator shrink-0">
                  <Dialog.Title className="pr-10 text-2xl font-bold">
                    Chi tiết công việc
                  </Dialog.Title>
                  <p className="mt-1 pr-10 text-sm text-gray-600 break-words dark:text-dark-muted">
                    {initialValues.Title}
                  </p>
                  <button
                    type="button"
                    aria-label="Đóng chi tiết công việc"
                    disabled={busy}
                    onClick={close}
                    className="absolute flex items-center justify-center w-12 h-12 rounded right-2 top-2 hover:bg-gray-100 dark:hover:bg-dark-light"
                  >
                    <XMarkIcon className="w-8 h-8" aria-hidden="true" />
                  </button>
                  <div className="flex justify-between gap-3 mt-4 text-sm">
                    <span>Tiến độ hoàn thành</span>
                    <span aria-live="polite">
                      {completed}/{details.length} công việc
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Tiến độ hoàn thành"
                    aria-valuemin={0}
                    aria-valuemax={details.length || 1}
                    aria-valuenow={completed}
                    className="h-1.5 mt-2 overflow-hidden rounded-full bg-gray-100 dark:bg-dark-light"
                  >
                    <div
                      className="h-full bg-success"
                      style={{
                        width: `${
                          details.length
                            ? (completed / details.length) * 100
                            : 0
                        }%`
                      }}
                    />
                  </div>
                </div>
                <form
                  onSubmit={handleSubmit(onSubmit)}
                  className="flex flex-col flex-1 min-h-0 overflow-hidden"
                >
                  <div
                    ref={contentRef}
                    className="flex-1 min-h-0 p-5 space-y-3 overflow-y-auto bg-light dark:bg-dark-app"
                  >
                    {details.length === 0 && (
                      <p className="py-5 text-sm text-center text-gray-600 dark:text-dark-muted">
                        Chưa có công việc.
                      </p>
                    )}
                    {details.map((item, index) => (
                      <fieldset
                        key={index}
                        disabled={busy}
                        className="min-w-0 p-4 bg-white border rounded-lg border-separator dark:bg-dark-aside dark:border-dark-separator"
                      >
                        <div className="flex items-start gap-3">
                          <Checkbox
                            className="!w-auto items-center flex-none h-10 [&:has(input:focus-visible)_.icon]:outline [&:has(input:focus-visible)_.icon]:outline-2 [&:has(input:focus-visible)_.icon]:outline-primary"
                            checked={item.Status === 'completed'}
                            aria-label={`Hoàn thành công việc ${index + 1}`}
                            onChange={event => {
                              if (event.target.checked) {
                                lastCheckedTime.current = moment().format(
                                  'YYYY-MM-DD HH:mm:ss'
                                )
                              }
                              updateDetail(
                                index,
                                event.target.checked
                                  ? {
                                      Status: 'completed',
                                      DoneTime: lastCheckedTime.current
                                    }
                                  : { ...createTaskDetail(), Title: item.Title }
                              )
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <Controller
                              control={control}
                              name={`DetailJSON.${index}.Title`}
                              render={({ field, fieldState }) => (
                                <>
                                  <textarea
                                    {...field}
                                    aria-label={`Tên công việc ${index + 1}`}
                                    aria-invalid={fieldState.invalid}
                                    rows={1}
                                    className={`block w-full min-h-[40px] p-2 leading-6 bg-transparent border rounded font-number resize-none overflow-hidden dark:text-white ${
                                      fieldState.invalid
                                        ? 'border-danger'
                                        : 'border-gray-300 dark:border-dark-separator focus:border-primary'
                                    }`}
                                  />
                                  {fieldState.error && (
                                    <p
                                      role="alert"
                                      className="mt-1 text-sm text-danger"
                                    >
                                      {fieldState.error.message}
                                    </p>
                                  )}
                                </>
                              )}
                            />
                            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                              <span
                                className={`px-2 py-1 rounded ${
                                  item.Status === 'completed'
                                    ? 'bg-successlight text-success'
                                    : 'bg-gray-100 text-gray-600 dark:bg-dark-light dark:text-dark-muted'
                                }`}
                              >
                                {item.Status === 'completed'
                                  ? 'Hoàn thành'
                                  : 'Chưa hoàn thành'}
                              </span>
                              {item.UserName && (
                                <span className="break-words">
                                  {item.UserName}
                                </span>
                              )}
                              {item.DoneTime &&
                                moment(item.DoneTime).isValid() && (
                                  <span className="text-gray-600 dark:text-dark-muted">
                                    {moment(item.DoneTime).format(
                                      'HH:mm DD/MM/YYYY'
                                    )}
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 mt-4">
                          {item.Images.map((path, imageIndex) => (
                            <div
                              key={`${path}-${imageIndex}`}
                              className="relative"
                            >
                              <a
                                href={imageUrl(path)}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Xem ảnh ${
                                  imageIndex + 1
                                } của công việc ${index + 1}`}
                                className="block w-20 h-20 overflow-hidden border rounded border-separator focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                              >
                                <img
                                  src={imageUrl(path)}
                                  alt={`Ảnh ${imageIndex + 1} của ${
                                    item.Title
                                  }`}
                                  className="object-cover w-full h-full"
                                />
                              </a>
                              <button
                                type="button"
                                aria-label={`Xóa ảnh ${
                                  imageIndex + 1
                                } của công việc ${index + 1}`}
                                onClick={() =>
                                  updateDetail(index, {
                                    Images: item.Images.filter(
                                      (_, n) => n !== imageIndex
                                    )
                                  })
                                }
                                className="absolute z-10 flex items-center justify-center text-gray-700 transition bg-white rounded-full shadow-lg cursor-pointer dark:text-darkgray-800 dark:bg-graydark-200 w-6 h-6 -top-2 -right-2 hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                              >
                                <XMarkIcon
                                  className="w-4 h-4"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          ))}
                          <label
                            className={`relative flex flex-col items-center justify-center gap-2 h-20 px-3 text-sm border border-dashed rounded cursor-pointer border-primary text-primary [&:has(input:focus-visible)]:outline [&:has(input:focus-visible)]:outline-2 [&:has(input:focus-visible)]:outline-primary ${
                              busy ? 'opacity-50' : 'hover:bg-primarylight'
                            }`}
                          >
                            <CameraIcon
                              className="w-5 h-5"
                              aria-hidden="true"
                            />
                            {uploadMutation.isLoading &&
                            uploadMutation.variables?.index === index
                              ? 'Đang tải ảnh…'
                              : 'Thêm ảnh'}
                            <input
                              type="file"
                              onClick={event => event.currentTarget.blur()}
                              accept="image/*"
                              multiple
                              aria-label={`Thêm ảnh công việc ${index + 1}`}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              onChange={event => {
                                event.currentTarget.blur()
                                const files = Array.from(
                                  event.target.files || []
                                )
                                event.target.value = ''
                                if (files.length)
                                  uploadMutation.mutate({ files, index })
                              }}
                            />
                          </label>
                        </div>
                      </fieldset>
                    ))}
                  </div>
                  <div className="flex justify-end p-5 border-t border-separator shrink-0 dark:border-dark-separator">
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={close}
                      className="h-11 px-4 font-bold transition border rounded shadow-lg border-separator hover:bg-light dark:border-dark-separator dark:hover:bg-dark-light"
                    >
                      Hủy
                    </Button>
                    <Button
                      type="submit"
                      disabled={busy}
                      loading={formState.isSubmitting}
                      className="h-11 px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv"
                    >
                      Lưu thay đổi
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
