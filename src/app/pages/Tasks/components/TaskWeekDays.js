import React, { useId } from 'react'

const days = [
  { value: 'T2', label: 'Thứ 2' },
  { value: 'T3', label: 'Thứ 3' },
  { value: 'T4', label: 'Thứ 4' },
  { value: 'T5', label: 'Thứ 5' },
  { value: 'T6', label: 'Thứ 6' },
  { value: 'T7', label: 'Thứ 7' },
  { value: 'CN', label: 'Chủ nhật' }
]

export default function TaskWeekDays({
  value,
  onChange,
  onBlur,
  name,
  disabled
}) {
  const id = useId()
  const selected = String(value || '').split(',')
  return (
    <div
      role="group"
      aria-label="Thứ áp dụng"
      className="grid grid-cols-4 gap-2 sm:grid-cols-7"
    >
      {days.map(day => (
        <label
          key={day.value}
          htmlFor={`${id}-${day.value}`}
          className="cursor-pointer"
        >
          <input
            id={`${id}-${day.value}`}
            name={name}
            type="checkbox"
            aria-label={day.label}
            value={day.value}
            checked={selected.includes(day.value)}
            disabled={disabled}
            onBlur={onBlur}
            onChange={event => {
              const next = new Set(selected)
              if (event.target.checked) next.add(day.value)
              else next.delete(day.value)
              onChange(
                days
                  .filter(item => next.has(item.value))
                  .map(item => item.value)
                  .join(',')
              )
            }}
            className="sr-only peer"
          />
          <span className="flex items-center justify-center min-h-[44px] text-sm font-medium transition bg-white border border-gray-200 rounded-lg dark:bg-dark-light dark:border-dark-separator peer-checked:border-primarylight peer-checked:bg-primarylight peer-checked:text-primary dark:peer-checked:bg-dark-primarylight dark:peer-checked:border-dark-separator peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary peer-disabled:opacity-50">
            {day.value}
          </span>
        </label>
      ))}
    </div>
  )
}
