/* eslint-disable no-useless-concat */

import React, { useState } from 'react'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { AsyncPaginate } from 'react-select-async-paginate'
import { Checkbox } from '../forms'

const SelectProdsCombos = ({ ...props }) => {
  const [isAdvanced, setIsAdvanced] = useState(false)

  async function loadOptions(search, loadedOptions, { page }) {
    let rs = []

    if (isAdvanced) {
      const { data } = await ProdsAPI.getProdsCombos(search, isAdvanced)
      rs = data?.data
        ? data?.data.map(x => ({
            ...x,
            label: x.text + ` (${x.suffix})`,
            value: x.ID || x.id || x.value
          }))
        : []
    } else {
      const { data } = await ProdsAPI.originalServices({
        key: search,
        pi: page,
        ps: 20
      })

      rs = data?.lst
        ? data?.lst.map(x => ({ ...x, label: x.Title + ` (DV)`, value: x.ID }))
        : []
    }

    return {
      options: rs,
      hasMore: false,
      additional: {
        page: 1
      }
    }
  }

  return (
    <>
      <AsyncPaginate
        {...props}
        key={`prods-combo-${isAdvanced ? '1' : '2'}`}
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
        cacheOptions={false}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        styles={{
          menuPortal: base => ({
            ...base,
            zIndex: 9999
          })
        }}
      />
      <div className="mt-3">
        <Checkbox
          labelText="Nâng cao (Thêm các mặt hàng khác như sản phẩm, thẻ tiền, phụ phí, ...)"
          id="IsPublic"
          labelClassName="text-[14px] pl-2 font-light text-muted2"
          className="checked:!bg-primary border-0"
          checked={isAdvanced}
          onChange={event => {
            const next =
              typeof event === 'boolean'
                ? event
                : event?.target?.checked ?? !isAdvanced
            setIsAdvanced(next)
          }}
        />
      </div>
    </>
  )
}

export { SelectProdsCombos }
