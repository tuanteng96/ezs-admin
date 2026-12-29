import React from 'react'

export const CHANNELS = {
  messenger: { label: 'Messenger', className: 'bg-[#0084ff]' },
  zalo_oa: { label: 'Zalo OA', className: 'bg-[#0068ff]' },
  tiktok: { label: 'TikTok', className: 'bg-black' }
}

function ChannelBadge({ type, label, className = '' }) {
  const c = CHANNELS[type] || { label: type, className: 'bg-gray-500' }
  return (
    <span
      className={`inline-block px-1.5 py-0.5 text-[11px] leading-none text-white rounded font-number whitespace-nowrap ${c.className} ${className}`}
    >
      {label || c.label}
    </span>
  )
}

export default ChannelBadge
