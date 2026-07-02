/* eslint-disable no-useless-concat */

import React from 'react'
import ProdsAPI from 'src/_ezs/api/prods.api'
import { AsyncPaginate } from 'react-select-async-paginate'
import { components } from 'react-select'
import Tooltip from 'rc-tooltip'

const SelectProdsCombos = ({ isAdvanced, ...props }) => {
  const CustomControl = ({ children, ...controlProps }) => {
    const selectedValue = controlProps?.selectProps?.value
    const tooltipText = Array.isArray(selectedValue)
      ? selectedValue
          .map(x => x?.label)
          .filter(Boolean)
          .join(', ')
      : selectedValue?.label || ''

    if (!tooltipText) {
      return (
        <components.Control {...controlProps}>{children}</components.Control>
      )
    }

    return (
      <Tooltip
        placement="top"
        trigger={['hover']}
        overlayClassName="!z-[10000]"
        overlay={
          <div className="max-w-[420px] break-words bg-white shadow-lg p-4 font-number rounded">
            {tooltipText}
          </div>
        }
        destroyTooltipOnHide
      >
        <div className="w-full">
          <components.Control {...controlProps}>{children}</components.Control>
        </div>
      </Tooltip>
    )
  }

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
      const { data } = await ProdsAPI.originalServices2({
        key: search
      })

      rs = data?.data
        ? data?.data
            .map(x => x.source)
            .map(x => ({ ...x, label: x.Title + ` (DV)`, value: x.ID }))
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
        components={{
          Control: CustomControl
        }}
      />
    </>
  )
}

export { SelectProdsCombos }
