import React from 'react'
import { AsyncPaginate } from 'react-select-async-paginate'
import MembersAPI from 'src/_ezs/api/members.api'

function SelectClientGroup({ errorMessage, errorMessageForce, ...props }) {
  async function loadOptions(search, loadedOptions, { page }) {
    const { data } = await MembersAPI.getClientGroup(search)

    return {
      options: data?.data
        ? data?.data.map(x => ({
            ...x,
            label: x.text,
            value: x.id
          }))
        : [],
      hasMore: false,
      additional: {
        page: 1
      }
    }
  }

  return (
    <div>
      <AsyncPaginate
        debounceTimeout={500}
        loadOptions={loadOptions}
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
        placeholder="Chọn nhóm khách hàng"
        {...props}
      />
      {errorMessage && errorMessageForce && (
        <div className="mt-1.5 text-sm text-danger">{errorMessage}</div>
      )}
    </div>
  )
}

export { SelectClientGroup }
