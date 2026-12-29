import { useAuth } from 'src/_ezs/core/Auth'
import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import SocialChatAPI, { SOCIAL_CHAT_BASE } from 'src/_ezs/api/socialchat.api'

// Phát một tiếng "ting" ngắn bằng Web Audio, không cần file âm thanh riêng.
function playTing(ctxRef) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    if (!ctxRef.current) ctxRef.current = new Ctx()
    const ctx = ctxRef.current
    if (ctx.state === 'suspended') ctx.resume()
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, t0)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + 0.35)
  } catch {
    // Trình duyệt chặn âm thanh (chưa có tương tác người dùng)… bỏ qua, không phải lỗi nghiêm trọng.
  }
}

// Kết nối realtime chat mạng xã hội (SSE) dùng chung cho toàn app: cập nhật cache
// react-query, và khi có tin khách nhắn tới thì phát tiếng báo + đổi tiêu đề tab
// nếu người dùng đang không xem tab này. Mount một lần ở layout chính (Aside),
// không mount lại trong từng trang để tránh mở nhiều kết nối SSE trùng nhau.
function useSocialChatNotify() {
  const queryClient = useQueryClient()
  const { auth } = useAuth()
  const audioCtxRef = useRef(null)
  const unseenRef = useRef(0)
  const originalTitleRef = useRef(
    typeof document !== 'undefined' ? document.title : ''
  )

  useEffect(() => {
    const resetTitle = () => {
      if (document.visibilityState !== 'visible') return
      unseenRef.current = 0
      document.title = originalTitleRef.current
    }
    document.addEventListener('visibilitychange', resetTitle)
    window.addEventListener('focus', resetTitle)
    return () => {
      document.removeEventListener('visibilitychange', resetTitle)
      window.removeEventListener('focus', resetTitle)
    }
  }, [])

  useEffect(() => {
    let es
    let timer
    let closed = false
    const connect = async () => {
      try {
        const { data } = await SocialChatAPI.eventsTicket()
        if (closed) return
        es = new EventSource(
          `${SOCIAL_CHAT_BASE}/social-chat/events?ticket=${data.ticket}`
        )
        es.onmessage = e => {
          let ev
          try {
            ev = JSON.parse(e.data)
          } catch {
            return
          }
          queryClient.invalidateQueries({
            queryKey: ['SocialChatUnreadCount']
          })
          if (ev.event === 'comment') {
            queryClient.invalidateQueries({ queryKey: ['SocialChatComments'] })
            queryClient.invalidateQueries({
              queryKey: ev.commentId
                ? ['SocialChatComment', String(ev.commentId)]
                : ['SocialChatComment']
            })
            return
          }
          queryClient.invalidateQueries({
            queryKey: ['SocialChatConversations']
          })
          if (ev.conversationId) {
            const cid = String(ev.conversationId)
            queryClient.invalidateQueries({
              queryKey: ['SocialChatConversation', cid]
            })
            queryClient.invalidateQueries({
              queryKey: ['SocialChatMessages', cid]
            })
          }
          // Chỉ báo khi khách nhắn tới (direction 'in'); tin do admin tự gửi/echo thì bỏ qua.
          if (ev.event === 'message' && ev.direction === 'in') {
            playTing(audioCtxRef)
            if (document.visibilityState !== 'visible') {
              unseenRef.current += 1
              document.title = `(${unseenRef.current}) Tin nhắn mới - ${originalTitleRef.current}`
            }
          }
        }
        es.onerror = () => {
          es.close() // vé đã dùng nên không tự nối lại được
          if (!closed) timer = setTimeout(connect, 5000)
        }
      } catch {
        if (!closed) timer = setTimeout(connect, 10000)
      }
    }
    connect()
    return () => {
      closed = true
      clearTimeout(timer)
      es?.close()
    }
  }, [queryClient, auth?.User?.ID])
}

export default useSocialChatNotify
