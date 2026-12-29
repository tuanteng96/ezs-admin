import { useAuth } from 'src/_ezs/core/Auth'
import React, { useEffect, useRef, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import moment from 'moment'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import SocialChatAPI from 'src/_ezs/api/socialchat.api'
import { formatArray } from 'src/_ezs/utils/formatArray'
import ChannelBadge, { CHANNELS } from './ChannelBadge'
import Avatar from './Avatar'

const formatTime = d => {
  if (!d) return ''
  const m = moment(d)
  return m.isSame(moment(), 'day') ? m.format('HH:mm') : m.format('DD/MM')
}

function ConversationList({ activeId, onSelect }) {
  const { auth } = useAuth()
  const [channelType, setChannelType] = useState('')
  const [unread, setUnread] = useState(false)
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 400)
    return () => clearTimeout(t)
  }, [q])

  const params = {
    Ps: 20,
    ...(channelType ? { channel_type: channelType } : {}),
    ...(unread ? { unread: 1 } : {}),
    ...(search ? { q: search } : {})
  }

  const {
    data,
    isLoading,
    isError,
    isFetching,
    hasNextPage,
    fetchNextPage,
    refetch
  } = useInfiniteQuery({
    queryKey: ['SocialChatConversations', params, auth?.User?.ID],
    queryFn: async ({ pageParam = 1 }) => {
      const { data } = await SocialChatAPI.conversations({
        ...params,
        Pi: pageParam
      })
      return data
    },
    getNextPageParam: formatArray.getNextPageParam
  })

  const rows = data?.pages.flatMap(p => p.lst) || []

  const listRef = useRef(null)
  const chipsRef = useRef(null)

  // Con lăn chuột dọc cuộn ngang hàng nhãn lọc (chuột thường không có cuộn ngang)
  useEffect(() => {
    const el = chipsRef.current
    if (!el) return
    const onWheel = e => {
      if (
        el.scrollWidth <= el.clientWidth ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
      )
        return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])
  const onScroll = e => {
    const el = e.currentTarget
    if (
      el.scrollHeight - el.scrollTop - el.clientHeight < 80 &&
      hasNextPage &&
      !isFetching
    ) {
      fetchNextPage({ cancelRefetch: false })
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-3 space-y-2 border-b shrink-0 border-[#eee] dark:border-dark-separator">
        <div className="relative">
          <MagnifyingGlassIcon
            className="absolute w-5 h-5 text-gray-400 -translate-y-1/2 pointer-events-none left-3 top-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Tìm hội thoại"
            aria-label="Tìm hội thoại"
            className="w-full h-10 pl-10 pr-3 text-sm bg-white border border-[#d3d3d3] rounded font-number dark:bg-dark-aside dark:border-dark-separator dark:text-white focus:border-primary focus:outline-none"
          />
        </div>
        <div
          ref={chipsRef}
          className="flex gap-1.5 overflow-x-auto pb-0.5 overscroll-x-contain"
        >
          {[
            ['', 'Tất cả'],
            ...Object.entries(CHANNELS).map(([k, v]) => [k, v.label])
          ].map(([k, label]) => (
            <button
              key={k || 'all'}
              type="button"
              onClick={() => setChannelType(k)}
              aria-pressed={channelType === k}
              className={clsx(
                'px-2.5 h-8 text-[13px] rounded-full border whitespace-nowrap shrink-0 font-number transition',
                channelType === k
                  ? 'bg-primary border-primary text-white'
                  : 'border-[#d3d3d3] text-gray-700 hover:bg-gray-100 dark:text-dark-muted dark:border-dark-separator dark:hover:bg-dark-light'
              )}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setUnread(v => !v)}
            aria-pressed={unread}
            className={clsx(
              'px-2.5 h-8 text-[13px] rounded-full border whitespace-nowrap shrink-0 font-number transition',
              unread
                ? 'bg-primary border-primary text-white'
                : 'border-[#d3d3d3] text-gray-700 hover:bg-gray-100 dark:text-dark-muted dark:border-dark-separator dark:hover:bg-dark-light'
            )}
          >
            Chưa đọc
          </button>
        </div>
      </div>

      <div
        ref={listRef}
        onScroll={onScroll}
        className="relative flex-1 min-h-0 overflow-y-auto"
      >
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="w-8 h-8 border-4 rounded-full border-primary border-t-transparent animate-spin"
              role="status"
              aria-label="Đang tải"
            />
          </div>
        )}
        {isError && (
          <div className="p-6 text-sm text-center font-number">
            <p className="mb-3 text-danger">
              Không tải được danh sách hội thoại.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 text-sm text-white rounded h-9 bg-primary hover:bg-primaryhv"
            >
              Thử lại
            </button>
          </div>
        )}
        {!isLoading && !isError && rows.length === 0 && (
          <p className="p-6 text-sm text-center text-gray-500 font-number dark:text-dark-muted">
            Chưa có hội thoại nào.
          </p>
        )}
        <ul>
          {rows.map(c => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onSelect(c.id)}
                aria-current={String(activeId) === String(c.id)}
                className={clsx(
                  'flex w-full gap-3 px-3 py-3 text-left transition border-b border-[#f1f1f1] dark:border-dark-separator focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                  String(activeId) === String(c.id)
                    ? 'bg-light dark:bg-dark-light'
                    : 'hover:bg-gray-50 dark:hover:bg-dark-light'
                )}
              >
                <Avatar src={c.avatar_url} name={c.display_name} />
                <span className="flex-1 min-w-0">
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className={clsx(
                        'truncate font-number dark:text-white',
                        c.unread_count > 0 ? 'font-bold' : 'font-medium'
                      )}
                    >
                      {c.display_name || `Khách ${c.external_user_id}`}
                    </span>
                    <span className="text-xs text-gray-500 shrink-0 font-number dark:text-dark-muted">
                      {formatTime(c.last_message_at)}
                    </span>
                  </span>
                  <span className="flex items-center justify-between gap-2 mt-1">
                    <span
                      className={clsx(
                        'text-[13px] truncate font-number',
                        c.unread_count > 0
                          ? 'text-gray-900 dark:text-white'
                          : 'text-gray-500 dark:text-dark-muted'
                      )}
                    >
                      {c.last_message_preview || '—'}
                    </span>
                    {c.unread_count > 0 && (
                      <span
                        className="min-w-[20px] h-5 px-1.5 text-xs leading-5 text-center text-white rounded-full bg-danger shrink-0 font-number"
                        aria-label={`${c.unread_count} tin chưa đọc`}
                      >
                        {c.unread_count}
                      </span>
                    )}
                  </span>
                  <ChannelBadge type={c.channel_type} className="mt-1.5" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default ConversationList
