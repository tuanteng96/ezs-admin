import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import clsx from 'clsx'
import { LayoutGroup, m } from 'framer-motion'
import moment from 'moment'
import React, { useMemo, useRef } from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import UploadsAPI from 'src/_ezs/api/uploads.api'
import WarehouseAPI from 'src/_ezs/api/warehouse.api'
import { useAuth } from 'src/_ezs/core/Auth'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { LoadingComponentFull } from 'src/_ezs/layout/components/loading/LoadingComponentFull'
import { Button } from 'src/_ezs/partials/button'
import { InputNumber } from 'src/_ezs/partials/forms'
import { InputDatePicker } from 'src/_ezs/partials/forms/input/InputDatePicker'
import {
  SelectProdCode,
  SelectProdCode2,
  SelectStocksWareHouse
} from 'src/_ezs/partials/select'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import Tooltip from 'rc-tooltip'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import {
  getDiscountFromPrice,
  getDiscountedPrice
} from 'src/_ezs/utils/PricingHelpers'

const buildProdCodeOption = item => ({
  ...item,
  label: `${item?.source?.OnStocks === '' ? '[Ngừng kinh doanh] ' : ''}[${
    item?.source?.DynamicID || item?.id || ''
  }] ${item?.text || item?.source?.Title || ''}`,
  value: item?.source?.ID || item?.value || ''
})

const priceColumns = [
  { key: 'fromPriceOrigin', title: 'Nguyên giá' },
  { key: 'fromDiscount', title: 'Chiết khấu' },
  { key: 'fromPrice', title: 'Đơn giá' }
]

function getSourcePricing(origin, price) {
  return {
    fromPriceOrigin: origin ?? '',
    fromPrice: price ?? origin ?? '',
    fromDiscount: getDiscountFromPrice(origin, price ?? origin)
  }
}

// const FormAddMaterial = ({ onSubmit: onSubmitAdd }) => {
//   const {
//     control,
//     handleSubmit,
//     setValue,
//     reset,
//     watch,
//     formState: { isDirty, isValid }
//   } = useForm({
//     defaultValues: {
//       fromTitle: null,
//       toTitle: null
//     }
//   })
//   const fromTitle = useWatch({
//     control,
//     name: 'fromTitle'
//   })

//   const onSubmit = values => {
//     onSubmitAdd(values, reset)
//   }

//   return (
//     <form
//       onSubmit={handleSubmit(onSubmit)}
//       className="px-4 pt-4 lg:px-6 lg:pt-6"
//     >
//       <div className="items-center md:flex">
//         <div className="flex-1">
//           <Controller
//             name="fromTitle"
//             control={control}
//             rules={{ required: true }}
//             render={({ field: { ref, ...field }, fieldState }) => (
//               <SelectProdCode
//                 className="select-control"
//                 Params={{
//                   cmd: 'prodcode',
//                   includeSource: 1,
//                   cate_name: 'san_pham,nvl',
//                   _type: 'query'
//                 }}
//                 menuPosition="fixed"
//                 styles={{
//                   menuPortal: base => ({
//                     ...base,
//                     zIndex: 9999
//                   })
//                 }}
//                 menuPortalTarget={document.body}
//                 isClearable
//                 value={field.value}
//                 onChange={(val, triggeredAction) => {
//                   if (triggeredAction?.action === 'clear') {
//                     setValue('toTitle', null)
//                   }
//                   field.onChange(val)
//                 }}
//               />
//             )}
//           />
//         </div>
//         <div className="flex justify-center py-2 md:px-4 md:py-0 md:block">
//           <ArrowRightIcon className="w-6 rotate-90 md:rotate-0" />
//         </div>
//         <div className="flex-1">
//           <Controller
//             name="toTitle"
//             control={control}
//             rules={{ required: true }}
//             render={({ field: { ref, ...field }, fieldState }) => (
//               <SelectProdCode2
//                 autoChange
//                 textAll="Tất cả"
//                 isDisabled={!fromTitle}
//                 Key={fromTitle?.source?.ID || ''}
//                 className="select-control"
//                 Params={
//                   fromTitle
//                     ? {
//                         cmd: 'prodcode',
//                         includeSource: 1,
//                         cate_name: 'san_pham,nvl',
//                         _type: 'query',
//                         relUnitID: fromTitle?.source?.ID,
//                         from: 'xuat_kho_lam_nvl'
//                       }
//                     : null
//                 }
//                 menuPosition="fixed"
//                 styles={{
//                   menuPortal: base => ({
//                     ...base,
//                     zIndex: 9999
//                   })
//                 }}
//                 menuPortalTarget={document.body}
//                 isClearable
//                 value={field.value}
//                 onChange={val => field.onChange(val)}
//               />
//             )}
//           />
//         </div>
//         <div className="mt-3 md:ml-4 md:mt-0">
//           <Button
//             type="submit"
//             className="relative flex items-center justify-center w-full h-12 px-4 text-white transition rounded shadow-lg md:w-auto bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70"
//             disabled={!isDirty || !isValid}
//           >
//             Thêm chuyển đổi
//           </Button>
//         </div>
//       </div>
//     </form>
//   )
// }

