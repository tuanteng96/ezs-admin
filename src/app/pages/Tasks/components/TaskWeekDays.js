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
          className="relative block cursor-pointer"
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
          <span className="flex items-center justify-center min-h-[44px] text-sm font-medium transition-all duration-200 ease-out bg-white border border-gray-200 rounded-lg dark:bg-dark-light dark:border-dark-separator peer-checked:border-primarylight peer-checked:bg-primarylight peer-checked:text-primary dark:peer-checked:bg-dark-primarylight dark:peer-checked:border-dark-separator peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary peer-disabled:opacity-50">
            {day.value}
          </span>
          <span
            aria-hidden="true"
            className="absolute top-0 right-0 w-6 h-6 overflow-hidden origin-top-right scale-50 rounded-tr-lg opacity-0 pointer-events-none transition duration-200 ease-out peer-checked:scale-100 peer-checked:opacity-100"
          >
            <span className="absolute top-0 right-0 w-0 h-0 border-t-[24px] border-l-[24px] border-t-primary border-l-transparent" />
            <svg
              viewBox="0 0 12 12"
              className="absolute w-2.5 h-2.5 text-white top-[3px] right-[3px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2.5 6.5l2.5 2.5 4.5-5.5" />
            </svg>
          </span>
        </label>
      ))}
    </div>
  )
}
