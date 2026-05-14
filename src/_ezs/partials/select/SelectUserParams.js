import React from 'react'
import UsersAPI from 'src/_ezs/api/users.api'
import { AsyncPaginate } from 'react-select-async-paginate'

const SelectUserParams = ({
  params,
  StockID = '',
  keyResolver = null,
  ...props
}) => {
  async function loadOptions(search, loadedOptions, { page }) {
    let { data } = await UsersAPI.listParams({
      key: search,
      ...params
    })

    return {
      options: data?.data
        ? data?.data.map(x => ({
            ...x,
            value: x.id,
            label: x.text
          }))
        : [],
      hasMore: false,
      additional: {
        page: 1
      }
    }
  }

  return (
    <AsyncPaginate
      debounceTimeout={500}
      key={keyResolver || StockID}
      cacheUniqs={[StockID]}
      loadOptions={loadOptions}
      additional={{
        page: 1
      }}
      classNamePrefix="select"
      className="select-control"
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
  )
}

export { SelectUserParams }
