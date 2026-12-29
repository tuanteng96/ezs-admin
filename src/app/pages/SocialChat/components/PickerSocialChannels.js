import { useAuth } from 'src/_ezs/core/Auth'
import React, { useEffect, useRef, useState } from 'react'
import { m } from 'framer-motion'
import { FloatingPortal } from '@floating-ui/react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
import SocialChatAPI from 'src/_ezs/api/socialchat.api'
import { Checkbox } from 'src/_ezs/partials/forms/checkbox/Checkbox'
import ChannelBadge from './ChannelBadge'

const errorText = (err, fallback) => err?.response?.data?.message || fallback

const STATUS = {
  active: { text: 'Đang hoạt động', className: 'text-success' },
  expired: { text: 'Hết hạn, cần kết nối lại', className: 'text-danger' }
}

function PickerSocialChannels({ children }) {
  const { auth } = useAuth()
  const queryClient = useQueryClient()
  const [visible, setVisible] = useState(false)
  const [step, setStep] = useState('list') // list | pages
  const [session, setSession] = useState('')
  const [selected, setSelected] = useState([])
  const [connecting, setConnecting] = useState('')
  const [withComments, setWithComments] = useState(false)
  const [pageErrors, setPageErrors] = useState({})
  const popupRef = useRef(null)

  const onHide = () => {
    if (connecting || connect.isLoading) return
    setWithComments(false)
    setPageErrors({})
    setVisible(false)
    setStep('list')
    setSession('')
    setSelected([])
  }

  useEffect(() => {
    if (!visible) return
    const onKey = e => e.key === 'Escape' && onHide()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const channels = useQuery({
    queryKey: ['SocialChatChannels', auth?.User?.ID],
    queryFn: async () => (await SocialChatAPI.channels()).data.lst,
    enabled: visible
  })

  const pages = useQuery({
    queryKey: ['SocialChatFbPages', session],
    queryFn: async () => (await SocialChatAPI.oauthPages(session)).data.lst,
    enabled: visible && step === 'pages' && !!session,
    retry: false
  })

  // Kết quả đăng nhập trả về từ cửa sổ popup (do server chat phát)
  useEffect(() => {
    if (!visible) return
    const onMessage = e => {
      // Chỉ nhận từ cửa sổ popup mình mở (origin có thể là tunnel/domain khác với server chat khi chạy thử)
      if (
        !popupRef.current ||
        e.source !== popupRef.current ||
        e.data?.type !== 'social-chat-oauth'
      )
        return
      setConnecting('')
      if (e.data.ok && e.data.connected) {
        toast.success(`Đã kết nối ${e.data.connected.name}.`)
        queryClient.invalidateQueries({ queryKey: ['SocialChatChannels'] })
        queryClient.invalidateQueries({
          queryKey: ['SocialChatConversations']
        })
      } else if (e.data.ok && e.data.session) {
        setPageErrors({})
        setSession(e.data.session)
        setSelected([])
        setStep('pages')
      } else {
        toast.error(e.data.message || 'Kết nối không thành công.')
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [visible, queryClient])

  // Người dùng đóng popup mà không hoàn tất
  useEffect(() => {
    if (!connecting) return
    const t = setInterval(() => {
      if (popupRef.current?.closed) {
        setConnecting('')
        // Popup đóng: tải lại danh sách kênh phòng khi trình duyệt không chuyển được kết quả về
        queryClient.invalidateQueries({ queryKey: ['SocialChatChannels'] })
        queryClient.invalidateQueries({
          queryKey: ['SocialChatConversations']
        })
      }
    }, 800)
    return () => clearInterval(t)
  }, [connecting, queryClient])

  const connectProvider = async provider => {
    setConnecting(provider)
    // Mở popup ngay trong lúc bấm để trình duyệt không chặn
    const popup = window.open('', 'social-chat-oauth', 'width=620,height=720')
    popupRef.current = popup
    if (!popup) {
      setConnecting('')
      toast.error('Trình duyệt đã chặn cửa sổ đăng nhập. Hãy cho phép popup.')
      return
    }
    try {
      const { data } = await SocialChatAPI.oauthStart(
        provider,
        provider === 'facebook' && withComments
      )
      popup.location.href = data.url
    } catch (err) {
      popup.close()
      setConnecting('')
      toast.error(errorText(err, 'Không bắt đầu được đăng nhập.'))
    }
  }

  const syncPageComments = async connected => {
    const { data, isError } = await channels.refetch()
    let synced = 0
    for (const page of connected) {
      const channel = data?.find(
        item =>
          String(item.external_id) === String(page.id) &&
          item.type === 'messenger' &&
          item.status === 'active'
      )
      if (isError || !channel) continue
      try {
        await SocialChatAPI.syncComments({ channel_id: channel.id })
        synced++
      } catch {
        // Tiếp tục với các Page khác và báo lỗi một lần ở cuối.
      }
    }
    if (synced) {
      queryClient.invalidateQueries({ queryKey: ['SocialChatComments'] })
      queryClient.invalidateQueries({ queryKey: ['SocialChatComment'] })
    }
    if (synced < connected.length) {
      toast.warn(
        'Đã kết nối Page nhưng chưa tải đủ bình luận. Vào Bình luận, chọn Page và bấm Đồng bộ để thử lại.'
      )
    }
  }

  const connect = useMutation({
    mutationFn: () =>
      SocialChatAPI.oauthConnect({ session, pageIds: selected }),
    onSuccess: ({ data }) => {
      const ok = data.results.filter(r => r.ok)
      const failed = data.results.filter(r => !r.ok)
      if (ok.length) toast.success(`Đã kết nối ${ok.length} Page.`)
      setPageErrors(
        Object.fromEntries(
          failed.map(page => [page.id, page.message || 'Kết nối thất bại.'])
        )
      )
      setSelected(failed.map(page => page.id))
      if (failed.length && ok.length) pages.refetch()
      if (withComments && ok.length) void syncPageComments(ok)
      else queryClient.invalidateQueries({ queryKey: ['SocialChatChannels'] })
      queryClient.invalidateQueries({ queryKey: ['SocialChatConversations'] })
      if (!failed.length) {
        setWithComments(false)
        setStep('list')
        setSession('')
        setSelected([])
      }
    },
    onError: err => {
      toast.error(errorText(err, 'Không kết nối được Page.'))
      if (err?.response?.status === 410) setStep('list')
    }
  })

  const disconnect = async channel => {
    const result = await Swal.fire({
      customClass: { confirmButton: '!bg-danger' },
      title: 'Ngắt kết nối kênh?',
      text: `Bạn sẽ không nhận được tin nhắn hay bình luận mới từ "${channel.name}". Lịch sử trò chuyện vẫn được giữ lại.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Ngắt kết nối',
      cancelButtonText: 'Hủy',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      allowOutsideClick: () => !Swal.isLoading(),
      allowEscapeKey: () => !Swal.isLoading(),
      preConfirm: async () => {
        try {
          await SocialChatAPI.disconnectChannel(channel.id)
          return true
        } catch {
          Swal.showValidationMessage(
            'Không thể ngắt kết nối. Vui lòng thử lại.'
          )
          return false
        }
      }
    })
    if (result.isConfirmed) {
      refreshInbox()
      toast.success('Đã ngắt kết nối kênh.')
    }
  }

  const refreshInbox = () => {
    for (const key of [
      'SocialChatChannels',
      'SocialChatConversations',
      'SocialChatConversation',
      'SocialChatMessages',
      'SocialChatUnreadCount'
    ]) {
      queryClient.invalidateQueries({ queryKey: [key] })
    }
  }

  const toggle = id =>
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )

  return (
    <>
      {children({ open: () => setVisible(true) })}
      {visible && (
        <FloatingPortal root={document.body}>
          <div
            className="fixed inset-0 flex items-center justify-center z-[1004]"
            role="dialog"
            aria-modal="true"
            aria-label="Kết nối kênh chat"
          >
            <m.div
              className="absolute inset-0 bg-black/[.2] dark:bg-black/[.4]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onHide}
            />
            <m.div
              className="absolute flex flex-col justify-center h-full py-8 px-4 sm:px-0 w-[500px] max-w-full max-h-full"
              initial={{ opacity: 0, top: '60%' }}
              animate={{ opacity: 1, top: 'auto' }}
              exit={{ opacity: 0, top: '60%' }}
            >
              <div className="flex flex-col max-h-[calc(100dvh-4rem)] overflow-hidden bg-white rounded shadow-lg dark:bg-dark-aside font-number">
                <div className="relative flex justify-between px-5 py-4 border-b shrink-0 border-separator dark:border-dark-separator">
                  <div className="pr-9 text-2xl font-bold">
                    {step === 'pages'
                      ? 'Chọn Page để kết nối'
                      : 'Kết nối kênh chat'}
                  </div>
                  <button
                    type="button"
                    className="absolute flex items-center justify-center w-12 h-12 right-2 top-2/4 -translate-y-2/4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    onClick={onHide}
                    aria-label="Đóng"
                  >
                    <XMarkIcon className="w-8" />
                  </button>
                </div>

                <div className="relative min-h-0 p-5 overflow-y-auto grow">
                  {step === 'list' && (
                    <div className="min-h-[88px]">
                      {channels.isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div
                            className="w-8 h-8 border-4 rounded-full border-primary border-t-transparent animate-spin"
                            role="status"
                            aria-label="Đang tải"
                          />
                        </div>
                      )}
                      {channels.isError && (
                        <p className="text-danger">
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
                      {!channels.isLoading &&
                        !channels.isError &&
                        channels.data?.length === 0 && (
                          <p className="text-gray-500 dark:text-dark-muted">
                            Chưa có kênh nào được kết nối.
                          </p>
                        )}
                      <ul className="space-y-2">
                        {(channels.data || []).map(c => {
                          const st = STATUS[c.status] || {
                            text: c.status,
                            className: 'text-gray-500'
                          }
                          return (
                            <li
                              key={c.id}
                              className="flex items-center gap-3 p-3 border border-[#d3d3d3] rounded dark:border-dark-separator"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="font-medium truncate">
                                  {c.name}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                  <ChannelBadge type={c.type} />
                                  <span
                                    className={`text-[13px] ${st.className}`}
                                  >
                                    {st.text}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => disconnect(c)}
                                className="px-3 text-sm transition border rounded h-9 border-[#d3d3d3] hover:text-danger hover:border-danger dark:border-dark-separator focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                              >
                                Ngắt kết nối
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                      <Checkbox
                        htmlFor="fb-comment-access"
                        className="mt-3 py-2 [&>input:focus-visible+span]:ring-2 [&>input:focus-visible+span]:ring-primary"
                        labelText="Quản lý bình luận Facebook"
                        checked={withComments}
                        disabled={!!connecting}
                        onChange={event =>
                          setWithComments(event.target.checked)
                        }
                      />
                      <p className="text-[13px] text-gray-600 dark:text-dark-muted">
                        {withComments
                          ? 'Kết nối Facebook rồi chọn cả những Page đã kết nối để cấp thêm quyền bình luận.'
                          : 'Đăng nhập bằng tài khoản quản trị Page để nhận tin nhắn Facebook.'}
                      </p>
                    </div>
                  )}

                  {step === 'pages' && (
                    <div className="min-h-[88px]">
                      {pages.isLoading && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div
                            className="w-8 h-8 border-4 rounded-full border-primary border-t-transparent animate-spin"
                            role="status"
                            aria-label="Đang tải"
                          />
                        </div>
                      )}
                      {pages.isError && (
                        <p className="text-danger">
                          {errorText(
                            pages.error,
                            'Không tải được danh sách Page.'
                          )}
                        </p>
                      )}
                      {pages.data?.length === 0 && (
                        <p className="text-gray-500 dark:text-dark-muted">
                          Tài khoản này không quản lý Page nào, hoặc chưa cấp
                          quyền cho Page.
                        </p>
                      )}
                      <ul className="space-y-2">
                        {(pages.data || []).map(p => (
                          <li
                            key={p.id}
                            className="relative flex items-center gap-3 p-3 border border-[#d3d3d3] rounded dark:border-dark-separator"
                          >
                            {p.picture ? (
                              <img
                                src={p.picture}
                                alt=""
                                className="w-10 h-10 rounded-full shrink-0"
                              />
                            ) : (
                              <span className="w-10 h-10 rounded-full bg-primary shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium truncate">
                                {p.name}
                              </div>
                              {p.connected && (
                                <div className="text-[13px] text-gray-500">
                                  {withComments
                                    ? 'Đã kết nối · Có thể cấp thêm quyền'
                                    : 'Đã kết nối'}
                                </div>
                              )}
                              {pageErrors[p.id] && (
                                <p
                                  role="alert"
                                  className="text-sm break-words text-danger"
                                >
                                  {pageErrors[p.id]}
                                </p>
                              )}
                            </div>
                            <label
                              htmlFor={`fb-page-${p.id}`}
                              className={`absolute inset-0 ${
                                (p.connected && !withComments) ||
                                connect.isLoading
                                  ? 'cursor-not-allowed'
                                  : 'cursor-pointer'
                              }`}
                            />
                            <Checkbox
                              htmlFor={`fb-page-${p.id}`}
                              className="relative !w-auto [&>input:focus-visible+span]:ring-2 [&>input:focus-visible+span]:ring-primary"
                              checked={selected.includes(p.id)}
                              onChange={() => toggle(p.id)}
                              disabled={
                                (p.connected && !withComments) ||
                                connect.isLoading
                              }
                              aria-label={`Chọn ${p.name}`}
                            />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="flex justify-end px-5 py-4 border-t shrink-0 border-separator dark:border-dark-separator">
                  {step === 'list' ? (
                    <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
                      {[
                        [
                          'facebook',
                          'Facebook',
                          'bg-primary hover:bg-primaryhv'
                        ],
                        ['zalo', 'Zalo OA', 'bg-[#0068ff] hover:bg-[#0057d9]'],
                        ['tiktok', 'TikTok', 'bg-black hover:bg-gray-800']
                      ].map(([provider, name, color]) => (
                        <button
                          key={provider}
                          type="button"
                          onClick={() => connectProvider(provider)}
                          disabled={!!connecting}
                          className={`px-2 py-2 text-sm font-semibold text-white rounded min-h-[44px] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${color}`}
                        >
                          {connecting === provider
                            ? 'Đang chờ đăng nhập…'
                            : `Kết nối ${name}`}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={onHide}
                        disabled={!!connecting}
                        className="h-11 px-4 font-bold border rounded border-[#d3d3d3] dark:border-dark-separator sm:hidden"
                      >
                        Đóng
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setStep('list')
                          setSession('')
                          setSelected([])
                        }}
                        disabled={connect.isLoading}
                        className="h-11 px-4 font-bold border rounded shadow-lg border-[#d3d3d3] dark:border-dark-separator disabled:opacity-60"
                      >
                        Quay lại
                      </button>
                      <button
                        type="button"
                        onClick={() => connect.mutate()}
                        disabled={!selected.length || connect.isLoading}
                        className="h-11 px-4 ml-2 font-semibold text-white rounded shadow-lg bg-primary hover:bg-primaryhv disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {connect.isLoading
                          ? 'Đang kết nối…'
                          : `Kết nối${
                              selected.length ? ` (${selected.length})` : ''
                            }`}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </m.div>
          </div>
        </FloatingPortal>
      )}
    </>
  )
}

export default PickerSocialChannels
