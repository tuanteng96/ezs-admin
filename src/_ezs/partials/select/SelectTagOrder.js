import React from 'react'
import Select from 'react-select'
import { useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'
import clsx from 'clsx'

function SelectTagOrder({ value, errorMessageForce, errorMessage, ...props }) {
  const { data, isLoading } = useQuery({
    queryKey: ['TagOrder'],
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('tagorder')

      let result = []
      if (data.data && data.data.length > 0) {
        let rs = data?.data?.[0]?.Value
          ? JSON.parse(data?.data?.[0]?.Value)
          : []
        result = rs.map(x => ({
          label: x.Title,
          value: x.Title
        }))
      }
      return result
    }
  })

  return (
    <div>
      <Select
        isMulti
        value={
          value ? data.filter(x => value.split(',').includes(x.value)) : null
        }
        isLoading={isLoading}
        classNamePrefix="select"
        className={clsx(
          'select-control',
          errorMessageForce && 'select-control-error'
        )}
        options={data || []}
        placeholder="Chọn tags"
        {...props}
      />
      {errorMessage && errorMessageForce && (
        <div className="mt-1.5 text-sm text-danger">{errorMessage}</div>
      )}
    </div>
  )
}

export { SelectTagOrder }
