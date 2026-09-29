import React from 'react'
import { AsyncPaginate } from 'react-select-async-paginate'
import ConfigAPI from 'src/_ezs/api/config'

const SelectBedType = ({ ...props }) => {
  async function loadOptions(search, loadedOptions, { page }) {
    let { data } = await ConfigAPI.getName('room_nang_Cao')

    let bedTypes = []

    if (data?.data && data?.data.length > 0) {
      let bedTypesJSON =
        data?.data?.find(x => x.Name === 'room_nang_Cao') || null

      let bedTypesParse = bedTypesJSON?.ValueText
        ? JSON.parse(bedTypesJSON?.ValueText)
        : null

      bedTypes =
        bedTypesParse?.BedTypes && Array.isArray(bedTypesParse?.BedTypes)
          ? bedTypesParse?.BedTypes.map(x => ({
              label: x,
              value: x
            }))
          : []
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
