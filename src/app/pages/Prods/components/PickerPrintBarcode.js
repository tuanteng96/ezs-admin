import React, { useState } from 'react'
import { Dialog } from '@headlessui/react'
import { AnimatePresence, m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import Select from 'react-select'
import { Controller, useForm } from 'react-hook-form'
import { Checkbox } from 'src/_ezs/partials/forms/checkbox/Checkbox'
import { InputNumber } from 'src/_ezs/partials/forms/input/InputNumber'
import { SelectProdSelect2 } from 'src/_ezs/partials/select/SelectProdSelect2'
import { Button } from 'src/_ezs/partials/button'
import { toast } from 'react-toastify'

const paperOptions = [
  { value: '2', label: 'Khổ 2 tem' },
  { value: '3', label: 'Khổ 3 tem' },
  { value: 'A4', label: 'Khổ giấy A4' },
  { value: 'A5', label: 'Khổ giấy A5' }
]

const sizeOptionsByPaper = {
  2: [
    {
      value: '72x22',
      label: '72 × 22 mm (2.83 × 0.86 inch)',
      width: 72,
      height: 22
    },
    {
      value: '74x22',
      label: '74 × 22 mm (2.91 × 0.86 inch)',
      width: 74,
      height: 22
    }
  ],
  3: [
    {
      value: '110x22',
      label: '110 × 22 mm (4.33 × 0.86 inch)',
      width: 110,
      height: 22
    }
  ],
  A4: [
    { value: 'tomy-138', label: 'Tomy No.138 - 100 tem' },
    { value: 'tomy-145', label: 'Tomy No.145 - 65 tem' },
    { value: 'tomy-146', label: 'Tomy No.146 - 180 tem' }
  ],
  A5: [{ value: 'tomy-108', label: 'Tomy No.108 - 40 tem' }]
}

const displayOptions = [
  { value: 'name', label: 'Tên mặt hàng' },
  { value: 'sku', label: 'Mã SKU' },
  { value: 'price', label: 'Giá bán' }
]

function PickerPrintBarcode({ children }) {
  const [visible, setVisible] = useState(false)
  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { isSubmitting }
  } = useForm({
    defaultValues: {
      paper: paperOptions[0],
      size: sizeOptionsByPaper['2'][0],
      display: { name: true, sku: true, price: true },
      quantity: 1,
      products: []
    }
  })
  const { paper, size, display } = watch()
  const sizeOptions = sizeOptionsByPaper[paper.value]
  const onSubmit = async values => {
    try {
      // Let the browser paint the submitting state before generating the PDF.
      await new Promise(resolve =>
        requestAnimationFrame(() => setTimeout(resolve, 0))
      )
      const { createBarcodePdf } = await import('../utils/barcodePdf')
      const pdf = await createBarcodePdf(values)
      const filename = `ma-vach-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.pdf`
      await pdf.save(filename, { returnPromise: true })
    } catch (error) {
      toast.error(error?.message || 'Không thể tạo PDF. Vui lòng thử lại.')
    }
  }
  const onHide = () => {
    setVisible(false)
    reset()
  }

  return (
    <>
      {children({ open: () => setVisible(true) })}
      <AnimatePresence>
        {visible && (
          <Dialog
            static
            open
            onClose={onHide}
            className="fixed inset-0 flex items-center justify-center z-[1003] font-number"
          >
            <m.div
              className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onHide}
            />
            <m.div
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[500px] max-w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <Dialog.Panel
                as="form"
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col w-full max-h-full bg-white rounded shadow-lg dark:bg-dark-aside"
              >
                <div className="relative flex items-center justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <Dialog.Title className="text-2xl font-bold">
                    In mã vạch
                  </Dialog.Title>
                  <button
                    type="button"
                    aria-label="Đóng"
                    onClick={onHide}
                    className="absolute flex items-center justify-center w-12 h-12 -translate-y-1/2 right-2 top-1/2"
                  >
                    <XMarkIcon className="w-8" aria-hidden="true" />
                  </button>
                </div>
                <div className="min-h-0 p-5 space-y-5 overflow-y-auto grow">
                  <div>
                    <label htmlFor="barcode-paper" className="block mb-1">
                      Khổ giấy in
                    </label>
                    <Controller
                      name="paper"
                      control={control}
                      render={({ field: { ref, ...field } }) => (
                        <Select
                          {...field}
                          inputId="barcode-paper"
                          className="select-control"
                          classNamePrefix="select"
                          options={paperOptions}
                          onChange={option => {
                            field.onChange(option)
                            setValue(
                              'size',
                              sizeOptionsByPaper[option.value][0],
                              { shouldDirty: true }
                            )
                          }}
                          isSearchable={false}
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label htmlFor="barcode-size" className="block mb-1">
                      Kích cỡ
                    </label>
                    <Controller
                      name="size"
                      control={control}
                      render={({ field: { ref, ...field } }) => (
                        <Select
                          {...field}
                          inputId="barcode-size"
                          className="select-control"
                          classNamePrefix="select"
                          options={sizeOptions}
                          isSearchable={false}
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label htmlFor="barcode-quantity" className="block mb-1">
                      Số lượng trên mỗi mặt hàng
                    </label>
                    <Controller
                      name="quantity"
                      control={control}
                      rules={{ required: true, min: 1 }}
                      render={({ field: { ref, onChange, ...field } }) => (
                        <InputNumber
                          {...field}
                          id="barcode-quantity"
                          inputMode="numeric"
                          thousandSeparator
                          decimalScale={0}
                          allowNegative={false}
                          isAllowed={({ floatValue }) =>
                            floatValue === undefined || floatValue >= 1
                          }
                          required
                          onValueChange={({ floatValue }) =>
                            onChange(floatValue ?? '')
                          }
                        />
                      )}
                    />
                  </div>
                  <div>
                    <label htmlFor="barcode-products" className="block mb-1">
                      Mặt hàng in mã vạch
                    </label>
                    <Controller
                      name="products"
                      control={control}
                      render={({ field: { ref, ...field } }) => (
                        <SelectProdSelect2
                          {...field}
                          inputId="barcode-products"
                          className="select-control"
                          isMulti
                          removes={[-1]}
                          Params={{
                            cmd: 'prod',
                            ignore_rootsv: 1,
                            cate_name: 'dich_vu,san_pham,phu_phi,nvl,the_tien',
                            _type: 'query',
                            includeSource: 1
                          }}
                          onChange={value => field.onChange(value || [])}
                          menuPortalTarget={null}
                          menuPlacement="auto"
                        />
                      )}
                    />
                  </div>
                  <fieldset>
                    <legend className="mb-3">Thông tin hiển thị</legend>
                    <div className="flex flex-wrap gap-5">
                      {displayOptions.map(option => (
                        <Controller
                          key={option.value}
                          name={`display.${option.value}`}
                          control={control}
                          render={({ field: { ref, ...field } }) => (
                            <Checkbox
                              {...field}
                              className="!w-auto !font-normal"
                              labelText={option.label}
                              checked={field.value}
                              onChange={event =>
                                field.onChange(event.target.checked)
                              }
                            />
                          )}
                        />
                      ))}
                    </div>
                  </fieldset>
                  <div>
                    <div className="mb-3">Xem trước (minh hoạ)</div>
                    <div className="flex items-center justify-center p-4 border rounded bg-gray-50 border-separator dark:bg-dark-light dark:border-dark-separator">
                      <div
                        role="img"
                        aria-label="Xem trước tem mã vạch"
                        className="flex flex-col items-center justify-center w-full max-w-[320px] gap-0.5 px-3 py-2 text-center text-black bg-white border border-gray-400 border-dashed rounded"
                        style={{
                          aspectRatio: size.width
                            ? `${size.width} / ${size.height}`
                            : undefined
                        }}
                      >
                        {display.name && (
                          <div className="text-sm leading-tight">
                            Tên măt hàng
                          </div>
                        )}
                        <div
                          aria-hidden="true"
                          className="w-3/4 h-9 shrink-0"
                          style={{
                            background:
                              'repeating-linear-gradient(90deg, #000 0 2px, #fff 2px 3px, #000 3px 4px, #fff 4px 7px, #000 7px 10px, #fff 10px 12px, #000 12px 13px, #fff 13px 16px)'
                          }}
                        />
                        {display.sku && (
                          <div className="text-xs leading-tight">
                            SP0003 (Mã SKU)
                          </div>
                        )}
                        {display.price && (
                          <div className="text-sm font-semibold leading-tight">
                            40.000 (Giá bán)
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="mt-2 text-xs text-muted">
                      {paper.label} · {size.label}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator shrink-0">
                  <Button
                    type="button"
                    onClick={onHide}
                    className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Huỷ
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    loading={isSubmitting}
                    aria-busy={isSubmitting}
                    className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                  >
                    Xuất File PDF
                  </Button>
                </div>
              </Dialog.Panel>
            </m.div>
          </Dialog>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerPrintBarcode
