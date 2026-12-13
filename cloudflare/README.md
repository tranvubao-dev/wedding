# Cloudflare trước GitHub Pages: metadata theo từng thiệp

Worker này là lớp bổ sung để trả `og:url` theo đúng URL có mã khách và yêu cầu toàn bộ HTML từ GitHub (không gửi Range). Nó không phải bằng chứng lỗi Messenger đã được xử lý hoàn toàn: Meta có thể giữ cache hoặc áp dụng chính sách riêng. HTTP 206 tự nó không phải lỗi nếu metadata vẫn đầy đủ.

## Cài bằng dashboard, không cần terminal

1. Giữ GitHub Pages và Custom domain `bidtech.id.vn` như hiện tại.
2. Trong Cloudflare, mở DNS của tên miền, bảo đảm bản ghi dùng cho `bidtech.id.vn` bật **Proxied** (mây cam). Giữ nguyên địa chỉ origin GitHub hiện có.
3. Mở **Workers & Pages → Create application → Create Worker** (có thể tên nút là Deploy Hello World). Đặt tên `wedding-share-preview` và tạo Worker.
4. Chọn **Edit code**. Dán **toàn bộ** `cloudflare/share-preview-worker.js`, thay code mặc định. Chọn **Deploy**.
5. Mở Worker → **Settings → Domains & Routes → Add → Route**.
6. Chọn zone `bidtech.id.vn`, route `bidtech.id.vn/*`. Chọn **Route**, không chọn Custom Domain: website gốc vẫn là GitHub Pages. Nếu có lựa chọn failure mode, chọn **Fail open** để giữ website hoạt động khi Worker vượt hạn mức.
7. Cloudflare → **Caching → Configuration → Purge Cache → Custom Purge**: xóa cache của trang chủ và link thiệp đang thử. Nếu đã tạo Cache Rule/Everthing cho HTML, cho trang `/` **Bypass cache**. Giữ cache ảnh/JS/CSS bình thường.

Không cần thêm secret, thay nameserver, đổi Supabase hoặc tắt WAF/Bot Protection để cài Worker.

## Kiểm tra sau khi cài

Mở đúng link `https://bidtech.id.vn/?i=L6oGMVhC`. View Source phải có:

```html
<meta property="og:url" content="https://bidtech.id.vn/?i=L6oGMVhC" />
```

HTML trả header `x-wedding-share: per-invitation-v1`. Khi mô phỏng yêu cầu Range trên trang `/`, Worker sẽ xin toàn bộ HTML từ origin và trả 200 nếu origin trả đầy đủ 200. Không tự đổi một phản hồi 206 chưa đầy đủ thành 200.

Dán **đúng link có mã khách** vào Meta Sharing Debugger → Thu thập lại. URL chính tắc phải giữ `?i=L6oGMVhC`; mã khách khác phải có URL chính tắc khác. Sau đó thử lại trong tin nhắn mới. Không cần thay `fb:app_id` nếu không có App ID thật.

## Khi Meta vẫn không đọc được

Vào Cloudflare → Security → Events, bấm Thu thập lại trong Meta rồi đối chiếu sự kiện cùng thời điểm. Chỉ xử lý ngoại lệ nếu có bằng chứng yêu cầu Meta bị chặn/challenge; không tắt bảo vệ toàn website và không miễn kiểm tra chỉ dựa trên user-agent có thể giả mạo. Nếu metadata/ảnh đã được Meta đọc đủ nhưng Messenger vẫn không hiện, Worker không thể ép Messenger hiển thị.

## Hoàn tác

Xóa route `bidtech.id.vn/*` khỏi Worker để quay về GitHub Pages trực tiếp. Giữ nguyên DNS origin. Mã source này nằm ngoài bundle React, push GitHub không tự deploy Worker.
