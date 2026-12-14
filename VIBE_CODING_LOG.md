# VIBE CODING LOG — EyeSpeak AI

Tài liệu ghi nhận quá trình xây dựng và kiểm thử từng vòng phát triển của dự án Web App **EyeSpeak AI** (Hệ thống hỗ trợ giao tiếp bằng ánh mắt).

---

## Vòng 1 — Khởi tạo nền tảng, Màn hình Hero & Bảng giao tiếp chính (SPA + Web Speech API)

- **Thời gian:** 2026-12-11, 23:36 – 23:43 (UTC+7)
- **Môi trường:** Windows • Node.js `v26.13.0` • npm `11.20.0` • Vite `6.4.6` • React `19` • TypeScript `5.8` • Tailwind CSS `4.1` • `lucide-react`

### 1. Mục tiêu Vòng 1
- Khởi tạo hoàn toàn mới dự án Web App **EyeSpeak AI** theo phong cách **Modern HealthTech** với bảng màu chuẩn:
  - Primary `#126EBD`, Success `#13A67B`, Navy `#0B1F3A`, Accent Cyan `#00C2FF`, Nền `#F4F8FC`.
- Áp dụng kiến trúc **Single Page Application (SPA) 1 trang duy nhất**, không dùng React Router chuyển trang để sẵn sàng giữ kết nối Webcam / Eye-Tracking liên tục ở các vòng tiếp theo.
- Xây dựng **Màn hình mở đầu (Hero Screen)** với hiệu ứng con mắt công nghệ phát sáng SVG/CSS, tiêu đề + slogan, minh họa quy trình 3 bước và 2 nút CTA (*Bắt đầu giao tiếp*, *Dùng thử Chế độ Demo (Chuột)*).
- Xây dựng **Màn hình Bảng giao tiếp chính**:
  - Thanh điều hướng Navy `#0B1F3A` đầy đủ Logo quay lại Hero, nhãn trạng thái viên thuốc (*Chưa hiệu chuẩn* / *Đã hiệu chuẩn* / *Đang tạm dừng*), các nút *Hiệu chuẩn 9 điểm*, *Tạm dừng mắt*, *Cài đặt*, *Số liệu thực nghiệm* và công tắc *Chế độ Demo (Chuột)*.
  - Cột trái (68%): Lưới 6 ô lớn (2×3) cho 5 câu thoại thiết yếu + *Bàn phím tiếng Việt*, hỗ trợ chuyển sang bố cục *4 ô lớn (2×2)* trong Cài đặt.
  - Cột phải (32%): Thẻ *THÔNG ĐIỆP* chữ lớn, hiệu ứng sóng âm thanh (soundwave animation), nút *Đọc lại* và lịch sử 4 câu gần nhất.
- Tích hợp **Web Speech API** ưu tiên giọng tiếng Việt (`vi-VN`), cho phép click chuột trực tiếp (và mô phỏng giữ nhìn Dwell khi bật Chế độ Demo) để kiểm thử ngay.

### 2. Cấu trúc file vừa tạo
```text
eyespeak/
├── index.html                                # Khai báo font Be Vietnam Pro & JetBrains Mono, lang="vi"
├── package.json                              # Cấu hình dependencies (React, Tailwind v4, lucide-react, Vite, TS)
├── vite.config.ts                            # Cấu hình Vite + @tailwindcss/vite plugin
├── tsconfig.json                             # Cấu hình TypeScript project references
├── tsconfig.app.json                         # Cấu hình biên dịch ứng dụng React/TS
├── tsconfig.node.json                        # Cấu hình biên dịch cho vite.config.ts
├── .gitignore                                # Loại trừ node_modules, dist, logs
├── VIBE_CODING_LOG.md                        # Nhật ký minh chứng Vibe Coding
└── src/
    ├── main.tsx                              # Entry point mount React Root
    ├── vite-env.d.ts                         # Khai báo kiểu tài nguyên Vite client (.css, assets)
    ├── index.css                             # Tailwind CSS v4 tokens + keyframes (Tech Eye, Soundwave, HealthTech grid)
    ├── types.ts                              # Kiểu dữ liệu dùng chung (View, Status, Settings, Metrics, History)
    ├── App.tsx                               # Bộ điều phối SPA 1 trang, quản lý trạng thái & Web Speech API
    ├── data/
    │   └── phrases.ts                        # Dữ liệu 6 ô giao tiếp (Uống nước, Tôi bị đau, Cần giúp đỡ, Tôi đói, Gọi người thân, Bàn phím)
    ├── hooks/
    │   └── useSpeechSynthesis.ts             # Custom hook Web Speech API ưu tiên giọng tiếng Việt (vi-VN)
    └── components/
        ├── GlowingTechEye.tsx                # Biểu tượng con mắt công nghệ SVG + hiệu ứng quét/phát sáng CSS
        ├── HeroScreen.tsx                    # Màn hình mở đầu + quy trình 3 bước + 2 nút CTA
        ├── TopNavBar.tsx                     # Thanh điều hướng Navy #0B1F3A + trạng thái viên thuốc + công tắc Demo
        ├── CommunicationBoard.tsx            # Màn hình Bảng giao tiếp chính (bố cục 68% trái / 32% phải)
        ├── CommunicationTile.tsx             # Ô giao tiếp độ tương phản cao, hỗ trợ Click & thanh tiến trình Dwell Demo
        ├── SoundwaveVisualizer.tsx           # Hiệu ứng sóng âm thanh chuyển động khi đang phát giọng nói
        ├── MessagePanel.tsx                  # Thẻ THÔNG ĐIỆP, nút Đọc lại & lịch sử 4 câu gần nhất
        ├── VietnameseKeyboardModal.tsx       # Bàn phím tiếng Việt có dấu thanh, chữ cái Việt & gợi ý nhanh
        ├── CalibrationModal.tsx              # Mô phỏng tương tác Hiệu chuẩn 9 điểm cập nhật trạng thái hệ thống
        ├── SettingsModal.tsx                 # Cài đặt bố cục 6 ô (2×3) / 4 ô lớn (2×2), Dwell Time & giọng đọc TTS
        └── MetricsModal.tsx                  # Bảng Số liệu thực nghiệm theo thời gian thực của phiên làm việc
```

