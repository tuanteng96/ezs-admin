# Quy ước Catalogue

- Khi sửa bộ lọc, lấy trạng thái đã áp dụng từ tham số URL; history state chỉ là dữ liệu dự phòng. Form phải cập nhật khi URL thay đổi, đồng thời giữ bản nháp khi người dùng đang nhập.
- Phân biệt tham số `StockID` không có (dùng cơ sở mặc định) với `StockID=` (đã xoá lựa chọn để lọc tất cả). Không tự đưa cơ sở mặc định trở lại sau khi xoá.
- Select phải tìm giá trị đang chọn trong cùng danh sách options đang hiển thị, gồm option theo quyền và Kho tổng. So sánh ID số/chuỗi nhất quán.
- Kiểm tra luồng chọn cơ sở → Tìm kiếm → mở lại bộ lọc; cả trường hợp không có history state hoặc state cũ. Không khẳng định lỗi riêng Safari đã được xác nhận nếu chỉ có kiểm tra giả lập.
- Phân trang dùng `formatArray.getNextPageParam`: dừng với trang null, tổng trang bằng 0 hoặc đã hết trang; chỉ tải tiếp khi `hasNextPage` và chưa đang fetch.
- Format các file thay đổi bằng cấu hình Prettier của project.
