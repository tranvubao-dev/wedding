# Kết nối Supabase

Source đã tích hợp Supabase, nhưng bạn cần tạo dự án và cấu hình các bước bên dưới. Không cần chuyển website khỏi GitHub Pages.

## 1. Tạo dự án

Đăng nhập https://supabase.com/dashboard và tạo New project. Lưu mật khẩu database riêng. Chờ dự án khởi tạo xong.

## 2. Tạo bảng và phân quyền

Mở SQL Editor → New query. Sao chép toàn bộ `supabase/schema.sql` trong source, dán vào và nhấn Run.

SQL tạo bảng `wedding_guests`, bảng tài khoản quản trị và các hàm đọc/gửi dữ liệu. Khách không thể đọc RSVP, xóa khách hoặc sửa bảng trực tiếp. Người giữ link thiệp ngắn có thể gửi/cập nhật phản hồi cho đúng thiệp đó. Bức tường công khai chỉ nhận id, tên, lời chúc và ngày gửi.

## 3. Tạo tài khoản quản trị

Trong Authentication → Users, dùng Add user → Create new user, nhập email và mật khẩu của bạn. Xác nhận email tài khoản (Auto Confirm nếu dashboard có tùy chọn).

Sao chép User UID của tài khoản vừa tạo. Mở SQL Editor và chạy câu dưới đây, thay UUID bằng UID thực tế:

```sql
insert into public.wedding_admins(user_id)
values ('THAY_BANG_USER_UID')
on conflict do nothing;
```

Chỉ thêm UID của người được phép quản trị. Tài khoản đăng ký thông thường không tự có quyền admin. Có thể tắt Allow new users to sign up trong Authentication vì website không cần đăng ký công khai.

## 4. Lấy thông tin kết nối

Trong hộp Connect hoặc Settings → API Keys, lấy Project URL và publishable key (`sb_publishable_...`). Khóa `anon` legacy cũng được SDK hỗ trợ. Không sử dụng secret key hoặc `service_role` trong website.

### Chạy tại máy

Tạo `.env.local` ở thư mục gốc dự án, dựa trên `.env.example`:

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Chạy `npm ci`, sau đó `npm run dev`. Nếu đang chạy dev thì tắt và mở lại sau khi sửa `.env.local`.

### Chạy trên GitHub Pages

Mở repository → Settings → Secrets and variables → Actions:

1. Tab Variables → New repository variable: tên `VITE_SUPABASE_URL`, giá trị là Project URL.
2. Tab Secrets → New repository secret: tên `VITE_SUPABASE_PUBLISHABLE_KEY`, giá trị là publishable key.
3. Push source lên `main` hoặc chạy lại workflow Deploy Wedding Vite Site.

Hai giá trị này được đưa vào website lúc build, không phải lúc mở trang. Khi đổi cấu hình phải chạy build/deploy lại. Publishable key là khóa được phép xuất hiện trong trình duyệt; quyền bảo vệ dữ liệu nằm ở SQL/RLS.

## 5. Kiểm tra sau khi deploy

- Mở website, gửi một RSVP và lời chúc. Thông báo thành công chỉ xuất hiện sau khi Supabase đã nhận dữ liệu.
- Mở trình duyệt khác: lời chúc xuất hiện sau khi tải lại hoặc tối đa khoảng 30 giây.
- Bấm biểu tượng người dùng ở góc phải, đăng nhập email/mật khẩu đã tạo. Mở Quản Lý Khách để xem phản hồi.
- Đăng xuất: danh sách RSVP không còn được tải về cho khách.
- Thử tài khoản không nằm trong `wedding_admins`: không được vào quản trị.

## Cách lưu dữ liệu

Với link `?i=...`, RSVP và lời chúc cập nhật vào cùng khách mời đã tạo. Gửi lại hoặc mở cùng link trên thiết bị khác không tạo thêm dòng. Gửi lời chúc riêng không thay đổi trạng thái/số người tham dự; RSVP bỏ trống lời chúc giữ lại lời chúc đã có. Tên được cập nhật theo nội dung khách nhập, còn nhóm nhà trai/nhà gái và mã thiệp được giữ nguyên.

Link chung và link cũ chỉ có tên (`?to=...`) vẫn tạo phản hồi độc lập vì không có mã để chứng minh phản hồi thuộc thiệp nào. Website không ghép theo tên: nhiều khách có thể trùng tên. Nên dùng Copy Link trong quản trị để gửi mã thiệp ngắn.

Tên và nội dung lời chúc được công khai ngay, có thông báo tại biểu mẫu. Admin có thể xóa bản ghi không phù hợp. Dữ liệu khách/lời chúc mẫu và dữ liệu localStorage cũ không được tự tải lên Supabase. Màu giao diện vẫn lưu cục bộ. Lượt tim lời chúc được lưu chung trên Supabase sau khi áp dụng migration bên dưới.

Danh sách admin tải tối đa 1000 dòng mới nhất; bức tường tải tối đa 200 lời chúc mới nhất. Kết nối được làm mới mỗi 30 giây, không dùng Realtime subscriptions.

Endpoint gửi phản hồi là công khai để khách không cần tài khoản. SQL giới hạn độ dài và số người (tối đa 20), nhưng chưa có CAPTCHA hoặc giới hạn tốc độ theo IP. Có thể bổ sung Edge Function/CAPTCHA nếu cần chống spam.

Nếu website báo chưa kết nối, kiểm tra hai biến môi trường và deploy lại. Nếu gửi lỗi, kiểm tra đã chạy SQL và dự án Supabase đang hoạt động. Không có chế độ giả báo thành công bằng localStorage khi backend bị lỗi.

