import React, { useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Button } from 'src/_ezs/partials/button'
import { FloatingPortal } from '@floating-ui/react'
import { useQuery } from '@tanstack/react-query'
import CashAPI from 'src/_ezs/api/cash.api'

function PickerViewsCashsWallet({ children, initialValues }) {
  const [visible, setVisible] = useState(false)

  const onHide = () => {
    setVisible(false)
  }

  const { isFetching, data } = useQuery({
    queryKey: ['PickerViewDetailCashsWallet', { initialValues }],
    queryFn: async () => {
      const { data } = await CashAPI.getDetailCash(initialValues?.ID)

      let { data: Member } = await CashAPI.getMemberCashWallet(
        data?.S?.Data?.MemberID
      )
      return data ? { ...data, Member: Member?.data?.Member } : null
    },
    enabled: visible
  })

  return (
    <>
      {children({
        open: () => setVisible(true)
      })}
      <AnimatePresence>
        {visible && (
          <FloatingPortal root={document.body}>
            <div className="fixed inset-0 flex items-center justify-center z-[1003]">
              <m.div
                key="filter-backdrop"
                className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onHide}
              ></m.div>
              <m.div
                key="filter-panel"
                className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[500px] max-w-full"
                initial={{ opacity: 0, top: '60%' }}
                animate={{ opacity: 1, top: 'auto' }}
                exit={{ opacity: 0, top: '60%' }}
                onClick={onHide}
              >
                <div
                  className="flex flex-col max-h-full bg-white rounded shadow-lg dark:bg-dark-aside"
                  onClick={e => e.stopPropagation()}
                >
                  <div className="relative flex justify-between px-5 py-4 border-b border-separator dark:border-dark-separator">
                    <div className="text-2xl font-bold">
                      {initialValues?.CashType === 'Thu'
                        ? 'Chi tiết khoản thu'
                        : 'Chi tiết khoản chi'}{' '}
                      ({data?.S?.Title})
                    </div>
                    <div
                      className="absolute flex items-center justify-center w-12 h-12 cursor-pointer right-2 top-2/4 -translate-y-2/4"
                      onClick={onHide}
                    >
                      <XMarkIcon className="w-8" />
                    </div>
                  </div>
                  <div className="p-5 grow font-number">
                    {isFetching ? (
                      <div className="flex items-center gap-2">
                        <div role="status">
                          <svg
                            aria-hidden="true"
                            className="w-6 text-gray-300 animate-spin fill-primary"
                            viewBox="0 0 100 101"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                              fill="currentColor"
                            />
                            <path
                              d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                              fill="currentFill"
                            />
                          </svg>
                          <span className="sr-only">Loading...</span>
                        </div>
                        Đang tải ...
                      </div>
                    ) : (
                      <div className="border border-[#e5e8eb] rounded-lg shadow-[0_1px_2px_0_rgb(0,0,0,0.05)]">
                        <div className="grid grid-cols-3 border-b border-b-[#e5e8eb] last:border-b-0">
                          <div className="px-4 py-3 text-gray-700">
                            Khách hàng
                          </div>
                          <div className="px-3 py-2.5 font-medium col-span-2 text-right">
                            {data?.Member?.FullName}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 border-b border-b-[#e5e8eb] last:border-b-0">
                          <div className="px-4 py-3 text-gray-700">
                            Số điện thoại
                          </div>
                          <div className="px-3 py-2.5 font-medium col-span-2 text-right">
                            {data?.Member?.MobilePhone}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 border-b border-b-[#e5e8eb] last:border-b-0">
                          <div className="px-3 py-2.5 text-gray-700">
                            Địa chỉ
                          </div>
                          <div className="px-3 py-2.5 font-medium col-span-2 text-right">
                            {data?.Member?.HomeAddress}
                          </div>
                        </div>
                        {data?.S?.Data?.Desc && (
                          <div className="grid grid-cols-3 border-b border-b-[#e5e8eb] last:border-b-0">
                            <div className="px-4 py-3 text-gray-700">
                              Ghi chú
                            </div>
                            <div className="px-3 py-2.5 font-medium col-span-2 text-right">
                              {data?.S?.Data?.Desc}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end p-5 border-t border-separator dark:border-dark-separator">
                    <div className="flex justify-end">
                      <Button
                        onClick={onHide}
                        type="button"
                        className="relative flex items-center px-4 font-bold transition border border-gray-300 rounded-lg shadow-lg dark:border-gray-700 h-11 hover:border-gray-800 focus:outline-none focus:shadow-none"
                      >
                        Đóng
                      </Button>
                    </div>
                  </div>
                </div>
              </m.div>
            </div>
          </FloatingPortal>
        )}
      </AnimatePresence>
    </>
  )
}

export default PickerViewsCashsWallet