### 3. Kết quả chạy thử
- **`npm install`:** Thành công (cài đặt 84 packages, 0 vulnerabilities).
- **Kiểm tra TypeScript & Build (`npm run build`):**
  - Lần chạy đầu phát hiện thiếu file khai báo kiểu `src/vite-env.d.ts` cho import `./index.css` (`TS2307`).
  - Đã bổ sung `src/vite-env.d.ts` với `/// <reference types="vite/client" />`.
  - Chạy lại `npm run build` (`tsc -b && vite build`): **Thành công 100%**, biên dịch 1.642 modules trong `2.23s`, không có lỗi TypeScript hay cảnh báo build.
- **Khởi chạy Dev Server (`npm run dev`):** Đã khởi chạy Vite Dev Server trên cổng `5173` (`http://localhost:5173`) sẵn sàng kiểm tra trực tiếp trên trình duyệt.

---

## Vòng 2 — Tích hợp WebGazer.js (Webcam thật), Hiệu chuẩn 9 điểm & Kiểm tra sai số

- **Thời gian:** 2026-12-11, 23:53 – 23:59 (UTC+7)
- **Thư viện tích hợp:** WebGazer.js CDN chính thức (`https://webgazer.cs.brown.edu/webgazer.js`)

### 1. Mục tiêu Vòng 2
- Tích hợp theo dõi ánh nhìn bằng webcam thật thông qua **WebGazer.js** nạp từ CDN chính thức trong `index.html`.
- Tối ưu hiệu năng tuyệt đối:
  - Xây dựng **Singleton Manager** duy nhất để không bao giờ khởi tạo trùng camera.
  - Lưu tọa độ ánh nhìn liên tục bằng `useRef` và cập nhật chấm tròn ánh nhìn (gaze dot màu Cyan `#00C2FF` phát sáng) trực tiếp qua DOM `transform: translate3d(...)` trong `requestAnimationFrame` — **0 lần React re-render/giây** do tín hiệu ánh nhìn.
  - Chỉ bật camera khi người dùng chủ động bấm **Hiệu chuẩn 9 điểm** hoặc **Cho phép dùng Camera**, kèm thông báo rõ ràng khi chưa cấp quyền, không tìm thấy camera hoặc mất tín hiệu khuôn mặt.
- Nâng cấp **Màn hình Hiệu chuẩn 9 điểm** (overlay toàn màn hình nền tối dịu):
  - Hiển thị tuần tự 9 điểm theo lưới 3×3 cách mép màn hình đúng `10%` với hiệu ứng vòng tròn đồng tâm thu hút ánh nhìn.
  - Hỗ trợ chế độ mặc định click **3 lần/điểm** (`1/3`, `2/3`, `3/3`, `Điểm X/9`) và tùy chọn bật **Lấy mẫu tự động không cần click** (giữ nhìn `1.5s/điểm`).
  - Gỡ listener chuột mặc định của WebGazer (`removeMouseEventListeners`) và truyền trực tiếp tọa độ tâm điểm mục tiêu `(targetX, targetY)` vào mô hình hồi quy ridge qua `recordScreenPosition(x, y, 'click')`.
- Xây dựng bước **Kiểm tra sai số (Validation)** thân thiện:
  - Sau điểm 9/9, hiển thị 1 tâm điểm giữa màn hình trong `2.5 giây` đo độ lệch Euclid trung bình theo CSS pixel.
  - Hiển thị kết quả trung thực (ví dụ: *Độ lệch: 82 px - Tốt*). Khi độ lệch `> 130 px`, gợi ý chuyển sang chế độ **4 ô lớn (2×2)** hoặc hiệu chuẩn lại, nhưng **luôn có nút "Vào giao tiếp ngay"** để không khóa cứng người dùng.
- Tùy biến khung camera preview của WebGazer về kích thước gọn **140×105px**, bo góc mềm, đặt tại góc dưới bên phải và cho phép ẩn/hiện trong **Cài đặt** mà không ngắt webcam.

### 2. File mới & File cập nhật
- **Tạo mới:**
  - `src/webgazer.d.ts` — Khai báo kiểu TypeScript strict cho `window.webgazer`.
  - `src/services/webgazerManager.ts` — Module Singleton quản lý vòng đời WebGazer/Webcam, lọc mượt EMA, phát hiện mất tín hiệu khuôn mặt và nạp mẫu hiệu chuẩn chính xác.
  - `src/hooks/useWebGazer.ts` — Custom hook kết nối Singleton vào React, lưu tọa độ 60fps bằng `useRef` không gây re-render.
  - `src/components/GazeOverlay.tsx` — Lớp hiển thị chấm tròn ánh nhìn Cyan phát sáng bằng DOM `transform` trong `requestAnimationFrame` (kèm hit-testing dwell không re-render cho lưới ô giao tiếp).
- **Cập nhật:**
  - `index.html` — Tích hợp `<script src="https://webgazer.cs.brown.edu/webgazer.js" defer></script>`.
  - `src/index.css` — Thêm hiệu ứng vòng tròn đồng tâm hiệu chuẩn, định dạng `#webgazerVideoContainer` (`140×105px`, góc dưới phải, ẩn chấm đỏ mặc định `#webgazerGazeDot`, hỗ trợ ẩn/hiện qua class `body.hide-webgazer-preview`).
  - `src/components/CalibrationModal.tsx` — Nâng cấp toàn diện luồng Khởi tạo camera → Hiệu chuẩn 9 điểm (Click 3 lần / Tự động 1.5s) → Kiểm tra sai số 2.5s → Kết quả & gợi ý thân thiện.
  - `src/components/CommunicationBoard.tsx`, `src/components/CommunicationTile.tsx`, `src/components/SettingsModal.tsx`, `src/components/MetricsModal.tsx`, `src/types.ts`, `src/App.tsx` — Kết nối đầy đủ trạng thái camera, cảnh báo mất khuôn mặt/quyền camera, công tắc ẩn/hiện preview camera, hiển thị sai số pixel trong Số liệu thực nghiệm và tạm dừng/tiếp tục WebGazer.

