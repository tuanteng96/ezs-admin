import React, { useState, useEffect } from 'react'
import { m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { InputNumber } from 'src/_ezs/partials/forms'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import SettingsAPI from 'src/_ezs/api/settings.api'
import Select from 'react-select'
import {
  SelectCategoriesAsync,
  SelectClientGroup,
  SelectProdSelect2
} from 'src/_ezs/partials/select'

const schemaAddEdit = yup.object({}).required()

const Options = [
  {
    label: 'Giới thiệu chung',
    value: 'GIOI_THIEU'
  },
  {
    label: 'Giới thiệu theo sp/dv',
    value: 'GIOI_THIEU_SANPHAM'
  },
  {
    label: 'Giới thiệu theo danh mục sp/dv',
    value: 'GIOI_THIEU_DANHMUC'
  }
]

function PickerAddEdit({ children, data, Types, MemberGroups }) {
  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const queryClient = useQueryClient()

  const { control, handleSubmit, reset, watch, setValue } = useForm({
    defaultValues: {
      GroupMemberID: '',
      KM: '',
      NG: '',
      Type: 'GIOI_THIEU',
      OnProdIDs: '',
      OnCateIDs: ''
    },
    resolver: yupResolver(schemaAddEdit)
  })

  useEffect(() => {
    if (visible && data) {
      let OnCateIDs = []
      let OnProdIDs = []
      let GroupMemberID = ''

      if (data.OnCateIDs) {
        let newOnCateIDs = data.OnCateIDs.split(',').map(x => Number(x))
        OnCateIDs =
          Types &&
          Types.filter(x => newOnCateIDs.includes(x.ID)).map(x => ({
            ...x,
            label: x.Title,
            value: x.ID
          }))
      }

      if (data.OnProdIDs) {
        OnProdIDs = data.OnProdIDs.split(',')
          .map(x => Number(x))
          .map((x, k) => ({
            label: data.OnProdTitle && data.OnProdTitle.split(',')[k],
            value: x
          }))
      }

      if (data?.GroupMemberID) {
        let index = MemberGroups.findIndex(x => x.ID === data?.GroupMemberID)
        if (index > -1) {
          GroupMemberID = {
            ...MemberGroups[index],
            label: MemberGroups[index].Title,
            value: MemberGroups[index].ID
          }
        }
      }

      reset({
        OnCateIDs,
        OnProdIDs,
        GroupMemberID,
        KM: data?.KM,
        NG: data?.NG,
        Type: data?.Type,
        ID: data?.ID || ''
      })
    } else {
      reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const addEditMutation = useMutation({
    mutationFn: async body => {
      let rs = await SettingsAPI.saveMemberConfigs(body)
      if (!rs?.data?.error) {
        await queryClient.invalidateQueries({
          queryKey: ['ListMemberAffiliate']
        })
      }
      return rs
    }
  })

  const onSubmit = values => {
    let newValues = {
      ...values,
      GroupMemberID: values?.GroupMemberID?.value || '',
      OnProdIDs:
        values.OnProdIDs && values.OnProdIDs.length > 0
          ? values.OnProdIDs.map(x => x.value).toString()
          : '',
      OnCateIDs:
        values.OnCateIDs && values.OnCateIDs.length > 0
          ? values.OnCateIDs.map(x => x.value).toString()
          : ''
    }

    addEditMutation.mutate(
      {
        params: {},
        body: JSON.stringify({
          save: newValues
        })
      },
      {
        onSuccess: rs => {
          if (rs?.data?.error) {
            toast.error(rs?.data?.error || 'Lỗi không xác định.')
          } else {
            onHide()
            reset()
            toast.success(
              data?.ID ? 'Cập nhật thành công' : 'Thêm mới thành công.'
            )
          }
        }
      }
    )
  }

  let { Type } = watch()

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      {visible && (
        <FloatingPortal root={document.body}>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="fixed inset-0 flex items-center justify-center z-[1003]"
            autoComplete="off"
            onKeyDown={e => {
              if (e.key === 'Enter') e.preventDefault()
            }}
          >
            <m.div
              className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onHide}
            ></m.div>
            <m.div
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[500px] max-w-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside">
                <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                  <div className="text-2xl font-bold">
                    {data?.ID
                      ? 'Chỉnh sửa chính sách Affiliate'
                      : 'Thêm mới chính sách Affiliate'}
                  </div>
                  <div
                    className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                    onClick={onHide}
                  >
                    <XMarkIcon className="w-8" />
                  </div>
                </div>
                <div className="p-5 overflow-auto grow flex flex-col gap-3.5">
                  <div>
                    <div className="font-medium">Loại</div>
                    <div className="mt-1">
                      <Controller
                        name="Type"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <Select
                            onChange={val => {
                              field.onChange(val?.value || '')
                              setValue('OnProdIDs', '')
                              setValue('OnCateIDs', '')
                            }}
                            className="flex-1 select-control"
                            value={Options.filter(
                              x => x.value === field?.value
                            )}
                            classNamePrefix="select"
                            options={Options || []}
                            placeholder="Chọn loại"
                            noOptionsMessage={() => 'Không có dữ liệu'}
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999
                              })
                            }}
                          />
                        )}
                      />
                    </div>
                  </div>
                  {Type === 'GIOI_THIEU_SANPHAM' && (
                    <div>
                      <div className="font-medium">Áp dụng từng SP/DV</div>
                      <Controller
                        name={`OnProdIDs`}
                        control={control}
                        render={({ field, fieldState }) => (
                          <div className="mt-1">
                            <SelectProdSelect2
                              isMulti
                              Params={{
                                cmd: 'prod',
                                ignore_rootsv: 1,
                                cate_name:
                                  'dich_vu,san_pham,phu_phi,nvl,the_tien',
                                _type: 'query'
                              }}
                              className="select-control"
                              menuPosition="fixed"
                              styles={{
                                menuPortal: base => ({
                                  ...base,
                                  zIndex: 9999
                                })
                              }}
                              menuPortalTarget={document.body}
                              isClearable
                              value={field.value}
                              onChange={field.onChange}
                              placeholder="Chọn mặt hàng"
                              noOptionsMessage={() => 'Chưa có mặt hàng.'}
                            />
                          </div>
                        )}
                      />
                    </div>
                  )}
                  {Type === 'GIOI_THIEU_DANHMUC' && (
                    <div>
                      <div className="font-medium">Áp dụng nhóm SP/DV</div>
                      <Controller
                        name={`OnCateIDs`}
                        control={control}
                        render={({ field, fieldState }) => (
                          <div className="mt-1">
                            <SelectCategoriesAsync
                              isMulti
                              options={[{ label: 'Tất cả', value: '662' }]}
                              isNested={false}
                              isClearable
                              Type="SP,DV,NVL,TT,NH"
                              className="select-control"
                              menuPosition="fixed"
                              styles={{
                                menuPortal: base => ({
                                  ...base,
                                  zIndex: 9999
                                })
                              }}
                              menuPortalTarget={document.body}
                              placeholder="Chọn danh mục"
                              noOptionsMessage={() => 'Danh mục trống.'}
                              onChange={val => {
                                field.onChange(val)
                              }}
                              value={field.value}
                            />
                          </div>
                        )}
                      />
                    </div>
                  )}
                  <div>
                    <div className="font-medium">Áp dụng nhóm khách hàng</div>
                    <Controller
                      name={`GroupMemberID`}
                      control={control}
                      render={({ field, fieldState }) => (
                        <div className="mt-1">
                          <SelectClientGroup
                            className="select-control"
                            menuPosition="fixed"
                            styles={{
                              menuPortal: base => ({
                                ...base,
                                zIndex: 9999
                              })
                            }}
                            menuPortalTarget={document.body}
                            isClearable
                            value={field.value}
                            onChange={field.onChange}
                          />
                        </div>
                      )}
                    />
                  </div>
                  <div>
                    <div className="font-medium">
                      Áp dụng cho SP/DV Nguyên giá
                    </div>
                    <div className="mt-1">
                      <Controller
                        name="NG"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div className="relative">
                            <InputNumber
                              thousandSeparator={true}
                              value={field.value}
                              placeholder="Nhập giá trị"
                              onValueChange={val => {
                                field.onChange(
                                  typeof val.floatValue === 'undefined'
                                    ? val.value
                                    : val.floatValue
                                )
                              }}
                              allowNegative={false}
                            />
                            {field.value ? (
                              <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full pointer-events-none text-muted">
                                {field.value > 100 ? 'đ' : '%'}
                              </div>
                            ) : (
                              <></>
                            )}
                          </div>
                        )}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="font-medium">
                      Áp dụng cho SP/DV khuyến mại
                    </div>
                    <div className="mt-1">
                      <Controller
                        name="KM"
                        control={control}
                        render={({ field: { ref, ...field }, fieldState }) => (
                          <div className="relative">
                            <InputNumber
                              thousandSeparator={true}
                              value={field.value}
                              placeholder="Nhập giá trị"
                              onValueChange={val => {
                                field.onChange(
                                  typeof val.floatValue === 'undefined'
                                    ? val.value
                                    : val.floatValue
                                )
                              }}
                              allowNegative={false}
                            />
                            {field.value ? (
                              <div className="absolute top-0 right-0 flex items-center justify-center w-12 h-full pointer-events-none text-muted">
                                {field.value > 100 ? 'đ' : '%'}
                              </div>
                            ) : (
                              <></>
                            )}
                          </div>
                        )}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                  <Button
                    onClick={onHide}
                    type="button"
                    className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                  >
                    Hủy
                  </Button>
                  <Button
                    loading={addEditMutation.isLoading}
                    disabled={addEditMutation.isLoading}
                    type="submit"
                    className="relative flex items-center px-4 ml-2 font-semibold text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv h-11 focus:outline-none focus:shadow-none disabled:opacity-70"
                  >
                    {data?.ID ? 'Lưu thay đổi' : 'Thêm mới'}
                  </Button>
                </div>
              </div>
            </m.div>
          </form>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerAddEdit
