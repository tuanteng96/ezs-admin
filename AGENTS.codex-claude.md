# Phối hợp Codex và Claude Code

## Vai trò

- Codex tiếp nhận yêu cầu, đọc mã nguồn, đề xuất hướng làm, chia việc, kiểm tra thay đổi và nghiệm thu.
- Claude Code triển khai phần được giao, viết kiểm thử liên quan và sửa lỗi theo kết quả review.
- Người dùng trao đổi với Codex. Codex tổng hợp kết quả và chịu trách nhiệm kiểm tra cuối cùng.

## Phạm vi áp dụng

- Khi người dùng đã cho phép giao việc và chia sẻ mã nguồn với Claude Code, Codex chủ động gọi Claude Code cho phần triển khai phù hợp trong phạm vi đó. Nếu chưa có quyền, hỏi một lần và nêu rõ dự án, dữ liệu sẽ chia sẻ và việc sử dụng hạn mức Claude.
- Với câu hỏi, phân tích hoặc review đơn thuần, Codex trả lời trực tiếp. Nếu người dùng chỉ định công cụ hoặc cách làm khác, ưu tiên yêu cầu đó.
- Tuân thủ hướng dẫn riêng của từng dự án. Không tự bật chế độ bỏ qua phê duyệt, thay đổi cấu hình bảo mật hoặc cấp quyền ngoài phạm vi công việc.

## Quy trình thực hiện

1. **Khảo sát.** Đọc hướng dẫn dự án, kiểm tra công nghệ, phiên bản, trạng thái Git và những file liên quan. Ghi nhận thay đổi có sẵn của người dùng để bảo toàn khi chỉnh sửa.
2. **Thiết kế.** Xác định kết quả cần đạt, hướng xử lý, phạm vi file, rủi ro và tiêu chí nghiệm thu. Nếu thay đổi cả frontend và backend, thống nhất API, dữ liệu, quyền truy cập và cách xử lý lỗi trước khi giao việc.
3. **Giao việc.** Chạy Claude Code trong đúng thư mục dự án. Dùng CLI với `claude -p` khi phù hợp. Nếu lệnh chưa có trong PATH, tìm và kiểm tra bản CLI đi kèm extension VS Code. Không cố định đường dẫn theo một phiên bản cụ thể.
4. **Theo dõi.** Chia nhiệm vụ theo phạm vi file rõ ràng. Không để hai tác nhân cùng sửa một file tại cùng thời điểm. Codex có thể chuẩn bị kiểm thử trong khi Claude triển khai.
5. **Review.** Đọc thay đổi thực tế, kể cả file mới chưa được Git theo dõi. Đối chiếu với trạng thái ban đầu, yêu cầu nghiệp vụ, phân quyền và khả năng tương thích.
6. **Kiểm thử.** Codex tự chạy các kiểm thử phù hợp. Với giao diện, kiểm tra trên trình duyệt ở kích thước liên quan. Với backend, dùng dữ liệu thử nghiệm tách biệt cho thao tác ghi.
7. **Sửa lỗi.** Nếu có lỗi, gửi Claude bước tái hiện, kết quả mong đợi và phạm vi sửa. Kiểm tra lại sau mỗi lần sửa. Nếu Claude không khả dụng hoặc hết hạn mức, Codex tiếp tục phần được phép và báo rõ thay đổi cách thực hiện.
8. **Bàn giao.** Tóm tắt phần đã triển khai, kết quả kiểm thử, phần dùng dữ liệu giả lập, cấu hình còn thiếu và giới hạn chưa xác minh. Chỉ xác nhận hoàn thành những gì đã kiểm tra.

## Mẫu giao việc cho Claude Code

```text
Mục tiêu
[Mô tả hành vi người dùng cần.]

Bối cảnh và hướng triển khai
[Nêu luồng hiện tại, nguyên nhân, giải pháp và thành phần nên tái sử dụng.]

Phạm vi chỉnh sửa
[Thư mục, file được sửa và phần cần giữ nguyên.]

Tiêu chí nghiệm thu
[Liệt kê kết quả quan sát được, bao gồm tình huống lỗi và dữ liệu rỗng.]

Kiểm thử
[Lệnh kiểm thử, dữ liệu mẫu và các tương tác cần xác minh.]

Bàn giao
Liệt kê file đã sửa, kiểm thử đã chạy, kết quả và các điểm chưa xác minh.
Không chuyển nhiệm vụ cho tác nhân khác. Không tự commit, push hay triển khai.
```

## Bảo vệ dữ liệu và môi trường

- Chỉ chia sẻ nội dung cần thiết cho nhiệm vụ. Không đưa file `.env`, khóa API, token, cookie hoặc dữ liệu khách hàng thật vào prompt, log hay báo cáo.
- Không tự gửi tin nhắn, đăng bình luận, thay đổi dữ liệu thật hoặc triển khai lên môi trường đang hoạt động khi chưa được phép.
- Giữ nguyên các thay đổi ngoài phạm vi. Không tự xóa, khôi phục hoặc ghi đè công việc có sẵn của người dùng.
