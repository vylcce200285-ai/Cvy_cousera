# Kho bản dịch dùng chung

Quản trị viên mở `translation-admin.html`, đăng nhập, chọn mã môn và tải ảnh PNG/JPG. Mỗi ảnh có thể chứa nhiều câu hỏi. Worker xử lý ảnh trong nền và tự đưa bản dịch hoàn tất vào thư viện của môn. Ảnh tải lên ở mục **Bản dịch đề bổ sung** của môn. Câu cũ có bản dịch ngay trong trang học.

## Triển khai lần đầu

1. Tạo cơ sở dữ liệu D1 tên `study-translations` và bucket R2 tên `study-translation-images` trong tài khoản Cloudflare.
2. Sao chép `wrangler.translations.example.jsonc` thành `wrangler.translations.local.jsonc`. Điền ID D1. Đổi tên Worker, bucket hoặc địa chỉ GitHub Pages nếu cấu hình thực tế khác. Giữ dấu `/` ở cuối địa chỉ GitHub Pages.
3. Trong thư mục dự án, tạo bảng, triển khai Worker và đặt hai Secret.

   ```powershell
   npx wrangler d1 execute study-translations --remote --file translations-schema.sql --config wrangler.translations.local.jsonc
   npx wrangler deploy --config wrangler.translations.local.jsonc
   npx wrangler secret put GEMINI_API_KEY --config wrangler.translations.local.jsonc
   npx wrangler secret put TRANSLATION_ADMIN_KEY --config wrangler.translations.local.jsonc
   ```

4. Điền URL HTTPS công khai của Worker vào `translation-config.js` và xuất bản lên GitHub Pages. `TRANSLATION_ADMIN_KEY` là mã đăng nhập trang quản trị. Hai Secret nằm trong Cloudflare.
5. Trang quản trị hiển thị tiến độ sau lượt chạy nền đầu tiên. Danh mục 2.858 câu ở tám môn sẽ tự được xếp hàng khi Worker bắt đầu chạy. Các ảnh mới được ưu tiên trong lượt xử lý tiếp theo. Hạn mức thực tế của Gemini quyết định tốc độ dịch kho cũ.

DBI202 và JPD113 có bản dịch của cả kho ảnh trong thư viện, mở từ trang môn tương ứng trong `source-html`. WED201c có thể nhận ảnh qua mã môn `wed201c` trên trang quản trị.

Nếu thay đổi đề cũ trực tiếp trong mã nguồn, chạy `node tools/build-translation-catalog.mjs` và triển khai lại Worker sau khi ảnh mới đã có trên GitHub Pages. Hệ thống nhận diện các câu đã thay đổi qua nội dung nguồn và dịch lại các câu đó.