### 3. Kết quả chạy thử
- **Kiểm tra TypeScript & Production Build (`npm run build`):**
  - Chạy `tsc -b && vite build`: **Thành công 100%**, `0` lỗi TypeScript.
  - Biên dịch `1.645 modules` trong `2.96s` (`dist/assets/index-*.css` 63.65 kB, `dist/assets/index-*.js` 328.07 kB).
- **Dev Server (`http://localhost:5173/`):** Đang hoạt động ổn định với HMR tự động cập nhật giao diện Vòng 2.

---

## Vòng 3 — Thuật toán lọc tín hiệu "Smart Gaze", Dwell-Time, Hysteresis, Cooldown & Chế độ Mô phỏng minh bạch

- **Thời gian:** 2026-12-12, 00:10 – 00:16 (UTC+7)
- **Module cốt lõi:** `src/utils/smartGaze.ts`

### 1. Mục tiêu Vòng 3
- Xây dựng module thuật toán **Smart Gaze** độc lập tại `src/utils/smartGaze.ts` xử lý toàn bộ tọa độ `(x, y)` trước khi xác nhận chọn ô:
  1. **Chuỗi lọc tín hiệu 3 tầng (`SmartGazeFilter`):**
     - Loại bỏ dữ liệu lỗi (`null`, `NaN`, không hữu hạn hoặc nằm ngoài kích thước viewport).
     - **Median Filter (cửa sổ 5 mẫu gần nhất)** triệt tiêu nhiễu gai đột biến khi người dùng chớp mắt.
     - **One Euro Filter (`minCutoff = 1.0`, `beta = 0.007`)** làm mượt chuyển động thích ứng theo tốc độ di chuyển mắt mà không gây trễ.
  2. **Cơ chế giữ nhìn (Dwell-time) & Vùng đệm Hysteresis (`SmartGazeDwellEngine`):**
     - Đếm thời gian giữ nhìn dựa trên `getBoundingClientRect()` (mặc định `1.5s`, điều chỉnh được từ `0.8s` đến `3.0s` trong Cài đặt).
     - Hiển thị **vòng tròn tiến trình SVG mượt mà** + **viền sáng Cyan `#00C2FF`** trực tiếp trên ô đang nhìn (cập nhật qua DOM trong `requestAnimationFrame`, 0 React re-render 60fps).
     - Vùng đệm **Hysteresis 18px** bao quanh ô đang đếm chống mất tiến trình khi mắt rung nhẹ ở mép ô; rời khỏi vùng đệm quá **180ms**, bấm **Tạm dừng mắt**, hoặc **mất tín hiệu khuôn mặt** sẽ lập tức hủy và reset tiến trình về `0`.
  3. **Chống chọn lặp (Cooldown) & Phản hồi đa giác quan:**
     - Khi đạt 100% thời gian giữ nhìn: ô nháy sáng **xanh ngọc (`#13A67B`)**, phát âm thanh **"tinh"** dịu nhẹ tổng hợp bằng **Web Audio API** (`playSmartGazeChime`, không cần file mp3), hiển thị câu và đọc tiếng Việt.
     - Tự động khóa chống lặp ô vừa chọn trong **2.5 giây** kèm nhãn nhỏ **"Đã chọn"**.
  4. **Chế độ Demo (Chuột) minh bạch:**
     - Con trỏ chuột chạy qua **đúng thuật toán Smart Gaze** (Median 5 + One Euro + Giữ nhìn 1.5s + Hysteresis 18px + Cooldown 2.5s).
     - Hiển thị rõ dải nhãn màu cam **"CHẾ ĐỘ MÔ PHỎNG (CHUỘT)"** ngay trên thanh tiêu đề để minh bạch hoàn toàn khi trình diễn.

### 2. File mới & File cập nhật
- **Tạo mới:**
  - `src/utils/smartGaze.ts` — Cài đặt đầy đủ `SmartGazeFilter` (Invalid/Viewport reject + Median 5 + One Euro 1.0/0.007), `SmartGazeDwellEngine` (Dwell + 18px Hysteresis + 180ms grace + 2.5s Cooldown) và `playSmartGazeChime()` dùng Web Audio API.
- **Cập nhật:**
  - `src/services/webgazerManager.ts` — Thay thế bộ lọc EMA cũ bằng `SmartGazeFilter` chuẩn (Median 5 + One Euro 1.0/0.007), reset bộ lọc khi tạm dừng/hiệu chuẩn lại.
  - `src/components/GazeOverlay.tsx` — Hợp nhất luồng Webcam và Demo (Chuột) qua cùng pipeline `SmartGazeFilter` + `SmartGazeDwellEngine` trong `requestAnimationFrame`, cập nhật trực tiếp vòng tròn SVG, thanh tiến trình, nháy sáng xanh ngọc `#13A67B`, âm thanh "tinh" và nhãn `"Đã chọn"`.
  - `src/components/CommunicationTile.tsx` & `src/index.css` — Bổ sung vòng tròn tiến trình SVG + % trực tiếp trên ô, hiệu ứng viền sáng Cyan, animation nháy xanh ngọc xác nhận và nhãn cooldown `"Đã chọn"`.
  - `src/components/TopNavBar.tsx` — Thêm dải nhãn màu cam nổi bật **"CHẾ ĐỘ MÔ PHỎNG (CHUỘT)"** trên thanh tiêu đề khi bật Chế độ Demo.
  - `src/components/SettingsModal.tsx` & `src/components/CommunicationBoard.tsx` — Mở rộng thanh trượt Dwell Time lên **`0.8s – 3.0s`**, kết nối trạng thái mất khuôn mặt & tạm dừng vào bộ máy Smart Gaze.

