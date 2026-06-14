import React, { useState } from 'react'
import Select from 'react-select'

const SelectTypeGenerate = ({
  value,
  Total = 10,
  allOption = [],
  appendOption = [],
  label = 'Loại',
  ...props
}) => {
  const [data] = useState(
    Array.from({ length: Total }, (_, i) => ({
      label: `${label} ${i + 1}`,
      value: i + 1
    }))
  )

  return (
    <div>
      <Select
        value={value}
        classNamePrefix="select"
        options={[...allOption, ...data, ...appendOption]}
        placeholder="Chọn loại"
        noOptionsMessage={() => 'Không có dữ liệu'}
        {...props}
      />
    </div>
  )
}

export { SelectTypeGenerate }
