import React from 'react'
import MembersAPI from 'src/_ezs/api/members.api'
import { toAbsoluteUrl } from 'src/_ezs/utils/assetPath'
import { AsyncPaginate } from 'react-select-async-paginate'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'

const SelectMembersFind = ({
  StockID = 0,
  StockIDs = null,
  errorMessage,
  errorMessageForce,
  ...props
}) => {
  const { GlobalConfig } = useLayout()

  async function loadOptions(search, loadedOptions, { page }) {
    const data = await MembersAPI.memberSelect({
      Key: search,
      StockID: StockID || 0
    })
    let newData = []
    if (data?.data?.data) {
      for (let key of data?.data?.data) {
        const { StockTitle, StockID, text, id } = key
        const index = newData.findIndex(item => item.StockID === StockID)
        if (index > -1) {
          newData[index].options.push({
            label: text,
            value: id,
            ...key,
            Thumbnail: toAbsoluteUrl('/assets/images/user/blank.png')
          })
        } else {
          const newItem = {}
          newItem.label = StockTitle || 'Khác'
          newItem.StockID = StockID
          newItem.options = [
            {
              label: text,
              value: id,
              ...key,
              Thumbnail: toAbsoluteUrl('/assets/images/user/blank.png')
            }
          ]
          newData.push(newItem)
        }
      }
    }
    if (StockIDs?.length > 0 && !GlobalConfig?.Admin?.cho_phep_tim_khac_diem) {
      if (GlobalConfig?.Admin?.tim_kiem_khac_diem_chinh_xac) {
        newData = newData
          .map(group => {
            if (StockIDs.includes(group.StockID)) return group

            return {
              ...group,
              options: group.options.filter(
                option => option.label === search || option.suffix === search
              )
            }
          })
          .filter(group => group.options.length > 0)
      } else {
        newData = newData.filter(x => StockIDs.includes(x.StockID))
      }
    }

    return {
      options: newData,
      hasMore: false,
      additional: {
        page: 1
      }
    }
  }

  return (
    <>
      <div>
        <AsyncPaginate
          debounceTimeout={500}
          loadOptions={loadOptions}
          additional={{
            page: 1
          }}
          classNamePrefix="select"
          noOptionsMessage={() => 'Không có dữ liệu'}
          menuPortalTarget={document.body}
          menuPosition="fixed"
          styles={{
            menuPortal: base => ({
              ...base,
              zIndex: 9999
            })
          }}
          placeholder="Chọn khách hàng"
          {...props}
        />
        {errorMessage && errorMessageForce && (
          <div className="mt-1.5 text-sm text-danger">{errorMessage}</div>
        )}
      </div>
    </>
  )
}

export { SelectMembersFind }