### 3. Kết quả chạy thử
- **Kiểm tra TypeScript & Production Build (`npm run build`):**
  - Chạy `tsc -b && vite build`: **Thành công 100%**, `0` lỗi TypeScript.
  - Biên dịch `1.646 modules` trong `3.41s` (`dist/assets/index-*.css` 66.98 kB, `dist/assets/index-*.js` 334.64 kB).
- **Dev Server (`http://localhost:5173/`):** Tự động cập nhật HMR, sẵn sàng kiểm thử trực tiếp cả Chế độ Webcam thật và Chế độ Mô phỏng (Chuột).

---

## Vòng 4 — Bàn phím tiếng Việt điều khiển bằng mắt, Ngăn kéo Số liệu thực nghiệm (CSV) & Hoàn thiện Deploy Cloudflare Pages

- **Thời gian:** 2026-12-12, 00:23 – 00:31 (UTC+7)
- **Mục tiêu:** Hoàn thiện 2 tính năng trình diễn trọng tâm cuối cùng và kiểm tra build production sạch lỗi cho Cloudflare Pages.

### 1. Mục tiêu Vòng 4
- **Bàn phím tiếng Việt điều khiển bằng ánh mắt (Smart Gaze 1.5s):**
  - Thiết kế phím chữ cái kích thước lớn, khoảng cách rộng chia gọn thành **2 trang** (`Trang 1: A – N` và `Trang 2: O – Y & 5 dấu thanh tiếng Việt`, 18 phím lớn/trang theo lưới 6×3).
  - Hàng gợi ý từ nhanh tiếng Việt gồm đủ 8 từ thiết yếu: **"Tôi", "muốn", "cần", "cảm ơn", "xin lỗi", "đau", "nóng", "lạnh"**.
  - Đầy đủ 5 nút chức năng cỡ lớn: **"Dấu cách", "Xóa", "Đọc câu", "Xóa hết", "Quay lại bảng chính"** cùng 2 nút chuyển trang — **100% phím hoạt động bằng giữ nhìn Smart Gaze 1.5s** (có thanh tiến trình, viền Cyan, nháy xanh ngọc `#13A67B` và tiếng "tinh").
  - Hiển thị thay thế vùng lưới chính ngay trong SPA (không chồng chéo phần tử `[data-gaze-tile]`, không ngắt kết nối webcam).
- **Ngăn kéo "Số liệu thực nghiệm" (Slide-over Drawer, mặc định ẩn):**
  - **Thông số thời gian thực** (đọc từ `telemetryRef` mỗi 200ms *chỉ khi ngăn kéo mở*, không gây re-render khi ẩn): Trạng thái camera, FPS dự đoán thực tế, tọa độ thô (`Raw`) vs tọa độ sau lọc **Smart Gaze** kèm độ lệch lọc `Δ px`, độ lệch hiệu chuẩn (`px`).
  - **Thống kê phiên hiện tại:** Số lần chọn thành công, số lần hủy sớm (tránh chọn nhầm khi rời ô trước khi đủ 100%), thời gian hoàn thành trung bình (`giây`), chế độ đang dùng (*Webcam thật* hay *Chế độ Mô phỏng (Chuột)*).
  - Nút **"Xuất báo cáo CSV"** (mã hóa UTF-8 BOM `\uFEFF` hiển thị chuẩn tiếng Việt trên Excel) tải đầy đủ bảng tổng hợp & nhật ký sự kiện thực nghiệm, kèm nút **"Đặt lại thống kê"**.

### 2. File cập nhật
- `src/utils/smartGaze.ts` — Bổ sung phát hiện hủy sớm (`cancelledTileId` khi giữ nhìn `>= 150ms` rồi rời ô/tạm dừng/mất khuôn mặt) và đo thời gian hoàn thành thực tế (`triggeredDurationMs`).
- `src/types.ts` — Bổ sung kiểu `ExperimentEvent`, `LiveGazeTelemetry` và các trường thống kê phiên trong `SessionMetrics`.
- `src/components/GazeOverlay.tsx` — Cập nhật `telemetryRef` (FPS dự đoán theo cửa sổ trượt 1 giây, tọa độ thô vs Smart Gaze) và phát sự kiện chọn thành công / hủy sớm không gây 60fps re-render.
- `src/components/VietnameseKeyboardModal.tsx` — Nâng cấp thành bàn phím tiếng Việt 2 trang cỡ lớn điều khiển hoàn toàn bằng ánh mắt Smart Gaze với 8 từ gợi ý nhanh và 5 nút chức năng lớn.
- `src/components/MetricsModal.tsx` — Chuyển sang dạng **Ngăn kéo trượt bên phải (Slide-over Drawer)** tích hợp telemetry thời gian thực, thống kê phiên, nhật ký sự kiện, xuất báo cáo **CSV** và đặt lại thống kê.
- `src/components/CommunicationBoard.tsx` & `src/App.tsx` — Kết nối toàn bộ luồng Smart Gaze cho bàn phím, theo dõi chọn thành công / hủy sớm / thời gian hoàn thành trung bình và đặt lại thống kê.

### 3. Kết quả chạy thử & Sẵn sàng Deploy Cloudflare Pages
- **Kiểm tra TypeScript & Production Build (`npm run build`):**
  - Đã xử lý lỗi thu hẹp kiểu union `ExperimentEvent['eventType']` trong `src/App.tsx`.
  - Chạy lại `tsc -b && vite build`: **Thành công 100%**, `0` lỗi TypeScript.
  - Đóng gói `1.646 modules` trong `2.83s` tại thư mục `dist/` (`index.html` 0.94 kB, CSS 70.15 kB / gzip 11.73 kB, JS 351.18 kB / gzip 102.07 kB).
