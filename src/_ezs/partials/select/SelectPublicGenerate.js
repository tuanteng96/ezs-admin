import React from 'react'
import Select from 'react-select'

const SelectPublicGenerate = ({ value, allOption = [], ...props }) => {
  const data = [
    {
      value: 1,
      label: 'Công khai'
    },
    {
      label: 'Ẩn',
      value: 2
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

export { SelectPublicGenerate }
