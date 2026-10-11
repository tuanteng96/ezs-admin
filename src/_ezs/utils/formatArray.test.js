import { formatArray } from './formatArray'

test('useInfiniteQuery skips invalid pages and preserves valid items', () => {
  for (const pages of [undefined, null, {}, 'invalid', []]) {
    expect(formatArray.useInfiniteQuery(pages)).toEqual([])
  }

  expect(
    formatArray.useInfiniteQuery([
      null,
      { data: [1, 2] },
      undefined,
      {},
      { data: null },
      { data: {} },
      { data: 'invalid' },
      { data: 1 },
      { data: [] },
      { data: [3] }
    ])
  ).toEqual([1, 2, 3])

  expect(
    formatArray.useInfiniteQuery([{ Items: [1] }, { Items: [2] }], 'Items')
  ).toEqual([1, 2])
})
