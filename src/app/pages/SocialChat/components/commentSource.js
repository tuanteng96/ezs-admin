export function commentSource(item) {
  const isTikTok = item.channel_type === 'tiktok'
  const postId = String(item.post_id ?? '').trim()
  const postTitle = String(item.post_title ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  const postUrl = String(item.post_url ?? '').trim()
  const facebookIds =
    item.channel_type === 'messenger' && postId.match(/^(\d+)_(\d+)$/)

  let url = ''
  if (/^https?:\/\//i.test(postUrl)) {
    url = postUrl
  } else if (facebookIds) {
    url = `https://www.facebook.com/${facebookIds[1]}/posts/${facebookIds[2]}`
  }

  return {
    label: isTikTok ? 'Video' : 'Bài viết',
    title: postTitle || (postId ? `ID ${postId}` : 'Chưa có thông tin'),
    url
  }
}
