import React, { useRef, useState } from 'react'
import { m, AnimatePresence } from 'framer-motion'
import { ArrowUpTrayIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
// import { Input } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import Select from 'react-select'
import { InputTextarea } from 'src/_ezs/partials/forms'
import readXlsxFile from 'read-excel-file'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import UsersAPI from 'src/_ezs/api/users.api'
import { useAuth } from 'src/_ezs/core/Auth'
import moment from 'moment'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import clsx from 'clsx'

const schema = yup
  .object({
    File: yup.mixed().required('Vui lòng chọn file.')
  })
  .required()

const Options = [
  {
    label: 'Cộng tiền cho nhân viên',
    value: 1
  },
  {
    label: 'Thu tiền từ nhân viên',
    value: 2
  }
]

function PickerImport({ children }) {
  const queryClient = useQueryClient()

  const [visible, setVisible] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({
    current: 0,
    total: 0
  })

  const { CrStocks } = useAuth()

  const inputRef = useRef()

  const { control, handleSubmit, reset } = useForm({
    defaultValues: {
      Type: 1,
      CreateDate: new Date(),
      Desc: '',
      File: ''
    },
    resolver: yupResolver(schema)
  })

  const onHide = () => {
    setVisible(false)
    setUploadProgress({
      current: 0,
      total: 0
    })
    reset()
  }

  const excelMutation = useMutation({
    mutationFn: async body => {
      const file = body?.File
      if (!file) {
        throw new Error('Không tìm thấy file để import.')
      }

      const ext = String(file.name || '').toLowerCase()
      if (!ext.endsWith('.xlsx')) {
        throw new Error('Chỉ hỗ trợ file Excel .xlsx')
      }

      let rows
      try {
        rows = await readXlsxFile(file)
      } catch (err) {
        throw new Error(
          'File không đúng định dạng Excel hoặc bị lỗi hỏng, vui lòng xuất lại từ mẫu .xlsx.'
        )
      }

      let itemErrs = []
      if (rows && rows.length > 0) {
        let newRow = []

        for (let [i, item] of rows.entries()) {
          if (i !== 0) {
            newRow.push({
              UserID: item[0],
              CustomType: item[3] !== '' ? item[3] : '',
              Value: item[4] !== '' ? Number(item[4]) : 0
            })
          }
        }

        setUploadProgress({
          current: 0,
          total: newRow.length
        })

        for (let i = 0; i < newRow.length; i++) {
          setUploadProgress({
            current: i + 1,
            total: newRow.length
          })

          let item = newRow[i]

          let { UserID, Value, CustomType } = item

          let obj = {
            ID: 0,
            Value: Value,
            IsOut: false,
            StockID: CrStocks?.ID,
            SysTagID: body.Type === 1 ? 2051 : 2043,
            _Title: body.Type === 1 ? 'Tạo thưởng' : 'Tạo phạt',
            MethodID: '',
            Desc: body.Desc || '',
            ReceiverUserID: UserID,
            CreateDate: body.CreateDate
              ? moment(body.CreateDate).format('DD/MM/YYYY HH:mm')
              : moment().format('DD/MM/YYYY HH:mm'),
            CustomType
          }

          const bodyFormData = new FormData()
          for (const property in obj) {
            bodyFormData.append(`[${property}]`, obj[property])
          }

          let rs = await UsersAPI.addEditCashs(bodyFormData)

          if (rs?.data?.error) {
            itemErrs.push(i + 2)
          }

          if (i < newRow.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1500))
          }
        }
      }

      setUploadProgress({
        current: 0,
        total: 0
      })

      await queryClient.invalidateQueries({ queryKey: ['ListRewardPenalty'] })
      return { errs: itemErrs }
    }
  })

  const onSubmit = values => {
    excelMutation.mutate(values, {
      onSuccess: () => {
        toast.success('Thêm mới thành công.')
        onHide()
      },
      onError: error => {
        toast.error(error?.message || 'Xử lý file thất bại.')
      }
    })
  }

  const handleSubmitWithoutPropagation = e => {
    e.preventDefault()
    e.stopPropagation()
    handleSubmit(onSubmit)(e)
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}

      <FloatingPortal root={document.body}>
        <AnimatePresence>
          {visible && (
            <form
              onSubmit={handleSubmitWithoutPropagation}
              className="fixed inset-0 flex items-center justify-center z-[1003]"
              autoComplete="off"
              onKeyDown={e => {
                if (e.key === 'Enter') e.preventDefault()
              }}
            >
              <m.div
                className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onHide}
              ></m.div>
              <m.div
                className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[500px] max-w-full"
                initial={{ opacity: 0, top: '60%' }}
                animate={{ opacity: 1, top: 'auto' }}
                exit={{ opacity: 0, top: '60%' }}
              >
                <div className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                  <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                    <div className="text-2xl font-bold">
                      Import dữ liệu từ Excel
                    </div>
                    <div
                      className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-8" />
                    </div>
                  </div>
                  <div className="p-5 overflow-auto grow">
                    <div className="mb-3.5">
                      <div className="font-medium">Loại</div>
                      <div className="mt-1">
                        <Controller
                          name="Type"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <Select
                              className="select-control"
                              classNamePrefix="select"
                              menuPosition="fixed"
                              styles={{
                                menuPortal: base => ({
                                  ...base,
                                  zIndex: 9999
                                })
                              }}
                              menuPortalTarget={document.body}
                              options={Options}
                              value={Options.find(x => x.value === field.value)}
                              onChange={val => field.onChange(val?.value || '')}
                              placeholder="Chọn loại giới hạn"
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div className="mb-3.5 last:mb-0">
                      <div className="font-medium">Ghi chú</div>
                      <div className="mt-1">
                        <Controller
                          name="Desc"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <InputTextarea
                              placeholder="Nhập nội dung"
                              value={field.value}
                              onChange={field.onChange}
                              rows={3}
                              {...field}
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div className="mb-3.5 last:mb-0">
                      <div className="font-medium">Ngày tạo</div>
                      <div className="mt-1">
                        <Controller
                          name="CreateDate"
                          control={control}
                          render={({
                            field: { ref, ...field },
                            fieldState
                          }) => (
                            <InputDatePicker
                              placeholderText="Chọn thời gian"
                              autoComplete="off"
                              selected={
                                field.value ? new Date(field.value) : null
                              }
                              {...field}
                              onChange={e => {
                                field.onChange(e)
                              }}
                              dateFormat="dd/MM/yyyy"
                              showTimeSelect
                              errorMessageForce={fieldState?.invalid}
                              //timeFormat="HH:mm"
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div className="mb-3.5 last:mb-0">
                      <div className="font-medium">File Excel</div>
                      <Controller
                        name="File"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div
                            className={clsx(
                              'flex border h-[48px] rounded bg-white mt-1',
                              fieldState?.invalid
                                ? 'border-danger'
                                : 'border-[#d6d7da]'
                            )}
                            onClick={() => inputRef?.current?.click()}
                          >
                            <div className="relative w-full">
                              {field.value ? (
                                <div className="flex items-center w-full h-full px-4">
                                  <div className="truncate">
                                    {field.value?.name}
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center w-full h-full px-4 truncate cursor-pointer text-muted2">
                                  File *.xlsx
                                </div>
                              )}

                              {field.value && (
                                <div
                                  className="absolute z-10 flex items-center justify-center w-6 h-6 bg-white rounded-full shadow-xl cursor-pointer text-danger -right-2 -top-2"
                                  onClick={e => {
                                    e.stopPropagation()
                                    field.onChange('')
                                  }}
                                >
                                  <XMarkIcon className="w-4" />
                                </div>
                              )}
                            </div>
                            <div className="bg-[#f3f3f3] px-4 flex items-center relative cursor-pointer rounded-r w-[200px] pointer-events-none">
                              <ArrowUpTrayIcon className="w-5 mr-2" />
                              Chọn files
                              <input
                                value=""
                                className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer"
                                type="file"
                                accept=".xlsx"
                                onChange={e => {
                                  const file = e.target.files
                                    ? e.target.files[0]
                                    : null
                                  field.onChange(file)
                                }}
                                ref={inputRef}
                              />
                            </div>
                          </div>
                        )}
                      />
                      <div className="mt-1 font-light text-[14px] text-muted2 flex gap-1">
                        Nhấn
                        <div
                          className="italic font-medium cursor-pointer text-primary"
                          onClick={() =>
                            (window.top.open(
                              `/admincp/Controls/Cash/thuong_phat_mau.xlsx`,
                              '_blank'
                            ).onload = function () {})
                          }
                        >
                          tải xuống
                        </div>
                        để tải file Excel mẫu, sau đó điền dữ liệu và tải lên.
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between p-5 border-t border-separator dark:border-dark-separator">
                    <div>
                      {excelMutation.isLoading && uploadProgress.total > 0 && (
                        <div className="flex items-center text-sm italic h-11 text-muted2 font-number">
                          Đang upload {uploadProgress.current}/
                          {uploadProgress.total}
                        </div>
                      )}
                    </div>
                    <div className="flex justify-end">
                      <Button
                        onClick={onHide}
                        type="button"
                        className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                      >
                        Hủy
                      </Button>
                      <Button
                        type="submit"
                        className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        Thực hiện
                      </Button>
                    </div>
                  </div>
                </div>
              </m.div>
            </form>
          )}
        </AnimatePresence>
      </FloatingPortal>
    </>
  )
}

export default PickerImport