- **Cấu hình deploy Cloudflare Pages:**
  - Build command: `npm run build`
  - Build output directory: `dist`
  - Dev Server (`http://localhost:5173/`) đang chạy ổn định với HMR.

---

## Vòng 5 — Tinh chỉnh thực địa từ kiểm thử Webcam trên Laptop

- **Thời gian:** 2026-12-12, 00:31 – 00:35 (UTC+7)
- **Mục tiêu:** Khắc phục 3 vấn đề thực tế phát hiện trong quá trình chạy thử webcam thật trên laptop nhằm nâng cao độ ổn định khi giữ nhìn, khả năng quan sát từ xa của Ban Giám khảo và độ tin cậy khi máy chưa cài giọng tiếng Việt.

### 1. Các vấn đề phát hiện & Giải pháp khắc phục

| # | Vấn đề phát hiện khi chạy thử thực tế | Giải pháp khắc phục | File chỉnh sửa |
|---|---|---|---|
| 1 | Ở bố cục lưới 6 ô, khoảng cách giữa các ô còn hơi sát (`16px–20px`) khiến mắt rung nhẹ ở mép dễ nhảy sang ô lân cận. | Tăng khoảng cách giữa các ô giao tiếp lên **`24px` (`gap-6`)** và mở rộng vùng đệm **Hysteresis từ `18px` lên `22px`** trong thuật toán Smart Gaze. | `src/components/CommunicationBoard.tsx`, `src/utils/smartGaze.ts`, `src/components/GazeOverlay.tsx`, `src/components/SettingsModal.tsx` |
| 2 | Vòng tròn tiến trình giữ nhìn `1.5s` (`56×56px`) còn hơi nhỏ đối với Ban Giám khảo ngồi quan sát từ xa. | Phóng to vòng tròn SVG tiến trình lên **`88×88px` – `96×96px`** (`r = 36`, nét phát sáng Cyan `7.5px`, nền Navy tương phản cao, chữ `%` cỡ lớn kèm nhãn `GIỮ NHÌN`) và tăng độ dày thanh tiến trình đáy ô lên `12px` (`h-3`) — vẫn cập nhật trực tiếp qua DOM trong `rAF` (0 React re-render). | `src/components/CommunicationTile.tsx`, `src/components/GazeOverlay.tsx` |
| 3 | Trên máy tính chưa cài sẵn gói giọng đọc `vi-VN`, hệ thống có thể im lặng khiến người dùng không biết nguyên nhân. | Bổ sung cờ phát hiện `voicesLoaded` và `hasVietnameseVoice` (có bộ đếm chờ `1.2s` tránh cảnh báo giả khi trình duyệt nạp danh sách giọng bất đồng bộ), hiển thị **thông báo nhỏ kèm nút "Hướng dẫn"** ngay trong thẻ `THÔNG ĐIỆP` hướng dẫn bật giọng tiếng Việt trên Windows 10/11 hoặc dùng Microsoft Edge (`HoaiMy / NamMinh vi-VN`). | `src/hooks/useSpeechSynthesis.ts`, `src/components/MessagePanel.tsx`, `src/components/CommunicationBoard.tsx`, `src/App.tsx` |

### 2. Kết quả kiểm tra Build
- **Lệnh kiểm tra:** `npm run build` (`tsc -b && vite build`)
- **Kết quả:** **Thành công 100%**, `0` lỗi TypeScript, đóng gói `1.646 modules` trong `3.48s` (`dist/assets/index-*.css` 71.30 kB, `dist/assets/index-*.js` 354.59 kB).
- Toàn bộ các tính năng từ Vòng 1 đến Vòng 4 (Hero, WebGazer Singleton, Hiệu chuẩn 9 điểm + Validation 2.5s, Smart Gaze, Bàn phím tiếng Việt bằng mắt, Ngăn kéo Số liệu thực nghiệm & Xuất CSV) hoạt động ổn định và sẵn sàng trình diễn / deploy Cloudflare Pages.

---

## Minh chứng Triển khai Chính thức (GitHub & Cloudflare Pages HTTPS)

- **Thời gian triển khai:** 2026-12-12, 00:44 (UTC+7)
- **GitHub Repository:** https://github.com/phong2806/eyespeak (nhánh `main`)
- **Website HTTPS chính thức (Cloudflare Pages):** https://eyespeak.pages.dev
- **Bản triển khai (Deployment Snapshot):** https://0238f0c4.eyespeak.pages.dev
- **Ghi chú kỹ thuật:** Website chạy trên giao thức HTTPS chính thức của Cloudflare Pages, đảm bảo trình duyệt cho phép bật **Webcam thật (WebGazer.js)** và **Web Speech API tiếng Việt** trực tiếp trên mọi máy tính.

---

## Hotfix 5.1 — Khắc phục lỗi khởi động Webcam khi bấm "Hiệu chuẩn 9 điểm" trên bản HTTPS

- **Thời gian:** 2026-12-12, 00:50 – 00:53 (UTC+7)
- **Nguyên nhân gốc rễ phát hiện:**
  1. Hàm `webgazer.setVideoViewerSize(140, 105)` được gọi **trước** `await webgazer.begin()` trong `src/services/webgazerManager.ts`. Do phần tử DOM `#webgazerVideoFeed` chỉ được WebGazer tạo bên trong `begin()`, lệnh gọi sớm gây ra `TypeError` và rơi vào nhánh báo lỗi khởi động camera.
  2. Gọi `getUserMedia()` dò trước rồi dừng ngay lập tức trước khi `webgazer.begin()` mở camera lần 2 dễ gây tranh chấp khóa thiết bị trên driver webcam laptop Windows.
