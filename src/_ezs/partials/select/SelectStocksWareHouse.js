import React from 'react'
import Select from 'react-select'
import { useAuth } from 'src/_ezs/core/Auth'

const SelectStocksWareHouse = ({
  value,
  StockRoles,
  isMulti,
  allOption = [],
  ...props
}) => {
  const { auth } = useAuth()
  const Stocks = auth.Stocks
    ? auth.Stocks.map(x => ({
        ...x,
        value: x.ID,
        label: x.ID === 778 ? 'Kho tổng' : x.Title
      }))
    : []
  const options = [...allOption, ...(StockRoles || Stocks)]
  return (
    <div>
      <Select
        value={
          isMulti
            ? value
            : options.filter(
                x =>
                  value !== null &&
                  value !== undefined &&
                  String(x.value) === String(value)
              )
        }
        classNamePrefix="select"
        options={options}
        placeholder="Chọn cơ sở"
        noOptionsMessage={() => 'Không có dữ liệu'}
        isMulti={isMulti}
        {...props}
      />
    </div>
  )
}

export { SelectStocksWareHouse }
