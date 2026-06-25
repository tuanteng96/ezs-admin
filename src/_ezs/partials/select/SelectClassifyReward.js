import React, { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AsyncPaginate } from 'react-select-async-paginate'
import ConfigAPI from 'src/_ezs/api/config'

function SelectClassifyReward({ Type, ...props }) {
  const { data } = useQuery({
    queryKey: ['SelectClassifyReward', Type],
    queryFn: async () => {
      if (!Type) return []

      const { data: rs } = await ConfigAPI.getName(
        'phanloai_congtien,phanloai_trutien'
      )

      if (!rs?.data || rs.data.length === 0) return []

      const types = Type.split(',')
        .map(x => x.trim())
        .filter(Boolean)

      const configByType = {
        phanloai_congtien: {
          key: 'phanloai_congtien',
          label: 'Phân loại cộng tiền'
        },
        phanloai_trutien: {
          key: 'phanloai_trutien',
          label: 'Phân loại trừ tiền'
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

export { SelectClassifyReward }
