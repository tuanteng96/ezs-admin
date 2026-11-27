import {
  AdjustmentsVerticalIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowsRightLeftIcon,
  Bars3Icon,
  Cog6ToothIcon,
  MagnifyingGlassIcon,
  PrinterIcon,
  QueueListIcon,
  TagIcon
} from '@heroicons/react/24/outline'
import { Menu } from '@headlessui/react'
import { useInfiniteQuery } from '@tanstack/react-query'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  NavLink,
  Outlet,
  createSearchParams,
  useLocation,
  useNavigate
} from 'react-router-dom'
import useQueryParams from 'src/_ezs/hooks/useQueryParams'
import { ImageLazy } from 'src/_ezs/partials/images'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { toAbsolutePath } from 'src/_ezs/utils/assetPath'
import { formatString } from 'src/_ezs/utils/formatString'
import {
  PickerInventory,
  PickerInventoryAlmost,
  PickerInventoryTags,
  PickerWarehouseScale
} from './components'
import { useAuth } from 'src/_ezs/core/Auth'
import WarehouseAPI from 'src/_ezs/api/warehouse.api'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { useRoles } from 'src/_ezs/hooks/useRoles'
import { useCatalogue } from '../../CatalogueLayout'
import moment from 'moment'
import clsx from 'clsx'
import useDebounce from 'src/_ezs/hooks/useDebounce'
import Text from 'react-texty'
import { formatArray } from 'src/_ezs/utils/formatArray'
import PickerPrinterConfig from 'src/app/pages/Cashs/components/PickerPrinterConfig'

const inventoryPrinterPaths = [
  'printImportExportSizeA5',
  'printImportExportSizeK80'
]
const inventoryPrinterTitles = {
  printImportExportSizeA5: 'A4 / A5',
  printImportExportSizeK80: 'K80'
}

let initialQueryConfig = {
  cmd: 'prodinstock',
  Pi: 1,
  Ps: 20,
  to: moment().format('HH:mm DD/MM/YYYY'),
  Only: true,
  RootTypeID: '794',
  manus: '',
  StockID: '',
  Key: '',
  NotDelv: false,
  IsPublic: 1
  //timeStamp: null
}

