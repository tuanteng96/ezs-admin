import React from 'react'
import { AsyncPaginate } from 'react-select-async-paginate'
import ConfigAPI from 'src/_ezs/api/config'
import { useAuth } from 'src/_ezs/core/Auth'
import { formatString } from 'src/_ezs/utils/formatString'

const SelectBedType = ({ configName = 'room_nang_Cao', ...props }) => {
  const { CrStocks } = useAuth()

  async function loadOptions(search, loadedOptions, { page }) {
    let { data } = await ConfigAPI.getName(configName)

    let bedTypes = []

    if (data?.data && data?.data.length > 0) {
      let bedTypesJSON = data?.data?.find(x => x.Name === configName) || null

      let bedTypesParse = bedTypesJSON?.ValueText
        ? JSON.parse(bedTypesJSON?.ValueText)
        : null
      if (configName === 'room_nang_Cao') {
        bedTypes =
          bedTypesParse?.BedTypes && Array.isArray(bedTypesParse?.BedTypes)
            ? bedTypesParse?.BedTypes.map(x => ({
                label: x,
                value: x
              }))
            : []
      } else {
        let bedTypesStock =
          (bedTypesParse &&
            bedTypesParse?.find(x => Number(x.StockID) === CrStocks?.ID)
              ?.ListRooms) ||
          []
        bedTypes = bedTypesStock.map(x => ({
          ...x,
          options:
            x?.Children && x?.Children.length > 0
              ? x?.Children.map(o => ({
                  label: o.label,
                  value: o.label
                }))
              : []
        }))
      }
      const keyword = formatString.removeVietnameseTones(search?.trim())
      if (keyword) {
        const matches = ({ label }) =>
          formatString
            .removeVietnameseTones(String(label ?? ''))
            .includes(keyword)

        bedTypes =
          configName === 'room_nang_Cao'
            ? bedTypes.filter(matches)
            : bedTypes
                .map(group => ({
                  ...group,
                  options: group.options.filter(matches)
                }))
                .filter(group => group.options.length > 0)
      }
    }

    return {
      options: bedTypes || [],
      hasMore: false,
      additional: {
        page: 1
      }
    }
  }

  return (
    <div>
      <AsyncPaginate
        debounceTimeout={600}
        loadOptions={loadOptions}
        additional={{
          page: 1
        }}
        classNamePrefix="select"
        placeholder="Chọn tags giường"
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

export { SelectBedType }
