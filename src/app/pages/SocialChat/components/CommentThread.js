import React, { useEffect, useRef, useState } from 'react'
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query'
import {
  ArrowLeftIcon,
  ArrowTopRightOnSquareIcon,
  ArrowUturnLeftIcon,
  EyeIcon,
  EyeSlashIcon,
  HandThumbUpIcon,
  XMarkIcon
} from '@heroicons/react/24/outline'
import { Controller, useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as Yup from 'yup'
import clsx from 'clsx'
import moment from 'moment'
import { toast } from 'react-toastify'
import SocialChatAPI from 'src/_ezs/api/socialchat.api'
import { InputTextarea } from 'src/_ezs/partials/forms/input/InputTextarea'
import { Button } from 'src/_ezs/partials/button'
import Avatar from './Avatar'
import FacebookName from './FacebookName'
import ChannelBadge from './ChannelBadge'
import { commentSource } from './commentSource'

const actionClass =
  'inline-flex items-center justify-center gap-1 min-h-[40px] text-sm font-medium rounded hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50'
const nameOf = item =>
  item.display_name || (item.own ? item.channel_name || 'Bạn' : 'Khách')
const schema = Yup.object({
  content: Yup.string().trim().required('Nhập nội dung trả lời.')
})

function CommentThread({ id, onBack }) {
  const client = useQueryClient()
  const [selected, setSelected] = useState(null)
  const [privateMode, setPrivateMode] = useState(false)
  const drafts = useRef(new Map())
  const input = useRef(null)
  const thread = useRef(null)
  const { control, handleSubmit, reset, getValues } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { content: '' }
  })

  const query = useInfiniteQuery({
    queryKey: ['SocialChatComment', id],
    queryFn: async ({ pageParam }) =>
      (await SocialChatAPI.comment(id, { before: pageParam, limit: 30 })).data,
    getNextPageParam: page => page.nextCursor || undefined
  })
  const root = query.data?.pages[0]?.item
  useQuery({
    queryKey: ['SocialChatSyncComments', root?.channel_id, root?.post_id],
    queryFn: async () => {
      if (document.visibilityState !== 'visible') return null
      const { data } = await SocialChatAPI.syncComments({
        channel_id: root.channel_id,
        post_id: root.post_id,
        recent: true
      })
      if (data?.count > 0) {
        await Promise.all([
          client.invalidateQueries({ queryKey: ['SocialChatComments'] }),
          client.invalidateQueries({ queryKey: ['SocialChatComment'] })
        ])
      } else {
        // SSE có thể bị ngắt sau khi webhook đã lưu phản hồi.
        await client.invalidateQueries({ queryKey: ['SocialChatComment', id] })
      }
      return null
    },
    enabled:
      root?.channel_type === 'messenger' &&
      Boolean(root.channel_id && root.post_id),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    retry: false
  })
  const replies = query.data?.pages.flatMap(page => page.lst) || []
  const target = selected ? replies.find(item => item.id === selected) : root
  const draftKey = privateMode ? 'private' : selected || id
  const readCount = root?.unread_count
  useEffect(() => {
    if (!(readCount > 0)) return
    const read = () => {
      if (document.hidden) return
      SocialChatAPI.readComment(id)
        .then(() => {
          client.invalidateQueries({ queryKey: ['SocialChatUnreadCount'] })
          client.invalidateQueries({ queryKey: ['SocialChatComments'] })
          client.invalidateQueries({ queryKey: ['SocialChatComment', id] })
        })
        .catch(() => toast.error('Không thể đánh dấu đã đọc.'))
    }
    read()
    document.addEventListener('visibilitychange', read)
    return () => document.removeEventListener('visibilitychange', read)
  }, [id, readCount, client])

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['SocialChatComments'] }),
      client.invalidateQueries({ queryKey: ['SocialChatComment', id] })
    ])
  const moderation = useMutation({
    mutationFn: ({ item, change }) =>
      SocialChatAPI.moderateComment(item.id, change),
    onSuccess: refresh,
    onError: err =>
      toast.error(
        err.response?.data?.message || 'Không cập nhật được bình luận.'
      )
  })

  const reply = useMutation({
    mutationFn: ({ commentId, content, privateReply }) =>
      privateReply
        ? SocialChatAPI.privateReply(commentId, content)
        : SocialChatAPI.replyComment(commentId, content),
    onSuccess: (_, { privateReply, key }) => {
      drafts.current.delete(key)
      setSelected(null)
      setPrivateMode(false)
      reset({ content: drafts.current.get(id) || '' })
      if (privateReply) {
        client.invalidateQueries({ queryKey: ['SocialChatConversations'] })
        toast.success('Đã gửi tin nhắn riêng.')
      } else {
        if (thread.current) thread.current.scrollTop = 0
        toast.success('Đã trả lời công khai.')
      }
      return refresh()
    }
  })

  const choose = (item, asPrivate = false) => {
    if (reply.isLoading) return
    // Tách bản nháp để nội dung tin riêng không bị đăng công khai.
    drafts.current.set(draftKey, getValues('content'))
    const nextKey = asPrivate ? 'private' : String(item.id)
    setSelected(String(item.id) === id ? null : item.id)
    setPrivateMode(asPrivate)
    reply.reset()
    reset({ content: drafts.current.get(nextKey) || '' })
    input.current?.querySelector('textarea')?.focus()
  }

  const canMessage =
    root?.channel_type === 'tiktok' && root?.can_private_reply === true
  const unavailable =
    !target ||
    target.deleted ||
    target.placeholder ||
    root?.deleted ||
    (privateMode && !canMessage)
  const submit = ({ content }) => {
    if (reply.isLoading || unavailable) return
    reply.mutate({
      commentId: target.id,
      content,
      privateReply: privateMode,
      key: draftKey
    })
  }
  const rows = root ? [root, ...replies] : []
  const source = root && commentSource(root)
  const platform = root?.channel_type === 'messenger' ? 'Facebook' : 'TikTok'
  return (
    <section
      className="flex flex-col h-full min-h-0 font-number dark:text-white"
      aria-label="Chi tiết bình luận"
    >
      <header className="flex items-center gap-2 px-3 py-3 border-b shrink-0 border-[#eee] dark:border-dark-separator">
        <button
          type="button"
          aria-label="Quay lại danh sách"
          onClick={onBack}
          className={clsx(actionClass, 'w-10 shrink-0 md:hidden')}
        >
          <ArrowLeftIcon aria-hidden="true" className="w-6 h-6" />
        </button>
        {root && (
          <>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <ChannelBadge type={root.channel_type} label={platform} />
                <span className="text-sm truncate">{root.channel_name}</span>
              </div>
              <h2 className="font-semibold break-words line-clamp-2">
                {source.label} · {source.title}
              </h2>
            </div>
            {source.url && (
              <a
                href={source.url}
                rel="noopener noreferrer"
                target="_blank"
                aria-label={
                  platform === 'TikTok' ? 'Mở video gốc' : 'Mở bài viết gốc'
                }
                className={clsx(
                  actionClass,
                  'min-w-[40px] shrink-0 text-primary'
                )}
              >
                <span className="hidden lg:inline">
                  {platform === 'TikTok' ? 'Mở video' : 'Mở bài viết'}
                </span>
                <ArrowTopRightOnSquareIcon
                  aria-hidden="true"
                  className="w-5 h-5"
                />
              </a>
            )}
          </>
        )}
      </header>
      <div
        className="relative flex-1 min-h-0 px-4 overflow-y-auto"
        ref={thread}
      >
        {query.isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              role="status"
              aria-label="Đang tải bình luận"
              className="w-8 h-8 border-4 rounded-full border-primary border-t-transparent motion-safe:animate-spin"
            />
          </div>
        )}
        {rows.map((item, index) => {
          const author = item.own ? root.channel_name : nameOf(item)
          const VisibilityIcon = item.hidden ? EyeIcon : EyeSlashIcon
          const busy = moderation.isLoading || reply.isLoading
          return (
            <article
              key={item.id}
              className={clsx(
                'flex min-w-0 gap-3 pt-4 pb-2 border-b border-[#eee] dark:border-dark-separator',
                index > 0 && 'ml-5 sm:ml-10'
              )}
            >
              <Avatar
                name={author}
                src={item.avatar_url}
                size={index ? 32 : 40}
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3
                    className={clsx(
                      'font-semibold break-words max-w-full',
                      item.own && 'text-blue-700 dark:text-blue-300'
                    )}
                  >
                    <FacebookName
                      type={root.channel_type}
                      userId={item.author_id}
                    >
                      {author}
                    </FacebookName>
                  </h3>
                  <time
                    className="text-xs text-gray-500 dark:text-dark-muted"
                    dateTime={item.created_at}
                  >
                    {moment(item.created_at).format('HH:mm DD/MM/YYYY')}
                  </time>
                  {!item.deleted && item.hidden && (
                    <span className="text-xs text-amber-700 dark:text-amber-300">
                      Đã ẩn
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[15px] whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {item.placeholder
                    ? 'Bình luận gốc chưa được đồng bộ.'
                    : item.deleted
                    ? 'Bình luận đã xóa'
                    : item.content || 'Bình luận không có văn bản'}
                </p>
                {index === 0 && item.auto_failed && (
                  <p role="status" className="mt-1 text-sm text-danger">
                    Có phản hồi tự động chưa gửi được.
                  </p>
                )}
                {!item.deleted && !item.placeholder && !root.deleted && (
                  <div className="flex flex-wrap gap-x-4 text-gray-600 dark:text-dark-muted">
                    <button
                      type="button"
                      disabled={busy}
                      aria-pressed={!!item.liked}
                      onClick={() =>
                        moderation.mutate({
                          item,
                          change: { liked: !item.liked }
                        })
                      }
                      className={clsx(
                        actionClass,
                        item.liked && 'text-blue-700 dark:text-blue-300'
                      )}
                    >
                      <HandThumbUpIcon aria-hidden="true" className="w-4 h-4" />
                      {item.liked ? 'Bỏ thích' : 'Thích'}
                    </button>
                    {!item.own && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          moderation.mutate({
                            item,
                            change: { hidden: !item.hidden }
                          })
                        }
                        className={actionClass}
                      >
                        <VisibilityIcon
                          aria-hidden="true"
                          className="w-4 h-4"
                        />
                        {item.hidden ? 'Hiện' : 'Ẩn'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => choose(item)}
                      className={actionClass}
                    >
                      <ArrowUturnLeftIcon
                        aria-hidden="true"
                        className="w-4 h-4"
                      />
                      Trả lời
                    </button>
                    {index === 0 && canMessage && (
                      <button
                        type="button"
                        disabled={busy}
                        className={actionClass}
                        onClick={() => choose(root, true)}
                      >
                        Nhắn riêng
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          )
        })}
        {query.isError ? (
          <p role="alert" className="p-4 text-sm text-center text-danger">
            Không tải được bình luận.{' '}
            <button
              type="button"
              className="underline"
              onClick={() =>
                query.isFetchNextPageError
                  ? query.fetchNextPage({ cancelRefetch: false })
                  : query.refetch()
              }
            >
              Thử lại
            </button>
          </p>
        ) : (
          query.hasNextPage && (
            <button
              type="button"
              className="w-full text-sm text-blue-700 h-11 hover:underline dark:text-blue-300"
              disabled={query.isFetching}
              onClick={() => query.fetchNextPage({ cancelRefetch: false })}
            >
              {query.isFetchingNextPage ? 'Đang tải…' : 'Xem phản hồi cũ hơn'}
            </button>
          )
        )}
      </div>
      {root && !root.deleted && (!root.placeholder || selected) && (
        <form
          ref={input}
          onSubmit={handleSubmit(submit)}
          className="p-3 border-t shrink-0 border-[#eee] dark:border-dark-separator max-h-[55%] overflow-y-auto"
        >
          <div className="flex items-center gap-2 mb-2">
            <label
              htmlFor="comment-reply"
              className="flex-1 min-w-0 text-sm truncate"
            >
              <span className="font-semibold">
                {privateMode ? 'Nhắn riêng cho' : 'Trả lời công khai cho'}
              </span>{' '}
              {target && nameOf(target)}
            </label>
            {(privateMode || selected) && (
              <button
                type="button"
                className={clsx(actionClass, 'w-10 shrink-0')}
                disabled={reply.isLoading}
                aria-label="Quay lại bình luận gốc"
                onClick={() => choose(root)}
              >
                <XMarkIcon aria-hidden="true" className="w-5 h-5" />
              </button>
            )}
          </div>
          {unavailable && (
            <p role="alert" className="mb-2 text-sm text-danger">
              Không thể trả lời theo cách này nữa. Hãy chọn lại bình luận.
            </p>
          )}
          <div className="flex flex-wrap items-start gap-2">
            <div className="flex-1 min-w-[150px]">
              <Controller
                name="content"
                control={control}
                render={({ field: { ref, ...field }, fieldState }) => (
                  <InputTextarea
                    {...field}
                    id="comment-reply"
                    aria-label={
                      privateMode
                        ? 'Nội dung tin nhắn riêng'
                        : 'Nội dung trả lời công khai'
                    }
                    placeholder={
                      privateMode ? 'Nhập tin nhắn riêng…' : 'Nhập câu trả lời…'
                    }
                    disabled={unavailable || reply.isLoading}
                    maxLength={privateMode ? 500 : 1200}
                    rows={2}
                    aria-invalid={fieldState.invalid}
                    className={clsx(
                      'font-number text-[15px] resize-none',
                      fieldState.invalid &&
                        '!border-danger focus:!border-danger'
                    )}
                    errorMessageForce={fieldState.invalid}
                    errorMessage={fieldState.error?.message}
                  />
                )}
              />
            </div>
            <Button
              type="submit"
              disabled={unavailable || reply.isLoading}
              loading={reply.isLoading}
              className="px-3 ml-auto text-sm font-semibold text-white rounded h-11 bg-primary hover:bg-primaryhv disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {privateMode ? 'Gửi riêng' : 'Gửi công khai'}
            </Button>
          </div>
          {reply.isError && (
            <p role="alert" className="mt-2 text-sm break-words text-danger">
              {reply.error.response?.data?.message ||
                'Không gửi được phản hồi. Vui lòng thử lại.'}
            </p>
          )}
        </form>
      )}
    </section>
  )
}

export default CommentThread
