import React from 'react'
import { Controller, useFieldArray, useFormState } from 'react-hook-form'
import {
  ClipboardDocumentListIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/outline'

export const createTaskDetail = () => ({
  Title: '',
  Status: '',
  UserID: 0,
  UserName: '',
  DoneTime: '',
  Images: []
})

export default function TaskDetailsList({ control }) {
  const {
    fields: details,
    append: appendDetail,
    remove: removeDetail
  } = useFieldArray({ control, name: 'DetailJSON' })
  const { errors } = useFormState({ control })
  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className="flex items-center gap-2 mb-2 font-number">
        Danh sách công việc
        <span
          aria-live="polite"
          aria-label={`${details.length} công việc`}
          className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 text-xs font-semibold rounded bg-primarylight text-primary dark:bg-dark-primarylight tabular-nums"
        >
          {details.length}
        </span>
      </legend>
      <div className="flex flex-col gap-3 p-3 bg-gray-100 border border-gray-200 rounded-lg dark:bg-dark-light dark:border-dark-separator">
        {details.length === 0 && (
          <div className="flex flex-col items-center px-3 py-5 text-center">
            <div className="flex items-center justify-center w-10 h-10 mb-3 rounded-lg bg-primarylight text-primary dark:bg-dark-primarylight">
              <ClipboardDocumentListIcon
                className="w-6 h-6"
                aria-hidden="true"
              />
            </div>
            <p className="text-sm font-medium">Chưa có công việc</p>
            <p className="mt-1 text-xs leading-5 text-gray-600 dark:text-dark-muted">
              Thêm các đầu việc cần thực hiện trong kế hoạch.
            </p>
          </div>
        )}
        {details.length > 0 && (
          <ol className="space-y-2">
            {details.map((detail, index) => (
              <li
                key={detail.id}
                className={`flex items-start gap-2 min-h-[48px] px-2 py-1 transition bg-white border rounded-lg dark:bg-dark-aside ${
                  errors.DetailJSON?.[index]?.Title
                    ? 'border-danger'
                    : 'border-gray-300 dark:border-dark-separator focus-within:border-primary dark:focus-within:border-primary'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="flex items-center justify-center flex-none mt-1.5 text-xs font-semibold text-gray-600 rounded w-7 h-7 bg-gray-100 dark:bg-dark-light dark:text-dark-muted tabular-nums"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="flex-1 min-w-0">
                  <label
                    htmlFor={`task-detail-${detail.id}`}
                    className="sr-only"
                  >
                    Tên công việc {index + 1}
                  </label>
                  <Controller
                    name={`DetailJSON.${index}.Title`}
                    control={control}
                    render={({ field: { ref, ...field }, fieldState }) => (
                      <>
                        <textarea
                          {...field}
                          ref={element => {
                            ref(element)
                            if (!element) return
                            element.style.height = 'auto'
                            element.style.height = `${Math.max(
                              40,
                              element.scrollHeight + 2
                            )}px`
                          }}
                          id={`task-detail-${detail.id}`}
                          rows={1}
                          placeholder="Nhập tên công việc"
                          className="block w-full min-h-[40px] px-1 py-1.5 font-medium leading-6 text-gray-800 bg-transparent border border-transparent rounded outline-none resize-none overflow-hidden placeholder:font-normal placeholder:text-site-muted dark:text-dark-muted"
                          aria-invalid={fieldState.invalid}
                          aria-describedby={
                            fieldState.error
                              ? `task-detail-${detail.id}-error`
                              : undefined
                          }
                        />
                        {fieldState.error && (
                          <p
                            role="alert"
                            id={`task-detail-${detail.id}-error`}
                            className="sr-only"
                          >
                            {fieldState.error.message}
                          </p>
                        )}
                      </>
                    )}
                  />
                </div>
                <button
                  type="button"
                  aria-label={`Xóa công việc ${index + 1}`}
                  onClick={() => removeDetail(index)}
                  className="flex items-center justify-center flex-none w-10 h-10 text-gray-500 transition rounded-md hover:bg-dangerlight hover:text-danger dark:text-dark-muted dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-danger"
                >
                  <TrashIcon className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
        )}
        <button
          type="button"
          onClick={() => appendDetail(createTaskDetail())}
          className="flex items-center justify-center w-full gap-2 px-4 py-2.5 text-sm font-medium text-primary transition bg-white border border-dashed rounded-lg border-primary dark:bg-dark-aside hover:bg-primarylight dark:hover:bg-dark-primarylight min-h-[44px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <PlusIcon className="w-5 h-5" aria-hidden="true" />
          Thêm công việc
        </button>
      </div>
    </fieldset>
  )
}
