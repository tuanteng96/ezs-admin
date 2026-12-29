import React from 'react'

export default function FacebookName({ type, userId, children }) {
  if (type !== 'messenger' || !/^[1-9][0-9]*$/.test(String(userId)))
    return children

  return (
    <a
      href={`https://www.facebook.com/profile.php?id=${userId}`}
      target="_blank"
      rel="noopener noreferrer"
      title="Mở Facebook trong tab mới"
      className="hover:underline hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
    >
      {children}
    </a>
  )
}
