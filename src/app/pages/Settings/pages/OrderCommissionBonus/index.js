import { useQuery } from '@tanstack/react-query'
import React from 'react'
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm
} from 'react-hook-form'
import OrdersAPI from 'src/_ezs/api/orders'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'
import { Button } from 'src/_ezs/partials/button'
import Select from 'react-select'

window.OrderBonus23Info = {
  OrderID: 61211,
  ToPost: {
    Order: {
      ID: 61211,
      Total: 18,
      TotalValue: 2516000,
      ToMoney: 2516000,
      ToPay: 2516000,
      Status: 'finish',
      StatusText: 'Hoàn thành',
      CreateDate: '2026-02-11T09:48:45',
      EditDate: '2026-02-11T09:48:45',
      Stock: {
        ID: 12649,
        Title: 'Cser Hà Nội'
      },
      Member: {
        ID: 43168,
        FullName: 'Ndbdhd(Vãng lai)',
        MobilePhone: '0000043168'
      },
      Unit: '₫',
      EndPay: 2516000,

      MetaJSON_PARSED: {
        oi: [
          {
            name: 'Tinh chất trẻ hóa da',
            qty: 1,
            p: 1200000,
            po: 430000,
            tp: 430000,
            id: 21877,
            t_id: 11379,
            t_name: 'Mỹ phẩm',
            oid: 77366,
            p1_v: 0
          },
          {
            name: 'Nail buổi lẻ4 (Buổi lẻ)',
            qty: 1,
            p: 70000,
            po: 6000,
            tp: 6000,
            id: 21938,
            t_id: 11613,
            t_name: 'Nail & Mi',
            oid: 77367,
            p1_v: 0
          },
          {
            name: 'Nail buổi lẻ7 (Buổi lẻ)',
            qty: 10,
            p: 80000,
            po: 64000,
            tp: 640000,
            id: 21961,
            t_id: 11613,
            t_name: 'Nail & Mi',
            oid: 77368,
            p1_v: 20
          },
          {
            name: 'Buổi lẻ Gội đầu dưỡng sinh 1',
            qty: 6,
            p: 300000,
            po: 240000,
            tp: 1440000,
            id: 21888,
            t_id: 11354,
            t_name: 'Trị liệu dưỡng sinh',
            oid: 77369,
            p1_v: 20
          }
        ],
        the_tien_kha_dung: 0
      }
    },

    OrderItems: [
      {
        ID: 77366,
        ProdTitle: 'Tinh chất trẻ hóa da',
        Qty: 1,
        Price: 1200000,
        PriceOrder: 430000,
        ToMoney: 430000,
        ToPay: 430000,
        TypeTitle: 'Mỹ phẩm',
        ProdOrService: 0
      },
      {
        ID: 77367,
        ProdTitle: 'Nail buổi lẻ4 (Buổi lẻ)',
        Qty: 1,
        Price: 70000,
        PriceOrder: 6000,
        ToMoney: 6000,
        ToPay: 6000,
        TypeTitle: 'Nail & Mi',
        ProdOrService: 1
      },
      {
        ID: 77368,
        ProdTitle: 'Nail buổi lẻ7 (Buổi lẻ)',
        Qty: 10,
        Price: 80000,
        PriceOrder: 64000,
        ToMoney: 640000,
        ToPay: 640000,
        TypeTitle: 'Nail & Mi',
        ProdOrService: 1,
        DiscountPercent: 20
      },
      {
        ID: 77369,
        ProdTitle: 'Buổi lẻ Gội đầu dưỡng sinh 1',
        Qty: 6,
        Price: 300000,
        PriceOrder: 240000,
        ToMoney: 1440000,
        ToPay: 1440000,
        TypeTitle: 'Trị liệu dưỡng sinh',
        ProdOrService: 1,
        DiscountPercent: 20
      }
    ]
  }
}

let getOiOrderGlobal = ({ Items, GlobalConfig }) => {
  let oiItems = Items || []
  if (
    GlobalConfig?.Admin?.cai_dat_phi?.visible &&
    GlobalConfig?.Admin?.cai_dat_phi?.an_tinh_hs_ds
  ) {
    if (
      GlobalConfig?.Admin?.cai_dat_phi?.visible &&
      GlobalConfig?.Admin?.cai_dat_phi?.an_tinh_hs_ds
    ) {
      oiItems = oiItems.filter(
        x =>
          x.ProdTitle !== GlobalConfig?.Admin?.cai_dat_phi?.TIP?.ProdTitle &&
          x.ProdTitle !==
            GlobalConfig?.Admin?.cai_dat_phi?.PHIDICHVU?.ProdTitle &&
          x.ProdTitle !==
            GlobalConfig?.Admin?.cai_dat_phi?.PHIQUETTHE?.ProdTitle
      )
    }
  }
  return oiItems.map(item => {
    let obj = {
      ...item,
      label: item.ProdTitle,
      value: item.ID
    }
    if (item.gia_tri_thanh_toan === 'NaN') {
      obj.initialRose = item.prodBonus
    }
    return obj
  })
}

