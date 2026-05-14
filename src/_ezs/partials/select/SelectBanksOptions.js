import axios from 'axios'
import React, { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AsyncPaginate } from 'react-select-async-paginate'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'

function SelectBanksOptions({ ...props }) {
  const { GlobalConfig } = useLayout()

  const { data } = useQuery({
    queryKey: ['SelectBanksOptions'],
    queryFn: async () => {
      const { data } = await axios.get('https://api.vietqr.io/v2/banks')

      return data?.data || []
    }
  })

  const options = useMemo(
    () =>
      [
        {
          label: GlobalConfig?.Admin?.MethodPayLabel || 'Deal Today',
          value: 'DealToday'
        },
        { label: 'Zalo Pay', value: 'ZaloPay' },
        { label: 'MoMo Pay', value: 'MoMoPay' }
      ].concat(
        data
          ? data.map(item => ({
              ...item,
              label: `${item.name} - ${item.short_name}`,
              value: item.bin
            }))
          : []
      ),
    [GlobalConfig?.Admin?.MethodPayLabel, data]
  )

  const loadOptions = useCallback(
    async search => {
      const keyword = search?.trim().toLowerCase()
      const result = keyword
        ? options.filter(
            item =>
              item?.label?.toLowerCase().includes(keyword) ||
              item?.value?.toString().toLowerCase().includes(keyword) ||
              item?.name?.toLowerCase().includes(keyword) ||
              item?.short_name?.toLowerCase().includes(keyword) ||
              item?.code?.toLowerCase().includes(keyword) ||
              item?.bin?.toString().toLowerCase().includes(keyword)
          )
        : options

      return {
        options: result,
        hasMore: false,
        additional: {
          page: 1
        }
      }
    },
    [options]
  )

  return (
    <div>
      <AsyncPaginate
        debounceTimeout={500}
        loadOptions={loadOptions}
        defaultOptions={options}
        reduceOptions={(_, loadedOptions) => loadedOptions}
        additional={{
          page: 1
        }}
        classNamePrefix="select"
        placeholder="Chọn ngân hàng"
        noOptionsMessage={() => 'Không có dữ liệu'}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        styles={{
          menuPortal: base => ({
            ...base,
            zIndex: 9999
          })
        }}
        {...props}
      />
    </div>
  )
}

export { SelectBanksOptions }
