import React from 'react'
import Select from 'react-select'
import { useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'
import clsx from 'clsx'

function SelectInvoiceCompany({
  value,
  errorMessageForce,
  errorMessage,
  ...props
}) {
  const { data, isLoading } = useQuery({
    queryKey: ['SelectInvoiceCompany'],
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('congty')

      let result = []
      if (data.data && data.data.length > 0) {
        let rs = data?.data?.[0]?.Value
          ? JSON.parse(data?.data?.[0]?.Value)
          : []
        result = rs.map(x => ({
          ...x,
          label: x.name,
          value: x.ID
        }))
      }
      return result
    }
  })

  return (
    <div>
      <Select
        value={value && data ? data.filter(x => value === x.value) : null}
        isLoading={isLoading}
        classNamePrefix="select"
        className={clsx(
          'select-control',
          errorMessageForce && 'select-control-error'
        )}
        options={data || []}
        placeholder="Chọn công ty / hoá đơn"
        {...props}
      />
      {errorMessage && errorMessageForce && (
        <div className="mt-1.5 text-sm text-danger">{errorMessage}</div>
      )}
    </div>
  )
}

export { SelectInvoiceCompany }
