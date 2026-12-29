import { useAuth } from 'src/_ezs/core/Auth'
import React, { useState } from 'react'
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query'
import { ArrowPathIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import Select from 'react-select'
import clsx from 'clsx'
import moment from 'moment'
import SocialChatAPI from 'src/_ezs/api/socialchat.api'
import { Input } from 'src/_ezs/partials/forms/input/Input'
import { Button } from 'src/_ezs/partials/button'
import { formatArray } from 'src/_ezs/utils/formatArray'
import useDebounce from 'src/_ezs/hooks/useDebounce'
import Avatar from './Avatar'
import ChannelBadge from './ChannelBadge'
import { commentSource } from './commentSource'
import PickerCommentRules from './PickerCommentRules'

const smallButton =
  'inline-flex items-center justify-center gap-1.5 shrink-0 h-10 px-3 text-sm rounded border border-[#d3d3d3] dark:border-dark-separator hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary'
const platform = type => (type === 'messenger' ? 'Facebook' : 'TikTok')

function ChannelTools({ channel }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const { control, handleSubmit } = useForm({ defaultValues: { post_id: '' } })
  const [cursor, setCursor] = useState(null)
  const sync = useMutation({
    mutationFn: body => SocialChatAPI.syncComments(body),
    onSuccess: ({ data }) => {
      setCursor(data.nextCursor || null)
      queryClient.invalidateQueries({ queryKey: ['SocialChatComments'] })
      queryClient.invalidateQueries({ queryKey: ['SocialChatComment'] })
      queryClient.invalidateQueries({ queryKey: ['SocialChatUnreadCount'] })
    }
  })

  if (channel.status !== 'active') {
    return (
      <p className="text-sm text-danger">
        Kênh hết hạn. Hãy kết nối lại trong phần cài đặt.
      </p>
    )
  }
  if (
    channel.type === 'messenger' &&
    channel.scopes &&
    !channel.scopes.includes('pages_manage_engagement')
  ) {
    return (
      <p className="text-sm text-gray-600 dark:text-dark-muted">
        Trong cài đặt kênh, chọn “Quản lý bình luận Facebook” và kết nối lại
        Page này.
      </p>
    )
  }

  const submit = ({ post_id }) => {
    if (sync.isLoading) return
    sync.mutate({
      channel_id: channel.id,
      ...(post_id.trim() ? { post_id: post_id.trim() } : {}),
      ...(cursor ? { cursor } : {})
    })
  }

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap">
        <button
          className={smallButton}
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <ArrowPathIcon aria-hidden="true" className="w-4 h-4" />
          Đồng bộ
        </button>
        <PickerCommentRules channel={channel} />
      </div>
      {open && (
        <form onSubmit={handleSubmit(submit)} className="space-y-2">
          <Controller
            name="post_id"
            control={control}
            render={({ field: { ref, ...field } }) => (
              <Input
                {...field}
                disabled={sync.isLoading}
                spellCheck={false}
                className="h-10 text-sm font-number"
                aria-label="ID bài viết"
                placeholder={
                  channel.type === 'tiktok'
                    ? 'ID video (không bắt buộc)…'
                    : 'ID bài viết (không bắt buộc)…'
                }
                onChange={event => {
                  setCursor(null)
                  sync.reset()
                  field.onChange(event)
                }}
              />
            )}
          />
          <div className="flex items-center gap-2">
            <Button
              type="submit"
              loading={sync.isLoading}
              disabled={sync.isLoading}
              className="h-10 px-3 text-sm font-semibold text-white rounded bg-primary hover:bg-primaryhv disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {cursor ? 'Đồng bộ tiếp' : 'Bắt đầu đồng bộ'}
            </Button>
            {sync.isSuccess && (
              <span role="status" className="text-sm">
                Đã nhận {sync.data.data.count} bình luận
              </span>
            )}
          </div>
          {sync.isError && (
            <p role="alert" className="text-sm break-words text-danger">
              {sync.error.response?.data?.message ||
                'Không đồng bộ được. Hãy thử lại.'}
            </p>
          )}
        </form>
      )}
    </>
  )
}

