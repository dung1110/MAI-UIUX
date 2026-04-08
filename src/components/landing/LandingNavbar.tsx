export function LandingNavbar() {
  return (
    <header className="relative z-20 bg-[#0b1223]">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 shadow-lg shadow-blue-500/30">
            <span className="text-sm font-bold leading-none text-white">M</span>
          </div>
          <span className="text-base font-semibold tracking-tight text-white">
            M.AI
          </span>
        </div>

        {/* Pill nav */}
        <nav className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-1.5 backdrop-blur-md shadow-xl shadow-black/20">
            {['Tính năng', 'Mạng lưới', 'Về chúng tôi'].map((label) => (
              <a
                key={label}
                href="#"
                onClick={(e) => e.preventDefault()}
                className="rounded-full px-4 py-1.5 text-sm font-medium text-slate-300 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white"
              >
                {label}
              </a>
            ))}
          </div>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="text-sm font-medium text-slate-400 transition-colors duration-200 hover:text-slate-100"
          >
            Đăng nhập
          </a>
          <a
            href="#"
            onClick={(e) => e.preventDefault()}
            className="rounded-full border border-blue-500/40 bg-blue-600/20 px-4 py-2 text-sm font-medium text-blue-300 transition-all duration-200 hover:border-blue-400/60 hover:bg-blue-500/30 hover:text-white"
          >
            Thử nghiệm miễn phí
          </a>
        </div>
      </div>
    </header>
  );
}
