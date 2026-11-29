import fontUrl from 'src/app/pages/Prods/assets/NotoSans-Regular.ttf'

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

export async function setVietnamesePdfFont(doc) {
  const font = await loadFont()
  doc.addFileToVFS('NotoSans-Regular.ttf', font)
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal')
  doc.setFont('NotoSans')
}
