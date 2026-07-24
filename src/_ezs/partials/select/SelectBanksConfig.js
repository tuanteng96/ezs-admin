import React from 'react'
import Select from 'react-select'
import { useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'
import clsx from 'clsx'

function SelectBanksConfig({ errorMessageForce, errorMessage, ...props }) {
  const { data, isLoading } = useQuery({
    queryKey: ['SelectBanksConfig'],
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('MA_QRCODE_NGAN_HANG')

      let result = []
      if (data.data && data.data.length > 0) {
        let rs = data?.data?.[0]?.Value
          ? JSON.parse(data?.data?.[0]?.Value)
          : []

        result = rs?.ngan_hang
          ? rs?.ngan_hang.map(x => ({
              ...x,
              label: x.ngan_hang,
              value: x.stk
            }))
          : []
      }
      return result
    }
  })

  return (
    <div>
      <Select
        isLoading={isLoading}
        classNamePrefix="select"
        className={clsx(
          'select-control',
          errorMessageForce && 'select-control-error'
        )}
        options={data || []}
        placeholder="Chọn ngân hàng"
        noOptionsMessage={() => 'Không có ngân hàng.'}
        {...props}
      />
      {errorMessage && errorMessageForce && (
        <div className="mt-1.5 text-sm text-danger">{errorMessage}</div>
      )}
    </div>
  )
}

export { SelectBanksConfig }
