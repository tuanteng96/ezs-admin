import React, { useCallback, useMemo } from 'react'
import { AsyncPaginate } from 'react-select-async-paginate'
import { useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'

const normalizeKeyword = value =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()

function SelectInventoryTags({
  value,
  errorMessage,
  errorMessageForce,
  ...props
}) {
  const { data } = useQuery({
    queryKey: ['SelectInventoryTags'],
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('tagie')

      if (!data?.data || data.data.length === 0) return []

      return data.data[0]?.Value
        ? data.data[0].Value.split(',')
            .map(item => item.trim())
            .filter(Boolean)
            .map(item => ({
              label: item,
              value: item
            }))
        : []
    }
  })

  const options = useMemo(() => data || [], [data])

  const loadOptions = useCallback(
    async search => {
      const keyword = normalizeKeyword(search)
      const result = keyword
        ? options.filter(
            item =>
              normalizeKeyword(item?.label).includes(keyword) ||
              normalizeKeyword(item?.value).includes(keyword)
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

  const selectedValue = useMemo(() => {
    if (!value) return null
    if (typeof value === 'object') return value

    return options.find(item => item.value === value) || null
  }, [options, value])

  return (
    <div>
      <AsyncPaginate
        debounceTimeout={500}
        value={selectedValue}
        loadOptions={loadOptions}
        defaultOptions={options}
        reduceOptions={(_, loadedOptions) => loadedOptions}
        additional={{
          page: 1
        }}
        classNamePrefix="select"
        noOptionsMessage={() => 'Không có dữ liệu'}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        styles={{
          menuPortal: base => ({
            ...base,
            zIndex: 9999
          })
        }}
        placeholder="Chọn tags"
        {...props}
      />
      {errorMessage && errorMessageForce && (
        <div className="mt-1.5 text-sm text-danger">{errorMessage}</div>
      )}
    </div>
  )
}

export { SelectInventoryTags }
