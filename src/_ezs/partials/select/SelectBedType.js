import React from 'react'
import Select from 'react-select'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'

const SelectBedType = ({ ...props }) => {
  const { GlobalConfig } = useLayout()

  let data = GlobalConfig?.Admin?.ds_loai_giuong
    ? GlobalConfig?.Admin?.ds_loai_giuong.split(',').map(x => ({
        label: x,
        value: x
      }))
    : [
        {
          value: 'Giường đơn',
          label: 'Giường đơn'
        },
        {
          value: 'Giường đôi',
          label: 'Giường đôi'
        },
        {
          value: 'Giường tầng',
          label: 'Giường tầng'
        },
        {
          value: 'Giường cỡ King',
          label: 'Giường cỡ King'
        }
      ]
  return (
    <div>
      <Select
        classNamePrefix="select"
        options={data}
        placeholder="Chọn loại giường"
        noOptionsMessage={() => 'Không có dữ liệu'}
        {...props}
      />
    </div>
  )
}

export { SelectBedType }
