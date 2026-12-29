import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query'
import clsx from 'clsx'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import moment from 'moment'
import { toast } from 'react-toastify'
import {
  ArrowLeftIcon,
  ExclamationCircleIcon,
  PaperAirplaneIcon
} from '@heroicons/react/24/outline'
import SocialChatAPI from 'src/_ezs/api/socialchat.api'
import { useAuth } from 'src/_ezs/core/Auth'
import ChannelBadge from './ChannelBadge'
import Avatar from './Avatar'
import FacebookName from './FacebookName'

// Messenger gửi sticker thành 2 attachment cùng URL (image + sticker): gộp lại, ưu tiên sticker
function uniqueAttachments(items) {
  const list = []
  for (const a of items || []) {
    if (!a?.url) continue
    const i = list.findIndex(x => x.url === a.url)
    if (i === -1) list.push(a)
    else if (a.type === 'sticker') list[i] = a
  }
  return list
}

function Attachments({ items, bare }) {
  if (!items?.length) return null
  return (
    <div className={bare ? 'space-y-1' : 'mb-1 space-y-1'}>
      {items.map((a, i) =>
        a.type === 'sticker' ? (
          <img
            key={i}
            src={a.url}
            alt="Nhãn dán"
            className="object-contain w-[100px] h-[100px] mix-blend-multiply dark:mix-blend-normal"
            loading="lazy"
          />
        ) : a.type === 'image' ? (
          <a key={i} href={a.url} target="_blank" rel="noreferrer">
            <img
              src={a.url}
              alt="Ảnh đính kèm"
              className="block max-w-full rounded-lg max-h-64"
              loading="lazy"
            />
          </a>
        ) : (
          <a
            key={i}
            href={a.url}
            target="_blank"
            rel="noreferrer"
            className="block underline break-all"
          >
            Tệp đính kèm ({a.type})
          </a>
        )
      )}
    </div>
  )
}

