import React, { useState } from 'react'
import { Dialog } from '@headlessui/react'
import { AnimatePresence, m } from 'framer-motion'
import { BoltIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { toast } from 'react-toastify'
import { Button } from 'src/_ezs/partials/button'
import { Checkbox, Input, InputTextarea } from 'src/_ezs/partials/forms'
import SocialChatAPI from 'src/_ezs/api/socialchat.api'

const splitKeywords = value => [
  ...new Set(
    value
      .split(',')
      .map(x => x.trim())
      .filter(Boolean)
  )
]
const schema = yup.object({
  enabled: yup.boolean(),
  keywords: yup
    .string()
    .ensure()
    .test(
      'words',
      'Nhập tối đa 20 từ khóa, mỗi từ không quá 80 ký tự.',
      value => {
        const parts = splitKeywords(value)
        return parts.length <= 20 && parts.every(word => word.length <= 80)
      }
    )
    .when('enabled', {
      is: true,
      then: s =>
        s.test(
          'required',
          'Nhập ít nhất một từ khóa.',
          value => splitKeywords(value).length > 0
        )
    }),
  public_reply: yup
    .string()
    .ensure()
    .trim()
    .max(1200, 'Nội dung tối đa 1.200 ký tự.')
    .test(
      'message',
      'Nhập nội dung trả lời trước khi bật tự động.',
      function (value) {
        return !this.parent.enabled || !!value || !!this.parent.private_reply
      }
    ),
  private_reply: yup
    .string()
    .ensure()
    .trim()
    .max(500, 'Tin nhắn tối đa 500 ký tự.')
})

function RuleForm({ channel, rule, close, saving, save, error }) {
  const tiktok = channel.type === 'tiktok'
  const { control, handleSubmit, watch } = useForm({
    defaultValues: {
      enabled: !!rule?.enabled,
      keywords: (rule?.keywords || []).join(', '),
      public_reply: rule?.public_reply || '',
      private_reply: tiktok ? rule?.private_reply || '' : ''
    },
    resolver: yupResolver(schema)
  })
  const enabled = watch('enabled')
  const fields = [
    ['keywords', 'Từ khóa', 'Ví dụ: giá, tư vấn, đặt lịch'],
    [
      'public_reply',
      'Trả lời công khai',
      'Nhập phản hồi hiển thị dưới bình luận'
    ],
    ...(tiktok
      ? [
          [
            'private_reply',
            'Tin nhắn riêng',
            'Bỏ trống nếu chỉ trả lời công khai'
          ]
        ]
      : [])
  ]
  return (
    <form
      className="flex flex-col min-h-0 overflow-hidden"
      onSubmit={handleSubmit(data =>
        save({ ...data, keywords: splitKeywords(data.keywords) })
      )}
    >
      <div className="min-h-0 p-5 overflow-y-auto">
        <fieldset disabled={saving} className="min-w-0 space-y-3.5">
          <Controller
            control={control}
            name="enabled"
            render={({ field }) => (
              <Checkbox
                htmlFor="comment-rule-enabled"
                className="items-center focus-within:ring-2 focus-within:ring-primary"
                labelClassName="pl-2 font-number"
                labelText="Tự động trả lời bình luận mới"
                checked={field.value}
                onChange={e => field.onChange(e.target.checked)}
              />
            )}
          />
          {fields.map(([name, label, placeholder]) => {
            const Field = name === 'keywords' ? Input : InputTextarea
            const id = 'comment-rule-' + name
            return (
              <div key={name}>
                <label htmlFor={id} className="block mb-1 font-number">
                  {label}
                </label>
                <Controller
                  control={control}
                  name={name}
                  render={({ field: { ref, ...field }, fieldState }) => (
                    <>
                      <Field
                        {...field}
                        id={id}
                        placeholder={placeholder}
                        aria-invalid={fieldState.invalid}
                        aria-describedby={
                          fieldState.invalid ? id + '-error' : undefined
                        }
                        rows={name === 'keywords' ? undefined : 3}
                        className={`font-number ${
                          fieldState.invalid
                            ? '!border-danger focus:!border-danger'
                            : ''
                        }`}
                      />
                      {fieldState.error && (
                        <div
                          className="mt-1 text-sm text-danger"
                          id={id + '-error'}
                          role="alert"
                        >
                          {fieldState.error.message}
                        </div>
                      )}
                    </>
                  )}
                />
                {name === 'keywords' && (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    Ngăn cách bằng dấu phẩy. Chỉ cần bình luận chứa một từ khóa.
                  </p>
                )}
                {name === 'private_reply' && (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    Chỉ gửi khi TikTok cho phép nhắn riêng. Nếu nhập cả hai nội
                    dung, hệ thống có thể gửi cả hai.
                  </p>
                )}
              </div>
            )
          })}
        </fieldset>
        {error && (
          <div className="mt-3 text-danger" role="alert">
            {error.response?.data?.message ||
              'Chưa lưu được cài đặt. Vui lòng thử lại.'}
          </div>
        )}
      </div>
      <div className="flex justify-end p-5 border-t shrink-0 border-separator dark:border-dark-separator">
        <Button
          type="button"
          disabled={saving}
          className="h-11 px-4 font-bold border border-gray-300 rounded shadow-lg"
          onClick={close}
        >
          Hủy
        </Button>
        <Button
          type="submit"
          loading={saving}
          disabled={saving}
          className="h-11 px-4 ml-2 font-semibold text-white rounded shadow-lg bg-primary hover:bg-primaryhv"
        >
          {enabled ? 'Lưu và bật' : 'Lưu'}
        </Button>
      </div>
    </form>
  )
}

export default function PickerCommentRules({ channel }) {
  const [visible, setVisible] = useState(false)
  const client = useQueryClient()
  const queryKey = ['SocialChatCommentRules', channel?.id]
  const rules = useQuery({
    queryKey,
    queryFn: async () =>
      (await SocialChatAPI.commentRules(channel.id)).data.item,
    enabled: visible && !!channel?.id,
    retry: false,
    refetchOnWindowFocus: false
  })
  const mutation = useMutation({
    mutationFn: values => SocialChatAPI.saveCommentRules(channel.id, values),
    onSuccess: ({ data }) => {
      client.setQueryData(queryKey, data.item)
      toast.success('Đã lưu cài đặt trả lời tự động.')
      setVisible(false)
    }
  })
  const close = () => {
    if (!mutation.isLoading) setVisible(false)
  }
  if (!channel?.id) return null
  return (
    <>
      <button
        type="button"
        onClick={() => {
          mutation.reset()
          setVisible(true)
        }}
        className="flex items-center justify-center h-10 gap-1 px-2 text-sm font-semibold border border-gray-300 rounded-lg font-number dark:border-dark-separator hover:text-primary focus-visible:outline-primary"
        aria-label="Cài đặt trả lời tự động"
      >
        <BoltIcon className="w-4 h-4" aria-hidden="true" />
        Tự động
      </button>
      <AnimatePresence>
        {visible && (
          <Dialog
            static
            open
            onClose={close}
            as={m.div}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative z-[1100] font-number"
          >
            <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
            <div className="fixed inset-0 flex items-center justify-center px-3 py-8">
              <Dialog.Panel className="flex flex-col w-[500px] max-w-full max-h-[calc(100dvh-4rem)] overflow-hidden bg-white rounded shadow-lg dark:bg-dark-aside dark:text-white">
                <div className="flex items-center justify-between gap-2 p-5 border-b shrink-0 border-separator dark:border-dark-separator">
                  <div className="min-w-0">
                    <Dialog.Title className="text-xl font-bold">
                      Trả lời tự động
                    </Dialog.Title>
                    <p className="mt-1 text-sm text-gray-600 truncate dark:text-gray-300">
                      {channel.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={mutation.isLoading}
                    onClick={close}
                    aria-label="Đóng"
                    className="flex items-center justify-center w-10 h-10 rounded shrink-0 hover:text-primary focus-visible:outline-primary"
                  >
                    <XMarkIcon className="w-6 h-6" aria-hidden="true" />
                  </button>
                </div>
                {rules.isLoading || rules.isFetching ? (
                  <div className="relative h-48">
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      role="status"
                    >
                      <span className="w-7 h-7 border-2 rounded-full border-primary border-t-transparent animate-spin" />
                      <span className="sr-only">Đang tải cài đặt</span>
                    </div>
                  </div>
                ) : rules.isError ? (
                  <div className="p-5" role="alert">
                    Chưa tải được cài đặt.{' '}
                    <button
                      type="button"
                      className="text-primary"
                      onClick={() => rules.refetch()}
                    >
                      Thử lại
                    </button>
                  </div>
                ) : (
                  <RuleForm
                    channel={channel}
                    rule={rules.data}
                    close={close}
                    saving={mutation.isLoading}
                    save={mutation.mutate}
                    error={mutation.error}
                  />
                )}
              </Dialog.Panel>
            </div>
          </Dialog>
        )}
      </AnimatePresence>
    </>
  )
}
