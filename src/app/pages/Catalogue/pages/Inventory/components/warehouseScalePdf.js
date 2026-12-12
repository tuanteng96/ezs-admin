import { jsPDF } from 'jspdf'
import { setVietnamesePdfFont } from 'src/_ezs/utils/pdfFont'

const columns = [
  { title: 'Tên sản phẩm', width: 89 },
  { title: 'Đơn vị', width: 22 },
  { title: 'Tồn PM', width: 23, numeric: true },
  { title: 'Tồn thực tế', width: 26, numeric: true },
  { title: 'Cân kho', width: 26, numeric: true }
]

const remainingColumns = columns.slice(0, 3).map((column, index) => ({
  ...column,
  width: [114, 36, 36][index]
}))

const colors = {
  navy: '#173253',
  accent: '#3699ff',
  text: '#1d2a3b',
  muted: '#526477',
  panel: '#eef5fc',
  stripe: '#f6f9fc',
  line: '#dbe5ef',
  positive: '#16653c',
  negative: '#a12c26'
}

function textLines(doc, value, width) {
  return doc.splitTextToSize(String(value ?? '').normalize('NFC'), width)
}

export async function createWarehouseScalePdf({
  cutoff,
  stockName,
  userName,
  performedAt,
  items,
  importCode,
  exportCode
}) {
  const documentTitle = 'Thông tin cân kho'
  const doc = new jsPDF({ compress: true, putOnlyUsedFonts: true })
  await setVietnamesePdfFont(doc)
  doc.setProperties({ title: documentTitle })

  const margin = 12
  const paddingX = 3
  const paddingY = 2.4
  const lineHeight = 4.5
  const pageWidth = doc.getPageWidth()
  const pageHeight = doc.getPageHeight()
  const tableWidth = columns.reduce((width, column) => width + column.width, 0)
  const bottom = pageHeight - 20
  const headerHeight = 10
  let y = margin
  let bodyTop

  function drawCells(tableColumns, cells, colorForLine, header = false) {
    let x = margin
    const firstLineY = y + (header ? headerHeight / 2 : paddingY)
    tableColumns.forEach(({ width, numeric }, index) => {
      cells[index].forEach((line, lineIndex) => {
        doc.setTextColor(colorForLine(index, lineIndex))
        doc.text(
          line,
          numeric ? x + width - paddingX : x + paddingX,
          firstLineY + lineIndex * lineHeight,
          {
            align: numeric ? 'right' : 'left',
            baseline: header ? 'middle' : 'top'
          }
        )
      })
      x += width
    })
  }

  function drawHeader(tableColumns) {
    doc.setFillColor(colors.navy)
    doc.rect(margin, y, tableWidth, headerHeight, 'F')
    doc.setFontSize(9.5)
    drawCells(
      tableColumns,
      tableColumns.map(({ title }) => [title]),
      () => '#ffffff',
      true
    )
    y += headerHeight
    bodyTop = y
  }

  function drawMetadata(entries) {
    const width = tableWidth / 2
    const inset = 5
    doc.setFontSize(11)
    const values = entries.map(([, value]) =>
      textLines(doc, value || '-', width - inset * 2)
    )
    const height = 11 + Math.max(...values.map(lines => lines.length)) * 5.2
    doc.setFillColor(colors.panel)
    doc.rect(margin, y, tableWidth, height, 'F')
    doc.setDrawColor('#ffffff')
    doc.line(margin + width, y, margin + width, y + height)
    for (const [index, [label]] of entries.entries()) {
      const x = margin + width * index + inset
      doc.setFontSize(8.5)
      doc.setTextColor(colors.muted)
      doc.text(label, x, y + 3, { baseline: 'top' })
      doc.setFontSize(11)
      doc.setTextColor(colors.text)
      for (const [lineIndex, line] of values[index].entries()) {
        doc.text(line, x, y + 8 + lineIndex * 5.2, { baseline: 'top' })
      }
    }
    y += height + 0.5
  }

  doc.setFillColor(colors.accent)
  doc.rect(margin, y, 11, 0.9, 'F')
  doc.setFontSize(23)
  doc.setTextColor(colors.navy)
  doc.text(documentTitle, margin, y + 3, { baseline: 'top' })
  y += 19

  drawMetadata([
    ['Cân kho đến', cutoff],
    ['Cơ sở', stockName]
  ])
  drawMetadata([
    ['Nhân viên thực hiện', userName],
    ['Thời gian thực hiện', performedAt]
  ])

  const sectionHeadingHeight = 7

  function drawTableHeader(heading, count, tableColumns) {
    doc.setFontSize(13)
    doc.setTextColor(colors.navy)
    const lines = textLines(doc, heading, tableWidth - 34)
    doc.text(lines, margin, y, { baseline: 'top' })
    doc.setFontSize(9)
    doc.setTextColor(colors.muted)
    doc.text(
      `${count.toLocaleString('vi-VN')} sản phẩm`,
      pageWidth - margin,
      y + 1.5,
      { align: 'right', baseline: 'top' }
    )
    y += lines.length * sectionHeadingHeight
    drawHeader(tableColumns)
  }

  function remainingLines() {
    return Math.floor((bottom - y - paddingY * 2) / lineHeight)
  }

  function nextPage() {
    doc.addPage()
    y = margin
    doc.setFontSize(12)
    doc.setTextColor(colors.navy)
    doc.text(documentTitle, margin, y, { baseline: 'top' })
    y += 8
  }

  function drawTable(heading, rows, tableColumns = columns) {
    y += 7
    doc.setFontSize(13)
    const headingHeight =
      textLines(doc, heading, tableWidth - 34).length * sectionHeadingHeight
    if (
      y + headingHeight + headerHeight + paddingY * 2 + lineHeight * 2 >
      bottom
    ) {
      nextPage()
    }
    drawTableHeader(heading, rows.length, tableColumns)

    if (!rows.length) {
      doc.setTextColor(colors.muted)
      doc.text('Không có sản phẩm', margin + paddingX, y + paddingY, {
        baseline: 'top'
      })
      y += paddingY * 2 + lineHeight
      return
    }

    for (const [rowIndex, { item, difference }] of rows.entries()) {
      doc.setFontSize(9.5)
      const productWidth = tableColumns[0].width - paddingX * 2
      const title = textLines(
        doc,
        `${item.OnStocks === '' ? '[Ngừng kinh doanh] ' : ''}${
          item.Title ?? ''
        }`,
        productWidth
      )
      const code = item.ProdCode
        ? textLines(doc, item.ProdCode, productWidth)
        : []
      const values = [item.Unit, item.Qty, item.ActualInventory, difference]
      const valueCells = tableColumns
        .slice(1)
        .map(({ width }, index) =>
          textLines(doc, values[index], width - paddingX * 2)
        )
      const cells = [[...title, ...code], ...valueCells]
      const rowLines = Math.max(...cells.map(cell => cell.length))
      const differenceColor = difference > 0 ? colors.positive : colors.negative
      let start = 0

      while (start < rowLines) {
        let available = remainingLines()
        if (
          available < 1 ||
          (start === 0 && rowLines > available && y > bodyTop)
        ) {
          nextPage()
          drawTableHeader(heading, rows.length, tableColumns)
          available = remainingLines()
        }
        const firstLine = start
        const count = Math.min(rowLines - firstLine, available)
        const height = paddingY * 2 + count * lineHeight
        if (rowIndex % 2 === 1) {
          doc.setFillColor(colors.stripe)
          doc.rect(margin, y, tableWidth, height, 'F')
        }
        drawCells(
          tableColumns,
          cells.map(cell => cell.slice(firstLine, firstLine + count)),
          (columnIndex, lineIndex) => {
            if (columnIndex === 4) return differenceColor
            if (columnIndex === 0 && firstLine + lineIndex >= title.length)
              return colors.muted
            return colors.text
          }
        )
        y += height
        doc.setDrawColor(colors.line)
        doc.line(margin, y, margin + tableWidth, y)
        start += count
      }
    }
  }

  const incoming = []
  const outgoing = []
  const remaining = []
  for (const item of items) {
    if (item.ActualInventory === '' || item.ActualInventory == null) {
      remaining.push({ item })
      continue
    }
    const difference = item.ActualInventory - item.Qty
    if (difference > 0) incoming.push({ item, difference })
    else if (difference < 0) outgoing.push({ item, difference })
    else remaining.push({ item })
  }
  drawTable(
    importCode ? `Chi tiết nhập kho (${importCode})` : 'Chi tiết nhập kho',
    incoming
  )
  drawTable(
    exportCode ? `Chi tiết xuất kho (${exportCode})` : 'Chi tiết xuất kho',
    outgoing
  )
  drawTable(`Tồn tại thời điểm ${cutoff || '-'}`, remaining, remainingColumns)

  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page)
    doc.setDrawColor(colors.line)
    doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16)
    doc.setTextColor(colors.muted)
    doc.setFontSize(8)
    doc.text(
      `Trang ${page} / ${pageCount}`,
      pageWidth - margin,
      pageHeight - 12,
      {
        align: 'right',
        baseline: 'top'
      }
    )
  }

  return doc.output('blob')
}
