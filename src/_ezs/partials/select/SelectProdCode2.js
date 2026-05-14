import React, { useRef } from 'react'
import WarehouseAPI from 'src/_ezs/api/warehouse.api'
import AsyncSelect from 'react-select/async'

const prodCodeRequestCache = new Map()

function SelectProdCode2({
  Params,
  Key = '',
  textAll,
  autoChange,
  disableAutoChange,
  onChange,
  value,
  ...props
}) {
  const keyStateRef = useRef({
    key: Key,
    blocked: false,
    applied: false
  })

  if (keyStateRef.current.key !== Key) {
    keyStateRef.current = {
      key: Key,
      blocked: false,
      applied: false
    }
  }

  const loadOptions = async inputValue => {
    if (!Params || Object.keys(Params).length === 0) {
      return []
    }

    const requestKey = JSON.stringify({
      ...Params,
      q: inputValue || ''
    })

    let request = prodCodeRequestCache.get(requestKey)

    if (!request) {
      request = WarehouseAPI.getListProdCode({
        ...Params,
        q: inputValue
      }).finally(() => {
        setTimeout(() => {
          prodCodeRequestCache.delete(requestKey)
        }, 300)
      })

      prodCodeRequestCache.set(requestKey, request)
    }

    const { data } = await request

    let options = [
      { label: 'Sản phẩm', groupid: 'SP', options: [] },
      { label: 'Nguyên vật liệu', groupid: 'NVL', options: [] }
    ]

    if (data?.data?.length > 0) {
      for (let item of data.data) {
        const idx = options.findIndex(x => x.groupid === item.suffix)
        if (idx > -1) {
          options[idx].options.push({
            ...item,
            label: `${
              item.source.OnStocks === '' ? '[Ngừng kinh doanh] ' : ''
            }[${item.source.DynamicID}] ${item.text}`,
            value: item.source.ID
          })
        }
      }
    }

    const allOptions = options.flatMap(x => x.options)
    const shouldAutoChange =
      autoChange &&
      !disableAutoChange &&
      !value &&
      !inputValue &&
      !keyStateRef.current.blocked &&
      !keyStateRef.current.applied

    if (textAll && allOptions.length > 1) {
      options.unshift({
        label: textAll,
        value: -1,
        Items: allOptions
      })
      if (shouldAutoChange) {
        keyStateRef.current.applied = true
        onChange?.(options[0], {
          action: 'auto-change',
          option: options[0]
        })
      }
    } else {
      if (allOptions.length === 1 && shouldAutoChange) {
        keyStateRef.current.applied = true
        onChange?.(allOptions[0], {
          action: 'auto-change',
          option: allOptions[0]
        })
      }
    }
    return options
  }

  return (
    <AsyncSelect
      debounceTimeout={400}
      key={Key}
      cacheOptions
      defaultOptions={!!Params}
      isClearable
      loadOptions={loadOptions}
      value={value}
      classNamePrefix="select"
      placeholder="Chọn sản phẩm, nvl"
      noOptionsMessage={() => 'Không có dữ liệu'}
      {...props}
      onChange={(value, actionMeta) => {
        if (actionMeta?.action === 'clear') {
          keyStateRef.current.blocked = true
          keyStateRef.current.applied = true
        }

        onChange?.(value, actionMeta)
      }}
    />
  )
}

export { SelectProdCode2 }