function OrderCommissionBonus(props) {
  const { GlobalConfig } = useLayout()

  const methods = useForm({
    defaultValues: {
      CurrentView: 'BounsSalesIn',
      Basic: [], // Theo cài đặt
      Advanced: [], // Nâng cao
      Previews: [],
      BounsSalesIn: [], // Doanh số & hoa hồng
      isDefault: true
    }
  })

  const { control, handleSubmit, setValue, reset, watch } = methods

  const { fields: fieldsBounsSales } = useFieldArray({
    control,
    name: 'BounsSalesIn'
  })

  const { fields: fieldsBasic } = useFieldArray({
    control,
    name: 'Basic'
  })

  const {
    fields: fieldsAdvanced,
    append: appendAdvanced,
    remove: removeAdvanced
  } = useFieldArray({
    control,
    name: 'Advanced'
  })

  const { fields: fieldsPreviews } = useFieldArray({
    control,
    name: 'Previews'
  })

  let Order = useQuery({
    queryKey: ['OrdersBouns23', window?.top?.OrderBonus23Info?.OrderID || 0],
    queryFn: async () => {
      let dataPost = {
        OrderID: window?.top?.OrderBonus23Info?.OrderID || 0
      }
      if (window?.top?.OrderBonus23Info?.ToPost) {
        dataPost = {
          ...dataPost,
          ...(window?.top?.OrderBonus23Info?.ToPost || {})
        }
      }
      let { data } = await OrdersAPI.postOrderItemBonus(dataPost)

      const StaffStock = data?.nhan_vien || []
      const newStaff =
        StaffStock.length > 0
          ? StaffStock.map(item => ({
              ...item,
              label: item.co_so,
              options: item.ds
                ? item.ds.map(user => ({
                    ...user,
                    label: user.Fn,
                    value: user.ID
                  }))
                : []
            }))
          : []
      const newData = {
        ...data,
        nhan_vien: newStaff,
        oiItems: data.oiItems.map(item => ({
          ...item,
          label: item.ProdTitle,
          value: item.ID
        }))
      }
      return newData || null
    },
    onSuccess: data => {
      if (data) {
        const { doanh_so, hoa_hong, oiItems } = data
        let newObj =
          oiItems && oiItems.length > 0
            ? oiItems.map(product => {
                const Hoa_hong_arr = hoa_hong.filter(
                  item => item.SubSourceID === product.ID
                )
                const Doanh_so_arr = doanh_so
                  .filter(item => item.OrderItemID === product.ID)
                  .map(x => ({
                    ...x,
                    Type: { label: 'Loại ' + x.KpiType, value: x.KpiType }
                  }))

                return {
                  Product: product,
                  Hoa_Hong: Hoa_hong_arr,
                  Doanh_So: Doanh_so_arr
                }
              })
            : []

        if (
          GlobalConfig?.Admin?.cai_dat_phi?.visible &&
          GlobalConfig?.Admin?.cai_dat_phi?.an_tinh_hs_ds
        ) {
          newObj = newObj.filter(
            x =>
              x.Product.ProdTitle !==
                GlobalConfig?.Admin?.cai_dat_phi?.TIP?.ProdTitle &&
              x.Product.ProdTitle !==
                GlobalConfig?.Admin?.cai_dat_phi?.PHIDICHVU?.ProdTitle &&
              x.Product.ProdTitle !==
                GlobalConfig?.Admin?.cai_dat_phi?.PHIQUETTHE?.ProdTitle
          )
        }

        reset({
          CurrentView: 'BounsSalesIn',
          Basic: getOiOrderGlobal({
            Items: oiItems || [],
            GlobalConfig
          }).map(x => ({
            Product: x,
            Staffs: null
          })), // Theo cài đặt
          Advanced: [
            {
              Product: null,
              Type: {
                value: 'hoa_hong',
                label: 'Hoa hồng'
              },
              Staff: null,
              Value: ''
            }
          ], // Nâng cao
          Previews: [],
          BounsSalesIn: newObj // Doanh số & hoa hồng
        })
      }
    }
  })

  const onSubmit = () => {}

  console.log(Order?.data)
  let { isDefault } = watch()

  return (
    <FormProvider {...methods}>
      <div className="flex gap-4 h-full">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="border-r w-[320px] border-separator bg-white p-4 h-full flex flex-col"
        >
          <div>Tạo hoa hồng doanh số</div>
          <div className="grow overflow-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent scrollbar-thumb-rounded">
            <Controller
              name="isDefault"
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <div className="flex justify-between">
                  <div>Loại</div>
                  <div className="flex gap-4">
                    <div className="flex gap-2">
                      <div className="w-5 h-5 bg-[#f4f4f4] rounded"></div>
                      <div>Mặc định</div>
                    </div>
                    <div className="flex gap-2">
                      <div className="w-5 h-5 bg-[#f4f4f4] rounded"></div>
                      <div>Nâng cao</div>
                    </div>
                  </div>
                </div>
              )}
            />
            {isDefault && (
              <div className="flex flex-col gap-4">
                {fieldsBasic.map((item, index) => (
                  <div key={item.id}>
                    <div className="mb-px">{item?.Product?.ProdTitle}</div>
                    <div>
                      <Controller
                        name={`Basic[${index}].Staffs`}
                        control={control}
                        render={({ field, fieldState }) => (
                          <>
                            <Select
                              classNamePrefix="select"
                              options={Order?.data?.nhan_vien || []}
                              className="select-control"
                              placeholder="Chọn nhân viên"
                              value={field.value}
                              onChange={val => {
                                field.onChange(
                                  val
                                    ? val.map(k => ({
                                        ...k,
                                        label: k?.Ratio
                                          ? `${k.Fn} (${k?.Ratio}%)`
                                          : k.Fn
                                      }))
                                    : null
                                )
                              }}
                              noOptionsMessage={() => 'Không có dữ liệu'}
                            />
                          </>
                        )}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!isDefault && <div></div>}
          </div>
          <div>
            <Button
              type="button"
              className="relative flex items-center justify-center w-full h-12 px-4 text-white transition rounded shadow-lg bg-primary hover:bg-primaryhv focus:outline-none focus:shadow-none disabled:opacity-70 uppercase font-medium"
            >
              Thực hiện tạo
            </Button>
          </div>
        </form>
        <div className="flex-1">{fieldsBounsSales.length}</div>
      </div>
    </FormProvider>
  )
}

export default OrderCommissionBonus
