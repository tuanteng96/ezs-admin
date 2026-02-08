/* eslint-disable no-useless-concat */

import React, { useState } from 'react'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { AsyncPaginate } from 'react-select-async-paginate'

const SelectProdsSurchargeCard = ({ isLoading, ...props }) => {
  const [loading, setLoading] = useState(false)

  async function loadOptions(search, loadedOptions, { page }) {
    setLoading(true)
    try {
      const { data } = await ProdsAPI.getProdSurchargeCard(search)

      return {
        options: data?.data
          ? data?.data.map(x => ({
              ...x,
              label: x.text + ` (${x.suffix})`,
              value: x.id
            }))
          : [],
        hasMore: false,
        additional: {
          page: 1
        }
      }
    } finally {
      setLoading(false)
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
        noOptionsMessage={({ inputValue }) => {
          return inputValue
            ? 'Không có dữ liệu phù hợp với từ khoá ' + `'${inputValue}'`
            : 'Nhập từ khoá mặt hàng bạn cần ?'
        }}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        styles={{
          menuPortal: base => ({
            ...base,
            zIndex: 9999
          })
        }}
        isLoading={Boolean(isLoading || loading)}
        {...props}
      />
    </div>
  )
}

export { SelectProdsSurchargeCard }
