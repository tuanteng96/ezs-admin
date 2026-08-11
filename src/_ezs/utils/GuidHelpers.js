/* global BigInt */

const GUID_REGEX =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

const MAGIC = 0xa7n
const VALUE_BITS = 105n
const VALUE_MASK = (1n << VALUE_BITS) - 1n

export const GuidHelpers = {
  encode(originalId) {
    if (typeof originalId !== 'string') {
      throw new Error('ID phải là chuỗi')
    }

    const parts = originalId.split('-')

    if (parts.length !== 3 || parts.some(part => !/^\d+$/.test(part))) {
      throw new Error('ID phải có định dạng số-số-số')
    }

    const [part1, part2, part3] = parts
    const lengths = parts.map(part => part.length)

    if (lengths.some(length => length > 31)) {
      throw new Error('Mỗi phần của ID không được vượt quá 31 chữ số')
    }

    const numericString = parts.join('')
    const numericValue = BigInt(numericString)

    if (numericValue > VALUE_MASK) {
      throw new Error('ID quá lớn để lưu trong GUID 128-bit')
    }

    /*
      Cấu trúc 128 bit:

      8 bit   : mã nhận diện
      5 bit   : độ dài phần 1
      5 bit   : độ dài phần 2
      5 bit   : độ dài phần 3
      105 bit : giá trị số
    */
    const packed =
      (MAGIC << 120n) |
      (BigInt(part1.length) << 115n) |
      (BigInt(part2.length) << 110n) |
      (BigInt(part3.length) << 105n) |
      numericValue

    const hex = packed.toString(16).padStart(32, '0')

    return [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20, 32)
    ].join('-')
  },

  decode(guid) {
    if (typeof guid !== 'string' || !GUID_REGEX.test(guid)) {
      throw new Error('GUID không hợp lệ')
    }

    const hex = guid.replace(/-/g, '')
    const packed = BigInt(`0x${hex}`)

    const magic = packed >> 120n

    if (magic !== MAGIC) {
      throw new Error('GUID không được tạo bởi GuidHelpers.encode')
    }

    const length1 = Number((packed >> 115n) & 31n)
    const length2 = Number((packed >> 110n) & 31n)
    const length3 = Number((packed >> 105n) & 31n)

    if (!length1 || !length2 || !length3) {
      throw new Error('Thông tin độ dài trong GUID không hợp lệ')
    }

    const totalLength = length1 + length2 + length3
    const numericValue = packed & VALUE_MASK

    const numericString = numericValue.toString().padStart(totalLength, '0')

    if (numericString.length > totalLength) {
      throw new Error('Dữ liệu GUID không hợp lệ')
    }

    const part1 = numericString.slice(0, length1)
    const part2 = numericString.slice(length1, length1 + length2)
    const part3 = numericString.slice(length1 + length2)

    return `${part1}-${part2}-${part3}`
  }
}
