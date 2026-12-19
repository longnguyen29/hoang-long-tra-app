# Ghi âm Hoàng Long · Android 10+

Bản thử nghiệm dành cho điện thoại thứ hai. Thu âm phòng bằng mic của Android. Điện thoại này không tự nhận biết cuộc gọi trên iPhone.

1. Mở bản dựng HoangLong-Recorder trong GitHub Actions, giải nén và cài HoangLong.apk. Chỉ cài bản từ kho mã của công ty. Nếu được hỏi, cho phép cài từ ứng dụng Tệp rồi tắt quyền này sau khi cài. Mỗi lần dựng thử dùng khóa mới, nên sao lưu tệp trước khi gỡ bản cũ để cập nhật.
2. Trong phòng yên tĩnh, đặt Android cách loa iPhone khoảng 25 cm. Tránh che mic. Bật loa ngoài, tắt tai nghe. Xin phép người tham gia trước khi ghi âm và trước khi chia sẻ.
3. Xác nhận, bấm Bắt đầu ghi và cấp quyền mic. Cho phép thông báo để có nút dừng nhanh. Khi đồng hồ chạy, thử đọc tên sản phẩm, khối lượng và đơn giá từ cả hai đầu trong 30 giây. Dừng và nghe lại. Nếu đầu kia quá nhỏ, đưa hai máy gần hơn. Nếu rè, giảm âm lượng loa.
4. Bấm Dừng và lưu. Ứng dụng cảnh báo âm lượng thấp sau 15 giây nhưng vẫn thu. Tự dừng sau 29 phút 50 giây. Bắt đầu bản mới nếu cuộc gọi dài hơn. Không buộc dừng ứng dụng trong khi ghi.
5. Bản gốc M4A ở Music/HoangLong, thuộc bộ nhớ đa phương tiện dùng chung. Ứng dụng có quyền đọc nhạc có thể truy cập. Khóa máy và kiểm tra quyền truy cập. Bấm Chia sẻ rồi chọn Drive và thư mục riêng. Kiểm tra tệp đã tải lên trước khi xóa bản trên máy. Xóa trên máy không xóa bản trên Drive.
6. Khi mục Cuộc gọi trên website được triển khai, đăng nhập quản trị trên Android, chọn Thêm cuộc gọi, chọn tệp trong Music/HoangLong, nhập thời điểm và tên, chép lời và kiểm tra số liệu trước khi lưu. Tệp gửi qua ứng dụng Drive không tự liên kết với bản tóm tắt. Để liên kết, dùng nút lưu Drive trong trình duyệt khi đã cấu hình, tránh tải hai lần.

## Build

Use JDK 17, Android SDK platform 35 and build-tools 35.0.0. Set ANDROID_HOME and run bash android/build.sh from the repository root. Output is android/out/HoangLong.apk. The disposable test signing key stays in the ignored out directory. No server credentials, analytics, internet permission or audio samples are included. Before release verify the notification stop button, lock screen, playback, sharing, microphone denial, interrupted recording and storage limits on physical devices.
