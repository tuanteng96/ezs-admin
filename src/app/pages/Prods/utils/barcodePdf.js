import { jsPDF } from 'jspdf'
import JsBarcode from 'jsbarcode'
import fontUrl from '../assets/NotoSans-Regular.ttf'

// Dimensions in mm. Sheet grids are centered on the selected paper.
const layouts = {
  '72x22': { paper: '2', width: 72, height: 22, columns: 2, rows: 1, gap: 2 },
  '74x22': { paper: '2', width: 74, height: 22, columns: 2, rows: 1, gap: 2 },
  '110x22': {
    paper: '3',
    width: 110,
    height: 22,
    columns: 3,
    rows: 1,
    gap: 2.5
  },
  'tomy-138': {
    paper: 'A4',
    width: 210,
    height: 297,
    columns: 5,
    rows: 20,
    labelWidth: 40,
    labelHeight: 14
  },
  'tomy-145': {
    paper: 'A4',
    width: 210,
    height: 297,
    columns: 5,
    rows: 13,
    labelWidth: 38,
    labelHeight: 21
  },
  'tomy-146': {
    paper: 'A4',
    width: 210,
    height: 297,
    columns: 10,
    rows: 18,
    labelWidth: 20,
    labelHeight: 15
  },
  'tomy-108': {
    paper: 'A5',
    width: 148,
    height: 210,
    columns: 4,
    rows: 10,
    labelWidth: 36,
    labelHeight: 19
  }
}

let fontPromise
function loadFont() {
  if (!fontPromise) {
    fontPromise = fetch(fontUrl)
      .then(response => {
        if (!response.ok)
          throw new Error('Không thể tải font cho PDF. Vui lòng thử lại.')
        return response.arrayBuffer()
      })
      .then(buffer => {
        const bytes = new Uint8Array(buffer)
        let binary = ''
        for (let i = 0; i < bytes.length; i += 8192) {
          binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
        }
        return btoa(binary)
      })
      .catch(error => {
        fontPromise = null
        throw error
      })
  }
  return fontPromise
}

function prepareProduct(product, display, labelWidth) {
  const source = product.source || {}
  const name = String(product.label || '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()
  const sku = String(source.DynamicID_1 || source.DynamicID || '').trim()
  if (!sku) throw new Error(`Mặt hàng "${name}" chưa có mã SKU.`)
  const barcode = {}
  try {
    JsBarcode(barcode, sku, { format: 'CODE128', displayValue: false })
  } catch {
    throw new Error(`Mã SKU "${sku}" không hỗ trợ CODE128.`)
  }
  const bars = barcode.encodings.map(encoding => encoding.data).join('')
  // Keep ten quiet modules on either side; do not squeeze long SKUs into unreadable bars.
  const moduleWidth = Math.min(0.3, (labelWidth - 2) / (bars.length + 20))
  if (moduleWidth < 0.12) {
    throw new Error(
      `Mã SKU "${sku}" quá dài cho kích cỡ tem này. Vui lòng chọn tem lớn hơn.`
    )
  }
  const price = source.PriceProduct
  if (
    display.price &&
    (price === null ||
      price === undefined ||
      price === '' ||
      !Number.isFinite(Number(price)))
  ) {
    throw new Error(`Mặt hàng "${name}" chưa có giá bán hợp lệ.`)
  }
  return {
    name,
    sku,
    bars,
    moduleWidth,
    price: `${new Intl.NumberFormat('vi-VN', {
      maximumFractionDigits: 2
    }).format(Number(price))} VNĐ`
  }
}

function drawLabel(doc, product, display, x, y, width, height) {
  const padding = 1
  const textWidth = width - padding * 2
  const fontSize = height <= 16 ? 6 : 7
  const lineHeight = fontSize * 0.352778 * 1.15
  doc.setFontSize(fontSize)
  const nameLines = display.name
    ? doc.splitTextToSize(product.name, textWidth)
    : []
  const maxNameLines = height <= 16 ? 1 : 2
  const lines = nameLines.slice(0, maxNameLines)
  if (nameLines.length > maxNameLines) {
    let last = lines[lines.length - 1]
    while (last && doc.getTextWidth(`${last}...`) > textWidth)
      last = last.slice(0, -1)
    lines[lines.length - 1] = `${last}...`
  }
  const nameHeight = lines.length * lineHeight
  const footer = [
    display.sku && product.sku,
    display.price && product.price
  ].filter(Boolean)
  const barcodeHeight = Math.min(
    10,
    height - padding * 2 - nameHeight - footer.length * lineHeight - 0.8
  )
  const contentHeight =
    nameHeight + barcodeHeight + 0.8 + footer.length * lineHeight
  let top = y + (height - contentHeight) / 2
  for (const line of lines) {
    doc.text(line, x + width / 2, top, { align: 'center', baseline: 'top' })
    top += lineHeight
  }
  top += 0.4
  const { bars, moduleWidth } = product
  const left = x + (width - bars.length * moduleWidth) / 2
  for (let i = 0; i < bars.length; ) {
    if (bars[i] !== '1') {
      i++
      continue
    }
    let end = i + 1
    while (bars[end] === '1') end++
    doc.rect(
      left + i * moduleWidth,
      top,
      (end - i) * moduleWidth,
      barcodeHeight,
      'F'
    )
    i = end
  }
  top += barcodeHeight + 0.4
  for (const text of footer) {
    doc.setFontSize(fontSize)
    const measured = doc.getTextWidth(text)
    if (measured > textWidth) doc.setFontSize((fontSize * textWidth) / measured)
    doc.text(text, x + width / 2, top, { align: 'center', baseline: 'top' })
    top += lineHeight
  }
}

export async function createBarcodePdf({
  paper,
  size,
  products,
  quantity,
  display
}) {
  const layout = layouts[size?.value]
  if (!layout || layout.paper !== paper?.value)
    throw new Error('Khổ giấy và kích cỡ tem không hợp lệ.')
  if (!products?.length) throw new Error('Vui lòng chọn mặt hàng in mã vạch.')
  if (!Number.isSafeInteger(quantity) || quantity < 1)
    throw new Error('Số lượng phải là số nguyên lớn hơn 0.')
  const { width, height, columns, rows, gap = 0 } = layout
  const labelWidth =
    layout.labelWidth || (width - gap * (columns - 1)) / columns
  const labelHeight = layout.labelHeight || height
  const marginX = (width - columns * labelWidth - gap * (columns - 1)) / 2
  const marginY = (height - rows * labelHeight) / 2
  const prepared = products.map(product =>
    prepareProduct(product, display, labelWidth)
  )
  const font = await loadFont()
  const orientation = width > height ? 'landscape' : 'portrait'
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: [width, height],
    compress: true,
    putOnlyUsedFonts: true
  })
  doc.addFileToVFS('NotoSans-Regular.ttf', font)
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal')
  doc.setFont('NotoSans')
  doc.setProperties({ title: 'In mã vạch' })
  doc.viewerPreferences({ PrintScaling: 'None' })
  const perPage = columns * rows
  let index = 0
  for (const product of prepared) {
    for (let copy = 0; copy < quantity; copy++, index++) {
      // Yield during larger exports so the loading indicator can keep animating.
      if (index && index % 100 === 0)
        await new Promise(resolve => setTimeout(resolve, 0))
      if (index && index % perPage === 0)
        doc.addPage([width, height], orientation)
      const cell = index % perPage
      drawLabel(
        doc,
        product,
        display,
        marginX + (cell % columns) * (labelWidth + gap),
        marginY + Math.floor(cell / columns) * labelHeight,
        labelWidth,
        labelHeight
      )
    }
  }
  return doc
}