function Inventory(props) {
  const { CrStocks } = useAuth()
  const { GlobalConfig } = useLayout()
  const { openMenu, hasWarehouse } = useCatalogue()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const queryParams = useQueryParams()

  const { xuat_nhap_diem } = useRoles(['xuat_nhap_diem'])

  const keyRef = useRef(null)
  const warehouseScaleRef = useRef(null)
  const [type, setType] = useState(null)
  const [printerConfigVisible, setPrinterConfigVisible] = useState(false)

  const isFirstLoadRef = useRef(true)

  const params = new URLSearchParams(window.top.location.search)
  const event = params.get('event')

  const queryKey = queryParams.Key || ''

  const queryConfig = {
    ...initialQueryConfig,
    Pi: queryParams.Pi || 1,
    to: queryParams.to || moment().format('HH:mm DD/MM/YYYY'),
    Only: queryParams.Only || true,
    RootTypeID: 'RootTypeID' in queryParams ? queryParams.RootTypeID : '794',
    manus: queryParams.manus || '',
    StockID: 'StockID' in queryParams ? queryParams.StockID : CrStocks?.ID,
    Key: queryParams.Key || '',
    NotDelv: queryParams.NotDelv || false,
    IsPublic: queryParams.IsPublic && queryParams.IsPublic === '0' ? 0 : 1,
    timeStamp: queryParams?.timeStamp || ''
  }

  let [key, setKey] = useState(queryKey)

  const debouncedKey = useDebounce(key, 500)

  const updateQuery = updates => {
    navigate({
      pathname,
      search: createSearchParams({
        ...queryConfig,
        ...updates
      }).toString()
    })
  }

  useEffect(() => {
    if (!isFirstLoadRef.current) {
      return
    }

    if (event === 'can-kho') {
      isFirstLoadRef.current = false
      warehouseScaleRef.current?.open?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event])

  useEffect(() => {
    setKey(queryKey)
  }, [queryKey])

  useEffect(() => {
    if (keyRef.current === null) {
      keyRef.current = ''
      return
    }

    if (debouncedKey === queryKey) return

    setType({
      Title: 'Tất cả',
      Value: '-1'
    })

    updateQuery({
      Key: debouncedKey,
      IsPublic: '0',
      RootTypeID: '',
      Pi: 1
    })

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKey, queryKey])

  const {
    data,
    isLoading,
    fetchNextPage,
    refetch,
    isFetching,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery({
    queryKey: ['ListInventory', queryConfig],
    queryFn: async ({ pageParam = 1 }) => {
      let newQueryConfig = {
        cmd: queryConfig.cmd,
        Pi: pageParam, //queryConfig.Pi,
        Ps: queryConfig.Ps,
        manus: queryConfig.manus,
        to: queryConfig?.to
          ? moment(queryConfig?.to, 'HH:mm DD/MM/YYYY')
              .set({
                second: moment().second()
              })
              .format('HH:mm:ss DD/MM/YYYY')
          : null,
        '(filter)Only': queryConfig.Only,
        '(filter)RootTypeID':
          queryConfig.RootTypeID === '-1' ? '' : queryConfig.RootTypeID,
        '(filter)StockID': queryConfig.StockID,
        '(filter)key': queryConfig.Key,
        '(filter)NotDelv': queryConfig.NotDelv,
        '(filter)IsPublic':
          queryConfig.IsPublic && Number(queryConfig.IsPublic) === 1
            ? true
            : false
      }
      let { data } = await WarehouseAPI.getListInventory(newQueryConfig)
      return data?.data ? { ...data?.data } : null
    },
    getNextPageParam: formatArray.getNextPageParam
  })

  const Lists = useMemo(
    () => formatArray.useInfiniteQuery(data?.pages, 'list'),
    [data?.pages]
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
        //align: 'center',
      },
      {
        key: 'Title',
        title: 'Tên sản phẩm',
        dataKey: 'Title',
        width: 320,
        cellRenderer: ({ rowData }) => (
          <div className="w-full">
            <div className="mb-1 font-semibold font-number">
              <Text tooltipClassName="uppercase" tooltipMaxWidth={280}>
                {rowData.Title}
              </Text>
            </div>
            <div className="flex gap-1.5 text-[13px]">
              <div className="inline-flex items-center gap-2 px-2 rounded text-primary bg-primarylight">
                #{rowData?.ProdID}
                <div className="w-1 h-1 rounded-full bg-primary"></div>
                {rowData?.ProdCode}
              </div>
              {rowData.OnStocks === '' && (
                <div className="inline-flex items-center gap-2 px-2 rounded text-danger bg-dangerlight">
                  Ngừng kinh doanh
                </div>
              )}
            </div>
          </div>
        ),
        sortable: false,
        className: '!font-number',
        flexGrow: 1
      },
      {
        key: 'Unit',
        title: 'Đơn vị',
        dataKey: 'Unit',
        width: 120,
        cellRenderer: ({ rowData }) => <div>{rowData.Unit}</div>,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'Qty',
        title: 'Tồn PM',
        dataKey: 'Qty',
        width: 120,
        cellRenderer: ({ rowData }) => <div>{rowData.Qty}</div>,
        sortable: false,
        className: '!font-number'
      },
      {
        key: 'RealQty',
        title: 'Tồn kho',
        dataKey: 'RealQty',
        width: 120,
        cellRenderer: ({ rowData }) => <div>{rowData.RealQty}</div>,
        sortable: false,
        hidden: GlobalConfig?.Admin?.khong_co_kho,
        className: '!font-number'
      },
      {
        key: 'PriceBase',
        title: 'Giá nhập / Giá Cost',
        dataKey: 'PriceBase',
        width: 180,
        cellRenderer: ({ rowData }) => (
          <div>{formatString.formatVND(rowData?.PriceBase)}</div>
        ),
        sortable: false,
        hidden: !xuat_nhap_diem?.hasRight,
        className: '!font-number'
      },
      {
        key: 'PriceBase*Qty',
        title: 'Giá trị tồn',
        dataKey: 'PriceBase*Qty',
        width: 180,
        cellRenderer: ({ rowData }) => (
          <div>{formatString.formatVND(rowData?.PriceBase * rowData?.Qty)}</div>
        ),
        sortable: false,
        hidden: !xuat_nhap_diem?.hasRight,
        className: '!font-number'
      },
      {
        key: 'Action',
        title: '#',
        dataKey: 'Action',
        headerClassNames: () => 'justify-center adad',
        width: 80,
        cellRenderer: ({ rowData }) => (
          <PickerInventory
            item={rowData}
            StockID={queryConfig.StockID}
            to={queryConfig.to}
          >
            {({ open }) => (
              <div className="flex justify-center w-full">
                <button
                  type="button"
                  className="flex items-center justify-center transition rounded-lg cursor-pointer border-[#d3d3d3] border px-2.5 h-10 text-[14px] font-medium hover:bg-[#f5f5f5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
                  onClick={open}
                >
                  <ArrowRightIcon className="w-5" />
                </button>
              </div>
            )}
          </PickerInventory>
        ),
        sortable: false,
        frozen: 'right',
        align: 'center'
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryConfig]
  )

  return (
    <div className="flex flex-col h-full p-4 mx-auto lg:px-8 lg:pt-8 lg:pb-5 max-w-7xl">
      <div className="flex items-end justify-between mb-5">
        <div>
          <div className="text-xl font-bold sm:text-3xl dark:text-white">
            Kho & hàng tồn
          </div>
          <PickerInventoryAlmost queryConfig={queryConfig} />
        </div>
        <div className="flex sm:pb-1">
          <button
            className="flex items-center justify-center w-10 h-10 mr-2 text-gray-900 border rounded sm:w-12 sm:h-12 bg-light border-light dark:bg-dark-light dark:border-dark-separator dark:text-white hover:text-primary dark:hover:text-primary"
            onClick={refetch}
          >
            <ArrowPathIcon className="w-5 sm:w-6" />
          </button>
          <button
            className="relative flex items-center justify-center w-10 h-10 ml-2 text-white transition rounded shadow-lg sm:w-12 sm:h-12 bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70 xl:hidden"
            onClick={openMenu}
          >
            <Bars3Icon className="w-6 sm:w-7" />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-2 p-4 mb-2 bg-[#f8f8fb] rounded md:rounded-none md:mb-0 lg:flex-nowrap lg:gap-0">
        <div className="flex w-full min-w-0 gap-2 md:gap-3 lg:w-auto">
          <div className="flex -space-x-px bg-white shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg">
            {[
              {
                Title: 'Tất cả',
                Value: '-1'
              },
              {
                Title: 'Sản phẩm',
                Value: '794'
              },
              {
                Title: 'Nguyên vật liệu',
                Value: '3298'
              }
            ].map((x, i) => (
              <button
                className={clsx(
                  'px-3 text-gray-700 border border-[#d3d3d3] font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all',
                  type?.Value === x.Value &&
                    'border-primary bg-primary text-white border-r-primary'
                )}
                type="button"
                key={i}
                onClick={() => {
                  setType(x)
                  keyRef.current = null
                  updateQuery({
                    Key: '',
                    RootTypeID: x.Value,
                    IsPublic: '0',
                    Pi: 1
                  })
                }}
              >
                {x.Title}
              </button>
            ))}
          </div>
          <div className="relative flex-1 min-w-0">
            <div className="absolute top-0 left-0 flex items-center justify-center h-full pointer-events-none w-11 text-muted2">
              <MagnifyingGlassIcon className="w-5" />
            </div>
            <input
              className="border border-[#d3d3d3] h-11 rounded-lg pl-11 text-[14px] focus:border-primary transiton-all w-full md:max-w-[250px] md:min-w-[250px] xl:max-w-[250px] xl:min-w-[250px] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
              type="text"
              placeholder="Nhập từ khoá ..."
              value={keyRef.current ? key : ''}
              onChange={e => {
                keyRef.current = e.target.value
                setKey(e.target.value)
              }}
            />
            {isFetching && (
              <div
                role="status"
                className="absolute top-0 right-0 flex items-center justify-center h-full w-11"
              >
                <svg
                  aria-hidden="true"
                  className="w-6 text-gray-200 animate-spin fill-primary"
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
            )}
          </div>

          <NavLink
            to={{
              pathname: 'filters',
              search: search
            }}
            state={{
              prevFrom: pathname,
              queryConfig,
              key: keyRef?.current
            }}
            className="font-number flex items-center justify-center border border-[#d3d3d3] h-11 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg bg-white hover:bg-[#f5f5f5] transiton-all px-2.5"
          >
            <AdjustmentsVerticalIcon className="w-5" />
          </NavLink>
        </div>
        <div className="flex items-center shrink-0 gap-2.5 ml-auto">
          {queryConfig?.StockID && !hasWarehouse && (
            <PickerWarehouseScale
              ref={warehouseScaleRef}
              queryConfig={
                queryConfig
                  ? {
                      ...queryConfig,
                      RootTypeID:
                        queryConfig.RootTypeID === '-1'
                          ? ''
                          : queryConfig.RootTypeID
                    }
                  : null
              }
            >
              {({ open }) => (
                <button
                  onClick={open}
                  className="flex items-center justify-center border border-[#d3d3d3] h-11 rounded-lg bg-white hover:bg-[#f5f5f5] transiton-all px-4 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
                >
                  <span className="hidden pr-2 text-sm font-medium font-number sm:block">
                    Cân kho
                  </span>
                  <ArrowsRightLeftIcon className="w-5" />
                </button>
              )}
            </PickerWarehouseScale>
          )}
          {xuat_nhap_diem?.IsStocks && (
            <NavLink
              to={{
                pathname: 'inventory-stocks',
                search
              }}
              state={{
                prevPathname: pathname,
                prevSearch: search
              }}
              className="flex items-center justify-center border border-[#d3d3d3] h-11 rounded-lg bg-white hover:bg-[#f5f5f5] transiton-all px-4 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]"
            >
              <span className="hidden pr-2 text-sm font-medium font-number sm:block">
                Tồn theo cơ sở
              </span>
              <QueueListIcon className="w-5" />
            </NavLink>
          )}
          <PickerInventoryTags>
            {({ open }) => (
              <Menu as="div" className="relative shrink-0">
                <Menu.Button
                  type="button"
                  aria-label="Cài đặt"
                  className="flex items-center justify-center border border-[#d3d3d3] h-11 rounded-lg bg-white hover:bg-[#f5f5f5] transition-colors px-2.5 shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <Cog6ToothIcon className="w-5" aria-hidden="true" />
                </Menu.Button>
                <Menu.Items className="absolute right-0 top-full z-[1001] w-[200px] py-2 bg-white rounded shadow-lg shadow-blue-gray-500/10 dark:bg-site-aside dark:shadow-dark-shadow">
                  {[
                    { label: 'Cài đặt tags', Icon: TagIcon, onClick: open },
                    {
                      label: 'Cài đặt máy in',
                      Icon: PrinterIcon,
                      onClick: () => setPrinterConfigVisible(true)
                    }
                  ].map(({ label, Icon, onClick }) => (
                    <Menu.Item key={label}>
                      {({ active }) => (
                        <button
                          type="button"
                          onClick={onClick}
                          className={clsx(
                            'flex items-center w-full gap-3 px-4 py-2.5 text-sm font-inter transition-colors dark:text-white',
                            active &&
                              'bg-[#F4F6FA] text-primary dark:bg-dark-light dark:!text-primary'
                          )}
                        >
                          <Icon
                            className={clsx(
                              'w-4 h-4',
                              active ? 'text-primary' : 'text-gray-400'
                            )}
                            aria-hidden="true"
                          />
                          {label}
                        </button>
                      )}
                    </Menu.Item>
                  ))}
                </Menu.Items>
              </Menu>
            )}
          </PickerInventoryTags>
          <PickerPrinterConfig
            visible={printerConfigVisible}
            onClose={() => setPrinterConfigVisible(false)}
            paths={inventoryPrinterPaths}
            titles={inventoryPrinterTitles}
          />
        </div>
      </div>
      <ReactBaseTable
        //pagination
        fixed={false}
        wrapClassName="grow basetable-no-border"
        rowKey="ID"
        columns={columns}
        data={Lists || []}
        rowHeight={96}
        emptyRenderer={() =>
          !isLoading && (
            <div className="flex items-center justify-center h-full">
              Không có dữ liệu.
            </div>
          )
        }
        loading={isLoading || isFetchingNextPage}
        onEndReachedThreshold={1}
        onEndReached={() => {
          if (hasNextPage && !isFetching) {
            fetchNextPage({ cancelRefetch: false })
          }
        }}
        // isPreviousData={isPreviousData}
        // loading={isLoading || isPreviousData}
        // pageCount={data?.PCount}
        // pageOffset={Number(queryConfig.Pi)}
        // pageSizes={Number(queryConfig.Ps)}
        // onChange={({ pageIndex, pageSize }) => {
        //   navigate({
        //     pathname: pathname,
        //     search: createSearchParams({
        //       ...queryConfig,
        //       Pi: pageIndex,
        //       Ps: pageSize
        //     }).toString()
        //   })
        // }}
      />
      <Outlet context={{ keyRef, setType, type }} />
    </div>
  )
}

export default Inventory
