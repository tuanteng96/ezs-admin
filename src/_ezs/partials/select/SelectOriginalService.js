import React from 'react'
import { AsyncPaginate } from 'react-select-async-paginate'
import ProdsAPI from 'src/_ezs/api/prods.api'

function SelectOriginalService({ removes = [], cacheUniqs = [], ...props }) {
  async function loadOptions(search, loadedOptions, { page }) {
    let { data } = await ProdsAPI.originalServices({
      key: search,
      pi: page,
      ps: 20
    })
    return {
      options: data?.lst
        ? data.lst
            .filter(item => !removes.some(id => String(id) === String(item.ID)))
            .map(x => ({ ...x, label: x.Title, value: x.ID }))
        : [],
      hasMore: data?.pcount ? page < data?.pcount : false,
      additional: {
        page: page + 1
      }
    }
  }

  return (
    <div>
      <AsyncPaginate
        debounceTimeout={500}
        loadOptions={loadOptions}
        cacheUniqs={[...cacheUniqs, removes.map(String).join(',')]}
        additional={{
          page: 1
        }}
        classNamePrefix="select"
        placeholder="Chọn dịch vụ gốc"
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

export { SelectOriginalService }
