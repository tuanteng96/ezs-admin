import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import {
  ChatBubbleLeftRightIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline'
import ConversationList from './components/ConversationList'
import ChatWindow from './components/ChatWindow'
import PickerSocialChannels from './components/PickerSocialChannels'
import CommentList from './components/CommentList'
import CommentThread from './components/CommentThread'
import SocialChatAPI from 'src/_ezs/api/socialchat.api'

// Kết nối realtime (SSE) dùng chung toàn app được mở một lần ở Aside
// (useSocialChatNotify), không mở lại ở đây để tránh trùng kết nối.
function SocialChatPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const comments = searchParams.get('tab') === 'comments'
  const id = searchParams.get(comments ? 'comment' : 'c')
  const activeId = /^\d{1,15}$/.test(id) ? id : null
  const select = id =>
    setSearchParams(
      comments ? { tab: 'comments', comment: String(id) } : { c: String(id) }
    )
  const back = () => setSearchParams(comments ? { tab: 'comments' } : {})
  const { data } = useQuery({
    queryKey: ['SocialChatUnreadCount'],
    queryFn: () => SocialChatAPI.unreadCount(),
    select: res => res.data
  })
  const unread = data?.commentCount || 0
  const tabs = [
    {
      label: 'Tin nhắn',
      search: '',
      active: !comments,
      count: (data?.count || 0) - unread
    },
    {
      label: 'Bình luận',
      search: '?tab=comments',
      active: comments,
      count: unread
    }
  ]
  const List = comments ? CommentList : ConversationList
  const Detail = comments ? CommentThread : ChatWindow

  return (
    <section className="flex flex-col w-full h-full min-h-0 bg-white dark:bg-dark-aside">
      <div className="flex w-full h-full min-h-0">
        <aside
          className={`${
            activeId ? 'hidden md:flex' : 'flex'
          } flex-col w-full md:w-[360px] md:shrink-0 border-r border-[#eee] dark:border-dark-separator min-h-0`}
          aria-label={comments ? 'Danh sách bình luận' : 'Danh sách hội thoại'}
        >
          <div className="flex items-center justify-between px-4 pt-4 pb-1 shrink-0">
            <h1 className="text-xl font-extrabold dark:text-white">
              Chat mạng xã hội
            </h1>
            <PickerSocialChannels>
              {({ open }) => (
                <button
                  type="button"
                  onClick={open}
                  aria-label="Kết nối kênh chat"
                  title="Kết nối kênh chat"
                  className="flex items-center justify-center w-10 h-10 transition bg-white border border-[#d3d3d3] rounded-lg shadow-sm dark:bg-dark-aside dark:border-dark-separator hover:bg-gray-100 dark:hover:bg-dark-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <Cog6ToothIcon className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </PickerSocialChannels>
          </div>
          <nav
            aria-label="Hộp thư"
            className="flex px-3 gap-4 border-b border-[#eee] dark:border-dark-separator font-number shrink-0"
          >
            {tabs.map(tab => (
              <Link
                key={tab.label}
                to={{ search: tab.search }}
                aria-current={tab.active ? 'page' : undefined}
                className={clsx(
                  'flex items-center gap-2 h-11 px-1 font-semibold border-b-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary',
                  tab.active
                    ? 'text-blue-700 border-primary dark:text-blue-300'
                    : 'text-gray-600 dark:text-dark-muted border-transparent hover:text-primary'
                )}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className="px-1.5 text-xs leading-5 tabular-nums text-white bg-red-600 rounded-full">
                    {tab.count}
                    <span className="sr-only"> chưa đọc</span>
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <div className="flex-1 min-h-0">
            <List activeId={activeId} onSelect={select} onBack={back} />
          </div>
        </aside>
        <div
          className={`${
            activeId ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 min-h-0 flex-col`}
        >
          {activeId ? (
            <Detail key={activeId} id={activeId} onBack={back} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-400 font-number">
              <ChatBubbleLeftRightIcon
                className="w-14 h-14"
                aria-hidden="true"
              />
              <p>
                {comments
                  ? 'Chọn một bình luận để xem và trả lời'
                  : 'Chọn một hội thoại để xem tin nhắn'}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default SocialChatPage
