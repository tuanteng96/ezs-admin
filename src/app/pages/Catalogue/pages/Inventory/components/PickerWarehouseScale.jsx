import { FloatingPortal } from '@floating-ui/react'
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  MagnifyingGlassIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient
} from '@tanstack/react-query'
import clsx from 'clsx'
import { AnimatePresence, m } from 'framer-motion'
import moment from 'moment'
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import UploadsAPI from 'src/_ezs/api/uploads.api'
import WarehouseAPI from 'src/_ezs/api/warehouse.api'
import { useAuth } from 'src/_ezs/core/Auth'
import useDebounce from 'src/_ezs/hooks/useDebounce'
import { Button } from 'src/_ezs/partials/button'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import { ImageLazy } from 'src/_ezs/partials/images'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { toAbsolutePath } from 'src/_ezs/utils/assetPath'
import { formatArray } from 'src/_ezs/utils/formatArray'
import Swal from 'sweetalert2'
import readXlsxFile from 'read-excel-file'

const ConvertViToEn = (str, toUpperCase = false) => {
  str = str.toLowerCase()
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, 'a')
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, 'e')
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, 'i')
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, 'o')
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, 'u')
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, 'y')
  str = str.replace(/đ/g, 'd')
  // Some system encode vietnamese combining accent as individual utf-8 characters
  str = str.replace(/\u0300|\u0301|\u0303|\u0309|\u0323/g, '') // Huyền sắc hỏi ngã nặng
  str = str.replace(/\u02C6|\u0306|\u031B/g, '') // Â, Ê, Ă, Ơ, Ư

  return toUpperCase ? str.toUpperCase() : str
}

const getProductKey = item =>
  String(
    item.ProdID || item.ProdId || item.ID || item.ID_1 || item.ProdCode || ''
  )