function MaterialConversion(props) {
  const navigate = useNavigate()
  const { pathname, state, search } = useLocation()
  const { CrStocks } = useAuth()
  const { GlobalConfig } = useLayout()
  const queryClient = useQueryClient()
  const { xuat_nhap_diem, xuat_nhap_ten_slg, adminTools_byStock } = useRoles([
    'xuat_nhap_diem',
    'xuat_nhap_ten_slg',
    'adminTools_byStock'
  ])

  const fileInput = useRef(null)

  const handleClick = () => {
    fileInput.current.click()
  }

  const { watch, getValues, control, handleSubmit, setValue, reset } = useForm({
    defaultValues: {
      data: [
        {
          fromBarcode: null,
          fromCode: '',
          fromPrice: '',
          fromQty: '',
          fromTitle: null,
          fromUnit: '',
          ratioText: '',
          toBarcode: null,
          toCode: '',
          toPrice: '',
          toQty: '',
          toQtyInit: '',
          toTitle: null,
          toTitleChange: null,
          toTitleAutoChangeLocked: false,
          toUnit: '',
          valid: true,
          validCount: ''
        }
      ],
      stockid: CrStocks?.ID || 0,
      CreateDate: null
    }
  })

  let { data } = watch()

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: 'data'
  })

  const tableData = useMemo(
    () => (fields || []).map((field, index) => ({ ...field, __index: index })),
    [fields]
  )

  const columns = useMemo(
    () => [
      {
        key: 'ID',
        title: 'STT',
        dataKey: 'ID',
        width: 60,
        sortable: false,
        align: 'center',
        cellRenderer: ({ rowIndex }) => rowIndex + 1,
        rowSpan: ({ rowData }) => rowData?.rowSpan || 1
      },
      {
        key: 'fromTitle',
        title: 'Sản phẩm xuất',
        dataKey: 'fromTitle',
        width: 350,
        sortable: false,
        cellRenderer: ({ rowData, rowIndex }) => {
          const actualIndex = rowData.__index ?? rowIndex

          return (
            <div className="w-full">
              <Controller
                name={`data[${actualIndex}].fromTitle`}
                control={control}
                rules={{ required: true }}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <>
                    <Tooltip
                      placement="top"
                      trigger={['hover']}
                      overlayClassName="!z-[10000]"
                      overlay={
                        field.value ? (
                          <div className="max-w-[420px] break-words bg-white shadow-lg p-4 font-number rounded">
                            <div className="font-semibold">
                              {field.value?.text}
                            </div>
                            <div className="text-sm text-muted2">
                              {[
                                field.value?.source?.DynamicID,
                                field.value?.source?.StockUnit
                              ].join(' - ')}
                            </div>
                          </div>
                        ) : (
                          <></>
                        )
                      }
                      destroyTooltipOnHide
                    >
                      <div>
                        <SelectProdCode
                          className={clsx(
                            'select-control',
                            fieldState?.invalid && 'select-control-error'
                          )}
                          Params={{
                            cmd: 'prodcode',
                            includeSource: 1,
                            cate_name: 'san_pham,nvl',
                            _type: 'query'
                          }}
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
                          onChange={(val, triggeredAction) => {
                            resetSplitGroup(actualIndex, val, 1)
                          }}
                        />
                      </div>
                    </Tooltip>
                  </>
                )}
              />
              {/* <div className="font-semibold">
              [{rowData.fromCode}] {rowData.fromTitle}
            </div>
            {rowData.fromUnit ? (
              <div className="inline-block text-muted2">
                ({rowData.fromUnit})
              </div>
            ) : (
              <></>
            )} */}
            </div>
          )
        },
        rowSpan: ({ rowData }) => rowData?.rowSpan || 1
      },
      {
        key: 'fromQty',
        title: 'Số lượng',
        dataKey: 'fromQty',
        width: 120,
        cellRenderer: ({ rowData, rowIndex }) => {
          const actualIndex = rowData.__index ?? rowIndex
          return (
            <Controller
              rules={{
                required: true
              }}
              name={`data[${actualIndex}].fromQty`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <InputNumber
                  errorMessageForce={fieldState.invalid}
                  className="px-3 py-2.5"
                  placeholder="SL"
                  value={field.value}
                  onValueChange={val => {
                    if (rowData?.timeStamp) {
                      const sameTimeStampIndexes = fields
                        .map((item, index) =>
                          item.timeStamp === rowData.timeStamp ? index : -1
                        )
                        .filter(index => index !== -1)
                      if (sameTimeStampIndexes?.length > 0) {
                        for (let i of sameTimeStampIndexes) {
                          setValue(`data[${i}].fromQty`, val?.floatValue || '')
                          setValue(
                            `data[${i}].toQty`,
                            (val.floatValue || 0) * data[i].toQtyInit
                          )
                          setValue(
                            `data[${i}].ratioText`,
                            `${val.floatValue || 0}x${data[i].toQtyInit}`
                          )
                        }
                      }
                    } else {
                      field.onChange(val.floatValue || '')

                      setValue(
                        `data[${rowIndex}].toQty`,
                        (val.floatValue || 0) * rowData.toQtyInit
                      )
                      setValue(
                        `data[${rowIndex}].ratioText`,
                        `${val.floatValue || 0}x${rowData.toQtyInit}`
                      )
                    }
                  }}
                  allowNegative={false}
                  isAllowed={inputObj => {
                    const { floatValue } = inputObj
                    if (floatValue < 0) return
                    return true
                  }}
                />
              )}
            />
          )
        },
        sortable: false,
        rowSpan: ({ rowData }) => rowData?.rowSpan || 1
      },
      {
        key: 'toTitleChange',
        title: 'Nguyên vật liệu tương ứng',
        dataKey: 'toTitleChange',
        width: !GlobalConfig?.Admin?.show_nvl_after_prodcode ? 0 : 350,
        sortable: false,
        cellRenderer: ({ rowData, rowIndex }) => {
          const actualIndex = rowData.__index ?? rowIndex
          return (
            <div className="w-full">
              <Controller
                name={`data[${actualIndex}].toTitleChange`}
                control={control}
                rules={{ required: true }}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <>
                    <Tooltip
                      placement="top"
                      trigger={['hover']}
                      overlayClassName="!z-[10000]"
                      overlay={
                        field.value &&
                        field.value?.label !== 'Tất cả nguyên vật liệu' ? (
                          <div className="max-w-[420px] break-words bg-white shadow-lg p-4 font-number rounded">
                            <div className="font-semibold">
                              {field.value?.text}
                            </div>
                            <div className="text-sm text-muted2">
                              {[
                                field.value?.source?.DynamicID,
                                field.value?.source?.StockUnit
                              ].join(' - ')}
                            </div>
                          </div>
                        ) : (
                          <></>
                        )
                      }
                      destroyTooltipOnHide
                    >
                      <div>
                        <SelectProdCode2
                          autoChange
                          disableAutoChange={
                            !!data[actualIndex].toTitleAutoChangeLocked
                          }
                          textAll="Tất cả nguyên vật liệu"
                          isDisabled={!data[actualIndex].fromTitle}
                          Key={data[actualIndex].fromTitle?.source?.ID || ''}
                          className={clsx(
                            'select-control',
                            fieldState?.invalid && 'select-control-error'
                          )}
                          Params={
                            data[actualIndex].fromTitle
                              ? {
                                  cmd: 'prodcode',
                                  includeSource: 1,
                                  cate_name: 'san_pham,nvl',
                                  _type: 'query',
                                  //relUnit: watch().fromTitle?.source?.StockUnit,
                                  relUnitID:
                                    data[actualIndex].fromTitle?.source?.ID,
                                  from: 'xuat_kho_lam_nvl'
                                }
                              : null
                          }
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
                          onChange={(val, actionMeta) => {
                            onSplitItems(actualIndex, val, actionMeta)
                          }}
                        />
                      </div>
                    </Tooltip>
                  </>
                )}
              />
              {/* <div className="font-semibold">
                [{rowData.toCode}] {rowData.toTitle}
              </div>
              {rowData.toUnit ? (
                <div className="inline-block text-muted2">
                  ({rowData.toUnit})
                </div>
              ) : (
                <></>
              )} */}
            </div>
          )
        },
        rowSpan: ({ rowData }) => rowData?.rowSpan || 1
      },
      // {
      //   key: 'toTitle',
      //   title: 'Thông tin chuyển đổi',
      //   dataKey: 'toTitle',
      //   cellRenderer: ({ rowData, rowIndex }) => (
      //     <Controller
      //       name={`data[${rowIndex}].toTitle`}
      //       control={control}
      //       render={({ field: { ref, ...field }, fieldState }) => (
      //         <div className="font-number">
      //           {field?.value && (
      //             <>
      //               <div className="font-semibold">
      //                 [{field?.value?.id}] {field?.value?.text}
      //               </div>
      //               <div className="text-muted2">
      //                 {field?.value?.source?.StockUnit}
      //               </div>
      //             </>
      //           )}
      //         </div>
      //       )}
      //     />
      //   ),
      //   width: 300,
      //   sortable: false
      // },
      {
        key: 'Info',
        title: '',
        dataKey: 'Info',
        width: 300,
        sortable: false,
        cellRenderer: ({ rowData, rowIndex }) => {
          const actualIndex = rowData.__index ?? rowIndex
          if (!data[actualIndex]?.toQty) return <></>
          return (
            <div className="font-number">
              Kho Tiêu hao được + {data[actualIndex]?.toQty || 0}
              {data[actualIndex]?.toTitle?.source?.StockUnit &&
                ` (${data[actualIndex]?.toTitle?.source?.StockUnit})`}
              {data[actualIndex]?.toTitle?.source?.Title &&
                ` ${data[actualIndex]?.toTitle?.source?.Title}`}
              {data[actualIndex]?.toTitle?.id &&
                ` (${data[actualIndex]?.toTitle?.id})`}
            </div>
          )
        },
        flexGrow: !GlobalConfig?.Admin?.show_nvl_after_prodcode ? 1 : 0
      },
      ...(xuat_nhap_diem?.hasRight
        ? priceColumns.map(({ key, title }) => ({
            key,
            title,
            dataKey: key,
            width: 170,
            sortable: false,
            rowSpan: ({ rowData }) => rowData?.rowSpan || 1,
            cellRenderer: ({ rowData, rowIndex }) => {
              const index = rowData.__index ?? rowIndex
              if (
                rowData.timeStamp &&
                fields[index - 1]?.timeStamp === rowData.timeStamp
              ) {
                return null
              }

              return (
                <Controller
                  name={`data[${index}].${key}`}
                  control={control}
                  render={({ field }) => (
                    <div className="relative w-full">
                      <InputNumber
                        aria-label={title}
                        placeholder={title}
                        value={field.value ?? ''}
                        thousandSeparator
                        allowNegative={false}
                        className={clsx(
                          'py-2.5 pl-3 font-number',
                          key === 'fromDiscount' ? 'pr-9' : 'pr-3'
                        )}
                        onValueChange={({ floatValue }, { source }) => {
                          if (source !== 'event') return
                          updateSourcePricing(index, key, floatValue ?? '')
                        }}
                      />
                      {key === 'fromDiscount' && (
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                          {field.value > 100 ? 'đ' : '%'}
                        </span>
                      )}
                    </div>
                  )}
                />
              )
            }
          }))
        : []),
      // {
      //   key: 'toQty',
      //   title: 'SL sau chuyển đổi',
      //   dataKey: 'toQty',
      //   width: 180,
      //   sortable: false,
      //   cellRenderer: ({ rowData, rowIndex }) => (
      //     <Controller
      //       name={`data[${rowIndex}].toQty`}
      //       control={control}
      //       render={({ field: { ref, ...field }, fieldState }) => (
      //         <>{field.value}</>
      //       )}
      //     />
      //   )
      // },
      // {
      //   key: 'ratioText',
      //   title: 'Tỉ lệ',
      //   dataKey: 'ratioText',
      //   cellRenderer: ({ rowData, rowIndex }) => (
      //     <Controller
      //       name={`data[${rowIndex}].ratioText`}
      //       control={control}
      //       render={({ field: { ref, ...field }, fieldState }) => (
      //         <>{field.value}</>
      //       )}
      //     />
      //   ),
      //   width: 150,
      //   sortable: false
      // },
      {
        key: '#',
        title: '#',
        dataKey: '#',
        cellRenderer: ({ rowIndex, rowData }) => (
          <div
            className="px-2.5 h-8 flex items-center text-[13px] text-white rounded cursor-pointer bg-danger hover:bg-dangerhv"
            onClick={() => {
              if (rowData?.timeStamp) {
                const sameTimeStampIndexes = fields
                  .map((item, index) =>
                    item.timeStamp === rowData.timeStamp ? index : -1
                  )
                  .filter(index => index !== -1)

                if (sameTimeStampIndexes.length > 0) {
                  remove(sameTimeStampIndexes)
                }
              } else {
                remove(rowIndex)
              }
            }}
          >
            Xóa
          </div>
        ),
        width: 80,
        sortable: false,
        align: 'center',
        frozen: 'right',
        rowSpan: ({ rowData }) => rowData?.rowSpan || 1
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      data,
      fields,
      GlobalConfig?.Admin?.show_nvl_after_prodcode,
      xuat_nhap_diem?.hasRight
    ]
  )

  const updateSourcePricing = (index, key, value) => {
    const rows = getValues('data')
    const row = rows[index]
    const next = { ...row, [key]: value }
    if (key === 'fromPrice') {
      next.fromDiscount = getDiscountFromPrice(next.fromPriceOrigin, value)
    } else if (next.fromPriceOrigin > 0) {
      next.fromPrice = getDiscountedPrice(
        next.fromPriceOrigin,
        next.fromDiscount
      )
    }

    rows.forEach((item, rowIndex) => {
      if (
        rowIndex === index ||
        (row.timeStamp && row.timeStamp === item.timeStamp)
      ) {
        priceColumns.forEach(({ key }) => {
          setValue(`data[${rowIndex}].${key}`, next[key] ?? '')
        })
      }
    })
  }

  const resetSplitGroup = (
    index,
    nextFromTitle,
    nextFromQty = 1,
    nextAutoChangeLocked = false
  ) => {
    const currentData = (getValues('data') || []).map(item => ({ ...item }))
    const item = currentData[index]
    let newData = [...currentData]
    const source = nextFromTitle?.source
    const pricing =
      xuat_nhap_diem?.hasRight && nextFromTitle !== item?.fromTitle
        ? getSourcePricing(
            source?.PriceProduct ?? source?.PriceBase,
            source?.PriceBase || undefined
          )
        : {}

    if (item?.timeStamp) {
      const sameTimeStampIndexes = newData
        .map((row, rowIndex) =>
          row.timeStamp === item.timeStamp ? rowIndex : -1
        )
        .filter(rowIndex => rowIndex !== -1)

      const rootIndex = sameTimeStampIndexes[0]

      newData[rootIndex] = {
        ...newData[rootIndex],
        ...pricing,
        fromTitle: nextFromTitle || null,
        fromQty: nextFromQty,
        toTitle: null,
        toTitleChange: null,
        toTitleAutoChangeLocked: nextAutoChangeLocked,
        toCode: '',
        toUnit: '',
        toQty: '',
        toQtyInit: '',
        ratioText: '',
        rowSpan: 1,
        timeStamp: null
      }

      if (sameTimeStampIndexes.length > 1) {
        newData = newData.filter(
          (_, rowIndex) =>
            rowIndex === rootIndex || !sameTimeStampIndexes.includes(rowIndex)
        )
      }

      replace(newData)
      return
    }

    setValue(`data[${index}].fromTitle`, nextFromTitle || null)
    Object.entries(pricing).forEach(([key, value]) => {
      setValue(`data[${index}].${key}`, value)
    })
    setValue(`data[${index}].fromQty`, nextFromQty)
    setValue(`data[${index}].toTitleAutoChangeLocked`, nextAutoChangeLocked)
    setValue(`data[${index}].toTitleChange`, null)
    setValue(`data[${index}].toTitle`, null)
    setValue(`data[${index}].toCode`, '')
    setValue(`data[${index}].toUnit`, '')
    setValue(`data[${index}].toQty`, '')
    setValue(`data[${index}].toQtyInit`, '')
    setValue(`data[${index}].ratioText`, '')
  }

  const onSplitItems = (index, selectedOption, actionMeta) => {
    const currentData = (getValues('data') || []).map(item => ({ ...item }))

    if (!selectedOption) {
      resetSplitGroup(
        index,
        currentData[index]?.fromTitle,
        currentData[index]?.fromQty || 1,
        true
      )
      return
    }

    const item = currentData[index]
    if (!selectedOption || selectedOption.value !== -1 || item?.timeStamp) {
      let newData = [...currentData]
      let toItem = selectedOption
      newData[index].toTitleAutoChangeLocked = actionMeta?.action === 'clear'
      newData[index].toTitleChange = selectedOption
      newData[index].toCode = toItem.id
      newData[index].toUnit = toItem.source?.StockUnit
      newData[index].toTitle = toItem
      newData[index].toQty = Number(
        JSON.parse(toItem.source?.Meta)?.otherUnit?.find(
          x => Number(x.ProdID) === item.fromTitle?.source?.ID
        )?.Qty || 0
      )
      newData[index].toQtyInit = Number(
        JSON.parse(toItem.source?.Meta)?.otherUnit?.find(
          x => Number(x.ProdID) === item.fromTitle?.source?.ID
        )?.Qty || 0
      )
      newData[index].ratioText = `1x${newData[index].toQty}`

      replace(newData)
      return
    }

    const splitItems = selectedOption.Items || []

    if (splitItems.length > 0) {
      const timeStamp = new Date().getTime()
      let newData = [...currentData]
      splitItems.forEach((toItem, idx) => {
        if (idx === 0) {
          newData[index].rowSpan = splitItems.length
          newData[index].timeStamp = timeStamp
          newData[index].toTitleAutoChangeLocked = false
          newData[index].toTitleChange = selectedOption
          newData[index].toCode = toItem.id
          newData[index].toUnit = toItem.source?.StockUnit
          newData[index].toTitle = toItem
          newData[index].toQty = Number(
            JSON.parse(toItem.source?.Meta)?.otherUnit?.find(
              x => Number(x.ProdID) === item.fromTitle?.source?.ID
            )?.Qty || 0
          )
          newData[index].toQtyInit = Number(
            JSON.parse(toItem.source?.Meta)?.otherUnit?.find(
              x => Number(x.ProdID) === item.fromTitle?.source?.ID
            )?.Qty || 0
          )
          newData[index].ratioText = `1x${newData[index].toQty}`
        } else {
          newData.splice(index + idx, 0, {
            fromCode: item.fromCode,
            fromUnit: item.fromUnit,
            fromTitle: item.fromTitle,
            fromQty: item.fromQty,
            fromBarcode: item.fromBarcode,
            fromPrice: item.fromPrice,
            fromPriceOrigin: item.fromPriceOrigin,
            fromDiscount: item.fromDiscount,
            toTitleChange: selectedOption,
            toTitleAutoChangeLocked: false,
            toCode: toItem.id,
            toUnit: toItem.source?.StockUnit,
            toTitle: toItem,
            toQty: Number(
              JSON.parse(toItem.source?.Meta)?.otherUnit?.find(
                x => Number(x.ProdID) === item.fromTitle?.source?.ID
              )?.Qty || 0
            ),
            toQtyInit: Number(
              JSON.parse(toItem.source?.Meta)?.otherUnit?.find(
                x => Number(x.ProdID) === item.fromTitle?.source?.ID
              )?.Qty || 0
            ),
            toBarcode: null,
            toPrice: 0,
            valid: true,
            ratioText: `1x${Number(
              JSON.parse(toItem.source?.Meta)?.otherUnit?.find(
                x => Number(x.ProdID) === item.fromTitle?.source?.ID
              )?.Qty || 0
            )}`,
            validCount: 3,
            rowSpan: 1,
            timeStamp
          })
        }
      })

      replace(newData)
    }
  }

  const rowRenderer = ({ rowData, rowIndex, cells, columns, isScrolling }) => {
    // if (isScrolling)
    //   return (
    //     <div className="pl-15px d-flex align-items">
    //       <div className="spinner spinner-primary w-40px"></div> Đang tải ...
    //     </div>
    //   )
    const indexList = columns.flatMap(({ key }, index) =>
      index < 4 || priceColumns.some(column => column.key === key)
        ? [index]
        : []
    )
    for (let index of indexList) {
      const rowSpan =
        columns[index]?.rowSpan && columns[index].rowSpan({ rowData, rowIndex })
      if (rowSpan > 1) {
        const cell = cells[index]
        const style = {
          ...cell.props.style,
          backgroundColor: '#fff',
          height: rowSpan * 80 - 1,
          alignSelf: 'flex-start',
          zIndex: 1
        }
        cells[index] = React.cloneElement(cell, { style })
      }
    }
    return cells
  }

  const ConvertMutation = useMutation({
    mutationFn: async body => {
      let rs = await WarehouseAPI.whouseConvert(body)
      await queryClient.invalidateQueries({ queryKey: ['ListImportExport'] })
      return rs
    }
  })

  const uploadMutation = useMutation({
    mutationFn: async body => {
      const file = await UploadsAPI.sendFile(body)
      return WarehouseAPI.importExcelFile({ file: file?.data?.data })
    }
  })

  const recheckMutation = useMutation({
    mutationFn: async body => {
      let newBody = { ...body }
      delete newBody.from
      let { data } = await WarehouseAPI.getListProdCode(body)

      return data?.data && data?.data.length > 0
        ? data?.data && data?.data.length > 1
          ? {
              label: 'Tất cả nguyên vật liệu',
              from: body.from,
              items: data?.data || []
            }
          : {
              ...data?.data[0],
              from: body.from
            }
        : null
    }
  })

  const onSubmit = values => {
    let result = []
    let timeStampMap = new Map()
    let indexCounter = 0

    for (const { fromPriceOrigin, fromDiscount, ...item } of values.data ||
      []) {
      let newItem = {
        ...item,
        fromUnit: item?.fromTitle?.source?.StockUnit,
        fromCode: item?.fromTitle?.source?.DynamicID,
        fromTitle: item?.fromTitle?.source?.Title,
        toTitle: item?.toTitle?.source?.Title
      }

      delete newItem['toTitleChange']

      if (item.timeStamp) {
        if (!timeStampMap.has(item.timeStamp)) {
          timeStampMap.set(item.timeStamp, indexCounter++)
        }
        newItem.rowIndex = timeStampMap.get(item.timeStamp)
      } else {
        newItem.rowIndex = indexCounter++
      }

      result.push(newItem)
    }
    var bodyFormData = new FormData()
    bodyFormData.append('stockid', values.stockid)
    bodyFormData.append(
      'data',
      JSON.stringify(
        values?.CreateDate
          ? result.map(x => ({
              ...x,
              CreateDate: moment(values?.CreateDate).format('YYYY-MM-DD HH:mm')
            }))
          : result
      )
    )

    ConvertMutation.mutate(bodyFormData, {
      onSuccess: data => {
        reset()
        toast.success('Chuyển đổi xuất thành công.')
      }
    })
  }

  const handleFileChange = event => {
    const data = new FormData()
    data.append(event.target.files[0].name, event.target.files[0])
    uploadMutation.mutate(data, {
      onSuccess: async ({ data }) => {
        fileInput.current.value = ''
        let newItems =
          data?.items && data.items.length > 0
            ? data.items.filter(x => x.ProdID)
            : []
        if (newItems.length > 0) {
          const requests = newItems.map(async item => {
            return recheckMutation.mutateAsync({
              cmd: 'prodcode',
              includeSource: 1,
              cate_name: 'san_pham,nvl',
              _type: 'query',
              relUnit: item?.StockUnit || '',
              relUnitID: item?.ProdID || '',
              q: '',
              from: item
            })
          })

          try {
            const results = await Promise.all(requests)

            if (results && results.length > 0) {
              const groupTime = Date.now()
              let newValues = results
                .map((val, i) => {
                  const pricing = xuat_nhap_diem?.hasRight
                    ? getSourcePricing(
                        val?.from?.ImportPriceOrigin,
                        val?.from?.ImportPrice ??
                          val?.from?.ImportPriceOrigin ??
                          0
                      )
                    : { fromPrice: 0 }
                  if (val?.items && val?.items.length > 0) {
                    let arr = val.items.map((item, idx) => {
                      const timeStamp = groupTime + i

                      let obj = null
                      let fromTitle = val?.from
                      let toTitle = item
                      let Meta = JSON.parse(toTitle.source?.Meta)
                      let index = Meta?.otherUnit.findIndex(
                        x => Number(x.ProdID) === fromTitle?.ProdID
                      )

                      if (index > -1) {
                        const fromOption = buildProdCodeOption({
                          id: fromTitle?.ProdCode,
                          text: fromTitle?.ProdTitle,
                          source: {
                            ID: fromTitle?.ProdID,
                            Title: fromTitle?.ProdTitle,
                            StockUnit: fromTitle?.StockUnit,
                            DynamicID: fromTitle?.ProdCode,
                            OnStocks: fromTitle?.OnStocks || 1
                          }
                        })

                        const toOption = buildProdCodeOption(toTitle)

                        obj = {
                          timeStamp,
                          rowSpan: idx === 0 ? val.items.length : 1,
                          fromCode: fromTitle?.ProdCode,
                          fromUnit: fromTitle?.StockUnit,
                          fromTitle: fromOption,
                          fromQty: fromTitle?.Qty || 1,
                          fromBarcode: null,
                          ...pricing,
                          toCode: toTitle.id,
                          toUnit: toTitle.source?.StockUnit,
                          toTitleChange: {
                            label: 'Tất cả nguyên vật liệu',
                            value: -1,
                            from: val?.from,
                            items: val?.items || []
                          },
                          toTitle: toOption,
                          toQty: Number(Meta?.otherUnit[index].Qty),
                          toQtyInit: Number(Meta?.otherUnit[index].Qty),
                          toBarcode: null,
                          toPrice: 0,
                          valid: true,
                          ratioText: `1x${Meta?.otherUnit[index].Qty}`,
                          validCount: 3
                        }
                      }
                      return obj
                    })
                    return arr.filter(x => x)
                  }

                  let obj = null
                  let fromTitle = val?.from
                  let toTitle = val
                  let Meta = JSON.parse(toTitle.source?.Meta)
                  let index = Meta?.otherUnit.findIndex(
                    x => Number(x.ProdID) === fromTitle?.ProdID
                  )
                  if (index > -1) {
                    const fromOption = buildProdCodeOption({
                      id: fromTitle?.ProdCode,
                      text: fromTitle?.ProdTitle,
                      source: {
                        ID: fromTitle?.ProdID,
                        Title: fromTitle?.ProdTitle,
                        StockUnit: fromTitle?.StockUnit,
                        DynamicID: fromTitle?.ProdCode,
                        OnStocks: fromTitle?.OnStocks || 1
                      }
                    })

                    const toOption = buildProdCodeOption(toTitle)

                    obj = {
                      fromCode: fromTitle?.ProdCode,
                      fromUnit: fromTitle?.StockUnit,
                      fromTitle: fromOption,
                      fromQty: fromTitle?.Qty || 1,
                      fromBarcode: null,
                      ...pricing,
                      toCode: toTitle.id,
                      toUnit: toTitle.source?.StockUnit,
                      toTitleChange: toOption,
                      toTitle: toOption,
                      toQty: Number(Meta?.otherUnit[index].Qty),
                      toQtyInit: Number(Meta?.otherUnit[index].Qty),
                      toBarcode: null,
                      toPrice: 0,
                      valid: true,
                      ratioText: `1x${Meta?.otherUnit[index].Qty}`,
                      validCount: 3
                    }
                  }
                  return obj
                })
                .flatMap(x => (Array.isArray(x) ? x : [x]))
                .filter(x => x)
              replace(newValues)
            }
          } catch (error) {
            console.error('One or more API calls failed:', error)
          }
        }
      }
    })
  }

  const footerRenderer = () => {
    return (
      <div className="h-full bg-[#fafbfc] flex px-4 justify-center items-center relative">
        <div
          className="transition-all duration-200 ease-out flex items-center h-10 gap-1 px-5 text-sm font-semibold border border-dashed rounded-full cursor-pointer border-primary text-primary font-number shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] hover:scale-[1.03] hover:bg-white"
          onClick={() => {
            append({
              fromBarcode: null,
              fromCode: '',
              fromPrice: '',
              fromQty: '',
              fromTitle: null,
              fromUnit: '',
              ratioText: '',
              toBarcode: null,
              toCode: '',
              toPrice: '',
              toQty: '',
              toQtyInit: '',
              toTitle: null,
              toTitleChange: null,
              toTitleAutoChangeLocked: false,
              toUnit: '',
              valid: true,
              validCount: ''
            })
          }}
        >
          <PlusIcon className="w-4" /> Thêm sản phẩm
        </div>
        {data && data.length > 0 && (
          <div
            className="absolute flex items-center h-10 gap-1 px-3 text-sm font-medium transition-all duration-200 ease-out rounded-lg cursor-pointer right-4 hover:bg-dangerlight text-danger font-number"
            onClick={() => {
              replace([])
            }}
          >
            <svg
              className="w-5"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 32 32"
            >
              <path
                fillRule="evenodd"
                d="M10.879 3.545A3 3 0 0 1 13 2.667h6a3 3 0 0 1 3 3v1h5a1 1 0 1 1 0 2h-1v18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-18H5a1 1 0 0 1 0-2h5v-1a3 3 0 0 1 .879-2.122M8 8.667v18h16v-18zm12-2h-8v-1a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1zm-7 6a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0v-8a1 1 0 0 1 1-1m5 1a1 1 0 1 1 2 0v8a1 1 0 1 1-2 0z"
                clipRule="evenodd"
              />
            </svg>
            Xoá tất cả
          </div>
        )}
      </div>
    )
  }

  return (
    <LayoutGroup key={pathname}>
      <div className="fixed w-full h-full z-[1002] top-0 left-0">
        <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div
            className="absolute w-full h-full top-0 left bg-black/[.2] dark:bg-black/[.4]"
            onClick={() =>
              navigate({
                pathname: state?.prevFrom || '/catalogue/import-export',
                search: search
              })
            }
          ></div>
        </m.div>
        <m.div
          className="absolute top-0 right-0 z-10 w-full h-full bg-white max-w-7xl dark:bg-dark-aside"
          initial={{ x: '100%' }}
          transition={{
            transform: { ease: 'linear' }
          }}
          animate={{ x: '0' }}
        >
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between px-4 py-4 border-b lg:px-6 border-separator dark:border-dark-separator">
              <div className="w-10/12">
                <div className="text-xl font-bold truncate lg:text-2xl dark:text-graydark-800">
                  Xuất kho làm nguyên liệu
                </div>

                <div className="mt-1">
                  Bạn có thể
                  <a
                    href="/v2/filemau1.xlsx"
                    className="text-primary pl-1.5 cursor-pointer"
                    download
                  >
                    tải file Excel mẫu
                  </a>
                  <span className="pl-1.5">và chọn</span>
                  <span
                    className="text-primary pl-1.5 cursor-pointer"
                    onClick={handleClick}
                  >
                    Import từ Excel
                  </span>
                  <span className="pl-1.5">để tải lên.</span>
                  <input
                    className="hidden"
                    type="file"
                    onChange={e => handleFileChange(e)}
                    ref={fileInput}
                  />
                </div>
              </div>
              <div
                className="flex items-center justify-center w-10 h-10 transition cursor-pointer lg:w-12 lg:h-12 dark:text-graydark-800 hover:text-primary"
                onClick={() =>
                  navigate({
                    pathname: state?.prevFrom || '/catalogue/import-export',
                    search: search
                  })
                }
              >
                <XMarkIcon className="w-7 lg:w-9" />
              </div>
            </div>
            {/* <FormAddMaterial
              onSubmit={(values, resetAdd) => {
                let { fromTitle, toTitle } = values
                if (toTitle?.value === -1) {
                  let timeStamp = new Date().getTime()
                  for (const [i, item] of toTitle.Items.entries()) {
                    let Meta = JSON.parse(item.source?.Meta)
                    let index = Meta?.otherUnit.findIndex(
                      x => Number(x.ProdID) === fromTitle?.source?.ID
                    )
                    if (index > -1) {
                      let Qty = Meta?.otherUnit?.[index].Qty
                      append({
                        rowSpan: i === 0 ? toTitle.Items.length : 1,
                        fromCode: fromTitle.id,
                        fromUnit: fromTitle.source?.StockUnit,
                        fromTitle: fromTitle.text,
                        fromQty: 1,
                        fromBarcode: null,
                        fromPrice: 0,
                        toCode: item.id,
                        toUnit: item.source?.StockUnit,
                        toTitle: item.text,
                        toQty: Number(Qty), //
                        toQtyInit: Number(Qty),
                        toBarcode: null,
                        toPrice: 0,
                        valid: true,
                        ratioText: `1x${Qty}`,
                        validCount: 3,
                        timeStamp
                      })
                    }
                  }
                } else {
                  let Meta = JSON.parse(toTitle.source?.Meta)
                  let index = Meta?.otherUnit.findIndex(
                    x => Number(x.ProdID) === fromTitle?.source?.ID
                  )
                  if (index > -1) {
                    append({
                      fromCode: fromTitle.id,
                      fromUnit: fromTitle.source?.StockUnit,
                      fromTitle: fromTitle.text,
                      fromQty: 1,
                      fromBarcode: null,
                      fromPrice: 0,
                      toCode: toTitle.id,
                      toUnit: toTitle.source?.StockUnit,
                      toTitle: toTitle.text,
                      toQty: Number(Meta?.otherUnit[index].Qty),
                      toQtyInit: Number(Meta?.otherUnit[index].Qty),
                      toBarcode: null,
                      toPrice: 0,
                      valid: true,
                      ratioText: `1x${Meta?.otherUnit[index].Qty}`,
                      validCount: 3
                    })
                  } else {
                    toast.error('Sản phẩm, nvl này không thể chuyển đổi.')
                  }
                }
                resetAdd()
              }}
            /> */}
            <form
              className="relative flex flex-col grow"
              onSubmit={handleSubmit(onSubmit)}
              onKeyDown={e => {
                if (e.key === 'Enter') e.preventDefault()
              }}
            >
              <ReactBaseTable
                fixed={Boolean(
                  GlobalConfig?.Admin?.show_nvl_after_prodcode ||
                    xuat_nhap_diem?.hasRight
                )}
                wrapClassName={clsx(
                  'grow p-5 BaseTable__body_radius BaseTable__body_noborder BaseTable__body_footer'
                )}
                //wrapClassName="p-4 lg:p-6 grow bg-white dark:bg-dark-app rounded"
                rowKey="id"
                columns={columns}
                data={tableData}
                // estimatedRowHeight={50}
                // onEndReachedThreshold={1}
                rowRenderer={rowRenderer}
                rowHeight={80}
                footerRenderer={footerRenderer}
                footerHeight={70}
              />
              <div className="flex px-4 py-4 border-t border-separator dark:border-dark-separator lg:px-6">
                <div className="mr-3.5 flex-1 md:flex-auto flex gap-4">
                  <Controller
                    name="stockid"
                    control={control}
                    render={({ field: { ref, ...field }, fieldState }) => (
                      <SelectStocksWareHouse
                        value={field.value}
                        onChange={val => field.onChange(val?.value || '')}
                        className="select-control w-full md:w-[350px]"
                        menuPosition="fixed"
                        styles={{
                          menuPortal: base => ({
                            ...base,
                            zIndex: 9999
                          })
                        }}
                        menuPortalTarget={document.body}
                        StockRoles={
                          xuat_nhap_diem.hasRight
                            ? xuat_nhap_diem.IsStocks
                              ? [{ value: 778, label: 'Kho tổng' }].concat(
                                  xuat_nhap_diem.StockRoles
                                )
                              : xuat_nhap_diem.StockRoles
                            : xuat_nhap_ten_slg.IsStocks
                            ? [{ value: 778, label: 'Kho tổng' }].concat(
                                xuat_nhap_ten_slg.StockRoles
                              )
                            : xuat_nhap_ten_slg.StockRoles
                        }
                      />
                    )}
                  />
                  {adminTools_byStock?.hasRight && (
                    <Controller
                      name="CreateDate"
                      control={control}
                      render={({ field: { ref, ...field }, fieldState }) => (
                        <div className="w-full md:w-[300px]">
                          <InputDatePicker
                            placeholderText="Chọn thời gian thực hiện"
                            autoComplete="off"
                            onChange={field.onChange}
                            selected={
                              field.value ? new Date(field.value) : null
                            }
                            {...field}
                            dateFormat="HH:mm dd/MM/yyyy"
                            showTimeSelect
                            errorMessageForce={fieldState?.invalid}
                          />
                        </div>
                      )}
                    />
                  )}
                </div>
                <Button
                  disabled={
                    ConvertMutation.isLoading || !data || data.length === 0
                  }
                  loading={ConvertMutation.isLoading}
                  type="submit"
                  className="relative flex items-center h-12 px-4 text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
                >
                  <span className="hidden md:block">
                    Thực hiện xuất chuyển đổi
                  </span>
                  <span className="md:hidden">Thực hiện</span>
                </Button>
              </div>
              <LoadingComponentFull
                bgClassName="bg-white/[.7] dark:bg-dark-aside z-[10]"
                loading={uploadMutation.isLoading}
              />
            </form>
          </div>
        </m.div>
      </div>
    </LayoutGroup>
  )
}

export default MaterialConversion
