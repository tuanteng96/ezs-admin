import React, { useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import {
  MagnifyingGlassIcon,
  PlusIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { Input } from 'src/_ezs/partials/forms/input/Input'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { useMutation, useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'
import { toast } from 'react-toastify'

function PickerSettingsUnits({ children }) {
  const [visible, setVisible] = useState(false)
  const [search, setSearch] = useState('')

  const onHide = () => {
    setVisible(false)
  }

  const { control, handleSubmit, reset, register } = useForm({
    defaultValues: {
      Units: []
    }
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'Units' })
  const units = useWatch({ control, name: 'Units' })
  const filteredUnits = fields
    .map((unit, index) => ({ unit, index }))
    .filter(({ index }) =>
      (units[index]?.Title || '')
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await ConfigAPI.saveName({
        name: 'STOCK_UNITS',
        body: body
      })

      await refetch()
      return rs
    }
  })

  const { isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['StockUnits', { visible }],
    queryFn: async () => {
      const data = await ConfigAPI.getName('STOCK_UNITS')

      return data?.data?.data ? data?.data?.data : null
    },
    onSuccess: rs => {
      reset({
        Units:
          rs && rs.length > 0 && rs[0]?.Value
            ? rs[0]?.Value.split(',').map(x => ({ Title: x }))
            : []
      })
    },
    onError: () => toast.error('Không thể tải đơn vị. Vui lòng thử lại.'),
    enabled: visible
  })

  const onSubmit = values => {
    const units = values.Units.map(unit => unit.Title.trim()).filter(Boolean)
    const titles = units.map(title => title.toLowerCase())
    if (new Set(titles).size !== titles.length) {
      toast.error('Đơn vị đã tồn tại.')
      return
    }
    const newValues = units.toString()
    updateMutation.mutate(newValues, {
      onSuccess: () => {
        onHide()
        toast.success('Lưu thay đổi thành công.')
      },
      onError: () => toast.error('Không thể lưu đơn vị. Vui lòng thử lại.')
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
        open: () => {
          setSearch('')
          setVisible(true)
        }
      })}
      <AnimatePresence>
        {visible && (
          <FloatingPortal root={document.body}>
            <form
              onSubmit={handleSubmitWithoutPropagation}
              className="fixed inset-0 flex items-center justify-center z-[1003]"
              autoComplete="off"
              onKeyDown={e => {
                if (e.key === 'Enter') e.preventDefault()
              }}
            >
              <m.div
                key="filter-backdrop"
                className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onHide}
              ></m.div>
              <m.div
                key="filter-panel"
                className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[480px] max-w-full"
                initial={{ opacity: 0, top: '60%' }}
                animate={{ opacity: 1, top: 'auto' }}
                exit={{ opacity: 0, top: '60%' }}
              >
                <div className="flex flex-col h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                  <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                    <div className="text-2xl font-bold">Cài đặt đơn vị</div>
                    <div
                      className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-8" />
                    </div>
                  </div>
                  <div className="relative flex flex-col min-h-0 pb-5 overflow-hidden grow">
                    <div className="px-5 pt-5 shrink-0">
                      <div className="relative">
                        <MagnifyingGlassIcon
                          className="absolute z-10 w-5 h-5 pointer-events-none left-3.5 top-1/2 -translate-y-1/2 text-muted"
                          aria-hidden="true"
                        />
                        <Input
                          aria-label="Tìm kiếm đơn vị"
                          placeholder="Tìm kiếm đơn vị"
                          className="pl-11 !bg-white dark:!bg-white dark:!text-gray-800"
                          value={search}
                          onChange={event => setSearch(event.target.value)}
                        />
                      </div>
                    </div>
                    <div className="grid content-start min-h-0 grid-cols-3 gap-3 p-5 overflow-y-auto grow">
                      {filteredUnits.map(({ unit, index }) => (
                        <div
                          key={unit.id}
                          className="inline-flex items-center min-w-0 gap-1 py-1 pl-3 pr-1 text-gray-700 bg-gray-100 border border-gray-200 rounded-lg focus-within:border-primary dark:bg-dark-light dark:border-dark-separator dark:text-white"
                        >
                          <input
                            {...register(`Units.${index}.Title`)}
                            defaultValue={unit.Title}
                            placeholder="Nhập đơn vị"
                            aria-label={`Đơn vị ${index + 1}`}
                            pattern="[^,]*"
                            title="Nhập tên đơn vị, không chứa dấu phẩy"
                            disabled={isFetching || updateMutation.isLoading}
                            className="flex-1 w-full min-w-0 py-2 text-sm font-medium bg-transparent border-0 outline-none"
                          />
                          <button
                            type="button"
                            aria-label={`Xóa đơn vị ${unit.Title}`}
                            onClick={() => remove(index)}
                            disabled={isFetching || updateMutation.isLoading}
                            className="flex items-center justify-center rounded-md w-9 h-9 shrink-0 hover:bg-gray-200 dark:hover:bg-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                          >
                            <XMarkIcon className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                      {filteredUnits.length === 0 && search.trim() && (
                        <div className="col-span-3 py-4 text-sm text-center text-muted">
                          Không tìm thấy đơn vị
                        </div>
                      )}
                    </div>
                    <div className="px-5 pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('')
                          append({ Title: '' })
                        }}
                        disabled={
                          isLoading || isFetching || updateMutation.isLoading
                        }
                        className="w-full flex items-center justify-center shrink-0 gap-2 py-2.5 text-gray-600 transition border border-gray-300 border-dashed rounded-full bg-gray-50 hover:bg-gray-100 hover:border-gray-400 disabled:opacity-50 dark:bg-dark-light dark:border-dark-separator dark:text-white"
                      >
                        <PlusIcon className="w-5 h-5" aria-hidden="true" />
                        Thêm mới đơn vị
                      </button>
                    </div>
                    {(isLoading || isFetching) && (
                      <div className="absolute top-0 left-0 flex items-center justify-center w-full h-full bg-white/90">
                        <div role="status">
                          <svg
                            aria-hidden="true"
                            className="w-8 h-8 text-gray-300 animate-spin fill-primary"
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
                      </div>
                    )}
                  </div>
                  <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                    <div className="flex justify-end">
                      <Button
                        onClick={onHide}
                        type="button"
                        className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded-lg shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                      >
                        Hủy
                      </Button>
                      <Button
                        loading={updateMutation.isLoading}
                        disabled={
                          isFetching ||
                          isLoading ||
                          isError ||
                          updateMutation.isLoading
                        }
                        type="submit"
                        className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded-lg shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                      >
                        Lưu thay đổi
                      </Button>
                    </div>
                  </div>
                </div>
              </m.div>
            </form>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerSettingsUnits
