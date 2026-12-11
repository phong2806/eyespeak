import {
  ArrowRight,
  Crosshair,
  Eye,
  MousePointerClick,
  Sparkles,
  Timer,
  Volume2,
} from 'lucide-react';
import { GlowingTechEye } from './GlowingTechEye';

interface HeroScreenProps {
  onStartNormal: () => void;
  onStartDemo: () => void;
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Hiệu chuẩn 9 điểm',
    description:
      'Định vị nhanh góc nhìn của mắt qua 9 điểm chuẩn trên màn hình, giữ kết nối webcam liên tục.',
    icon: Crosshair,
    accentBg: 'bg-[#126EBD]/10 text-[#126EBD] border-[#126EBD]/20',
    badgeColor: 'bg-[#126EBD]',
  },
  {
    step: '02',
    title: 'Giữ nhìn 1.5s',
    description:
      'Tập trung ánh mắt vào ô nhu cầu trong 1.5 giây với vòng tiến trình rõ ràng, tránh kích hoạt nhầm.',
    icon: Timer,
    accentBg: 'bg-[#00C2FF]/12 text-[#0B6A8E] border-[#00C2FF]/30',
    badgeColor: 'bg-[#00A8DE]',
  },
  {
    step: '03',
    title: 'Phát giọng nói tiếng Việt',
    description:
      'Tự động đọc to câu thoại bằng tiếng Việt tự nhiên qua Web Speech API kèm sóng âm trực quan.',
    icon: Volume2,
    accentBg: 'bg-[#13A67B]/12 text-[#13A67B] border-[#13A67B]/25',
    badgeColor: 'bg-[#13A67B]',
  },
] as const;

export function HeroScreen({ onStartNormal, onStartDemo }: HeroScreenProps) {
  return (
    <div className="healthtech-grid animate-view-enter relative flex min-h-screen flex-col overflow-hidden">
      {/* Subtle Top Header */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-6 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0B1F3A] text-[#00C2FF] shadow-md shadow-[#0B1F3A]/20">
            <Eye className="h-6 w-6" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-[#0B1F3A]">
              EyeSpeak <span className="text-[#126EBD]">AI</span>
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Assistive Eye-Gaze AAC
            </span>
          </div>
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-[#126EBD]/20 bg-white/85 px-4 py-2 text-xs font-semibold text-[#0B1F3A] shadow-sm backdrop-blur sm:flex">
          <Sparkles className="h-3.5 w-3.5 text-[#13A67B]" />
          <span>Kiến trúc 1 trang • Không gián đoạn Webcam</span>
        </div>
      </header>

      {/* Main Hero Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-8 sm:px-8 lg:py-10">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Left Text & CTAs */}
          <div className="text-center lg:col-span-7 lg:text-left">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#00C2FF]/35 bg-white/90 px-4 py-1.5 text-xs font-bold tracking-wide text-[#126EBD] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#00C2FF]" />
              HỆ THỐNG HỖ TRỢ GIAO TIẾP BẰNG ÁNH MẮT
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-[#0B1F3A] sm:text-5xl lg:text-[3.25rem]">
              EyeSpeak AI —{' '}
              <span className="bg-gradient-to-r from-[#126EBD] via-[#00A8DE] to-[#13A67B] bg-clip-text text-transparent">
                Khi ánh mắt trở thành lời nói
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed font-medium text-slate-600 sm:text-lg lg:mx-0">
              “Không chỉ tạo ra âm thanh, mà mở thêm cơ hội được lắng nghe.”
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3.5 sm:flex-row sm:items-center lg:justify-start">
              <button
                type="button"
                onClick={onStartNormal}
                className="group inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-[#126EBD] px-7 py-4 text-base font-bold text-white shadow-lg shadow-[#126EBD]/30 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0E5DA2] hover:shadow-xl hover:shadow-[#126EBD]/35 active:translate-y-0"
              >
                <span>Bắt đầu giao tiếp</span>
                <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={onStartDemo}
                className="group inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-[#13A67B]/35 bg-white px-7 py-4 text-base font-bold text-[#0B1F3A] shadow-md shadow-slate-900/5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#13A67B] hover:bg-[#13A67B]/5 active:translate-y-0"
              >
                <MousePointerClick className="h-5 w-5 text-[#13A67B]" />
                <span>Dùng thử Chế độ Demo (Chuột)</span>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#13A67B]" />
                Hỗ trợ giọng tiếng Việt (vi-VN)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#126EBD]" />
                Tùy chọn lưới 6 ô & 4 ô lớn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00C2FF]" />
                Độ tương phản cao cho người dùng y tế
              </span>
            </div>
          </div>

          {/* Right Animated Glowing Eye */}
          <div className="flex justify-center lg:col-span-5">
            <div className="relative rounded-[2rem] border border-white/80 bg-white/70 p-6 shadow-2xl shadow-[#0B1F3A]/10 backdrop-blur-md sm:p-8">
              <GlowingTechEye />
            </div>
          </div>
        </div>

        {/* 3-Step Visual Workflow */}
        <section className="mt-12 lg:mt-14" aria-label="Quy trình 3 bước hoạt động">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-slate-500">
              Quy trình hoạt động trực quan (3 bước)
            </h2>
            <span className="hidden text-xs font-semibold text-[#126EBD] sm:inline">
              Hiệu chuẩn → Giữ nhìn → Phát âm
            </span>
          </div>

          <div className="relative grid gap-4 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="group relative flex flex-col rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-md shadow-[#0B1F3A]/[0.04] backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00C2FF]/50 hover:shadow-lg"
                >
                  <div className="mb-3.5 flex items-center justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${item.accentBg}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 font-mono text-xs font-bold text-white ${item.badgeColor}`}
                    >
                      Bước {idx + 1}
                    </span>
                  </div>

                  <h3 className="text-lg font-extrabold text-[#0B1F3A]">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>

                  {idx < WORKFLOW_STEPS.length - 1 && (
                    <div className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white p-1.5 text-[#126EBD] shadow-sm md:flex">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