## Bổ sung lượt tim dùng chung (database đã tạo trước đây)

1. Mở SQL Editor trong dự án Supabase.
2. Sao chép toàn bộ `supabase/migrations/20261109_wish_likes.sql`, dán vào một query mới và nhấn Run. File này chỉ bổ sung bảng/hàm cho lượt tim, không xóa khách hoặc lời chúc hiện tại; có thể chạy lại.
3. Deploy lại source và tải lại website.
4. Thử cùng một lời chúc trên hai trình duyệt: mỗi trình duyệt thả tim một lần, tổng sẽ là 2; bấm lại để bỏ tim. Tải lại trang phải giữ trạng thái và tổng. Trình duyệt khác cập nhật sau tối đa khoảng 15 giây hoặc khi quay lại tab.

Dự án mới chạy `supabase/schema.sql` đã có đầy đủ phần này, không cần chạy thêm migration.

Lượt tim nhận diện theo UUID ngẫu nhiên lưu trên trình duyệt, không bắt khách đăng nhập. Mỗi trình duyệt được tính một tim cho một lời chúc. Xóa dữ liệu trình duyệt, dùng ẩn danh hoặc đổi thiết bị sẽ tạo danh tính mới; đây không phải xác minh số người duy nhất. Khi trình duyệt chặn lưu trữ, mã chỉ tồn tại trong bộ nhớ đến lúc tải lại trang.

Bảng `wedding_wish_likes` không cho khách đọc danh tính người thả tim hoặc sửa dữ liệu trực tiếp. Các hàm RPC trả tổng và trạng thái của mã trình duyệt hiện tại. Gửi lại cùng thao tác không cộng trùng. Xóa lời chúc sẽ tự xóa các tim liên quan.

Các số tim mẫu và tim cũ trong localStorage không được nhập vào tổng mới vì không thể xác minh. Nếu chưa chạy SQL hoặc backend lỗi, nút không báo thành công giả; trang hiển thị thông báo và nút Thử lại.

## Mã thiệp ngắn 8 ký tự

Nếu database đã được tạo trước khi có tính năng này:

1. Mở Supabase → SQL Editor.
2. Sao chép toàn bộ `supabase/migrations/20261109_short_invitations.sql` và nhấn Run. Migration chỉ thêm bảng/hàm, không thay đổi tên, RSVP hay lời chúc hiện tại.
3. Deploy source mới. Kiểm tra `sharing.baseUrl` trong `src/config.ts` đúng tên miền đã deploy, ví dụ `https://bidtech.id.vn/`.
4. Đăng nhập admin → Quản Lý Khách → bấm Copy Link trên một khách. Link có dạng `https://bidtech.id.vn/?i=Ab3xK9pQ`.

Mã được tạo khi admin sao chép lần đầu; bấm lại vẫn nhận cùng mã. Không cần tạo lại khách cũ. Nếu trình duyệt chặn clipboard sau khi chờ backend, link đã tạo sẽ hiển thị trong ô Link thiệp ngắn để chọn và sao chép thủ công.

Khách mở link sẽ nhận tên và nhóm từ Supabase. Chỉ người có mã được tra tên/nhóm của thiệp đó; hàm không trả RSVP hoặc lời chúc. Khách không được xem bảng mã hoặc tạo mã. Link phụ thuộc kết nối Supabase. Mã sai/đã xóa hiện thông báo và nút Thử lại. Khi xóa khách trong quản trị, link của khách đó bị vô hiệu.

Các link cũ `?to=...&group=...` hoặc `?to=...&g=b` vẫn hoạt động. Link ngắn dùng query `?i=` để hoạt động trên GitHub Pages mà không cần cấu hình chuyển hướng đường dẫn. Không cần subdomain riêng cho từng khách. Tên miền riêng và mã gọn giúp dễ đọc, nhưng không bảo đảm ứng dụng nhắn tin không hiển thị cảnh báo; hãy gửi kèm lời mời và tên của bạn để người nhận nhận biết.

Dự án mới chỉ cần chạy `supabase/schema.sql`, đã bao gồm mã thiệp và lượt tim.

## Sửa RSVP/lời chúc tạo trùng khách từ link thiệp

1. Với database đã có mã thiệp ngắn, mở Supabase → SQL Editor và chạy toàn bộ [20261207_invitation_responses.sql](supabase/migrations/20261207_invitation_responses.sql). Nếu chưa có mã thiệp ngắn, chạy migration ở mục trên trước.
2. Deploy frontend mới sau khi SQL chạy thành công. Không cần tạo lại các mã thiệp đã gửi.
3. Mở một link `?i=...`, xác nhận tham dự rồi gửi lời chúc riêng. Trong quản trị phải vẫn chỉ có một dòng cho thiệp này, giữ đúng số người và cùng link ban đầu. Thử lại từ trình duyệt khác với cùng link.

Migration có thể chạy lại, không xóa/gộp dữ liệu hiện có. Nếu chưa cài SQL hoặc mã thiệp đã bị xóa, gửi phản hồi sẽ báo lỗi; ứng dụng không chuyển sang tạo dòng mới.

Các dòng trùng đã phát sinh trước bản sửa cần đối chiếu thủ công trước khi gộp, đặc biệt nếu có RSVP, lời chúc, lượt tim hoặc link đã gửi. Không tự xóa/gộp theo tên vì có thể là hai khách khác nhau. Nên sao lưu dữ liệu trước khi xử lý.
