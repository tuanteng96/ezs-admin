import React, { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AsyncPaginate } from 'react-select-async-paginate'
import ConfigAPI from 'src/_ezs/api/config'

function SelectClassifyCash({ Type, remove_classify = '', ...props }) {
  const { data } = useQuery({
    queryKey: ['SelectClassifyCash', Type],
    queryFn: async () => {
      if (!Type) return []

      const { data: rs } = await ConfigAPI.getName(
        'CashCustomType:CHI_THUONG,CashCustomType:THU_PHAT'
      )

      if (!rs?.data || rs.data.length === 0) return []

      const types = Type.split(',')
        .map(x => x.trim())
        .filter(Boolean)

      const configByType = {
        THU: {
          key: 'CashCustomType:THU_PHAT',
          label: 'Phân loại thu'
        },
        CHI: {
          key: 'CashCustomType:CHI_THUONG',
          label: 'Phân loại chi'
        }
      }

      const result = types.map(type => {
        const config = configByType[type]
        if (!config) return null

        const item = rs.data.find(x => x.Name === config.key)
        const options = item?.Value
          ? item.Value.split(',').map(x => ({
              label: x,
              value: x
            }))
          : []

        return {
          label: config.label,
          options: options.filter(
            (option, index, array) =>
              array.findIndex(x => x.value === option.value) === index
          )
        }
      })
      const validGroups = result.filter(
        group => group && group.options.length > 0
      )

      if (validGroups.length <= 1) {
        return validGroups[0]?.options || []
      }

      return validGroups
    }
  })

  const options = useMemo(() => data || [], [data])

  const filterClassifications = useCallback(
    options => {
      if (!remove_classify || !options.length) return options

      const removed = new Set(
        String(remove_classify)
          .split(',')
          .map(value => value.trim().toUpperCase())
          .filter(Boolean)
      )
      const isAllowed = option =>
        !removed.has(option.value.trim().toUpperCase())

      if (!options[0]?.options) return options.filter(isAllowed)

      return options
        .map(group => ({ ...group, options: group.options.filter(isAllowed) }))
        .filter(group => group.options.length > 0)
    },
    [remove_classify]
  )

  const loadOptions = useCallback(
    async search => {
      const keyword = search?.trim().toLowerCase()

      const result = keyword
        ? options[0]?.options
          ? options
              .map(group => ({
                ...group,
                options: group.options.filter(
                  item =>
                    item?.label?.toLowerCase().includes(keyword) ||
                    item?.value?.toLowerCase().includes(keyword)
                )
              }))
              .filter(group => group.options.length > 0)
          : options.filter(
              item =>
                item?.label?.toLowerCase().includes(keyword) ||
                item?.value?.toLowerCase().includes(keyword)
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
        mapOptionsForMenu={filterClassifications}
        cacheUniqs={[Type]}
        reduceOptions={(_, loadedOptions) => loadedOptions}
        additional={{
          page: 1
        }}
        classNamePrefix="select"
        placeholder="Chọn phân loại"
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

export { SelectClassifyCash }
