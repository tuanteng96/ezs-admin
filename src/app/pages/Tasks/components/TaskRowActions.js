import React, { useState } from 'react'
import Tooltip from 'rc-tooltip'
import {
  ClipboardDocumentListIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline'
import PickerTaskPlan from './PickerTaskPlan'
import PickerTaskWork from './PickerTaskWork'
import PickerTaskDetails from './PickerTaskDetails'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Swal from 'sweetalert2'
import { toast } from 'react-toastify'
import ToDoAPI from 'src/_ezs/api/todo.api'

export default function TaskRowActions({ data, isAssigned = false }) {
  const [visible, setVisible] = useState(false)
  const queryClient = useQueryClient()
  const deleteMutation = useMutation({
    mutationFn: isAssigned ? ToDoAPI.delete : ToDoAPI.schedulerDelete
  })

  let details = []
  try {
    const parsed =
      typeof data.DetailJSON === 'string'
        ? JSON.parse(data.DetailJSON || '[]')
        : data.DetailJSON
    if (Array.isArray(parsed)) details = parsed
  } catch {}
  const completed = details.filter(item => item?.Status === 'completed').length

  const onDelete = async () => {
    if (deleteMutation.isLoading) return
    setVisible(false)
    const id = Number(data.ID)
    if (!Number.isInteger(id) || id <= 0) {
      toast.error('Không tìm thấy công việc cần xóa.')
      return
    }
    const result = await Swal.fire({
      customClass: { confirmButton: '!bg-danger' },
      title: isAssigned ? 'Bạn muốn xóa công việc?' : 'Bạn muốn xóa kế hoạch?',
      text: `Bạn có chắc chắn muốn xóa "${data.Title}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Thực hiện xóa',
      cancelButtonText: 'Hủy',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      allowOutsideClick: () => !Swal.isLoading(),
      allowEscapeKey: () => !Swal.isLoading(),
      preConfirm: async () => {
        try {
          const response = await deleteMutation.mutateAsync({ delete: [id] })
          if (response?.data?.error) throw new Error('Delete failed')
          return true
        } catch {
          Swal.showValidationMessage(
            isAssigned
              ? 'Không thể xóa công việc. Vui lòng thử lại.'
              : 'Không thể xóa kế hoạch. Vui lòng thử lại.'
          )
          return false
        }
      }
    })
    if (result.isConfirmed) {
      await queryClient.invalidateQueries({ queryKey: ['ToDoList'] })
      toast.success(
        isAssigned ? 'Xóa công việc thành công.' : 'Xóa kế hoạch thành công.'
      )
    }
  }

  const Picker = isAssigned ? PickerTaskWork : PickerTaskPlan

  return (
    <PickerTaskDetails initialValues={data}>
      {({ open: openDetails }) => (
        <Picker initialValues={data}>
          {({ open }) => (
            <Tooltip
              showArrow={false}
              overlayClassName=""
              placement="topRight"
              trigger={['click']}
              visible={visible}
              onVisibleChange={setVisible}
              align={{ offset: [0, 0] }}
              overlay={
                <div
                  role="menu"
                  aria-label="Lựa chọn công việc"
                  onKeyDown={event => {
                    if (event.key === 'Escape') setVisible(false)
                  }}
                  className="min-w-[200px] py-2 bg-white border border-[#e5e5e5] rounded-lg shadow-lg font-number dark:bg-dark-aside dark:border-dark-separator"
                >
                  <button
                    type="button"
                    role="menuitem"
                    disabled={deleteMutation.isLoading}
                    onClick={() => {
                      setVisible(false)
                      open()
                    }}
                    className="group flex items-center w-full gap-2 px-4 py-2.5 text-sm font-medium text-left transition whitespace-nowrap hover:bg-light hover:text-primary dark:hover:bg-dark-light"
                  >
                    <PencilIcon
                      className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                      aria-hidden="true"
                    />
                    {isAssigned ? 'Chỉnh sửa công việc' : 'Chỉnh sửa kế hoạch'}
                  </button>
                  {isAssigned && (
                    <button
                      type="button"
                      role="menuitem"
                      disabled={deleteMutation.isLoading}
                      onClick={() => {
                        setVisible(false)
                        openDetails()
                      }}
                      className="group flex items-center w-full gap-2 px-4 py-2.5 text-sm font-medium text-left transition whitespace-nowrap hover:bg-light hover:text-primary dark:hover:bg-dark-light"
                    >
                      <ClipboardDocumentListIcon
                        className="w-4 h-4 text-gray-400 transition-colors group-hover:text-primary"
                        aria-hidden="true"
                      />
                      Tiến độ công việc ({completed}/{details.length})
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={onDelete}
                    disabled={deleteMutation.isLoading}
                    className="flex items-center w-full gap-2 px-4 py-2.5 text-sm font-medium text-left text-danger transition hover:bg-dangerlight dark:hover:bg-dark-light disabled:opacity-50"
                  >
                    <TrashIcon className="w-4 h-4" aria-hidden="true" />
                    Xóa
                  </button>
                </div>
              }
            >
              <button
                type="button"
                aria-label={`Chỉnh sửa ${data.Title}`}
                aria-haspopup="menu"
                aria-expanded={visible}
                disabled={deleteMutation.isLoading}
                onKeyDown={event => {
                  if (event.key === 'Escape') setVisible(false)
                }}
                className="flex items-center justify-center transition rounded-lg cursor-pointer border-[#d3d3d3] border px-3.5 h-10 text-[14px] font-medium hover:bg-[#f5f5f5] shadow-[0_1px_2px_0_rgb(0,0,0,0.05)] dark:border-dark-separator dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                Chỉnh sửa
                <svg
                  className="w-5 ml-1"
                  fill="currentColor"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 32 32"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M15.293 12.293a1 1 0 0 1 1.414 0l6.25 6.25a1 1 0 0 1-1.414 1.414L16 14.414l-5.543 5.543a1 1 0 0 1-1.414-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </Tooltip>
          )}
        </Picker>
      )}
    </PickerTaskDetails>
  )
}
