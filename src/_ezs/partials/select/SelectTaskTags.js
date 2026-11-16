import React from 'react'
import { AsyncPaginate } from 'react-select-async-paginate'
import { useQuery } from '@tanstack/react-query'
import ConfigAPI from 'src/_ezs/api/config'
import clsx from 'clsx'
import { formatString } from 'src/_ezs/utils/formatString'

function SelectTaskTags({
  value,
  isMulti = false,
  enabled = true,
  isDisabled,
  errorMessage,
  errorMessageForce,
  className,
  ...props
}) {
  const { isError, refetch } = useQuery({
    queryKey: ['TaskTags'],
    enabled: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data } = await ConfigAPI.getName('Tagcv')
      return data?.data?.[0]?.Value || ''
    }
  })
  const loadOptions = async search => {
    const { data: tags } = await refetch({ throwOnError: true })
    const options = [
      ...new Set(
        (tags || '')
          .split(',')
          .map(tag => tag.trim())
          .filter(Boolean)
      )
    ].map(name => ({ label: name, value: name }))
    return {
      options: options.filter(option =>
        formatString
          .removeVietnameseTones(option.label)
          .includes(formatString.removeVietnameseTones(search.trim()))
      ),
      hasMore: false
    }
  }

  return (
    <div>
      <AsyncPaginate
        debounceTimeout={500}
        className={clsx(
          'select-control font-number',
          errorMessageForce && 'select-control-error',
          className
        )}
        classNamePrefix="select"
        isMulti={isMulti}
        isDisabled={isDisabled || !enabled || isError}
        menuPosition="fixed"
        menuPortalTarget={document.body}
        styles={{
          menuPortal: base => ({
            ...base,
            zIndex: 9999,
            fontFamily: 'Inter, sans-serif'
          }),
          option: base => ({ ...base, fontFamily: 'inherit' })
        }}
        placeholder="Chọn phân loại"
        loadingMessage={() => 'Đang tải...'}
        noOptionsMessage={() => 'Không có dữ liệu'}
        {...props}
        clearCacheOnMenuClose
        loadOptionsOnMenuOpen
        loadOptions={loadOptions}
        value={value}
      />
      {errorMessageForce && errorMessage && (
        <p className="mt-1 text-sm text-danger font-number">{errorMessage}</p>
      )}
    </div>
  )
}

export { SelectTaskTags }