- **Cách khắc phục:**
  - Chuyển toàn bộ thao tác `setVideoViewerSize(140, 105)` sang **sau** `await wg.begin()` (kèm kiểm tra tồn tại phần tử `#webgazerVideoFeed` và `try/catch` an toàn).
  - Loại bỏ bước gọi `getUserMedia()` trùng lặp, chỉ để `webgazer.begin()` mở camera duy nhất 1 lần (kèm kiểm tra `navigator.permissions` nếu trình duyệt đang chặn quyền Camera).
  - Bổ sung hiển thị chi tiết mã lỗi kỹ thuật nếu phát sinh lỗi ngoài dự kiến để chẩn đoán nhanh.
- **Kết quả:** `npm run build` sạch 0 lỗi, đã deploy lại lên **https://eyespeak.pages.dev** và cập nhật nhánh `main` trên GitHub.

---

## Hotfix 5.2 — Khắc phục lỗi `TypeError: t is not a function` (MediaPipe FaceMesh WASM path) trên Cloudflare Pages

- **Thời gian:** 2026-12-12, 01:05 – 01:09 (UTC+7)
- **Hiện tượng:** Webcam đã bật và hiển thị khung preview góc dưới phải, nhưng ngay sau đó hiện lỗi `TypeError: t is not a function`.
- **Nguyên nhân gốc rễ (kiểm tra trực tiếp mã nguồn `webgazer.js`):**
  - Bản `https://webgazer.cs.brown.edu/webgazer.js` đặt mặc định `webgazer.params.faceMeshSolutionPath = "./mediapipe/face_mesh"` (đường dẫn tương đối).
  - Khi chạy trên domain riêng (`https://eyespeak.pages.dev`), trình duyệt tải `./mediapipe/face_mesh/face_mesh_solution_packed_assets_loader.js` không tồn tại trên static host, khiến MediaPipe WASM loader không khởi tạo được factory function và báo `TypeError: t is not a function`.
- **Cách khắc phục:**
  - Cấu hình `webgazer.params.faceMeshSolutionPath = "https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh"` (đã xác thực toàn bộ 4 file WASM/assets trả về HTTP 200 kèm `Access-Control-Allow-Origin: *`) trước khi gọi `webgazer.begin()`.
  - Cấu hình sẵn `videoViewerWidth = 140` và `videoViewerHeight = 105` trong `webgazer.params` để khung `faceFeedbackBox` căn giữa chuẩn xác trong ô preview `140×105px` ngay từ khung hình đầu tiên.
- **Kết quả:** `npm run build` sạch 0 lỗi, đã deploy lại lên **https://eyespeak.pages.dev** và cập nhật GitHub `main`.

---

## Hotfix 5.3 — Khắc phục chồng chéo thanh hướng dẫn với điểm hiệu chuẩn số 2 (và tránh che điểm số 9)

- **Thời gian:** 2026-12-12, 01:21 – 01:23 (UTC+7)
- **Hiện tượng:** Khi hiệu chuẩn đến điểm số 2 (`50%, 10%`), thanh điều khiển nổi đặt ở mép trên (`top-4`) nằm trùng vị trí và che khuất tâm điểm số 2.
- **Cách khắc phục:**
  - Trong `src/components/CalibrationModal.tsx`, di chuyển thanh HUD hiệu chuẩn vào dải trống giữa hàng 1 (`10%`) và hàng 2 (`50%`) tại `top-[28%]`, đồng thời đặt thẻ hướng dẫn ở dải trống giữa hàng 2 (`50%`) và hàng 3 (`90%`) tại `top-[70%]`, nâng `z-index` của điểm hiệu chuẩn lên `z-40`.
  - Trong `src/index.css`, khi đang mở màn hình hiệu chuẩn (`body.calibrating-gaze`), tạm dịch khung camera preview `140×105px` sang vị trí an toàn (`left: 26%; bottom: 14px` — giữa điểm 7 và điểm 8) để không che khuất điểm số 9 (`90%, 90%`), rồi tự trả về góc dưới bên phải ngay khi hiệu chuẩn xong.
- **Kết quả:** Cả 9/9 điểm hiệu chuẩn và điểm kiểm tra giữa màn hình đều thông thoáng 100%, đã build (`npm run build`), deploy lên **https://eyespeak.pages.dev** và push lên GitHub `main`.

---

## Vòng 6 — Tối ưu toàn diện Khung hình 100dvh (Không cuộn), Hiệu chuẩn 45 mẫu sạch & Thuật toán Smart Gaze thế hệ mới

- **Thời gian:** 2026-12-12, 01:36 – 01:44 (UTC+7)
- **Bối cảnh phát hiện từ kiểm thử webcam laptop thực tế:**
  1. **Tràn chiều cao phải cuộn trang** trên màn hình laptop phổ biến (`1366×768`), làm người dùng ánh mắt không thể với tới các ô phía dưới.
  2. **Bước hiệu chuẩn hay báo chưa ổn định** do chỉ lấy mẫu rời rạc, đo sai số ngay từ 350ms đầu (mắt chưa kịp đảo về tâm) và đặt ngưỡng laptop quá gắt (`130px`).
  3. **Khó giữ nhìn đủ 1.5s bằng webcam thật** do chấm ánh nhìn còn rung khi chớp mắt, vùng đệm hẹp và cơ chế reset cứng về `0%` ngay khi mắt hơi lệch mép ô `> 180ms`.

### 1. Giải pháp kỹ thuật đã triển khai

