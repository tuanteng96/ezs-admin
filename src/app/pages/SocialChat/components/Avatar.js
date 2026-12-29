import React, { useState } from 'react'

function Avatar({ src, name, size = 44 }) {
  const [failed, setFailed] = useState(false)
  const style = { width: size, height: size }
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        style={style}
        className="object-cover rounded-full shrink-0"
        onError={() => setFailed(true)}
      />
    )
  }
  return (
    <span
      style={style}
      aria-hidden="true"
      className="flex items-center justify-center font-bold text-white uppercase rounded-full bg-primary shrink-0 font-number"
    >
      {(name || '?').trim().charAt(0) || '?'}
    </span>
  )
}

export default Avatar
