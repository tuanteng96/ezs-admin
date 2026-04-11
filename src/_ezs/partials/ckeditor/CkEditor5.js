import React, { useRef, useState } from 'react'
import { Editor } from '@tinymce/tinymce-react'
import UploadsAPI from 'src/_ezs/api/uploads.api'
import { toAbsolutePath } from 'src/_ezs/utils/assetPath'

function CkEditor5({
  value = '',
  onChange,
  placeholder,
  minHeight = 300,
  maxHeight = 500
}) {
  const editorRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [initValue] = useState(
    value.replace(
      /(src|data-mce-src)\s*=\s*["'](?:\.\.\/)+([^"']+)["']/gis,
      (match, attr, path) => `${attr}="/${path}"`
    ) // ✅ chỉ set 1 lần duy nhất
  )

  return (
    <div className="relative">
      {loading && (
        <div
          style={{ minHeight: minHeight, maxHeight: maxHeight, zIndex: 10 }}
          className="absolute inset-0 flex flex-col items-center justify-center text-sm text-gray-500 rounded-lg bg-gray-50"
        >
          <div className="flex items-center gap-2">
            <div role="status">
              <svg
                aria-hidden="true"
                className="text-gray-300 w-7 animate-spin fill-primary"
                viewBox="0 0 100 101"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
                  fill="currentColor"
                />
                <path
                  d="M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
                  fill="currentFill"
                />
              </svg>
              <span className="sr-only">Loading...</span>
            </div>
            Đang tải trình soạn thảo...
          </div>
        </div>
      )}

      <Editor
        tinymceScriptSrc={`${process.env.PUBLIC_URL}/tinymce/tinymce.min.js`}
        onInit={(_, editor) => {
          editorRef.current = editor
          setLoading(false)
          const container = editor.getContainer()
          if (container) {
            container.style.visibility = 'visible'
            container.style.minHeight = `${minHeight}px`
            container.style.maxHeight = `${maxHeight}px`
          }
        }}
        initialValue={initValue} // ✅ chỉ khởi tạo 1 lần
        init={{
          min_height: minHeight,
          max_height: maxHeight,
          menubar: false,
          branding: false,
          license_key: 'gpl',
          base_url: `${process.env.PUBLIC_URL}/tinymce`,
          suffix: '.min',
          plugins: [
            'advlist',
            'autolink',
            'lists',
            'link',
            'image',
            'charmap',
            'preview',
            'anchor',
            'searchreplace',
            'visualblocks',
            'code',
            'fullscreen',
            'insertdatetime',
            'media',
            'table',
            'help',
            'wordcount',
            'emoticons',
            'autoresize',
            'quickbars'
          ],
          toolbar:
            'bold italic underline strikethrough forecolor backcolor | ' +
            'link image media table ' +
            'undo redo | blocks fontfamily fontsize | ' +
            'alignleft aligncenter alignright alignjustify | ' +
            'bullist numlist outdent indent | removeformat | charmap emoticons | code fullscreen preview help',
          toolbar_mode: 'sliding',
          content_style:
            'body { font-family:Be Vietnam Pro,sans-serif; font-size:15px; line-height:1.6 }',
          placeholder,
          file_picker_types: 'image',
          file_picker_callback: (cb, value, meta) => {
            if (meta.filetype === 'image') {
              const input = document.createElement('input')
              input.type = 'file'
              input.accept = 'image/*'
              input.onchange = async function () {
                const file = this.files[0]
                const formData = new FormData()
                formData.append('file', file)
                try {
                  const { data } = await UploadsAPI.sendFile(formData)
                  cb(toAbsolutePath(data.data), { title: file.name })
                } catch (err) {
                  console.error('Upload image failed:', err)
                }
              }
              input.click()
            }
          },
          automatic_uploads: true,
          images_upload_handler: async blobInfo => {
            const formData = new FormData()
            formData.append('file', blobInfo.blob(), blobInfo.filename())
            try {
              const { data } = await UploadsAPI.sendFile(formData)

              return toAbsolutePath(data.data)
            } catch (err) {
              throw new Error('Upload failed')
            }
          },
          quickbars_insert_toolbar: false,
          quickbars_selection_toolbar: false,
          quickbars_image_toolbar: false
        }}
        onEditorChange={content => {
          let newContent = content
          if (newContent) {
            newContent = newContent.replace(
              /(src|data-mce-src)\s*=\s*["'](?:\.\.\/)+([^"']+)["']/gis,
              (match, attr, path) => `${attr}="/${path}"`
            )
          }
          onChange && onChange(newContent)
        }} // ✅ chỉ gửi dữ liệu ra
      />
    </div>
  )
}

// ✅ Ngăn React re-render lại editor khi value không đổi
export default React.memo(CkEditor5, (prev, next) => prev.value === next.value)