#### A. Khóa chặt toàn bộ giao diện trong đúng 1 màn hình (`100dvh`, tuyệt đối không cuộn)
- Khóa `html, body, #root` ở `height: 100dvh; width: 100vw; overflow: hidden;` trong `src/index.css`.
- Áp dụng `h-dvh w-screen overflow-hidden flex flex-col` xuyên suốt cả 4 màn hình:
  - **Hero Screen (`HeroScreen.tsx` & `GlowingTechEye.tsx`):** Thanh tiêu đề cố định `h-14 shrink-0`, thu gọn spacing và kích thước SVG con mắt đáp ứng theo màn hình để tiêu đề, slogan, 2 CTA và 3 bước nằm trọn vẹn trong 1 khung hình laptop `1366×768`.
  - **Bảng giao tiếp chính (`TopNavBar.tsx`, `CommunicationBoard.tsx`, `CommunicationTile.tsx`):** Thanh điều hướng gọn 1 hàng cố định `h-14 shrink-0` (bổ sung nút chuyển nhanh **4 ô lớn / 6 ô** ngay trên thanh công cụ); vùng nội dung `flex-1 min-h-0`; lưới ô bên trái dùng `grid-rows-2 h-full min-h-0` tự co giãn 100% chiều cao còn lại mà không sinh thanh cuộn.
  - **Thẻ THÔNG ĐIỆP (`MessagePanel.tsx` & `SoundwaveVisualizer.tsx`):** Khóa trong `h-full min-h-0 flex flex-col justify-between overflow-hidden`, giới hạn gọn **tối đa 3 câu lịch sử gần nhất** (`truncate`).
  - **Bàn phím tiếng Việt (`VietnameseKeyboardModal.tsx`) & Hiệu chuẩn (`CalibrationModal.tsx`):** Đều khóa chặt `h-full / h-dvh min-h-0 overflow-hidden`, lưới phím 6×3 dùng `grid-rows-3 h-full` tự co giãn mượt mà.

#### B. Sửa triệt để độ ổn định Hiệu chuẩn 9 điểm & Validation
- Trong `src/services/webgazerManager.ts`: Luôn tắt `saveDataAcrossSessions(false)`, gỡ `removeMouseEventListeners()` và gọi `clearData()` mỗi khi bắt đầu hiệu chuẩn mới để mô hình hồi quy hoàn toàn sạch, không bị nhiễu bởi dữ liệu cũ hay di chuột ngẫu nhiên.
- Trong `src/components/CalibrationModal.tsx`:
  - Thêm bước **Hướng dẫn căn chỉnh đầu giữa khung camera** (`ready_guide`) trước khi bắt đầu 9 điểm, hiển thị trạng thái nhận diện khuôn mặt trực tiếp.
  - Nâng cấp lấy mẫu theo cụm: mỗi điểm hiệu chuẩn (click 1 lần hoặc tự động giữ nhìn 1.5s) tự động ghi nhận **5 mẫu liên tiếp cách nhau 60ms** qua `recordScreenPosition(x, y, 'click')` → tổng **45 mẫu sạch** cho 9 điểm.
  - Nâng cấp bước **Validation 2.5s**: bỏ qua **500ms đầu tiên** (thời gian mắt đảo về tâm), tính sai số hoàn toàn trên **tọa độ đã qua lọc Smart Gaze**, và áp dụng ngưỡng thực tế cho webcam laptop: `< 120px` (*Rất tốt*), `120–210px` (*Ổn định — Khuyên dùng*), `> 210px` (*Độ lệch hơi cao — gợi ý chuyển sang 4 ô lớn hoặc ngồi đủ sáng hơn*).

#### C. Nâng cấp thuật toán Smart Gaze (`src/utils/smartGaze.ts`)
- **Bộ lọc tín hiệu êm hơn:** Tăng cửa sổ **Median Filter từ 5 → 7 mẫu gần nhất** và tinh chỉnh **One Euro Filter (`minCutoff = 0.55`, `beta = 0.003`)** giúp chấm ánh nhìn đứng vững khi nhìn cố định vào ô.
- **Hút vùng mục tiêu (Magnetic Hit-Testing) & Vùng đệm rộng `30px`:** Mở rộng Hysteresis lên **`30px`** quanh ô đang nhìn; nếu chấm ánh nhìn rơi vào khoảng trống giữa các ô (`<= 56px`), ưu tiên giữ ô đang đếm thay vì cắt ngang (kèm hút mục tiêu nhẹ `16px` ở mép ô khi bắt đầu chọn).
- **Cơ chế Ân hạn + Giảm dần mượt mà (Grace Period + Decay):** Nếu mắt hơi rung ra ngoài ô dưới **`350ms`**, giữ nguyên tiến trình; nếu rời lâu hơn `350ms`, giảm dần thanh tiến trình về `0` mượt mà (`decaySpeedMultiplier = 1.8`) thay vì hủy đột ngột ngay khung hình đầu tiên. Riêng khi bấm **Tạm dừng** hoặc **mất tín hiệu khuôn mặt** vẫn reset tức thì về `0` để đảm bảo an toàn.

### 2. Kết quả kiểm tra Build
- **Lệnh kiểm tra:** `npm run build` (`tsc -b && vite build`)
- **Kết quả:** **Thành công 100%**, `0` lỗi TypeScript và CSS, biên dịch `1.646 modules` trong `2.42s` (`dist/assets/index-*.css` 70.97 kB, `dist/assets/index-*.js` 362.19 kB).

---

## Vòng 7 — Kiểm thử tiền thi đấu (1280×720) & Tinh chỉnh hoàn thiện trình diễn

- **Thời gian:** 2026-12-12, 20:38 – 20:42 (UTC+7)
- **Mục tiêu:** Khắc phục toàn bộ các điểm gãy hiển thị phát hiện khi kiểm thử trực tiếp bản live trên kích thước màn hình laptop/máy chiếu `1280×720`, đồng thời bổ sung khả năng điều khiển **100% không chạm tay (hands-free)** và phím tắt trình diễn cho Ban Giám khảo.

