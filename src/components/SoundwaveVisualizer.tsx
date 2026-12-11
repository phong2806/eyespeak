interface SoundwaveVisualizerProps {
  isActive: boolean;
}

const BAR_CONFIGS = [
  { height: 22, delay: '0ms', duration: '720ms', color: 'from-[#126EBD] to-[#00C2FF]' },
  { height: 34, delay: '120ms', duration: '660ms', color: 'from-[#00C2FF] to-[#13A67B]' },
  { height: 42, delay: '60ms', duration: '780ms', color: 'from-[#126EBD] to-[#00C2FF]' },
  { height: 30, delay: '220ms', duration: '620ms', color: 'from-[#13A67B] to-[#00C2FF]' },
  { height: 46, delay: '140ms', duration: '700ms', color: 'from-[#126EBD] to-[#00C2FF]' },
  { height: 36, delay: '40ms', duration: '760ms', color: 'from-[#00C2FF] to-[#13A67B]' },
  { height: 44, delay: '180ms', duration: '640ms', color: 'from-[#126EBD] to-[#00C2FF]' },
  { height: 28, delay: '90ms', duration: '740ms', color: 'from-[#13A67B] to-[#00C2FF]' },
  { height: 38, delay: '200ms', duration: '680ms', color: 'from-[#126EBD] to-[#00C2FF]' },
  { height: 24, delay: '110ms', duration: '720ms', color: 'from-[#00C2FF] to-[#13A67B]' },
  { height: 32, delay: '160ms', duration: '650ms', color: 'from-[#126EBD] to-[#00C2FF]' },
];

export function SoundwaveVisualizer({ isActive }: SoundwaveVisualizerProps) {
  return (
    <div
      className="flex h-10 items-end justify-center gap-1.5 rounded-2xl border border-[#126EBD]/12 bg-[#F4F8FC] px-4 py-1.5"
      aria-label={isActive ? 'Đang phát sóng âm thanh' : 'Sóng âm thanh đang chờ'}
    >
      {BAR_CONFIGS.map((bar, index) => (
        <span
          key={index}
          className={`w-1.5 rounded-full bg-gradient-to-t transition-all duration-300 ${
            isActive
              ? `${bar.color} animate-soundwave opacity-100`
              : 'from-slate-300 to-slate-200 opacity-75'
          }`}
          style={{
            height: isActive
              ? `${Math.round(bar.height * 0.72)}px`
              : `${Math.round(bar.height * 0.24)}px`,
            animationDelay: isActive ? bar.delay : undefined,
            animationDuration: isActive ? bar.duration : undefined,
          }}
        />
      ))}
    </div>
  );
}
