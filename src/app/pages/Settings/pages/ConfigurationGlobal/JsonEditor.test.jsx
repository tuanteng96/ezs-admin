import React, { useState } from 'react'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  act
} from '@testing-library/react'
import Swal from 'sweetalert2'
import JsonEditor from './JsonEditor'
import {
  addObjectKey,
  hydrateKeyNotes,
  serializeKeyNotes,
  renameKeyAtPath,
  renameKeyNotes,
  deleteKeyAtPath,
  deleteKeyNotes,
  updateAtPath
} from './jsonTree'
import ConfigurationGlobal from './index'
import { getKeyPaths } from './KeyNotes'
const dispatch = async (event, ...args) => {
  await act(async () => event(...args))
}
const submitFixture = {
  StocksNotBook: '',
  APP: {
    Name: 'Cser Beauty',
    AverageMilk: 200
  },
  UIVersion: 2
}
function Harness({ initial }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <JsonEditor
        value={value}
        onUpdate={(path, update) =>
          setValue(current => updateAtPath(current, path, update))
        }
      />
      <output data-testid="result">{JSON.stringify(value)}</output>
      <button>Xuất</button>
    </>
  )
}
test('updates nested special keys without changing siblings or the original value', () => {
  const initial = {
    group: {
      'a.b/c': [
        false,
        {
          count: 2
        }
      ]
    },
    sibling: 'keep'
  }
  const next = updateAtPath(initial, ['group', 'a.b/c', '1', 'count'], () => 0)
  expect(next.group['a.b/c'][1].count).toBe(0)
  expect(initial.group['a.b/c'][1].count).toBe(2)
  expect(next.sibling).toBe('keep')
})
test('adds special keys and replaces existing keys but rejects blank names', () => {
  const next = addObjectKey({}, '__proto__', 'object')
  expect(Object.getPrototypeOf(next)).toBe(Object.prototype)
  expect(JSON.stringify(next)).toBe('{"__proto__":{}}')
  expect(
    addObjectKey(
      {
        enabled: true
      },
      'enabled',
      'boolean'
    )
  ).toEqual({
    enabled: false
  })
  expect(() => addObjectKey({}, '', 'string')).toThrow('Vui lòng nhập tên key.')
  expect(() => addObjectKey({}, '   ', 'string')).toThrow(
    'Vui lòng nhập tên key.'
  )
})
test('requires a field name when adding by button or Enter and clears the error', async () => {
  render(
    <Harness
      initial={{
        group: {}
      }}
    />
  )
  const nested = screen.getByText('group').closest('details')
  await dispatch(fireEvent.click, within(nested).getByText('+ Thêm key'))
  const input = within(nested).getByLabelText('Key Name')
  await dispatch(fireEvent.click, within(nested).getByText('Thêm'))
  expect(within(nested).getByRole('alert')).toHaveTextContent(
    'Vui lòng nhập tên key.'
  )
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(JSON.parse(screen.getByTestId('result').textContent)).toEqual({
    group: {}
  })
  await dispatch(fireEvent.change, input, {
    target: {
      value: '   '
    }
  })
  await dispatch(fireEvent.keyDown, input, {
    key: 'Enter'
  })
  expect(within(nested).getByRole('alert')).toBeInTheDocument()
  expect(JSON.parse(screen.getByTestId('result').textContent)).toEqual({
    group: {}
  })
  await dispatch(fireEvent.click, within(nested).getByText('Hủy'))
  await dispatch(fireEvent.click, within(nested).getByText('+ Thêm key'))
  expect(within(nested).queryByRole('alert')).not.toBeInTheDocument()
  const reopenedInput = within(nested).getByLabelText('Key Name')
  await dispatch(fireEvent.keyDown, reopenedInput, {
    key: 'Enter'
  })
  await dispatch(fireEvent.change, reopenedInput, {
    target: {
      value: 'title'
    }
  })
  expect(within(nested).queryByRole('alert')).not.toBeInTheDocument()
  await dispatch(fireEvent.keyDown, reopenedInput, {
    key: 'Enter'
  })
  expect(JSON.parse(screen.getByTestId('result').textContent)).toEqual({
    group: {
      title: ''
    }
  })
})
test('adds a typed key inside a nested object and edits its value', async () => {
  render(
    <Harness
      initial={{
        group: {
          enabled: false
        }
      }}
    />
  )
  const nested = screen.getByText('group').closest('details')
  await dispatch(fireEvent.click, within(nested).getByText('+ Thêm key'))
  await dispatch(fireEvent.change, within(nested).getByLabelText('Key Name'), {
    target: {
      value: 'limit'
    }
  })
  await dispatch(
    fireEvent.keyDown,
    within(nested).getByLabelText('Kiểu dữ liệu'),
    {
      key: 'ArrowDown'
    }
  )
  await dispatch(
    fireEvent.click,
    screen.getByRole('option', {
      name: 'Number'
    })
  )
  await dispatch(fireEvent.click, within(nested).getByText('Thêm'))
  await dispatch(fireEvent.change, within(nested).getByLabelText('limit'), {
    target: {
      value: '12.5'
    }
  })
  expect(JSON.parse(screen.getByTestId('result').textContent)).toEqual({
    group: {
      enabled: false,
      limit: 12.5
    }
  })
})
test('adds a nested field and its note together and discards a cancelled note', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  try {
    render(<ConfigurationGlobal initialValues={submitFixture} />)
    const group = screen.getByText('APP').closest('details')
    group.open = true
    await dispatch(fireEvent.click, within(group).getByText('+ Thêm key'))
    await dispatch(
      fireEvent.change,
      within(group).getByLabelText('Tên hiển thị'),
      {
        target: {
          value: 'Bản nháp'
        }
      }
    )
    await dispatch(fireEvent.change, within(group).getByLabelText('Mô tả'), {
      target: {
        value: 'Mô tả nháp'
      }
    })
    await dispatch(fireEvent.click, within(group).getByText('Hủy'))
    await dispatch(fireEvent.click, within(group).getByText('+ Thêm key'))
    expect(within(group).getByLabelText('Tên hiển thị')).toHaveValue('')
    expect(within(group).getByLabelText('Mô tả')).toHaveValue('')
    await dispatch(fireEvent.change, within(group).getByLabelText('Key Name'), {
      target: {
        value: 'Tagline'
      }
    })
    await dispatch(
      fireEvent.change,
      within(group).getByLabelText('Tên hiển thị'),
      {
        target: {
          value: 'Khẩu hiệu'
        }
      }
    )
    const description = within(group).getByLabelText('Mô tả')
    expect(description.tagName).toBe('TEXTAREA')
    await dispatch(fireEvent.change, description, {
      target: {
        value: 'Dòng 1\nDòng 2'
      }
    })
    await dispatch(fireEvent.click, within(group).getByText('Thêm'))
    expect(within(group).getByLabelText('Khẩu hiệu')).toHaveValue('')
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[0][0]).toEqual({
      configuration: {
        ...submitFixture,
        APP: {
          ...submitFixture.APP,
          Tagline: ''
        }
      },
      keyNotes: [
        {
          path: ['APP', 'Tagline'],
          text: 'Khẩu hiệu',
          description: 'Dòng 1\nDòng 2'
        }
      ]
    })
  } finally {
    log.mockRestore()
  }
})
test('search scrolls to keys and notes, highlights matches and keeps other fields visible', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  const originalScroll = Element.prototype.scrollIntoView
  const scroll = jest.fn()
  Element.prototype.scrollIntoView = scroll
  try {
    const { container } = render(
      <ConfigurationGlobal
        initialValues={submitFixture}
        initialKeyNotes={[
          {
            path: ['APP', 'Name'],
            text: 'Tên thương hiệu'
          }
        ]}
      />
    )
    const search = screen.getByRole('searchbox', {
      name: 'Tìm theo Key Name hoặc tên hiển thị'
    })
    await dispatch(fireEvent.change, screen.getByLabelText('UIVersion'), {
      target: {
        value: '2.'
      }
    })
    await dispatch(fireEvent.change, search, {
      target: {
        value: '  THƯƠNG HIỆU  '
      }
    })
    expect(screen.getByLabelText('Tên thương hiệu')).toBeVisible()
    expect(
      screen.getByLabelText('Tên thương hiệu').closest('details')
    ).toHaveAttribute('open')
    expect(screen.getByLabelText('AverageMilk')).toBeVisible()
    expect(screen.getByLabelText('UIVersion')).toBeVisible()
    expect(scroll).toHaveBeenCalledTimes(1)
    expect(container.querySelector('mark')).toHaveTextContent('thương hiệu')
    await dispatch(fireEvent.change, search, {
      target: {
        value: 'name'
      }
    })
    expect(container.querySelector('mark')).toHaveTextContent('Name')
    await dispatch(fireEvent.change, search, {
      target: {
        value: 'app'
      }
    })
    expect(screen.getByLabelText('AverageMilk')).toBeVisible()
    await dispatch(fireEvent.change, search, {
      target: {
        value: 'a'
      }
    })
    expect(screen.getByText('1 / 3 kết quả')).toBeInTheDocument()
    const matches = container.querySelectorAll('[data-search-match="true"]')
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Tiếp'
      })
    )
    expect(screen.getByText('2 / 3 kết quả')).toBeInTheDocument()
    expect(scroll.mock.instances[scroll.mock.instances.length - 1]).toBe(
      matches[1]
    )
    await dispatch(fireEvent.keyDown, search, {
      key: 'Enter',
      shiftKey: true
    })
    expect(screen.getByText('1 / 3 kết quả')).toBeInTheDocument()
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Xóa từ khóa tìm kiếm'
      })
    )
    expect(search).toHaveValue('')
    expect(search).toHaveFocus()
    expect(container.querySelector('mark')).toBeNull()
    await dispatch(fireEvent.change, search, {
      target: {
        value: 'không tồn tại'
      }
    })
    expect(screen.getByText(/Không tìm thấy key phù hợp/)).toBeVisible()
    expect(
      screen.getByRole('button', {
        name: 'Tiếp'
      })
    ).toBeDisabled()
    await dispatch(fireEvent.keyDown, search, {
      key: 'Enter'
    })
    expect(log).not.toHaveBeenCalled()
    await dispatch(fireEvent.keyDown, search, {
      key: 'Escape'
    })
    expect(search).toHaveValue('')
    expect(screen.getByLabelText('UIVersion')).toHaveValue('2.')
    await dispatch(fireEvent.change, search, {
      target: {
        value: 'name'
      }
    })
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[0][0].configuration).toEqual(submitFixture)
  } finally {
    Element.prototype.scrollIntoView = originalScroll
    log.mockRestore()
  }
})
test('adds an object to an array and a boolean key to that object', async () => {
  render(
    <Harness
      initial={{
        items: []
      }}
    />
  )
  const array = screen.getByText('items').closest('details')
  await dispatch(fireEvent.click, within(array).getByText('+ Thêm phần tử'))
  await dispatch(
    fireEvent.keyDown,
    within(array).getByLabelText('Kiểu dữ liệu'),
    {
      key: 'ArrowDown'
    }
  )
  await dispatch(
    fireEvent.click,
    screen.getByRole('option', {
      name: 'Object'
    })
  )
  await dispatch(fireEvent.click, within(array).getByText('Thêm'))
  const item = within(array).getByText('[0]').closest('details')
  await dispatch(fireEvent.click, within(item).getByText('+ Thêm key'))
  await dispatch(fireEvent.change, within(item).getByLabelText('Key Name'), {
    target: {
      value: 'enabled'
    }
  })
  await dispatch(
    fireEvent.keyDown,
    within(item).getByLabelText('Kiểu dữ liệu'),
    {
      key: 'ArrowDown'
    }
  )
  await dispatch(
    fireEvent.click,
    screen.getByRole('option', {
      name: 'Boolean'
    })
  )
  await dispatch(fireEvent.click, within(item).getByText('Thêm'))
  await dispatch(fireEvent.click, within(item).getByLabelText('enabled'))
  expect(JSON.parse(screen.getByTestId('result').textContent)).toEqual({
    items: [
      {
        enabled: true
      }
    ]
  })
})
test('clearing a number does not show validation or block output', async () => {
  render(
    <Harness
      initial={{
        amount: 3
      }}
    />
  )
  await dispatch(fireEvent.change, screen.getByLabelText('amount'), {
    target: {
      value: ''
    }
  })
  expect(
    screen.getByRole('button', {
      name: 'Xuất'
    })
  ).toBeEnabled()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(JSON.parse(screen.getByTestId('result').textContent)).toEqual({
    amount: 0
  })
  await dispatch(fireEvent.change, screen.getByLabelText('amount'), {
    target: {
      value: '0'
    }
  })
  expect(
    screen.getByRole('button', {
      name: 'Xuất'
    })
  ).toBeEnabled()
  expect(JSON.parse(screen.getByTestId('result').textContent)).toEqual({
    amount: 0
  })
})
test('submit logs a complete snapshot with the edited nested values', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  try {
    const { container } = render(
      <ConfigurationGlobal initialValues={submitFixture} />
    )
    const footer = within(container.querySelector('footer'))
    await dispatch(fireEvent.change, screen.getByLabelText('StocksNotBook'), {
      target: {
        value: '001,002'
      }
    })
    const app = screen.getByText('APP').closest('details')
    await dispatch(fireEvent.change, within(app).getByLabelText('Name'), {
      target: {
        value: 'Tên mới'
      }
    })
    await dispatch(
      fireEvent.click,
      footer.getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log).toHaveBeenCalledTimes(1)
    const snapshot = log.mock.calls[0][0].configuration
    expect(snapshot.StocksNotBook).toBe('001,002')
    expect(snapshot.APP.Name).toBe('Tên mới')
    expect(snapshot.UIVersion).toBe(2)
    expect(footer.getByRole('status')).toHaveTextContent(
      'Đã ghi dữ liệu cấu hình'
    )
    await dispatch(fireEvent.change, screen.getByLabelText('StocksNotBook'), {
      target: {
        value: '003'
      }
    })
    expect(snapshot.StocksNotBook).toBe('001,002')
    expect(footer.getByRole('status')).not.toHaveTextContent(
      'Đã ghi dữ liệu cấu hình'
    )
  } finally {
    log.mockRestore()
  }
})
test('submit remains enabled when a numeric field is cleared', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  try {
    const { container } = render(
      <ConfigurationGlobal initialValues={submitFixture} />
    )
    const app = screen.getByText('APP').closest('details')
    await dispatch(
      fireEvent.change,
      within(app).getByLabelText('AverageMilk'),
      {
        target: {
          value: ''
        }
      }
    )
    const submitButton = within(container.querySelector('footer')).getByRole(
      'button',
      {
        name: 'Lưu cấu hình'
      }
    )
    expect(submitButton).toBeEnabled()
    await dispatch(fireEvent.click, submitButton)
    expect(log).toHaveBeenCalledTimes(1)
    expect(log.mock.calls[0][0].configuration.APP.AverageMilk).toBe(0)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  } finally {
    log.mockRestore()
  }
})
test('preview, add and cancel buttons do not submit the configuration', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  try {
    const { container } = render(
      <ConfigurationGlobal initialValues={submitFixture} />
    )
    expect(
      JSON.parse(screen.getByLabelText('JSON sau chỉnh sửa').value)
    ).toEqual(submitFixture)
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Ẩn JSON'
      })
    )
    expect(
      screen.queryByLabelText('JSON sau chỉnh sửa')
    ).not.toBeInTheDocument()
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Xem JSON'
      })
    )
    expect(screen.getByLabelText('JSON sau chỉnh sửa')).toBeInTheDocument()
    const app = screen.getByText('APP').closest('details')
    await dispatch(
      fireEvent.click,
      within(app).getByRole('button', {
        name: '+ Thêm key'
      })
    )
    await dispatch(fireEvent.change, within(app).getByLabelText('Key Name'), {
      target: {
        value: 'cancelled'
      }
    })
    await dispatch(
      fireEvent.click,
      within(app).getByRole('button', {
        name: 'Hủy'
      })
    )
    expect(within(app).queryByLabelText('cancelled')).not.toBeInTheDocument()
    expect(log).not.toHaveBeenCalled()
    await dispatch(
      fireEvent.click,
      within(container.querySelector('footer')).getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[0][0]).toEqual({
      configuration: submitFixture,
      keyNotes: []
    })
  } finally {
    log.mockRestore()
  }
})
test('key notes distinguish nested, array and literal dotted keys', () => {
  const keys = getKeyPaths({
    APP: {
      Name: '',
      items: [
        {
          Name: ''
        }
      ]
    },
    'APP.Name': ''
  })
  expect(keys.map(key => key.label)).toEqual([
    'APP',
    'APP.Name',
    'APP.items',
    'APP.items[0]',
    'APP.items[0].Name',
    '["APP.Name"]'
  ])
  expect(new Set(keys.map(key => key.id)).size).toBe(keys.length)
})
test('notes use a single line input and can be edited without submitting the configuration', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  try {
    const { container } = render(
      <ConfigurationGlobal initialValues={submitFixture} />
    )
    expect(
      screen.queryByRole('button', {
        name: 'Chú thích'
      })
    ).not.toBeInTheDocument()
    screen.getByText('APP').closest('details').open = true
    await dispatch(fireEvent.click, screen.getByLabelText('Name').labels[0])
    expect(screen.getByLabelText('Tên hiển thị').tagName).toBe('INPUT')
    await dispatch(fireEvent.change, screen.getByLabelText('Tên hiển thị'), {
      target: {
        value: 'Tên hiển thị của ứng dụng'
      }
    })
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Áp dụng'
      })
    )
    expect(screen.getByLabelText('Tên hiển thị của ứng dụng')).toHaveValue(
      'Cser Beauty'
    )
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument()
    expect(
      JSON.parse(screen.getByLabelText('JSON sau chỉnh sửa').value)
    ).toEqual(submitFixture)
    await dispatch(
      fireEvent.click,
      screen.getByLabelText('Tên hiển thị của ứng dụng').labels[0]
    )
    expect(screen.getByLabelText('Tên hiển thị')).toHaveValue(
      'Tên hiển thị của ứng dụng'
    )
    await dispatch(fireEvent.change, screen.getByLabelText('Tên hiển thị'), {
      target: {
        value: ''
      }
    })
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Áp dụng'
      })
    )
    expect(screen.getByLabelText('Name')).toHaveValue('Cser Beauty')
    expect(log).not.toHaveBeenCalled()
    await dispatch(
      fireEvent.click,
      within(container.querySelector('footer')).getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[0][0]).toEqual({
      configuration: submitFixture,
      keyNotes: []
    })
  } finally {
    log.mockRestore()
  }
})
test('key notes round trip preserves dotted keys and normalizes array indices', () => {
  const saved = [
    {
      path: ['APP', 'Name'],
      text: 'Tên ứng dụng'
    },
    {
      path: ['items', 0, 'Name'],
      text: 'Tên phần tử',
      description: 'Mô tả phần tử'
    },
    {
      path: ['APP.Name'],
      text: 'Key có dấu chấm'
    }
  ]
  expect(serializeKeyNotes(hydrateKeyNotes(saved))).toEqual([
    saved[0],
    {
      ...saved[1],
      path: ['items', '0', 'Name']
    },
    saved[2]
  ])
})
test('hydrates description-only metadata and preserves it when renaming without a note', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  try {
    render(
      <ConfigurationGlobal
        initialValues={submitFixture}
        initialKeyNotes={[
          {
            path: ['StocksNotBook'],
            text: '',
            description: 'Mô tả ban đầu'
          }
        ]}
      />
    )
    await dispatch(
      fireEvent.click,
      screen.getByLabelText('StocksNotBook').labels[0]
    )
    expect(screen.getByLabelText('Key Name')).toHaveValue('StocksNotBook')
    expect(screen.getByLabelText('Tên hiển thị')).toHaveValue('')
    expect(screen.getByLabelText('Mô tả')).toHaveValue('Mô tả ban đầu')
    await dispatch(fireEvent.change, screen.getByLabelText('Key Name'), {
      target: {
        value: 'HiddenStocks'
      }
    })
    await dispatch(fireEvent.change, screen.getByLabelText('Mô tả'), {
      target: {
        value: 'Mô tả mới\nDòng tiếp theo'
      }
    })
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Áp dụng'
      })
    )
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[0][0].keyNotes).toEqual([
      {
        path: ['HiddenStocks'],
        text: '',
        description: 'Mô tả mới\nDòng tiếp theo'
      }
    ])
    expect(log.mock.calls[0][0].configuration.HiddenStocks).toBe('')
    await dispatch(
      fireEvent.click,
      screen.getByLabelText('HiddenStocks').labels[0]
    )
    expect(screen.getByLabelText('Mô tả')).toHaveValue(
      'Mô tả mới\nDòng tiếp theo'
    )
    await dispatch(fireEvent.change, screen.getByLabelText('Mô tả'), {
      target: {
        value: ''
      }
    })
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Áp dụng'
      })
    )
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[1][0].keyNotes).toEqual([])
  } finally {
    log.mockRestore()
  }
})
test('GET data hydrates labels and values and submit returns two separate parts', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  try {
    const { container, rerender } = render(
      <ConfigurationGlobal initialValues={submitFixture} />
    )
    const keyNotes = [
      {
        path: ['APP', 'AverageMilk'],
        text: 'Số lượng trung bình'
      }
    ]
    const configuration = {
      ...submitFixture,
      APP: {
        ...submitFixture.APP,
        AverageMilk: 12.5
      }
    }
    rerender(
      <ConfigurationGlobal
        initialValues={configuration}
        initialKeyNotes={keyNotes}
      />
    )
    expect(screen.getByLabelText('Số lượng trung bình')).toHaveValue('12.5')
    await dispatch(
      fireEvent.click,
      within(container.querySelector('footer')).getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[0][0]).toEqual({
      configuration,
      keyNotes
    })
    screen.getByText('APP').closest('details').open = true
    await dispatch(
      fireEvent.click,
      screen.getByLabelText('Số lượng trung bình').labels[0]
    )
    expect(screen.getByLabelText('Tên hiển thị')).toHaveValue(
      'Số lượng trung bình'
    )
  } finally {
    log.mockRestore()
  }
})
test('renaming a group preserves its value, key order and descendant notes', () => {
  const config = {
    first: true,
    APP: {
      items: [
        {
          'a.b': 0
        }
      ]
    },
    last: null
  }
  const renamed = renameKeyAtPath(config, ['APP'], 'Application')
  expect(Object.keys(renamed)).toEqual(['first', 'Application', 'last'])
  expect(renamed.Application).toBe(config.APP)
  expect(config.APP).toBeDefined()
  const notes = hydrateKeyNotes([
    {
      path: ['APP'],
      text: 'Ứng dụng'
    },
    {
      path: ['APP', 'items', '0', 'a.b'],
      text: 'Giá trị'
    },
    {
      path: ['APP2'],
      text: 'Khác'
    }
  ])
  expect(
    serializeKeyNotes(renameKeyNotes(notes, ['APP'], 'Application'))
  ).toEqual([
    {
      path: ['Application'],
      text: 'Ứng dụng'
    },
    {
      path: ['Application', 'items', '0', 'a.b'],
      text: 'Giá trị'
    },
    {
      path: ['APP2'],
      text: 'Khác'
    }
  ])
  expect(() => renameKeyAtPath(config, ['APP'], 'first')).toThrow(
    'Tên này đã được dùng'
  )
  expect(
    renameKeyAtPath(
      {
        original: false
      },
      ['original'],
      '__proto__'
    )
  ).toEqual(JSON.parse('{"__proto__":false}'))
})
test('clicking a group name keeps children collapsed and submit uses the renamed paths', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  try {
    const keyNotes = [
      {
        path: ['APP', 'Name'],
        text: 'Tên ứng dụng'
      }
    ]
    const { container } = render(
      <ConfigurationGlobal
        initialValues={submitFixture}
        initialKeyNotes={keyNotes}
      />
    )
    const group = screen.getByText('APP').closest('details')
    expect(group.open).toBe(false)
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'APP'
      })
    )
    expect(group.open).toBe(false)
    expect(screen.getByLabelText('Key Name')).toBeVisible()
    await dispatch(fireEvent.change, screen.getByLabelText('Key Name'), {
      target: {
        value: 'Application'
      }
    })
    await dispatch(fireEvent.change, screen.getByLabelText('Tên hiển thị'), {
      target: {
        value: 'Cấu hình ứng dụng'
      }
    })
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Áp dụng'
      })
    )
    expect(screen.getByLabelText('Tên ứng dụng')).toHaveValue('Cser Beauty')
    await dispatch(
      fireEvent.click,
      within(container.querySelector('footer')).getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[0][0]).toEqual({
      configuration: {
        StocksNotBook: '',
        Application: submitFixture.APP,
        UIVersion: 2
      },
      keyNotes: [
        {
          path: ['Application', 'Name'],
          text: 'Tên ứng dụng'
        },
        {
          path: ['Application'],
          text: 'Cấu hình ứng dụng'
        }
      ]
    })
  } finally {
    log.mockRestore()
  }
})
test('edits or clears a note without renaming and cancel discards the note draft', async () => {
  render(<ConfigurationGlobal initialValues={submitFixture} />)
  await dispatch(
    fireEvent.click,
    screen.getByLabelText('StocksNotBook').labels[0]
  )
  await dispatch(fireEvent.change, screen.getByLabelText('Tên hiển thị'), {
    target: {
      value: 'Kho không đặt lịch'
    }
  })
  await dispatch(
    fireEvent.click,
    screen.getByRole('button', {
      name: 'Hủy đổi tên'
    })
  )
  expect(screen.getByLabelText('StocksNotBook')).toBeInTheDocument()
  await dispatch(
    fireEvent.click,
    screen.getByLabelText('StocksNotBook').labels[0]
  )
  expect(screen.getByLabelText('Tên hiển thị')).toHaveValue('')
  await dispatch(fireEvent.change, screen.getByLabelText('Tên hiển thị'), {
    target: {
      value: 'Kho không đặt lịch'
    }
  })
  await dispatch(
    fireEvent.click,
    screen.getByRole('button', {
      name: 'Áp dụng'
    })
  )
  expect(screen.getByLabelText('Kho không đặt lịch')).toBeInTheDocument()
  await dispatch(
    fireEvent.click,
    screen.getByLabelText('Kho không đặt lịch').labels[0]
  )
  expect(screen.getByLabelText('Key Name')).toHaveValue('StocksNotBook')
  expect(screen.getByLabelText('Tên hiển thị')).toHaveValue(
    'Kho không đặt lịch'
  )
  await dispatch(fireEvent.change, screen.getByLabelText('Tên hiển thị'), {
    target: {
      value: ''
    }
  })
  await dispatch(
    fireEvent.click,
    screen.getByRole('button', {
      name: 'Áp dụng'
    })
  )
  expect(screen.getByLabelText('StocksNotBook')).toBeInTheDocument()
})
test('clicking the same key closes editing and clicking another key switches editors', async () => {
  render(<ConfigurationGlobal initialValues={submitFixture} />)
  const first = screen.getByLabelText('StocksNotBook').labels[0]
  await dispatch(fireEvent.click, first)
  expect(screen.getByLabelText('Key Name')).toHaveValue('StocksNotBook')
  await dispatch(fireEvent.change, screen.getByLabelText('Tên hiển thị'), {
    target: {
      value: 'Bản nháp'
    }
  })
  await dispatch(fireEvent.click, first)
  expect(screen.queryByLabelText('Key Name')).not.toBeInTheDocument()
  expect(first).toHaveAttribute('aria-expanded', 'false')
  await dispatch(fireEvent.click, first)
  expect(screen.getByLabelText('Tên hiển thị')).toHaveValue('')
  await dispatch(fireEvent.click, screen.getByLabelText('UIVersion').labels[0])
  expect(screen.getAllByLabelText('Key Name')).toHaveLength(1)
  expect(screen.getByLabelText('Key Name')).toHaveValue('UIVersion')
  expect(first).toHaveAttribute('aria-expanded', 'false')
  const group = screen.getByText('APP').closest('details')
  await dispatch(
    fireEvent.click,
    screen.getByRole('button', {
      name: 'APP'
    })
  )
  expect(group.open).toBe(false)
  expect(screen.getAllByLabelText('Key Name')).toHaveLength(1)
  expect(screen.getByLabelText('Key Name')).toHaveValue('APP')
  await dispatch(
    fireEvent.click,
    screen.getByRole('button', {
      name: 'APP'
    })
  )
  expect(screen.queryByLabelText('Key Name')).not.toBeInTheDocument()
})
test('description icons show rc-tooltip for scalar and group keys without opening editors or children', async () => {
  render(
    <ConfigurationGlobal
      initialValues={submitFixture}
      initialKeyNotes={[
        {
          path: ['StocksNotBook'],
          text: '',
          description: 'Danh sách kho\nMỗi kho một mã'
        },
        {
          path: ['APP'],
          text: '',
          description: 'Cấu hình ứng dụng'
        },
        {
          path: ['UIVersion'],
          text: '',
          description: '   '
        }
      ]}
    />
  )
  const icon = screen.getByRole('button', {
    name: 'Mô tả key StocksNotBook'
  })
  expect(icon).toHaveClass('text-warning')
  expect(
    screen.queryByRole('button', {
      name: 'Mô tả key UIVersion'
    })
  ).not.toBeInTheDocument()
  await dispatch(fireEvent.mouseEnter, icon)
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'Danh sách kho Mỗi kho một mã'
  )
  await dispatch(fireEvent.click, icon)
  expect(screen.queryByLabelText('Key Name')).not.toBeInTheDocument()
  const group = screen.getByText('APP').closest('details')
  const groupIcon = screen.getByRole('button', {
    name: 'Mô tả key APP'
  })
  await dispatch(fireEvent.click, groupIcon)
  expect(group.open).toBe(false)
  expect(screen.queryByLabelText('Key Name')).not.toBeInTheDocument()
  await dispatch(fireEvent.focus, groupIcon)
  expect(await screen.findByText('Cấu hình ứng dụng')).toBeInTheDocument()
})
test('deleting a group removes its descendant notes and preserves similarly named siblings', () => {
  const initial = {
    APP: {
      items: [
        {
          Name: 'A'
        }
      ]
    },
    APP2: {
      Name: 'B'
    }
  }
  const next = deleteKeyAtPath(initial, ['APP'])
  expect(next).toEqual({
    APP2: {
      Name: 'B'
    }
  })
  expect(initial.APP.items).toHaveLength(1)
  const notes = hydrateKeyNotes([
    {
      path: ['APP'],
      text: 'Ứng dụng'
    },
    {
      path: ['APP', 'items', '0', 'Name'],
      text: 'Tên'
    },
    {
      path: ['APP2', 'Name'],
      text: 'Giữ lại'
    }
  ])
  expect(serializeKeyNotes(deleteKeyNotes(notes, ['APP']))).toEqual([
    {
      path: ['APP2', 'Name'],
      text: 'Giữ lại'
    }
  ])
})
test('delete requires confirmation and cancel preserves the field and its note', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {})
  const confirm = jest
    .spyOn(Swal, 'fire')
    .mockResolvedValueOnce({
      isConfirmed: false
    })
    .mockResolvedValueOnce({
      isConfirmed: true
    })
  try {
    const keyNotes = [
      {
        path: ['APP', 'Name'],
        text: 'Tên ứng dụng'
      }
    ]
    const { container } = render(
      <ConfigurationGlobal
        initialValues={submitFixture}
        initialKeyNotes={keyNotes}
      />
    )
    screen.getByText('APP').closest('details').open = true
    await dispatch(
      fireEvent.click,
      screen.getByLabelText('Tên ứng dụng').labels[0]
    )
    expect(
      screen.getByRole('button', {
        name: 'Hủy đổi tên'
      })
    ).toBeInTheDocument()
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Xóa key'
      })
    )
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1))
    expect(confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        showCancelButton: true,
        confirmButtonText: 'Xóa',
        cancelButtonText: 'Hủy'
      })
    )
    expect(screen.getByLabelText('Tên ứng dụng')).toHaveValue('Cser Beauty')
    await dispatch(
      fireEvent.click,
      screen.getByRole('button', {
        name: 'Xóa key'
      })
    )
    await waitFor(() =>
      expect(screen.queryByLabelText('Tên ứng dụng')).not.toBeInTheDocument()
    )
    expect(log).not.toHaveBeenCalled()
    await dispatch(
      fireEvent.click,
      within(container.querySelector('footer')).getByRole('button', {
        name: 'Lưu cấu hình'
      })
    )
    expect(log.mock.calls[0][0]).toEqual({
      configuration: {
        ...submitFixture,
        APP: {
          AverageMilk: 200
        }
      },
      keyNotes: []
    })
  } finally {
    confirm.mockRestore()
    log.mockRestore()
  }
})
