# Trackly — Quản lý ứng tuyển

Ứng dụng cá nhân giúp theo dõi đơn ứng tuyển, trạng thái, ghi chú, lịch phỏng vấn và việc cần làm. Không có màn hình đăng nhập; ứng dụng tự tạo một phiên Supabase anonymous trong nền.

## Thiết lập Supabase

1. Trong Supabase Dashboard, mở **Authentication → Providers → Anonymous Sign-Ins** và bật anonymous sign-ins.
2. Mở **SQL Editor**, chạy lần lượt các file trong thư mục `supabase/migrations` theo thứ tự tên file.
3. Sao chép `.env.example` thành `.env.local` và điền URL cùng publishable key của dự án. Workspace hiện tại đã có sẵn `.env.local` cho dự án được cấu hình.

Khi deploy, thêm hai biến sau vào phần Environment Variables của nền tảng hosting rồi build/deploy lại:

Với Vercel, dùng:

```ini
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Hãy gán biến cho môi trường **Production** rồi redeploy, vì các giá trị `NEXT_PUBLIC_` được nhúng tại thời điểm build. Không sử dụng service role key tại đây.

Ứng dụng dùng một workspace cá nhân chung để dữ liệu có thể xuất hiện trên cả máy local và bản deploy Vercel mà không cần màn hình đăng nhập. Ứng dụng đồng thời giữ bản sao trong `localStorage`, vì vậy vẫn hoạt động nếu Supabase hoặc mạng tạm thời không khả dụng.

> Vì không có đăng nhập, mọi người có quyền truy cập URL ứng dụng đều có thể đọc và thay đổi workspace. Không chia sẻ URL deployment nếu dữ liệu cần được giữ riêng tư.

## Chạy dự án

Yêu cầu Node.js 20 trở lên.

```bash
npm install
npm run dev
```

Mở `http://localhost:5173`.

Kiểm tra bản production:

```bash
npm run lint
npm run build
npm run start
```

## Cấu trúc route

Dự án sử dụng Next.js App Router. Mỗi URL được khai báo bằng thư mục riêng trong `app/`, gồm dashboard, calendar, danh sách công việc (`/tasks`), tài khoản và các route danh sách/tạo/chi tiết/sửa đơn ứng tuyển.
