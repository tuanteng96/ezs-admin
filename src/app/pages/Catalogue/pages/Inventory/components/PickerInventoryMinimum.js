import { FloatingPortal } from '@floating-ui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useInfiniteQuery, useMutation } from '@tanstack/react-query'
import { AnimatePresence, m } from 'framer-motion'
import moment from 'moment'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import WarehouseAPI from 'src/_ezs/api/warehouse.api'
import useDebounce from 'src/_ezs/hooks/useDebounce'
import { Input, InputNumber } from 'src/_ezs/partials/forms'
import { ImageLazy } from 'src/_ezs/partials/images'
import { SelectCategories } from 'src/_ezs/partials/select'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { toAbsolutePath } from 'src/_ezs/utils/assetPath'
import { formatArray } from 'src/_ezs/utils/formatArray'

function PickerInventoryMinimum({ children }) {
  const [visible, setVisible] = useState(false)
  const [key, setKey] = useState('')
  const [pendingMap, setPendingMap] = useState({})
  const debouncedKey = useDebounce(key, 500)
  const debounceTimersRef = useRef({})
  const latestValuesRef = useRef({})
  const lastSubmittedRef = useRef({})

  const [filters, setFilters] = useState({
    cmd: 'prodinstock',
    Pi: 1,
    Ps: 30,
    to: moment().format('HH:mm DD/MM/YYYY'),
    Only: true,
    RootTypeID: '794',
    manus: '',
    StockID: '',
    Key: '',
    NotDelv: false,
    IsPublic: ''
  })

  useEffect(() => {
    return () => {
      Object.values(debounceTimersRef.current).forEach(timeoutId =>
        clearTimeout(timeoutId)
      )
      debounceTimersRef.current = {}
    }
  }, [])

  useEffect(() => {
    setFilters(prevState => ({
      ...prevState,
      Key: debouncedKey
    }))
  }, [debouncedKey])

  const { data, isLoading, fetchNextPage } = useInfiniteQuery({
    queryKey: ['InventoryAlmost', filters],
    queryFn: async ({ pageParam = 1 }) => {
      let newQueryConfig = {
        cmd: filters.cmd,
        Pi: pageParam,
        Ps: filters.Ps,
        manus: filters.manus,
        to: filters?.to,
        '(filter)Only': filters.Only,
        '(filter)RootTypeID': filters.RootTypeID,
        '(filter)StockID': filters.StockID,
        '(filter)key': filters.Key,
        '(filter)NotDelv': filters.NotDelv,
        '(filter)IsPublic': filters.IsPublic
      }

      let { data } = await WarehouseAPI.getListInventory(newQueryConfig)

      return data?.data
    },
    getNextPageParam: (lastPage, pages) =>
      lastPage.Pi === lastPage.PCount ? undefined : lastPage.Pi + 1,
    cacheTime: 0,
    staleTime: 0,
    keepPreviousData: true,
    enabled: visible
  })

  const Lists = formatArray.useInfiniteQuery(data?.pages, 'list')

  const updateMutation = useMutation({
    mutationFn: async body => {
      let rs = await WarehouseAPI.updateMiniumStock(body)

      // await Promise.all([
      //   queryClient.invalidateQueries(['ListIEProcessed']),
      //   queryClient.invalidateQueries(['ReceiveStock'])
      // ])

      return rs
    }
  })

  const getRowKey = useCallback(rowData => rowData?.ID ?? rowData?.ProdID, [])

  const submitMinQty = useCallback(
    (rowData, value, reason) => {
      const key = getRowKey(rowData)
      if (key) {
        setPendingMap(prev => ({ ...prev, [key]: true }))
      }
      updateMutation.mutate(
        { updates: [{ ID: rowData?.ProdID, StockMinQty: value }] },
        {
          onSuccess: () => {
            console.log('done')
          },
          onSettled: () => {
            if (key) {
              setPendingMap(prev => ({ ...prev, [key]: false }))
            }
          }
        }
      )
      if (key) {
        lastSubmittedRef.current[key] = value
      }
      // console.log('[InventoryMinimum] submit min qty', {
      //   ID: rowData?.ID,
      //   ProdID: rowData?.ProdID,
      //   StockID: rowData?.StockID,
      //   StockMinQty: value,
      //   reason
      // })
    },
    [getRowKey, updateMutation]
  )

  const flushSubmit = useCallback(
    rowData => {
      const key = getRowKey(rowData)
      if (!key) return
      clearTimeout(debounceTimersRef.current[key])
      if (!Object.prototype.hasOwnProperty.call(latestValuesRef.current, key))
        return
      const latestValue = latestValuesRef.current[key]
      const lastSubmitted = lastSubmittedRef.current[key]
      if (latestValue !== lastSubmitted) {
        submitMinQty(rowData, latestValue, 'blur')
      }
    },
    [getRowKey, submitMinQty]
  )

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
        title: 'Tồn tối thiểu',
        dataKey: 'Qty',
        width: 300,
        cellRenderer: ({ rowData }) => (
          <div>
            <InputNumber
              thousandSeparator={false}
              value={rowData.StockMinQty}
              placeholder="Nhập tồn tối thiểu"
              onValueChange={val => {
                const nextValue =
                  typeof val.floatValue !== 'undefined' ? val.floatValue : ''
                const key = getRowKey(rowData)
                if (key) {
                  latestValuesRef.current[key] = nextValue
                  setPendingMap(prev => ({ ...prev, [key]: true }))
                }
              }}
              onBlur={() => flushSubmit(rowData)}
              allowNegative={false}
            />
            {/* {pendingMap[getRowKey(rowData)] && (
              <div className="mt-1 text-xs text-gray-500">
                Đang thực hiện...
              </div>
            )} */}
          </div>
        ),
        sortable: false
      }
    ],
    [flushSubmit, getRowKey]
  )

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}

      <AnimatePresence>
        {visible && (
          <FloatingPortal root={document.body}>
            <div className="fixed inset-0 flex items-center justify-center z-[1010]">
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute w-full h-full top-0 left bg-black/[.2] dark:bg-black/[.4]"
                onClick={() => setVisible(false)}
              ></m.div>
              <m.div
                className="absolute top-0 right-0 z-10 flex w-full h-full max-w-4xl bg-white dark:bg-dark-aside"
                initial={{ x: '100%' }}
                transition={{
                  duration: 0.25,
                  ease: [0.2, 0.8, 0.2, 1]
                }}
                animate={{ x: '0' }}
                exit={{ x: '100%' }}
              >
                <div className="flex flex-col w-full h-full">
                  <div className="flex items-center justify-between px-4 py-4 border-b lg:px-6 border-separator dark:border-dark-separator">
                    <div className="w-10/12 text-xl font-bold truncate lg:text-2xl dark:text-graydark-800">
                      Quản lý tồn tối thiểu
                    </div>
                    <div className="flex items-center">
                      <div
                        className="flex items-center justify-center w-10 h-10 transition cursor-pointer lg:w-12 lg:h-12 dark:text-graydark-800 hover:text-primary"
                        onClick={() => setVisible(false)}
                      >
                        <XMarkIcon className="w-7 lg:w-9" />
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 px-4 pt-4 lg:px-6 lg:pt-6">
                    <SelectCategories
                      isMulti
                      allOptions={true}
                      isClearable
                      value={filters.RootTypeID}
                      onChange={val =>
                        setFilters(prevState => ({
                          ...prevState,
                          RootTypeID: val ? val.map(x => x.value) : []
                        }))
                      }
                      Type="SP,NVL"
                      className="select-control"
                      menuPosition="fixed"
                      styles={{
                        menuPortal: base => ({
                          ...base,
                          zIndex: 9999
                        })
                      }}
                      menuPortalTarget={document.body}
                      placeholder="Chọn danh mục"
                      noOptionsMessage={() => 'Danh mục trống.'}
                      isValidNewOption={() => false}
                    />
                    <Input
                      placeholder="Nhập từ khoá"
                      autoComplete="off"
                      type="text"
                      value={key}
                      onChange={e => setKey(e.target.value)}
                    />
                  </div>
                  <ReactBaseTable
                    wrapClassName="grow p-4 lg:p-6"
                    paginationClassName="flex items-center justify-between w-full px-4 pb-4 lg:px-6 lg:pb-6"
                    rowKey="ID"
                    columns={columns}
                    data={Lists || []}
                    estimatedRowHeight={96}
                    emptyRenderer={() =>
                      !isLoading && (
                        <div className="flex items-center justify-center h-full">
                          Không có dữ liệu
                        </div>
                      )
                    }
                    onEndReachedThreshold={1}
                    onEndReached={fetchNextPage}
                    //isPreviousData={isPreviousData}
                    loading={isLoading}
                  />
                </div>
              </m.div>
            </div>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerInventoryMinimum
