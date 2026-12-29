import axios from 'axios'
import { getLocalStorage } from 'src/_ezs/utils/localStorage'

// Server ezs-nodejs (feature social-chat) là origin riêng với API chính.
const client = axios.create({
  baseURL: process.env.REACT_APP_SOCIAL_CHAT_URL || 'http://localhost:3000',
  timeout: 30000
})

// Gửi token đăng nhập của hệ thống chính; server chat kiểm tra lại với hệ thống chính.
client.interceptors.request.use(config => {
  const token = window?.top?.token || getLocalStorage('access_token')
  if (token) config.headers.Authorization = 'Bearer ' + token
  return config
})

export const SOCIAL_CHAT_BASE = client.defaults.baseURL

const SocialChatAPI = {
  channels: () => client.get('/social-chat/channels'),
  disconnectChannel: id =>
    client.post(`/social-chat/channels/${id}/disconnect`),
  oauthStart: (provider, comments = false) =>
    client.post(
      `/social-chat/oauth/${provider}/start${comments ? '?comments=1' : ''}`
    ),
  oauthPages: session =>
    client.get('/social-chat/oauth/facebook/pages', { params: { session } }),
  oauthConnect: body =>
    client.post('/social-chat/oauth/facebook/connect', body),
  eventsTicket: () => client.post('/social-chat/events/ticket'),
  conversations: params => client.get('/social-chat/conversations', { params }),
  unreadCount: () => client.get('/social-chat/conversations/unread-count'),
  conversation: id => client.get(`/social-chat/conversations/${id}`),
  messages: (id, params) =>
    client.get(`/social-chat/conversations/${id}/messages`, { params }),
  send: (id, body) =>
    client.post(`/social-chat/conversations/${id}/messages`, body),
  read: id => client.post(`/social-chat/conversations/${id}/read`),
  typing: (id, on) =>
    client.post(`/social-chat/conversations/${id}/typing`, { on }),
  update: (id, body) => client.patch(`/social-chat/conversations/${id}`, body),
  comments: params => client.get('/social-chat/comments', { params }),
  comment: (id, params) =>
    client.get(`/social-chat/comments/${id}`, { params }),
  readComment: id => client.post(`/social-chat/comments/${id}/read`),
  replyComment: (id, content) =>
    client.post(`/social-chat/comments/${id}/reply`, { content }),
  privateReply: (id, content) =>
    client.post(`/social-chat/comments/${id}/private-reply`, { content }),
  moderateComment: (id, body) =>
    client.patch(`/social-chat/comments/${id}`, body),
  syncComments: body =>
    client.post('/social-chat/comments/sync', body, { timeout: 90000 }),
  commentRules: channelId =>
    client.get(`/social-chat/channels/${channelId}/comment-rules`),
  saveCommentRules: (channelId, body) =>
    client.post(`/social-chat/channels/${channelId}/comment-rules`, body)
}

export default SocialChatAPI
