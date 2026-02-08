import React from 'react'
import Select from 'react-select'

const SelectStatusGenerate = ({ value, allOption = [], ...props }) => {
  const data = [
    {
      value: 1,
      label: 'Hàng mới'
    },
    {
      label: 'Hàng Hot',
      value: 2
    },
    {
      value: 3,
      label: 'Hàng Sale'
    }
  ]

  return (
    <div>
      <Select
        value={
          value
            ? props.isMulti
              ? data.filter(x =>
                  value.split(',').some(v => Number(v) === x.value)
                )
              : data.filter(x => Number(x.value) === Number(value))
            : []
        }
        classNamePrefix="select"
        options={[...allOption, ...data]}
        placeholder="Chọn trạng thái"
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

export { SelectStatusGenerate }
