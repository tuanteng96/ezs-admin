import { Link } from 'react-router-dom'
import React, { useEffect, useMemo } from 'react'
import { Button } from 'src/_ezs/partials/button'
import { ReactBaseTable } from 'src/_ezs/partials/table'
import { useMutation, useQuery } from '@tanstack/react-query'
import SettingsAPI from 'src/_ezs/api/settings.api'
import { useAuth } from 'src/_ezs/core/Auth'
import ConfigAPI from 'src/_ezs/api/config'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { InputNumber } from 'src/_ezs/partials/forms'
import { toast } from 'react-toastify'
import { useLayout } from 'src/_ezs/layout/LayoutProvider'

function SettingsPoint(props) {
  const { CrStocks } = useAuth()
  const { GlobalConfig } = useLayout()

  const { control, handleSubmit, setValue } = useForm({
    defaultValues: {
      ConfigsPoint: []
    }
  })

  const { fields } = useFieldArray({
    control,
    name: 'ConfigsPoint'
  })

  const { data, isLoading } = useQuery({
    queryKey: ['ListSettingsPoint'],
    queryFn: async () => {
      let { data } = await SettingsAPI.groupListMembers({
        StockID: CrStocks?.ID
      })
      return data?.data?.list || []
    }
  })

  const ConfigsPoint = useQuery({
    queryKey: ['ListConfigPoint'],
    queryFn: async () => {
      let { data } = await ConfigAPI.getName('tichdiemconfig')
      return data?.data && data?.data.length > 0 ? data?.data[0].Value : null
    },
    enabled: isLoading
  })

  useEffect(() => {
    let ConfigsPointDefault = [
      {
        ID: '-2',
        Title: 'Quy đổi điểm thưởng',
        Value: 0,
        Point: 0
      },
      {
        ID: '-1',
        Title: 'Khách không có nhóm phân loại',
        Value: 0,
        Point: 0
      }
    ]

    if (!ConfigsPoint.isLoading && data) {
      if (ConfigsPoint.data) {
        let rs = JSON.parse(ConfigsPoint.data)
        let newRs = rs ? [...rs] : []

        for (let gr of data) {
          let index = newRs.findIndex(x => x.ID === gr.ID)
          if (index > -1) {
            newRs[index]['Title'] = `Nhóm ${gr.Title}`
          } else {
            newRs.push({ ...gr, Value: 0, Point: 0, Title: `Nhóm ${gr.Title}` })
          }
        }

        for (let [i, gr] of newRs.entries()) {
          if (gr.ID !== '-1' && gr.ID !== '-2') {
            let index = data.findIndex(x => String(x.ID) === String(gr.ID))
            if (index === -1) {
              newRs = newRs.filter(x => String(x.ID) !== String(gr.ID))
            }
          }
          if (gr.ID === '-1') {
            newRs[i].Title = 'Khách không có nhóm phân loại'
          }
        }

        ConfigsPointDefault.forEach(item => {
          const exists = rs.some(x => String(x.ID) === String(item.ID))
          if (!exists) {
            newRs.push(item)
          }
        })

        let isUpdate =
          rs
            .filter(x => x.ID !== '-1' && x.ID !== '-2' && x.Title)
            .sort((a, b) => a.ID - b.ID)
            .map(x => x.ID + ' ' + x.Title.toUpperCase())
            .toString() !==
          data
            .filter(x => x.Title)
            .sort((a, b) => a.ID - b.ID)
            .map(x => x.ID + ' ' + x.Title.toUpperCase())
            .toString()

        if (isUpdate) {
          UpdateConfig(newRs)
        }
        if (!GlobalConfig?.Admin?.quy_doi_diem_thuong) {
          newRs = newRs.filter(x => x.ID !== '-2')
        }

        setValue(
          'ConfigsPoint',
          newRs
            .map(x => {
              let obj = { ...x }
              if (x.ID === '-2') {
                obj['Position'] = -2
              }
              if (x.ID === '-1') {
                obj['Position'] = -1
              }
              return obj
            })
            .sort((a, b) => (a.Position || 0) - (b.Position || 0))
        )
      } else {
        let newConfigsPoint = ConfigsPointDefault.concat(
          data
            ? data.map(x => ({
                ...x,
                Value: 0,
                Point: 0,
                Title: `Nhóm ${x.Title}`
              }))
            : []
        )
        if (!GlobalConfig?.Admin?.quy_doi_diem_thuong) {
          newConfigsPoint = newConfigsPoint.filter(x => x.ID !== '-2')
        }
        setValue('ConfigsPoint', newConfigsPoint)
      }
    }
  }, [ConfigsPoint.data, data]) // eslint-disable-line react-hooks/exhaustive-deps

  const saveMutation = useMutation({
    mutationFn: body => ConfigAPI.saveName(body)
  })

  const onSubmit = values => {
    let newConfigsPoint = values.ConfigsPoint.map(x => {
      let newObj = {
        ...x,
        Title: x.Title ? x.Title.replace(/^Nhóm\s*/i, '') : x.Title,
        Desc: x.Desc === 'undefined' ? '' : x.Desc
      }
      return newObj
    })

    saveMutation.mutate(
      {
        name: 'tichdiemconfig',
        body: JSON.stringify(newConfigsPoint)
      },
      {
        onSuccess: () => {
          toast.success('Cập nhật thành công.')
        }
      }
    )
  }

  const UpdateConfig = dataPost => {
    let newPost = dataPost.map(x => ({
      ...x,
      Title: x.Title.replace(/^Nhóm\s*/i, '')
    }))
    saveMutation.mutate({
      name: 'tichdiemconfig',
      body: JSON.stringify(newPost)
    })
  }

  const columns = useMemo(
    () => [
      {
        key: 'Title',
        title: 'Nhóm khách hàng',
        dataKey: 'Title',
        width: 400,
        sortable: false
      },
      {
        key: 'Value',
        title: 'Giá trị',
        dataKey: 'Value',
        width: 350,
        sortable: false,
        cellRenderer: ({ rowData }) => (
          <div className="w-full">
            <Controller
              name={`ConfigsPoint[${rowData.__formIndex}].Value`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <InputNumber
                  thousandSeparator={true}
                  value={field.value}
                  placeholder="Nhập số tiền"
                  onValueChange={val => field.onChange(val.floatValue || '')}
                />
              )}
            />
          </div>
        )
      },
      {
        key: 'Point',
        title: 'Điểm',
        dataKey: 'Point',
        width: 350,
        sortable: false,
        cellRenderer: ({ rowData }) => (
          <div className="w-full">
            <Controller
              name={`ConfigsPoint[${rowData.__formIndex}].Point`}
              control={control}
              render={({ field: { ref, ...field }, fieldState }) => (
                <InputNumber
                  thousandSeparator={false}
                  value={field.value}
                  placeholder="Nhập số điểm"
                  onValueChange={val => field.onChange(val.floatValue || '')}
                />
              )}
            />
          </div>
        )
      }
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const tableData = useMemo(
    () =>
      fields
        ? fields
            .map((field, index) => ({
              ...field,
              __formIndex: index
            }))
            .filter(field => field.ID !== '-2')
        : [],
    [fields]
  )

  const frozenData = useMemo(() => {
    if (
      !fields ||
      fields.length === 0 ||
      !GlobalConfig?.Admin?.quy_doi_diem_thuong
    ) {
      return []
    }

    return fields
      .map((field, index) => ({
        ...field,
        __formIndex: index
      }))
      .filter(field => field.ID === '-2')
  }, [fields, GlobalConfig?.Admin?.quy_doi_diem_thuong])

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      autoComplete="off"
      className="flex flex-col h-full p-4 mx-auto lg:px-8 lg:pt-8 lg:pb-5 max-w-7xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="text-xl font-bold sm:text-3xl dark:text-white">
          Cài đặt tích điểm
        </div>
        <div className="max-w-full overflow-x-auto">
          <div className="flex -space-x-px overflow-x-auto whitespace-nowrap bg-white shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] rounded-lg h-12">
            <Link
              to="/clients/settings-point"
              aria-current="page"
              className="flex items-center shrink-0 px-3 border font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all border-primary bg-primary text-white border-r-primary"
            >
              Cài đặt tích điểm
            </Link>
            <Link
              to="/settings/star-exchange"
              className="flex items-center shrink-0 px-3 text-gray-700 border border-[#d3d3d3] font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all"
            >
              Cài đặt đổi sao
            </Link>
            <Link
              to="/settings/point-voucher"
              className="flex items-center shrink-0 px-3 text-gray-700 border border-[#d3d3d3] font-number text-[14px] font-medium hover:bg-primary hover:text-white first:rounded-l-lg last:rounded-r-lg hover:border-primary hover:border-r-primary transition-all"
            >
              Cài đặt đổi thưởng
            </Link>
          </div>
        </div>
      </div>
      <ReactBaseTable
        wrapClassName="grow"
        rowKey="id"
        columns={columns || []}
        data={tableData}
        rowHeight={80}
        rowClassName={({ rowIndex }) => {
          return rowIndex === -1 && '!bg-dangerlight'
        }}
        emptyRenderer={() =>
          !isLoading &&
          ConfigsPoint.isLoading && (
            <div className="flex items-center justify-center h-full">
              Không có dữ liệu.
            </div>
          )
        }
        loading={isLoading || ConfigsPoint.isLoading}
        frozenData={frozenData}
      />
      <div className="flex justify-end mt-5">
        <Button
          disabled={saveMutation.isLoading}
          loading={saveMutation.isLoading}
          type="submit"
          className="relative flex items-center h-12 px-4 mr-2 font-medium text-white transition rounded shadow-lg bg-success hover:bg-successhv focus:outline-none focus:shadow-none disabled:opacity-70"
        >
          Lưu cài đặt
        </Button>
      </div>
    </form>
  )
}

export default SettingsPoint