const PickerWarehouseScale = forwardRef(function PickerWarehouseScale(
  { children, queryConfig },
  ref
) {
  const [visible, setVisible] = useState(false)
  const [key, setKey] = useState(queryConfig?.Key || '')
  const [ClientData, setClientData] = useState([])
  const [ExcelName, setExcelName] = useState('')

  const debouncedKey = useDebounce(key, 500)

  const queryClient = useQueryClient()

  const { auth, Stocks } = useAuth()

  const inputRef = useRef()

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting }
  } = useForm({
    defaultValues: {
      Items: []
    }
  })

  const { fields } = useFieldArray({
    control, // control props comes from useForm (optional: if you are using FormProvider)
    name: 'Items' // unique name for your Field Array
  })

  const { Items } = watch()

  let indexStock = Stocks.findIndex(x => x.ID === Number(queryConfig.StockID))

  let StockName = indexStock > -1 ? Stocks[indexStock]?.Title : 'Kho tổng'

  const fetchInventoryPage = async ({ pageParam = 1 }) => {
    let newQueryConfig = {
      cmd: queryConfig.cmd,
      Pi: pageParam,
      Ps: 5000,
      manus: queryConfig.manus,
      to: queryConfig?.to,
      '(filter)Only': queryConfig.Only,
      '(filter)RootTypeID': queryConfig.RootTypeID,
      '(filter)StockID': queryConfig.StockID,
      '(filter)key': queryConfig.Key,
      '(filter)NotDelv': queryConfig.NotDelv,
      '(filter)IsPublic': queryConfig.IsPublic ? true : false,
      Qty: 0,
      cankho: 1
    }
    if (!queryConfig.IsPublic) {
      delete newQueryConfig['(filter)IsPublic']
    }
    let { data } = await WarehouseAPI.getListInventory(newQueryConfig)
    return data?.data
  }

  const {
    data,
    isLoading,
    fetchNextPage,
    refetch,
    hasNextPage,
    isFetching,
    isPreviousData
  } = useInfiniteQuery({
    queryKey: ['WarehouseScale', queryConfig],
    queryFn: fetchInventoryPage,
    getNextPageParam: formatArray.getNextPageParam,
    enabled: visible,
    cacheTime: 0,
    staleTime: 0,
    keepPreviousData: true
  })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'list')

  useImperativeHandle(
    ref,
    () => ({
      open: () => setVisible(true),
      close: () => setVisible(false)
    }),
    []
  )

  useEffect(() => {
    if (visible) {
      if (Lists) {
        // let newLists = [...Lists]
        // if (Items) {
        //   for (let item of Items) {
        //     let index = newLists.findIndex(x => x.ID === item.ID)
        //     if (index > -1) {
        //       newLists[index].ActualInventory = item.ActualInventory
        //     }
        //   }
        // }
        reset({
          Items: Lists.map(x => ({
            ActualInventory: '',
            BalanceInventory: '',
            ...x
          }))
        })
        setClientData(
          Lists.map(x => ({
            ActualInventory: '',
            BalanceInventory: '',
            ...x
          }))
        )
      }
    } else {
      setKey('')
      reset({ Items: [] })
      setClientData([])
      setExcelName('')
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.pages, visible, ExcelName])

  useEffect(() => {
    if (key) {
      reset({
        Items: ClientData.filter(
          x =>
            ConvertViToEn(x.Title).includes(ConvertViToEn(key)) ||
            ConvertViToEn(x.ProdCode).includes(ConvertViToEn(key))
        )
      })
    } else {
      reset({
        Items: ClientData
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKey])

  const columns = useMemo(
    () => [
      {
        key: 'TypeText',
        title: 'Hình ảnh',
        dataKey: 'TypeText',
        cellRenderer: ({ rowData }) => (
          <div className="flex justify-center w-full">
            <div className="border border-separator">
              {rowData?.Thumbnail ? (
                <ImageLazy
                  wrapperClassName="object-cover w-16 h-16 !block"
                  className="object-cover w-16 h-16"
                  effect="blur"
                  src={toAbsolutePath(rowData?.Thumbnail)}
                  alt={rowData.Title}
                />
              ) : (
                <svg
                  className="w-16 h-16"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 1000 1000"
                >
                  <path fill="#fff" d="M0 0h1000v1000H0z" />
                  <g opacity=".1">
                    <path d="M566.64 267.54V237.6c0-6.74-5.46-12.2-12.2-12.2h-5.37v-68.2c0-6.74-5.46-12.2-12.2-12.2h-73.72c-6.74 0-12.2 5.46-12.2 12.2v68.18h-5.37c-6.74 0-12.2 5.46-12.2 12.2v29.94c-43.58 4.54-76.71 41.22-76.81 85.03v490.23c0 6.74 5.46 12.21 12.2 12.21h262.49c6.74 0 12.2-5.46 12.2-12.2V352.56c-.11-43.81-33.24-80.49-76.82-85.02zM500 166.48c15.23 0 27.58 12.35 27.58 27.58 0 15.23-12.35 27.58-27.58 27.58-15.23 0-27.58-12.35-27.58-27.58 0-15.23 12.35-27.58 27.58-27.58zm-42.23 83.32h84.46v17.33h-84.46V249.8zm161.27 580.79H380.96V352.56c.04-33.68 27.34-60.98 61.02-61.02h116.03c33.68.04 60.98 27.34 61.02 61.02v478.03z" />
                    <path d="M419.04 406.1c-6.74 0-12.2 5.46-12.2 12.2v263.14c0 6.74 5.46 12.2 12.2 12.2s12.2-5.46 12.2-12.2V418.31c.01-6.74-5.46-12.21-12.2-12.21z" />
                  </g>
                </svg>
              )}
            </div>
          </div>
        ),
        width: 100,
        sortable: false
        //align: 'center',
      },
      {
        key: 'Title',
        title: 'Tên sản phẩm',
        dataKey: 'Title',
        width: 320,
        cellRenderer: ({ rowData }) => (
          <div>
            <div className="font-semibold">
              {rowData?.OnStocks === '' ? '[Ngừng kinh doanh] ' : ''}{' '}
              {rowData.Title}
            </div>
            <div className="text-sm">{rowData.ProdCode}</div>
          </div>
        ),
        sortable: false
      },
      {
        key: 'Unit',
        title: 'Đơn vị',
        dataKey: 'Unit',
        width: 120,
        cellRenderer: ({ rowData }) => <div>{rowData.Unit}</div>,
        sortable: false
      },
      {
        key: 'Qty',
        title: 'Tồn PM',
        dataKey: 'Qty',
        width: 120,
        cellRenderer: ({ rowData }) => <div>{rowData.Qty}</div>,
        sortable: false
      },
      {
        key: 'ActualInventory',
        title: 'Tồn thực tế',
        dataKey: 'ActualInventory',
        width: 200,
        cellRenderer: ({ rowData, rowIndex }) => (
          <div>
            <Controller
              name={`Items[${rowIndex}].ActualInventory`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <InputNumber
                  thousandSeparator={false}
                  value={field.value}
                  placeholder="Nhập tồn thực tế"
                  onValueChange={val => {
                    field.onChange(
                      typeof val.floatValue !== 'undefined'
                        ? val.floatValue
                        : ''
                    )
                    let newClientData = [...ClientData]
                    let index = newClientData.findIndex(
                      x => x.ProdID === rowData.ProdID
                    )
                    if (index > -1) {
                      newClientData[index].ActualInventory =
                        typeof val.floatValue !== 'undefined'
                          ? val.floatValue
                          : ''
                    }
                  }}
                  allowNegative={false}
                />
              )}
            />
          </div>
        ),
        sortable: false
      },
      {
        key: 'BalanceInventory',
        title: 'Cân kho',
        dataKey: 'BalanceInventory',
        width: 200,
        cellRenderer: ({ rowData, rowIndex }) => (
          <div>
            <Controller
              name={`Items[${rowIndex}].ActualInventory`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <>
                  {field.value !== '' ? (
                    <div
                      className={clsx(
                        'font-medium',
                        rowData.Qty - field.value < 0 && 'text-success',
                        rowData.Qty - field.value > 0 && 'text-danger'
                      )}
                    >
                      {(rowData.Qty - field.value) * -1}
                    </div>
                  ) : (
                    ''
                  )}
                </>
              )}
            />
          </div>
        ),
        sortable: false
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [Items]
  )

  const updateMutation = useMutation({
    mutationFn: async ({ ItemsN, ItemsX, reportItems }) => {
      let PostN = null
      let PostX = null

      let rsN = null
      let rsX = null
      const performedAt = moment().utcOffset(420).format('HH:mm:ss DD/MM/YYYY')

      if (ItemsN.length > 0) {
        let dataN = await WarehouseAPI.getListInventory({
          cmd: 'getie_id',
          id: 'typeN'
        })

        PostN = {
          ie: {
            ID: dataN?.data?.data?.ID || 0,
            Code: dataN?.data?.data?.Code
              ? 'CK-' + dataN?.data?.data?.Code
              : dataN?.data?.data?.Code,
            SupplierID: dataN?.data?.data?.SupplierID,
            ToPay: dataN?.data?.data?.ToPay,
            Total: dataN?.data?.data?.Total,
            Type: 'N',
            Other: dataN?.data?.data?.Other || 'Thực hiện cân kho',
            Discount: dataN?.data?.data?.Discount,
            Source: queryConfig.StockID,
            UserID: dataN?.data?.data?.UserID || '',
            Target: dataN?.data?.data?.Target || '',
            TargetCreated: dataN?.data?.data?.TargetCreated || '',
            CreateDate: moment(queryConfig.to, 'HH:mm DD/MM/YYYY').format(
              'YYYY-MM-DD HH:mm'
            )
          },
          items: ItemsN.map(x => ({
            ImportDiscount: '',
            ImportPrice: '',
            ImportPriceOrigin: '',
            ProdTitle: x.Title,
            Qty: x.Qty,
            ProdCode: x.ProdCode,
            ProdId: x.ProdID,
            Unit: '',
            Source: '',
            convert: null,
            Desc: `Cân kho tự động: ${StockName} - Ngày ${moment(
              queryConfig.to,
              'HH:mm DD/MM/YYYY'
            ).format('HH:mm DD/MM/YYYY')} - Số lượng sau cân kho: ${
              x.ActualInventory
            }`
          }))
        }
      }
      if (ItemsX.length > 0) {
        let dataX = await WarehouseAPI.getListInventory({
          cmd: 'getie_id',
          id: 'typeX'
        })

        PostX = {
          ie: {
            ID: dataX?.data?.data?.ID || 0,
            Code: dataX?.data?.data?.Code
              ? 'CK-' + dataX?.data?.data?.Code
              : dataX?.data?.data?.Code,
            SupplierID: dataX?.data?.data?.SupplierID,
            ToPay: dataX?.data?.data?.ToPay,
            Total: dataX?.data?.data?.Total,
            Type: 'X',
            Other: dataX?.data?.data?.Other || 'Thực hiện cân kho',
            Discount: dataX?.data?.data?.Discount,
            Source: queryConfig.StockID,
            UserID: dataX?.data?.data?.UserID || '',
            Target: dataX?.data?.data?.Target || '',
            TargetCreated: dataX?.data?.data?.TargetCreated || '',
            CreateDate: moment(queryConfig.to, 'HH:mm DD/MM/YYYY').format(
              'YYYY-MM-DD HH:mm'
            )
          },
          items: ItemsX.map(x => ({
            ImportDiscount: '',
            ImportPrice: '',
            ImportPriceOrigin: '',
            ProdTitle: x.Title,
            Qty: x.Qty,
            ProdCode: x.ProdCode,
            ProdId: x.ProdID,
            Unit: x.Unit,
            Source: '',
            convert: null,
            Desc: `Cân kho tự động: ${StockName} - Ngày ${moment(
              queryConfig.to,
              'HH:mm DD/MM/YYYY'
            ).format('HH:mm DD/MM/YYYY')} - Số lượng sau cân kho: ${
              x.ActualInventory
            }`
          }))
        }
      }

      let pdfPath
      try {
        const inventoryPages = isPreviousData ? [] : [...(data?.pages || [])]
        let nextPage = inventoryPages.length
          ? formatArray.getNextPageParam(inventoryPages.at(-1))
          : 1
        while (nextPage !== undefined) {
          const page = await fetchInventoryPage({ pageParam: nextPage })
          if (!Array.isArray(page?.list)) {
            throw new Error('Không thể tải danh sách tồn kho cho PDF.')
          }
          inventoryPages.push(page)
          nextPage = formatArray.getNextPageParam(page)
        }

        const countedProductKeys = new Set(reportItems.map(getProductKey))
        const uncountedItems = formatArray
          .useInfiniteQuery(inventoryPages, 'list')
          .filter(item => !countedProductKeys.has(getProductKey(item)))
          .map(item => ({ ...item, ActualInventory: '' }))

        const { createWarehouseScalePdf } = await import('./warehouseScalePdf')
        const pdf = await createWarehouseScalePdf({
          cutoff: queryConfig.to,
          stockName: StockName,
          userName: auth?.User?.FullName || auth?.User?.UserName || '',
          performedAt,
          items: [...reportItems, ...uncountedItems],
          importCode: PostN?.ie.Code,
          exportCode: PostX?.ie.Code
        })
        const codes = [PostN?.ie.Code, PostX?.ie.Code]
          .filter(Boolean)
          .map(code =>
            String(code)
              .replace(/[^\w.-]+/g, '-')
              .replace(/^-+|-+$/g, '')
          )
          .filter(Boolean)
        const filename = ['can-kho', ...codes, Date.now()].join('-')
        const body = new FormData()
        body.append('file', pdf, `${filename}.pdf`)
        const { data: uploadData } = await UploadsAPI.sendFile(body)
        pdfPath = uploadData?.data
        if (
          uploadData?.error ||
          typeof pdfPath !== 'string' ||
          !/^(?:[\w-]+\/)+[\w.-]+\.pdf$/i.test(pdfPath)
        ) {
          console.error('Lỗi upload PDF cân kho:', uploadData)
          return { reportError: true }
        }
        console.log('Kết quả upload PDF cân kho:', uploadData)
      } catch (error) {
        console.error(
          'Lỗi tạo hoặc upload PDF cân kho:',
          error?.response?.data ?? error
        )
        return { reportError: true }
      }

      const pdfReference = `[CAN_KHO_PDF]/upload/image/${pdfPath}[/CAN_KHO_PDF]`
      for (const post of [PostN, PostX]) {
        if (!post) continue
        const note = String(post.ie.Other)
          .replace(/\[CAN_KHO_PDF\][^\r\n]*?\[\/CAN_KHO_PDF\]/g, '')
          .trimEnd()
        post.ie.Other = note ? `${note}\n${pdfReference}` : pdfReference
      }

      let saveError
      try {
        if (PostN) rsN = await WarehouseAPI.updateImportExport(PostN)
        if (PostX) rsX = await WarehouseAPI.updateImportExport(PostX)
      } catch (error) {
        saveError = error?.response?.data?.error || error.message
      } finally {
        if (rsN?.data?.data?.ID || rsX?.data?.data?.ID) {
          await refetch()
          await queryClient.invalidateQueries({ queryKey: ['ListInventory'] })
        }
      }

      return {
        rsN,
        rsX,
        saveError
      }
    }
  })

  const onSubmit = async () => {
    const reportItems = ClientData.filter(
      item => item.ActualInventory !== '' && item.ActualInventory != null
    ).map(item => ({ ...item }))
    const ItemsX = []
    const ItemsN = []

    for (const item of reportItems) {
      const difference = item.ActualInventory - item.Qty
      if (difference > 0) ItemsN.push({ ...item, Qty: difference })
      if (difference < 0) ItemsX.push({ ...item, Qty: -difference })
    }

    if (!ItemsN.length && !ItemsX.length) {
      await Swal.fire({ icon: 'info', title: 'Không có chênh lệch tồn kho' })
      return
    }

    const { isConfirmed, value } = await Swal.fire({
      customClass: {
        confirmButton: 'bg-success'
      },
      title: 'Xác nhận cân kho ?',
      html: `<div>Bạn muốn thực hiện cân kho gồm : </div>
      <div>${ItemsN.length > 0 ? 1 : 0} đơn nhập ( ${
        ItemsN.length
      } sản phẩm )<div>
      <div>${ItemsX.length > 0 ? 1 : 0} đơn xuất ( ${
        ItemsX.length
      } sản phẩm )</div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Cân kho',
      cancelButtonText: 'Huỷ',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      preConfirm: async () => {
        try {
          const result = await updateMutation.mutateAsync({
            ItemsN,
            ItemsX,
            reportItems
          })
          if (result.reportError) {
            Swal.showValidationMessage(
              'Không thể tạo hoặc tải lên PDF cân kho.'
            )
            return false
          }
          return result
        } catch (error) {
          return { saveError: error?.response?.data?.error || error.message }
        }
      },
      allowOutsideClick: () => !Swal.isLoading()
    })

    if (!isConfirmed) return
    const { rsN, rsX, saveError } = value
    const savedN = Boolean(rsN?.data?.data?.ID)
    const savedX = Boolean(rsX?.data?.data?.ID)
    const saved = (!ItemsN.length || savedN) && (!ItemsX.length || savedX)

    const error = saveError || rsN?.data?.error || rsX?.data?.error || '202'
    await Swal.fire({
      icon: saved ? 'success' : 'error',
      title: saved ? 'Cân kho thành công' : 'Cân kho lỗi',
      text: saved
        ? `Đã tạo ${savedN ? 1 : 0} đơn nhập${
            savedN && rsN.data.data.Code ? ` - Mã ${rsN.data.data.Code}` : ''
          } (${ItemsN.length} sản phẩm) và ${savedX ? 1 : 0} đơn xuất${
            savedX && rsX.data.data.Code ? ` - Mã ${rsX.data.data.Code}` : ''
          } (${ItemsX.length} sản phẩm).`
        : `${
            savedN || savedX
              ? 'Chỉ tạo được một phần phiếu nhập/xuất'
              : 'Cân kho không thành công'
          } (${error}).`,
      confirmButtonText: 'Đóng'
    })
    if (saved) setExcelName('')
  }

  const normalizeDynamicID = value =>
    String(value || '')
      .trim()
      .toLowerCase()

  const handleFileChange = e => {
    const file = e.target.files[0]
    setExcelName(file.name)
    readXlsxFile(file).then(rows => {
      let newRow = []
      if (rows && rows.length > 0) {
        for (let [i, item] of rows.entries()) {
          if (i !== 0) {
            newRow.push({
              DynamicID: item[0],
              Qty: item[1] !== '' ? Number(item[1]) : 0
            })
          }
        }
      }

      WarehouseAPI.selectProdsQuery({
        filter: newRow.map(x => ({
          DynamicID: x.DynamicID
        })),
        ToDate: moment(queryConfig?.to, 'HH:mm DD/MM/YYYY').format(
          'YYYY-MM-DD HH:mm'
        ),
        StockID: queryConfig.StockID,
        cankho: 1
      }).then(({ data }) => {
        if (data?.lst && data?.lst.length > 0) {
          let newItems = data?.lst
            .map(x => ({ ...x.Prod, Qty: x.Qty }))
            .map(x => {
              const dynamicID = x.DynamicID || x.DynamicID_1

              const item = newRow.find(
                o =>
                  normalizeDynamicID(dynamicID) ===
                  normalizeDynamicID(o.DynamicID)
              )

              if (!item) return null

              return {
                ...x,
                ActualInventory: item.Qty,
                BalanceInventory: '',
                ProdCode: dynamicID || '',
                ProdId: x.ID || x.ID_1 || '',
                Unit: x.Unit
              }
            })
            .filter(Boolean)

          const missingItems = newRow.filter(
            row =>
              !data?.lst.some(
                x =>
                  normalizeDynamicID(
                    x?.Prod?.DynamicID || x?.Prod?.DynamicID_1
                  ) === normalizeDynamicID(row.DynamicID)
              )
          )

          if (missingItems.length > 0) {
            Swal.fire({
              icon: 'warning',
              title: 'Một số sản phẩm không tồn tại',
              html: `Không tìm thấy mặt hàng có mã ${missingItems
                .filter(x => x?.DynamicID)
                .map(x => x.DynamicID)
                .join(
                  ', '
                )}. Các mặt hàng này sẽ bị loại khỏi danh sách Excel Import.`,
              confirmButtonText: 'Đóng'
            })
          }

          reset({
            Items: newItems
          })
          setClientData(newItems)
        }
      })
    })
  }

  const onHide = () => {
    setVisible(false)

    const url = new URL(window.parent.location.href)

    if (url.searchParams.get('event') === 'can-kho') {
      url.searchParams.delete('event')

      window.parent.history.replaceState(
        {},
        '',
        url.pathname +
          (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '')
      )
    }
  }

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      <AnimatePresence>
        <FloatingPortal root={document.body}>
          {visible && (
            <div className="fixed inset-0 flex items-center justify-center z-[1010]">
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute w-full h-full top-0 left bg-black/[.2] dark:bg-black/[.4]"
                onClick={onHide}
              ></m.div>
              <m.div
                className="absolute top-0 right-0 z-10 flex w-full h-full max-w-[80%] bg-white dark:bg-dark-aside"
                initial={{ x: '100%' }}
                transition={{
                  transform: { ease: 'linear' }
                }}
                animate={{ x: '0' }}
              >
                <form
                  onSubmit={handleSubmit(onSubmit)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') e.preventDefault()
                  }}
                  className="flex flex-col w-full h-full"
                >
                  <div className="flex items-center justify-between px-4 py-4 border-b lg:px-6 border-separator dark:border-dark-separator">
                    <div className="w-10/12 text-xl font-bold truncate lg:text-2xl dark:text-graydark-800">
                      Cân kho đến {queryConfig.to}
                    </div>
                    <div
                      className="flex items-center justify-center w-10 h-10 transition cursor-pointer lg:w-12 lg:h-12 dark:text-graydark-800 hover:text-primary"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-7 lg:w-9" />
                    </div>
                  </div>
                  <ReactBaseTable
                    wrapClassName="grow p-4 lg:p-6"
                    paginationClassName="flex items-center justify-between w-full px-4 pb-4 lg:px-6 lg:pb-6"
                    rowKey="id"
                    columns={columns}
                    data={fields || []}
                    estimatedRowHeight={96}
                    emptyRenderer={() =>
                      !isLoading && (
                        <div className="flex items-center justify-center h-full">
                          Không có dữ liệu
                        </div>
                      )
                    }
                    onEndReachedThreshold={1}
                    onEndReached={() => {
                      if (hasNextPage && !isFetching) {
                        fetchNextPage({ cancelRefetch: false })
                      }
                    }}
                    //isPreviousData={isPreviousData}
                    loading={isLoading}
                  />
                  <div className="flex justify-between px-4 pb-4">
                    <div className="flex flex-1 gap-2">
                      <div className="max-w-[320px] w-full relative">
                        <Input
                          className="pl-12 pr-4"
                          wrapClass="w-full"
                          placeholder="Nhập từ khóa"
                          autoComplete="off"
                          type="text"
                          value={key}
                          onChange={e => setKey(e.target.value)}
                        />
                        <MagnifyingGlassIcon className="absolute w-6 text-gray-500 pointer-events-none top-2/4 -translate-y-2/4 left-4" />
                      </div>
                      <div className="flex border border-[#d6d7da] h-[48px] rounded bg-white">
                        <div className="min-w-[200px] w-[200px] relative">
                          {ExcelName ? (
                            <div className="flex items-center w-full h-full px-4">
                              <div className="truncate">{ExcelName}</div>
                            </div>
                          ) : (
                            <div
                              className="flex items-center w-full h-full px-4 truncate cursor-pointer text-muted2"
                              onClick={() => inputRef?.current?.click()}
                            >
                              File *.xlsx
                            </div>
                          )}

                          {ExcelName && (
                            <div
                              className="absolute z-10 flex items-center justify-center w-6 h-6 bg-white rounded-full shadow-xl cursor-pointer -right-2 -top-2"
                              onClick={() => {
                                setExcelName('')
                                refetch()
                              }}
                            >
                              <XMarkIcon className="w-4" />
                            </div>
                          )}
                        </div>
                        <div className="bg-[#f3f3f3] px-4 flex items-center relative cursor-pointer">
                          <ArrowUpTrayIcon className="w-5 mr-2" />
                          Chọn files
                          <input
                            value=""
                            className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer"
                            type="file"
                            accept=".xlsx, .xls"
                            onChange={handleFileChange}
                            ref={inputRef}
                            //disable={initialMutation.isLoading.toString()}
                          />
                        </div>
                        <a
                          href="/v2/file_mau_can_kho.xlsx"
                          className="flex items-center justify-center gap-2 px-4 rounded-r cursor-pointer bg-gray-50 text-primary"
                          download
                        >
                          <ArrowDownTrayIcon className="w-5 text-primary" />
                          Tải file mẫu
                        </a>
                      </div>
                    </div>
                    <Button
                      loading={isSubmitting || updateMutation.isLoading}
                      disabled={
                        isSubmitting ||
                        updateMutation.isLoading ||
                        ClientData.filter(
                          x =>
                            x.ActualInventory !== '' &&
                            x.ActualInventory !== undefined
                        ).length === 0
                      }
                      type="submit"
                      className="relative flex items-center h-12 px-4 ml-2 text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70 min-w-[165px]"
                    >
                      Thực hiện cân kho
                    </Button>
                  </div>
                </form>
              </m.div>
            </div>
          )}
        </FloatingPortal>
      </AnimatePresence>
    </>
  )
})

export default PickerWarehouseScale
