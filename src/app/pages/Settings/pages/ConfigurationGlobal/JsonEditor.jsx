import React, { useId, useState } from 'react'
import {
  enabledClass,
  buttonClass,
  primaryButtonClass,
  mutedClass,
  softButtonClass,
  typeClass
} from './styleClasses'
import Select from 'react-select'
import { Controller, useForm } from 'react-hook-form'
import Tooltip from 'rc-tooltip'
import { Input, InputTextarea } from 'src/_ezs/partials/forms'
import {
  ChevronDownIcon,
  CodeBracketIcon,
  ExclamationCircleIcon,
  QueueListIcon
} from '@heroicons/react/24/outline'
import {
  addObjectKey,
  createValue,
  getValueType,
  normalizeKeyNote,
  valueTypes
} from './jsonTree'

const typeOptions = valueTypes.map(value => ({
  label: value.charAt(0).toUpperCase() + value.slice(1),
  value
}))

function FormInput({
  control,
  name,
  rules,
  clearErrors,
  multiline = false,
  ...props
}) {
  const Component = multiline ? InputTextarea : Input
  return (
    <Controller
      name={name}
      control={control}
      rules={rules}
      render={({ field: { ref, ...field }, fieldState: { error } }) => (
        <Component
          {...props}
          {...field}
          onChange={event => {
            field.onChange(event)
            clearErrors?.(name)
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${props.id}-error` : undefined}
          errorMessageForce={Boolean(error)}
          errorMessage={
            error && (
              <span id={`${props.id}-error`} role="alert">
                {error.message}
              </span>
            )
          }
        />
      )}
    />
  )
}

const submitOnEnter = submit => event => {
  if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
    event.preventDefault()
    submit()
  }
}

function AddEntry({ value, path, onUpdate }) {
  const id = useId()
  const isArray = Array.isArray(value)
  const [adding, setAdding] = useState(false)
  const { control, handleSubmit, reset, clearErrors } = useForm({
    defaultValues: { key: '', text: '', description: '', type: 'string' },
    shouldFocusError: false
  })
  const close = () => {
    reset()
    setAdding(false)
  }
  const add = handleSubmit(({ key, text, description, type }) => {
    onUpdate(
      path,
      current =>
        isArray
          ? [...current, createValue(type)]
          : addObjectKey(current, key, type),
      {
        path: [...path, isArray ? String(value.length) : key],
        text,
        description
      }
    )
    close()
  })

  if (!adding) {
    return (
      <button
        type="button"
        className={softButtonClass}
        onClick={() => setAdding(true)}
      >
        {isArray ? '+ Thêm phần tử' : '+ Thêm key'}
      </button>
    )
  }

  return (
    <div className="mt-4 rounded-[10px] border border-dashed border-[color:var(--config-accent)] bg-[var(--config-tint)] p-4">
      <div className="mb-3 text-[13px] font-semibold uppercase">
        {isArray ? 'Thêm phần tử' : 'Thêm key'}
      </div>
      <div className="flex flex-wrap items-end gap-4">
        {!isArray && (
          <div className="min-w-[140px] flex-1">
            <label
              htmlFor={`${id}-key`}
              className="block mb-1 font-medium text-[14px]"
            >
              Key Name
            </label>
            <FormInput
              control={control}
              name="key"
              id={`${id}-key`}
              autoFocus
              required
              placeholder="Nhập Key Name"
              rules={{
                validate: value =>
                  Boolean(value.trim()) || 'Vui lòng nhập tên key.'
              }}
              clearErrors={clearErrors}
              onKeyDown={submitOnEnter(add)}
            />
          </div>
        )}
        <div className="min-w-[160px]">
          <label htmlFor={`${id}-type`} className="block mb-1 text-[14px]">
            Kiểu dữ liệu
          </label>
          <Controller
            name="type"
            control={control}
            render={({
              field: { value: type, onChange, onBlur, ref, name }
            }) => (
              <Select
                ref={ref}
                name={name}
                onBlur={onBlur}
                inputId={`${id}-type`}
                className="select-control"
                classNamePrefix="select"
                options={typeOptions}
                placeholder="Chọn kiểu dữ liệu"
                noOptionsMessage={() => 'Không tìm thấy kiểu dữ liệu phù hợp'}
                value={typeOptions.find(option => option.value === type)}
                onChange={option => onChange(option.value)}
                isClearable={false}
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
              />
            )}
          />
        </div>
        <div className="w-full">
          <label
            htmlFor={`${id}-note`}
            className="block mb-1 text-sm font-medium"
          >
            Tên hiển thị
          </label>
          <FormInput
            control={control}
            name="text"
            id={`${id}-note`}
            placeholder="Nhập tên hiển thị"
            onKeyDown={submitOnEnter(add)}
          />
        </div>
        <div className="w-full">
          <label
            htmlFor={`${id}-description`}
            className="block mb-1 text-sm font-medium"
          >
            Mô tả
          </label>
          <FormInput
            control={control}
            name="description"
            id={`${id}-description`}
            multiline
            rows={3}
            placeholder="Nhập mô tả"
          />
        </div>
        <div className="flex flex-wrap w-full gap-2">
          <button type="button" className={primaryButtonClass} onClick={add}>
            Thêm
          </button>
          <button type="button" className={buttonClass} onClick={close}>
            Hủy
          </button>
        </div>
      </div>
    </div>
  )
}

function NumberValue({ value, path, onUpdate, id }) {
  const [draft, setDraft] = useState(String(value))
  return (
    <Input
      id={id}
      type="text"
      inputMode="decimal"
      value={draft}
      onChange={event => {
        const text = event.target.value
        setDraft(text)
        onUpdate(path, () => Number(text) || 0)
      }}
    />
  )
}

function RenameKey({
  name,
  note,
  description,
  path,
  onRename,
  onDelete,
  onClose
}) {
  const id = useId()
  const { control, handleSubmit, setError, clearErrors } = useForm({
    defaultValues: { key: name, text: note, description },
    shouldFocusError: false
  })
  const apply = handleSubmit(({ key, text, description }) => {
    try {
      onRename(path, key, text, description)
      onClose()
    } catch (err) {
      setError('key', { type: 'manual', message: err.message })
    }
  })
  return (
    <div
      className="my-3 rounded-[10px] border border-dashed border-[color:var(--config-accent)] bg-[var(--config-tint)] p-4"
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
        }
      }}
    >
      <label htmlFor={id} className="block mb-1 text-sm font-medium">
        Key Name
      </label>
      <FormInput
        control={control}
        name="key"
        id={id}
        autoFocus
        clearErrors={clearErrors}
        onKeyDown={submitOnEnter(apply)}
      />
      <label
        htmlFor={`${id}-note`}
        className="block mt-4 mb-1 text-sm font-medium"
      >
        Tên hiển thị
      </label>
      <FormInput
        control={control}
        name="text"
        id={`${id}-note`}
        placeholder="Nhập tên hiển thị"
        onKeyDown={submitOnEnter(apply)}
      />
      <label
        htmlFor={`${id}-description`}
        className="block mt-4 mb-1 text-sm font-medium"
      >
        Mô tả
      </label>
      <FormInput
        control={control}
        name="description"
        id={`${id}-description`}
        multiline
        rows={3}
        placeholder="Nhập mô tả"
      />
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className={primaryButtonClass} onClick={apply}>
          Áp dụng
        </button>
        <button type="button" className={buttonClass} onClick={onClose}>
          Hủy đổi tên
        </button>
        {onDelete && (
          <button
            type="button"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[9px] bg-danger px-4 py-2.5 text-[13px] font-medium text-white hover:bg-dangerhv focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
            onClick={() => onDelete(path)}
          >
            Xóa key
          </button>
        )}
      </div>
    </div>
  )
}

function DescriptionTooltip({ name, description }) {
  const id = useId()
  if (!description.trim()) return null
  return (
    <Tooltip
      id={id}
      placement="top"
      trigger={['hover', 'focus']}
      overlayClassName="text-white dark:text-dark-light"
      overlay={
        <div className="max-w-[min(320px,calc(100vw-32px))] whitespace-pre-line rounded-md bg-white px-3 py-2.5 text-sm leading-6 text-gray-700 shadow-lg [overflow-wrap:anywhere] dark:bg-dark-light dark:text-graydark-800">
          {description}
        </div>
      }
    >
      <button
        type="button"
        aria-label={`Mô tả key ${name}`}
        className="inline-flex items-center justify-center w-6 h-6 rounded shrink-0 cursor-help text-warning focus-visible:outline focus-visible:outline-2 focus-visible:outline-warning"
        onClick={event => {
          event.preventDefault()
          event.stopPropagation()
        }}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            event.stopPropagation()
          }
        }}
      >
        <ExclamationCircleIcon aria-hidden="true" className="w-5 h-5" />
      </button>
    </Tooltip>
  )
}

function HighlightText({ text, query }) {
  if (!query) return text
  const lowerText = text.toLocaleLowerCase('vi')
  const parts = []
  let start = 0
  let index = lowerText.indexOf(query)
  while (index !== -1) {
    parts.push(text.slice(start, index))
    parts.push(
      <mark
        key={index}
        className="rounded-sm bg-yellow-200 px-0.5 text-gray-900"
      >
        {text.slice(index, index + query.length)}
      </mark>
    )
    start = index + query.length
    index = lowerText.indexOf(query, start)
  }
  parts.push(text.slice(start))
  return <>{parts}</>
}

export default function JsonEditor({
  value,
  path = [],
  name = 'Cấu hình',
  notes = {},
  search = '',
  editingKey = null,
  setEditingKey,
  onUpdate,
  onRename,
  onDelete,
  canRename = false
}) {
  const id = useId()
  const pathId = JSON.stringify(path)
  const renaming = editingKey === pathId
  const type = getValueType(value)
  const keyNote = normalizeKeyNote(notes[JSON.stringify(path)])
  const displayName = keyNote.text.trim() || name
  const query = search.trim().toLocaleLowerCase('vi')
  const nameMatches = Boolean(
    query && name.toLocaleLowerCase('vi').includes(query)
  )
  const matches =
    path.length > 0 &&
    Boolean(
      query &&
        (nameMatches || displayName.toLocaleLowerCase('vi').includes(query))
    )
  const highlightedName = (
    <>
      <HighlightText text={displayName} query={query} />
      {nameMatches && displayName !== name && (
        <span
          aria-hidden="true"
          className="ml-2 text-xs font-normal text-[color:var(--config-muted)]"
        >
          (<HighlightText text={name} query={query} />)
        </span>
      )}
    </>
  )
  const editableName = canRename && onRename
  const openRename = event => {
    event.preventDefault()
    event.stopPropagation()
    setEditingKey(current => (current === pathId ? null : pathId))
  }
  const renameEditor = renaming && (
    <RenameKey
      name={name}
      note={keyNote.text}
      description={keyNote.description}
      path={path}
      onRename={onRename}
      onDelete={onDelete}
      onClose={() => setEditingKey(null)}
    />
  )
  if (type === 'object' || type === 'array') {
    const entries = Object.entries(value)
    return (
      <div
        data-search-match={matches || undefined}
        className={path.length > 0 ? 'mt-3' : undefined}
      >
        <details
          open={path.length === 0}
          className={`min-w-0 overflow-hidden border border-[color:var(--config-border)] bg-[var(--config-surface)] [&[open]>summary>svg]:rotate-0 ${
            path.length === 0
              ? 'rounded-[14px] shadow-[0_4px_20px_rgba(24,28,50,0.03)]'
              : 'rounded-[10px]'
          }`}
        >
          <summary className="flex cursor-pointer list-none items-center gap-2.5 bg-[var(--config-subtle)] px-4 py-3.5 hover:bg-[var(--config-tint)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[color:var(--config-accent)] [&::-webkit-details-marker]:hidden [@media(max-width:640px)]:gap-[7px] [@media(max-width:640px)]:px-2.5 [@media(max-width:640px)]:py-3">
            <span
              className="flex shrink-0 text-[color:var(--config-accent)] [&>svg]:h-[19px] [&>svg]:w-[19px]"
              aria-hidden="true"
            >
              {type === 'array' ? <QueueListIcon /> : <CodeBracketIcon />}
            </span>
            {editableName ? (
              <button
                type="button"
                onClick={openRename}
                aria-expanded={renaming}
                title={`Đổi tên key ${name}`}
                className="min-w-0 cursor-pointer rounded text-left text-sm font-semibold [overflow-wrap:anywhere] hover:text-[color:var(--config-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--config-accent)]"
              >
                {highlightedName}
              </button>
            ) : (
              <span
                className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]"
                title={name}
                onClick={event => {
                  event.preventDefault()
                  event.stopPropagation()
                }}
              >
                {highlightedName}
              </span>
            )}
            <DescriptionTooltip name={name} description={keyNote.description} />
            <span className={`${typeClass} [@media(max-width:640px)]:hidden`}>
              {type}
            </span>
            <span className="ml-auto whitespace-nowrap text-xs text-[color:var(--config-muted)]">
              {entries.length} {type === 'array' ? 'phần tử' : 'key'}
            </span>
            <ChevronDownIcon
              className="h-4 w-4 shrink-0 -rotate-90 text-[color:var(--config-muted)]"
              aria-hidden="true"
            />
          </summary>
          <div className="px-4 pb-4 pt-2 [&>button]:mt-3.5 [@media(max-width:640px)]:px-2.5 [@media(max-width:640px)]:pb-3 [@media(max-width:640px)]:pt-1.5">
            {!entries.length && (
              <p className="pt-4 text-sm text-muted">
                Chưa có {type === 'array' ? 'phần tử' : 'key'}.
              </p>
            )}
            {entries.map(([key, child]) => (
              <JsonEditor
                key={key}
                name={type === 'array' ? `[${key}]` : key}
                value={child}
                path={[...path, key]}
                notes={notes}
                search={search}
                editingKey={editingKey}
                setEditingKey={setEditingKey}
                onUpdate={onUpdate}
                onRename={onRename}
                onDelete={onDelete}
                canRename={type === 'object'}
              />
            ))}
            <AddEntry value={value} path={path} onUpdate={onUpdate} />
          </div>
        </details>
        {renameEditor}
      </div>
    )
  }

  return (
    <div
      data-search-match={matches || undefined}
      className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-start gap-[18px] border-b border-[color:var(--config-border)] py-3.5 [@media(max-width:640px)]:grid-cols-1 [@media(max-width:640px)]:gap-2"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 pt-[9px]">
        <label
          htmlFor={id}
          title={name}
          className={`block text-[13px] font-medium [overflow-wrap:anywhere] ${
            editableName
              ? 'cursor-pointer rounded hover:text-[color:var(--config-accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--config-accent)]'
              : ''
          }`}
          {...(editableName
            ? {
                role: 'button',
                tabIndex: 0,
                'aria-expanded': renaming,
                title: `Đổi tên key ${name}`,
                onClick: openRename,
                onKeyDown: event => {
                  if (event.key === 'Enter' || event.key === ' ')
                    openRename(event)
                }
              }
            : {})}
        >
          {highlightedName}
        </label>
        <DescriptionTooltip name={name} description={keyNote.description} />
        <span className={typeClass}>{type}</span>
      </div>
      {type === 'boolean' ? (
        <div className="flex min-h-[44px] items-center gap-2.5 text-[13px]">
          <label className="relative inline-flex items-center cursor-pointer h-11 w-11 shrink-0">
            <input
              id={id}
              type="checkbox"
              className="peer absolute inset-0 z-[1] h-full w-full cursor-pointer opacity-0"
              checked={value}
              onChange={event => {
                const checked = event.target.checked
                onUpdate(path, () => checked)
              }}
            />
            <span
              className="relative block h-6 w-[42px] rounded-[20px] bg-[#94a3b8] after:absolute after:left-[3px] after:top-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgba(0,0,0,0.15)] after:content-[''] peer-checked:bg-[#187de4] peer-checked:after:left-[21px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-[color:var(--config-accent)]"
              aria-hidden="true"
            />
          </label>
          <span className={value ? enabledClass : mutedClass}>
            {value ? 'ON' : 'OFF'}
          </span>
        </div>
      ) : type === 'number' ? (
        <NumberValue id={id} value={value} path={path} onUpdate={onUpdate} />
      ) : type === 'null' ? (
        <Input id={id} value="Không có giá trị" readOnly />
      ) : value.includes('\n') || value.length > 100 ? (
        <InputTextarea
          id={id}
          rows={3}
          value={value}
          onChange={event => {
            const text = event.target.value
            onUpdate(path, () => text)
          }}
        />
      ) : (
        <Input
          id={id}
          value={value}
          onChange={event => {
            const text = event.target.value
            onUpdate(path, () => text)
          }}
        />
      )}
      {renaming && <div className="col-span-full">{renameEditor}</div>}
    </div>
  )
}
