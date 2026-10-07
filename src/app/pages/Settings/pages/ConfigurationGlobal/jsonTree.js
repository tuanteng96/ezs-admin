export const valueTypes = ['string', 'number', 'boolean', 'object', 'array']

export const valueTypeLabels = {
  string: 'Văn bản',
  number: 'Số',
  boolean: 'Bật / Tắt',
  object: 'Nhóm',
  array: 'Danh sách',
  null: 'Không có giá trị'
}

export const getValueType = value =>
  value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value

export const createValue = type => {
  switch (type) {
    case 'number':
      return 0
    case 'boolean':
      return false
    case 'object':
      return {}
    case 'array':
      return []
    case 'null':
      return null
    default:
      return ''
  }
}

// Path segments remain separate so keys containing dots or slashes work too.
export const updateAtPath = (value, path, update) => {
  if (!path.length) return update(value)
  const [key, ...rest] = path
  if (!Object.prototype.hasOwnProperty.call(value, key)) {
    throw new Error('Đường dẫn không tồn tại.')
  }
  const copy = Array.isArray(value) ? [...value] : { ...value }
  Object.defineProperty(copy, key, {
    value: updateAtPath(value[key], rest, update),
    enumerable: true,
    configurable: true,
    writable: true
  })
  return copy
}

export const addObjectKey = (value, key, type) => {
  if (!key.trim()) throw new Error('Vui lòng nhập tên key.')
  return Object.fromEntries([
    ...Object.entries(value),
    [key, createValue(type)]
  ])
}

export const normalizeKeyNote = note =>
  typeof note === 'string'
    ? { text: note, description: '' }
    : { text: note?.text || '', description: note?.description || '' }

export const serializeKeyNotes = notes =>
  Object.entries(notes)
    .map(([path, note]) => {
      const { text, description } = normalizeKeyNote(note)
      return {
        path: JSON.parse(path),
        text,
        ...(description.trim() ? { description } : {})
      }
    })
    .filter(note => note.text.trim() || note.description)

export const hydrateKeyNotes = (keyNotes = []) =>
  Object.fromEntries(
    keyNotes.map(({ path, text, description }) => [
      JSON.stringify(path.map(String)),
      normalizeKeyNote({ text, description })
    ])
  )

export const renameKeyAtPath = (configuration, path, newName) => {
  if (!path.length) throw new Error('Không thể đổi tên cấu hình gốc.')
  const oldName = path[path.length - 1]
  return updateAtPath(configuration, path.slice(0, -1), parent => {
    if (Array.isArray(parent)) throw new Error('Không thể đổi chỉ số phần tử.')
    if (!Object.prototype.hasOwnProperty.call(parent, oldName)) {
      throw new Error('Key không còn tồn tại.')
    }
    if (oldName === newName) return parent
    if (Object.prototype.hasOwnProperty.call(parent, newName)) {
      throw new Error(
        'Tên này đã được dùng ở cùng cấp. Vui lòng chọn tên khác.'
      )
    }
    return Object.fromEntries(
      Object.entries(parent).map(([key, value]) => [
        key === oldName ? newName : key,
        value
      ])
    )
  })
}

export const renameKeyNotes = (notes, path, newName) =>
  Object.fromEntries(
    Object.entries(notes).map(([id, text]) => {
      const notePath = JSON.parse(id)
      if (
        notePath.length >= path.length &&
        path.every((key, index) => notePath[index] === key)
      ) {
        notePath[path.length - 1] = newName
      }
      return [JSON.stringify(notePath), text]
    })
  )

export const deleteKeyAtPath = (configuration, path) => {
  if (!path.length) throw new Error('Không thể xóa cấu hình gốc.')
  const name = path[path.length - 1]
  return updateAtPath(configuration, path.slice(0, -1), parent => {
    if (Array.isArray(parent)) throw new Error('Không thể xóa chỉ số phần tử.')
    return Object.fromEntries(
      Object.entries(parent).filter(([key]) => key !== name)
    )
  })
}

export const deleteKeyNotes = (notes, path) =>
  Object.fromEntries(
    Object.entries(notes).filter(([id]) => {
      const notePath = JSON.parse(id)
      return !(
        notePath.length >= path.length &&
        path.every((key, index) => notePath[index] === key)
      )
    })
  )