function ChatWindow({ id, onBack }) {
  const queryClient = useQueryClient()
  const { auth } = useAuth()
  const [text, setText] = useState('')
  const scrollRef = useRef(null)
  const prevHeight = useRef(0)
  const lastIdRef = useRef(null)
  const stickRef = useRef(true) // đang ở sát đáy thì tin mới tự cuộn xuống
  const seenRef = useRef(new Set()) // id tin đã hiển thị, tin chưa có trong đây mới chạy animation
  const readyRef = useRef(false)
  const typingOnRef = useRef(false) // đã báo "đang gõ" rồi thì khỏi gọi lại
  const typingTimeoutRef = useRef(null)
  const reduceMotion = useReducedMotion()

  const { data: conv, isError: convError } = useQuery({
    queryKey: ['SocialChatConversation', id, auth?.User?.ID],
    queryFn: async () => (await SocialChatAPI.conversation(id)).data.item
  })

  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch
  } = useInfiniteQuery({
    queryKey: ['SocialChatMessages', id, auth?.User?.ID],
    queryFn: async ({ pageParam }) =>
      (
        await SocialChatAPI.messages(id, {
          limit: 30,
          ...(pageParam ? { before: pageParam } : {})
        })
      ).data,
    getNextPageParam: page => page.nextCursor ?? undefined
  })

  // Cũ → mới để hiển thị
  const messages = convError
    ? []
    : (data?.pages.flatMap(p => p.lst) || []).slice().reverse()
  const newestId = messages[messages.length - 1]?.id
  const newestDirection = messages[messages.length - 1]?.direction

  // Đánh dấu đã đọc khi mở / có tin mới
  useEffect(() => {
    if (conv?.unread_count > 0) {
      SocialChatAPI.read(id).then(() => {
        queryClient.invalidateQueries({ queryKey: ['SocialChatConversations'] })
        queryClient.invalidateQueries({
          queryKey: ['SocialChatConversation', id]
        })
      })
    }
  }, [conv?.unread_count, id, queryClient])

  // Cuộn xuống đáy khi có tin mới; giữ vị trí khi tải thêm tin cũ
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (newestId !== lastIdRef.current) {
      const first = lastIdRef.current === null
      lastIdRef.current = newestId
      // Lần đầu mở: nhảy thẳng xuống đáy. Tin mới: cuộn mượt nếu đang ở đáy hoặc là tin mình gửi.
      if (first || reduceMotion) {
        el.scrollTop = el.scrollHeight
      } else if (stickRef.current || newestDirection === 'out') {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
      }
    } else if (prevHeight.current) {
      el.scrollTop += el.scrollHeight - prevHeight.current
    }
    prevHeight.current = 0
  }, [newestId, newestDirection, messages.length, reduceMotion])

  useEffect(() => {
    lastIdRef.current = null
    stickRef.current = true
    seenRef.current = new Set()
    readyRef.current = false
    setText('')
  }, [id])

  // Sau khi trang tin đầu tiên đã hiển thị, mọi tin chưa thấy mới là "tin mới" để chạy animation
  useEffect(() => {
    if (!isLoading && messages.length > 0) {
      messages.forEach(m => seenRef.current.add(m.id))
      readyRef.current = true
    }
  })

  const send = useMutation({
    mutationFn: body => SocialChatAPI.send(id, body),
    onSuccess: () => {
      setText('')
      stopTyping()
    },
    onError: err => {
      // 502: tin đã được lưu với trạng thái lỗi, hiển thị ngay trong khung chat
      if (err?.response?.status === 502) {
        setText('')
        toast.error(err.response.data?.message || 'Gửi tin thất bại')
      } else {
        toast.error(err?.response?.data?.message || 'Không gửi được tin nhắn')
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['SocialChatMessages', id] })
      queryClient.invalidateQueries({ queryKey: ['SocialChatConversations'] })
      queryClient.invalidateQueries({
        queryKey: ['SocialChatConversation', id]
      })
    }
  })

  const expired =
    conv?.reply_window_expires_at &&
    new Date(conv.reply_window_expires_at) < new Date()
  // Gói OA hiện tại của kênh Zalo chưa cho phép gửi tin qua API (lỗi -224 từ Zalo).
  // Khách vẫn nhận tin bình thường qua webhook; nhân viên trả lời trên ứng dụng Zalo OA.
  const zaloReadOnly = conv?.channel_type === 'zalo_oa'
  const canSend =
    !!conv && !!text.trim() && !send.isLoading && !expired && !zaloReadOnly

  const submit = () => {
    if (!canSend) return
    send.mutate({
      content: text.trim(),
      ...(auth?.User?.ID ? { sender_user_id: Number(auth.User.ID) } : {})
    })
  }

  // Báo cho khách thấy "Nhân viên đang gõ…"; server bỏ qua im lặng nếu kênh không hỗ trợ.
  const stopTyping = () => {
    clearTimeout(typingTimeoutRef.current)
    if (typingOnRef.current) {
      typingOnRef.current = false
      SocialChatAPI.typing(id, false).catch(() => {})
    }
  }
  const notifyTyping = () => {
    if (conv?.channel_type !== 'messenger') return
    if (!typingOnRef.current) {
      typingOnRef.current = true
      SocialChatAPI.typing(id, true).catch(() => {})
    }
    clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(stopTyping, 4000)
  }
  useEffect(() => stopTyping, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  const onScroll = e => {
    const el = e.currentTarget
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
    if (e.currentTarget.scrollTop < 60 && hasNextPage && !isFetchingNextPage) {
      prevHeight.current = e.currentTarget.scrollHeight
      fetchNextPage({ cancelRefetch: false })
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <header className="flex items-center gap-3 px-4 py-3 border-b shrink-0 border-[#eee] dark:border-dark-separator">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại danh sách"
          className="p-1 -ml-1 text-gray-600 rounded md:hidden hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ArrowLeftIcon className="w-6 h-6" />
        </button>
        <Avatar src={conv?.avatar_url} name={conv?.display_name} size={40} />
        <div className="min-w-0">
          <div className="font-medium truncate font-number dark:text-white">
            <FacebookName
              type={conv?.channel_type}
              userId={conv?.external_user_id}
            >
              {conv
                ? conv.display_name || `Khách ${conv.external_user_id}`
                : '…'}
            </FacebookName>
          </div>
          {conv && (
            <div className="flex items-center gap-2 mt-0.5">
              <ChannelBadge type={conv.channel_type} />
              <span className="text-xs text-gray-500 truncate font-number dark:text-dark-muted">
                {conv.channel_name}
              </span>
            </div>
          )}
        </div>
      </header>

      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="relative flex-1 min-h-0 px-4 py-4 overflow-y-auto bg-[#f8f8fb] dark:bg-dark-light"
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
        {(isError || convError) && (
          <div className="p-6 text-sm text-center font-number">
            <p className="mb-3 text-danger">Không tải được tin nhắn.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 text-sm text-white rounded h-9 bg-primary hover:bg-primaryhv"
            >
              Thử lại
            </button>
          </div>
        )}
        {isFetchingNextPage && (
          <p className="mb-2 text-xs text-center text-gray-500 font-number">
            Đang tải tin cũ hơn…
          </p>
        )}
        {!isLoading && !isError && messages.length === 0 && (
          <p className="mt-10 text-sm text-center text-gray-500 font-number">
            Chưa có tin nhắn.
          </p>
        )}
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {messages.map(m => {
              const out = m.direction === 'out'
              const attachments = uniqueAttachments(m.attachments)
              const media =
                !m.content &&
                attachments.length > 0 &&
                attachments.every(
                  a => a.type === 'sticker' || a.type === 'image'
                )
              const sticker =
                media && attachments.every(a => a.type === 'sticker')
              const isNew =
                readyRef.current && !seenRef.current.has(m.id) && !reduceMotion
              return (
                <motion.div
                  key={m.id}
                  layout="position"
                  initial={
                    isNew
                      ? sticker
                        ? { opacity: 0, y: 16, scale: 0.4 }
                        : { opacity: 0, y: 12, scale: 0.97 }
                      : false
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  // Sticker nảy nhẹ khi xuất hiện (ảnh Facebook gửi qua webhook là ảnh tĩnh)
                  transition={
                    sticker
                      ? { type: 'spring', stiffness: 320, damping: 11 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                  style={{ originX: out ? 1 : 0, originY: 1 }}
                  className={clsx(
                    'flex',
                    out ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div className="max-w-[80%] md:max-w-[70%]">
                    <div
                      className={clsx(
                        'text-[15px] break-words whitespace-pre-wrap font-number',
                        // Sticker/ảnh trơn không có khung nền, giống Messenger
                        media
                          ? clsx('flex', out ? 'justify-end' : 'justify-start')
                          : clsx(
                              'px-3 py-2 rounded-lg',
                              out
                                ? m.status === 'failed'
                                  ? 'bg-red-50 text-gray-900 border border-danger'
                                  : 'bg-primary text-white'
                                : 'bg-white text-gray-900 shadow-sm dark:bg-dark-aside dark:text-white'
                            )
                      )}
                    >
                      <Attachments items={attachments} bare={media} />
                      {m.content}
                    </div>
                    <div
                      className={clsx(
                        'mt-0.5 text-[11px] text-gray-500 font-number dark:text-dark-muted',
                        out ? 'text-right' : 'text-left'
                      )}
                    >
                      {moment(m.created_at).format('HH:mm DD/MM')}
                      {out && m.status === 'sending' && ' · Đang gửi…'}
                    </div>
                    {m.status === 'failed' && (
                      <div className="flex items-start justify-end gap-1 mt-0.5 text-xs text-danger font-number">
                        <ExclamationCircleIcon className="w-4 h-4 shrink-0" />
                        <span>{m.error || 'Gửi thất bại'}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      </div>

      <footer className="p-3 border-t shrink-0 border-[#eee] dark:border-dark-separator">
        {zaloReadOnly ? (
          <p className="text-[13px] text-gray-500 font-number dark:text-dark-muted">
            Gói OA hiện tại chưa cho phép gửi tin qua API. Vui lòng trả lời
            khách trực tiếp trên ứng dụng Zalo OA.
          </p>
        ) : (
          <>
            {expired && (
              <p className="mb-2 text-[13px] text-amber-700 font-number">
                Đã hết thời gian được phép trả lời hội thoại này trên{' '}
                {conv?.channel_type === 'tiktok'
                  ? 'TikTok (48 giờ)'
                  : 'Messenger (24 giờ)'}
                . Chờ khách nhắn lại để tiếp tục.
              </p>
            )}
            <div className="flex items-end gap-2">
              <textarea
                value={text}
                onChange={e => {
                  setText(e.target.value)
                  if (e.target.value.trim()) notifyTyping()
                  else stopTyping()
                }}
                onBlur={stopTyping}
                onKeyDown={e => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault()
                    submit()
                  }
                }}
                rows={1}
                disabled={!conv || expired || send.isLoading}
                maxLength={conv?.channel_type === 'tiktok' ? 500 : 5000}
                placeholder={
                  expired ? 'Không thể trả lời' : 'Nhập tin nhắn, Enter để gửi'
                }
                aria-label="Nội dung tin nhắn"
                className="flex-1 min-h-[44px] max-h-32 px-3 py-2.5 text-[15px] bg-white border border-[#d3d3d3] rounded resize-none font-number dark:bg-dark-aside dark:border-dark-separator dark:text-white focus:border-primary focus:outline-none disabled:bg-gray-100"
              />
              <button
                type="button"
                onClick={submit}
                disabled={!canSend}
                aria-label="Gửi tin nhắn"
                className="flex items-center justify-center w-11 h-11 text-white rounded shadow-lg bg-primary hover:bg-primaryhv disabled:opacity-50 disabled:cursor-not-allowed shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <PaperAirplaneIcon className="w-5 h-5" />
              </button>
            </div>
          </>
        )}
      </footer>
    </div>
  )
}

export default ChatWindow