function CommentList({ activeId, onSelect, onBack }) {
  const { auth } = useAuth()
  const { control, watch } = useForm({
    defaultValues: { q: '', channel_id: '' }
  })
  const channelId = watch('channel_id')
  const q = useDebounce(watch('q').trim(), 400)
  const [unread, setUnread] = useState(false)
  const channels = useQuery({
    queryKey: ['SocialChatChannels', auth?.User?.ID],
    queryFn: async () => (await SocialChatAPI.channels()).data.lst
  })
  const options = (channels.data || [])
    .filter(c => c.type === 'messenger' || c.type === 'tiktok')
    .map(c => ({
      value: String(c.id),
      label: `${platform(c.type)} · ${c.name}`,
      channel: c
    }))
  const selected = options.find(option => option.value === channelId)
  const params = {
    Ps: 20,
    ...(q ? { q } : {}),
    ...(selected ? { channel_id: selected.value } : {}),
    ...(unread ? { unread: 1 } : {})
  }
  const list = useInfiniteQuery({
    queryKey: ['SocialChatComments', params],
    queryFn: async ({ pageParam = 1 }) =>
      (await SocialChatAPI.comments({ ...params, Pi: pageParam })).data,
    getNextPageParam: formatArray.getNextPageParam
  })
  const rows = list.data?.pages.flatMap(page => page.lst) || []
  const more = () => {
    if (list.hasNextPage && !list.isFetching)
      list.fetchNextPage({ cancelRefetch: false })
  }

  return (
    <div className="flex flex-col h-full min-h-0 font-number dark:text-white">
      <div className="p-3 space-y-2 border-b border-[#eee] dark:border-dark-separator overflow-y-auto shrink-0 max-h-[70%]">
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <MagnifyingGlassIcon
              aria-hidden="true"
              className="absolute z-10 w-5 h-5 text-gray-500 -translate-y-1/2 pointer-events-none left-3 top-1/2"
            />
            <Controller
              name="q"
              control={control}
              render={({ field: { ref, ...field } }) => (
                <Input
                  {...field}
                  type="search"
                  className="h-10 !pl-10 text-sm font-number"
                  placeholder="Tìm bình luận…"
                  aria-label="Tìm bình luận"
                />
              )}
            />
          </div>
          <button
            type="button"
            className={clsx(
              smallButton,
              unread &&
                'bg-primarylight !border-primary text-blue-700 dark:bg-dark-primarylight dark:text-blue-300'
            )}
            onClick={() => setUnread(!unread)}
            aria-pressed={unread}
          >
            Chưa đọc
          </button>
        </div>
        <Controller
          name="channel_id"
          control={control}
          render={({ field }) => (
            <Select
              className="select-control text-sm font-number"
              classNamePrefix="select"
              aria-label="Kênh bình luận"
              menuPosition="fixed"
              menuPortalTarget={document.body}
              styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
              placeholder="Tất cả kênh Facebook, TikTok"
              noOptionsMessage={() => 'Chưa có kênh phù hợp'}
              isClearable
              isLoading={channels.isLoading}
              options={options}
              value={selected || null}
              onChange={val => {
                field.onChange(val?.value || '')
                if (activeId) onBack()
              }}
            />
          )}
        />
        {channels.isError && (
          <p role="alert" className="text-sm text-danger">
            Không tải được danh sách kênh.{' '}
            <button
              type="button"
              className="underline"
              onClick={() => channels.refetch()}
            >
              Thử lại
            </button>
          </p>
        )}
        {selected && (
          <ChannelTools key={selected.value} channel={selected.channel} />
        )}
      </div>
      <div
        className="relative flex-1 min-h-0 overflow-y-auto"
        key={JSON.stringify(params)}
        onScroll={e => {
          const el = e.currentTarget
          if (
            el.scrollHeight - el.scrollTop - el.clientHeight < 80 &&
            !list.isError
          )
            more()
        }}
      >
        {list.isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="w-8 h-8 border-4 rounded-full border-primary border-t-transparent motion-safe:animate-spin"
              role="status"
              aria-label="Đang tải bình luận"
            />
          </div>
        )}
        {!list.isLoading && !list.isError && !rows.length && (
          <p className="p-6 text-sm text-center text-gray-600 dark:text-dark-muted">
            {q || unread
              ? 'Không có bình luận phù hợp.'
              : !options.length && channels.isSuccess
              ? 'Mở cài đặt để kết nối Facebook hoặc TikTok.'
              : selected
              ? 'Chưa có bình luận trên kênh này.'
              : 'Chọn một kênh để đồng bộ bình luận.'}
          </p>
        )}
        <ul>
          {rows.map(row => {
            const source = commentSource(row)
            const active = String(row.id) === activeId
            const time = moment(row.last_activity_at || row.created_at)
            const name = row.placeholder
              ? 'Chưa đồng bộ bình luận gốc'
              : row.display_name || (row.own ? row.channel_name : 'Khách')
            return (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => onSelect(row.id)}
                  aria-current={active}
                  className={clsx(
                    'flex w-full gap-3 p-3 text-left border-b border-[#eee] dark:border-dark-separator focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                    active
                      ? 'bg-light dark:bg-dark-light'
                      : 'hover:bg-gray-50 dark:hover:bg-dark-light'
                  )}
                >
                  <Avatar src={row.avatar_url} name={name} />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={clsx(
                          'truncate',
                          row.unread_count > 0 ? 'font-bold' : 'font-medium'
                        )}
                      >
                        {name}
                      </span>
                      <span className="text-xs text-gray-500 tabular-nums shrink-0 dark:text-dark-muted">
                        {time.isSame(moment(), 'day')
                          ? time.format('HH:mm')
                          : time.format('DD/MM')}
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-2 my-1">
                      <span className="text-sm truncate">
                        {row.deleted
                          ? 'Bình luận đã xóa'
                          : row.last_preview ||
                            row.content ||
                            'Bình luận không có văn bản'}
                      </span>
                      {row.unread_count > 0 && (
                        <span className="px-1.5 text-xs leading-5 text-white bg-red-600 rounded-full shrink-0">
                          {row.unread_count}
                          <span className="sr-only"> chưa đọc</span>
                        </span>
                      )}
                    </span>
                    <span className="block mb-1 text-sm text-gray-600 truncate dark:text-dark-muted">
                      <span className="font-medium">{source.label}</span> ·{' '}
                      {source.title}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-gray-600 dark:text-dark-muted">
                      <ChannelBadge
                        type={row.channel_type}
                        label={platform(row.channel_type)}
                      />
                      <span className="truncate">{row.channel_name}</span>
                      {row.hidden && !row.deleted && (
                        <span className="shrink-0">Đã ẩn</span>
                      )}
                      {row.reply_count > 0 && (
                        <span className="shrink-0">
                          {row.reply_count} trả lời
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {list.isError ? (
          <p role="alert" className="p-4 text-sm text-center text-danger">
            Không tải được bình luận.{' '}
            <button
              type="button"
              className="underline"
              onClick={list.isFetchNextPageError ? more : () => list.refetch()}
            >
              Thử lại
            </button>
          </p>
        ) : (
          list.hasNextPage && (
            <button
              type="button"
              className="w-full h-11 text-sm text-blue-700 dark:text-blue-300 hover:underline"
              disabled={list.isFetching}
              onClick={more}
            >
              {list.isFetchingNextPage ? 'Đang tải…' : 'Xem thêm bình luận'}
            </button>
          )
        )}
      </div>
    </div>
  )
}
export default CommentList
