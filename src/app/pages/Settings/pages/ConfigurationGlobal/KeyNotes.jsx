import React, { useMemo, useState } from 'react'
import { mutedClass, previewClass, previewTitleClass } from './styleClasses'
import { Input, InputTextarea } from 'src/_ezs/partials/forms'
import { normalizeKeyNote } from './jsonTree'

export function getKeyPaths(value, path = [], label = '') {
  if (value === null || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([key, child]) => {
    const nextPath = [...path, key]
    const nextLabel = Array.isArray(value)
      ? `${label}[${key}]`
      : /^[A-Za-z_$][\w$]*$/.test(key)
      ? `${label ? `${label}.` : ''}${key}`
      : `${label}[${JSON.stringify(key)}]`
    return [
      { id: JSON.stringify(nextPath), label: nextLabel },
      ...getKeyPaths(child, nextPath, nextLabel)
    ]
  })
}

export default function KeyNotes({ configuration, notes, onChange }) {
  const [search, setSearch] = useState('')
  const keys = useMemo(() => getKeyPaths(configuration), [configuration])
  const filtered = keys.filter(key =>
    key.label.toLocaleLowerCase().includes(search.toLocaleLowerCase())
  )
  return (
    <aside id="configuration-key-notes" className={previewClass}>
      <h2 className={previewTitleClass}>Tên hiển thị</h2>
      <p className={mutedClass}>
        Nhập mô tả cho từng key. Chú thích được giữ riêng với JSON cấu hình
        trong phiên chỉnh sửa này.
      </p>
      <div className="my-4">
        <Input
          aria-label="Tìm key"
          placeholder="Tìm theo tên hoặc đường dẫn key"
          value={search}
          onChange={event => setSearch(event.target.value)}
        />
      </div>
      <div className="max-h-[65vh] overflow-auto rounded-[9px] border border-[color:var(--config-border)]">
        <table className="w-full table-fixed border-separate border-spacing-0 text-[13px] [&_th]:border-b [&_th]:border-[color:var(--config-border)] [&_th]:p-3 [&_th]:text-left [&_th]:align-top [&_td]:border-b [&_td]:border-[color:var(--config-border)] [&_td]:p-3 [&_td]:text-left [&_td]:align-top">
          <thead className="[&_th]:sticky [&_th]:top-0 [&_th]:z-[1] [&_th]:bg-[var(--config-subtle)] [&_th]:font-semibold">
            <tr>
              <th scope="col" className="w-2/5">
                Key Name
              </th>
              <th scope="col">Chú thích</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(key => (
              <tr key={key.id}>
                <th
                  scope="row"
                  className="w-2/5 [font-family:monospace] font-normal text-[color:var(--config-text)] [overflow-wrap:anywhere]"
                >
                  {key.label}
                </th>
                <td>
                  <InputTextarea
                    aria-label={`Chú thích ${key.label}`}
                    rows={2}
                    placeholder="Nhập tên hiển thị"
                    value={normalizeKeyNote(notes[key.id]).text}
                    onChange={event => onChange(key.id, event.target.value)}
                  />
                </td>
              </tr>
            ))}
            {!filtered.length && (
              <tr>
                <td colSpan={2} className={mutedClass}>
                  Không có key phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </aside>
  )
}