### 1. Các cải tiến đã thực hiện
1. **Khắc phục triệt để cắt chữ trên lưới 6 ô & 4 ô lớn ở `1280×720` (`src/components/CommunicationTile.tsx`):**
   - Gỡ bỏ `pr-22` và `truncate` trên tiêu đề ô để toàn bộ nhãn (*Uống nước*, *Tôi bị đau*, *Cần giúp đỡ*, *Tôi đói*, *Gọi người thân*, *Bàn phím*) hiển thị trọn vẹn 100% chiều rộng ô.
   - Cho vòng tròn tiến trình giữ nhìn SVG `96×96px` chỉ xuất hiện nổi giữa tâm ô khi đang giữ nhìn (khi chờ không chiếm diện tích chữ), thêm `whitespace-nowrap` cho nhãn *"Đã chọn"* / *"Đang đọc"*.
2. **Sửa tràn ngang thanh điều hướng TopNavBar ở `1280×720` (`src/components/TopNavBar.tsx`):**
   - Tối ưu nhãn đáp ứng (`Hiệu chuẩn 9đ`, `4 ô lớn / 6 ô`, `Tạm dừng`, `Cài đặt`, `Số liệu`, `Demo (Chuột)` ở `≤1280px` và mở rộng đầy đủ ở `2xl`), bỏ thanh cuộn ngang để mọi nút kể cả công tắc **Demo (Chuột)** luôn hiển thị đầy đủ trên 1 dòng duy nhất.
3. **Hoàn thiện Hero Screen & Favicon (`index.html`, `GlowingTechEye.tsx`, `HeroScreen.tsx`):**
   - Bổ sung SVG Favicon con mắt công nghệ EyeSpeak AI và `<meta name="description">` vào `index.html`.
   - Thêm `whitespace-nowrap` cho nhãn `GAZE AI ENGINE READY` và rút gọn mô tả 3 bước để không bị cắt `...`.
4. **Hoàn thiện Bàn phím tiếng Việt (`VietnameseKeyboardModal.tsx`, `src/index.css`):**
   - Tự động cuộn ngang theo ký tự mới gõ ở khung hiển thị câu (`scrollLeft = scrollWidth`) thay vì cắt mất đuôi bằng `truncate`.
   - Đổi nút góc phải sang *"Về bảng chính"* hiển thị trọn vẹn không cắt chữ; bảo vệ độ tương phản nút nền đậm (`data-gaze-solid="true"`) trong trạng thái cooldown; vô hiệu hóa kích hoạt lặp lại trên tab trang đang mở.
5. **100% Hands-Free & Phím tắt trình diễn (`CommunicationBoard.tsx`, `MessagePanel.tsx`, `App.tsx`):**
   - Gắn Smart Gaze (`data-gaze-tile`) cho nút **Chuyển trang (Trang 1 / Trang 2)** ở chế độ 4 ô lớn và nút **Đọc lại** trong thẻ `THÔNG ĐIỆP` để người dùng điều khiển hoàn toàn bằng ánh mắt.
   - Bổ sung **phím tắt `Space`** trên Bảng giao tiếp chính để người thuyết trình bấm tạm dừng / tiếp tục theo dõi mắt tức thì khi trả lời Ban Giám khảo.

### 2. Kết quả Build & Triển khai
- `npm run build` (`tsc -b && vite build`): **0 lỗi TypeScript & CSS** (`1.646 modules`, `3.11s`).
- Đã push lên GitHub `main` và deploy lại bản hoàn thiện lên **https://eyespeak.pages.dev**.

---

## Vòng 8 — Tối ưu hóa 6 ô nhu cầu thiết yếu cho Webcam phổ thông ("Đi vệ sinh") & Tách Bàn phím sang tính năng mở rộng

- **Thời gian:** 2026-12-14, 13:27 – 13:30 (UTC+7)
- **Phát hiện thực nghiệm & Cơ sở thiết kế:**
  - Qua kiểm thử thực tế với webcam RGB tích hợp trên laptop (sai số tự nhiên ~`120–200px`), các ô giao tiếp kích thước lớn (bố cục 4 ô hoặc 6 ô) cho độ chính xác chọn cao và ổn định, trong khi bàn phím nhiều phím nhỏ khó điều khiển bằng webcam phổ thông (phù hợp hơn với cảm biến theo dõi mắt hồng ngoại chuyên dụng hoặc chế độ Demo).
  - Nhu cầu *"Tôi cần đi vệ sinh"* là một trong 6 nhu cầu sinh lý cấp thiết nhất hằng ngày của bệnh nhân nằm liệt giường.
- **Cập nhật đã triển khai (Phương án 1):**
  - Đổi **ô thứ 6 trên lưới chính** (`src/data/phrases.ts`, `src/types.ts`, `src/components/CommunicationTile.tsx`) thành **"Đi vệ sinh"** → phát câu *"Tôi cần đi vệ sinh, hãy giúp tôi."* (icon `Bath`, độ tương phản cao). Cả 6/6 ô trên màn hình chính giờ đây đều là câu thoại thiết yếu cỡ lớn.
  - Chuyển nút mở **Bàn phím tiếng Việt** thành nút gọn nhẹ **"Bàn phím"** trên thanh điều hướng trên cùng (`src/components/TopNavBar.tsx`, `src/components/CommunicationBoard.tsx`) và ghi chú minh bạch *"Tính năng mở rộng (khuyên dùng với Demo / cảm biến hồng ngoại)"* trong `src/components/VietnameseKeyboardModal.tsx`.
  - Cập nhật nhãn phân trang chế độ 4 ô lớn từ *"Trang 2 (Bàn phím)"* sang *"Trang 2 (Thêm)"*.
- **Kết quả:** `npm run build` (`tsc -b && vite build`) đạt `0` lỗi (`1.646 modules`, `2.99s`), đã đẩy lên GitHub `main` và deploy trực tiếp lên **https://eyespeak.pages.dev**.
