import { DatetimeHelpers } from './DatetimeHelpers'

test('chọn Rosters khi dayoffs là null, còn lại chọn dayoffs', () => {
  const dates = [{ Date: '2026-10-05' }, { Date: '2026-10-06' }]
  const rosters = [{ Date: '2026-10-06T08:00:00' }]
  const remainingDates = (dayoffs, roster = rosters) =>
    DatetimeHelpers.splitWorkTrackDates(dates, dayoffs, false, roster)
      .noWorkTrackExcludeDayoffs

  expect(remainingDates(null)).toEqual([dates[0]])
  expect(remainingDates('T2')).toEqual([dates[1]])
  expect(remainingDates('')).toEqual(dates)
  expect(remainingDates(null, [])).toEqual(dates)
  expect(remainingDates(null, null)).toEqual(dates)
})
