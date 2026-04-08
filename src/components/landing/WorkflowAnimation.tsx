import { useRef, useEffect, useState } from 'react';

interface Props {
  className?: string;
}

const SECTIONS = [
  {
    img: '/images/pic4.png',
    title: 'Tìm kiếm sản phẩm bằng AI',
    desc: 'Chỉ cần nhập mô tả bằng tiếng Việt, mã sản phẩm hoặc tên thương hiệu — AI sẽ tìm chính xác sản phẩm bạn cần từ cơ sở dữ liệu hơn 200,000 sản phẩm công nghiệp.',
    imgLeft: true,
  },
  {
    img: '/images/pic2.png',
    title: 'Báo giá tức thì từ nhiều nguồn',
    desc: 'So sánh giá và thời gian giao hàng từ nhiều nhà cung cấp uy tín. Chọn option phù hợp nhất cho dự án của bạn chỉ trong vài giây, không cần gọi điện hay gửi email.',
    imgLeft: false,
  },
  {
    img: '/images/pic3.png',
    title: 'Quản lý đơn hàng thông minh',
    desc: 'Theo dõi đơn hàng, kiểm tra tồn kho realtime và lịch sử mua hàng. Hệ thống tự động cập nhật trạng thái đơn hàng từ nhà cung cấp đến khi giao tận nơi.',
    imgLeft: true,
  },
  {
    img: '/images/pic1.png',
    title: 'Hệ sinh thái MRO toàn diện',
    desc: 'Kết nối trực tiếp với hơn 500 nhà cung cấp. Từ vòng bi, bulong đến thiết bị công nghiệp — tất cả trong một nền tảng duy nhất, sẵn sàng phục vụ 24/7.',
    imgLeft: false,
  },
];

export function WorkflowAnimation({ className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {/* Section header */}
      <div className="text-center mb-16 md:mb-20">
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
          Tính Năng Nổi Bật <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">MAI</span>
        </h2>
        <p className="text-sm md:text-base text-slate-400 max-w-lg mx-auto">
          Nền tảng MRO thông minh — tìm kiếm, báo giá, đặt hàng tất cả trong một
        </p>
        <div className="mt-6 mx-auto w-20 h-1 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500" />
      </div>

      <div className="space-y-16 md:space-y-24">
        {SECTIONS.map((s, i) => (
          <div
            key={s.title}
            className={`flex flex-col gap-8 items-center ${s.imgLeft ? 'md:flex-row' : 'md:flex-row-reverse'}`}
            style={{
              opacity: visible ? 1 : 0,
              transform: visible ? 'none' : `translateY(30px)`,
              transition: `opacity 0.7s ease ${i * 0.15}s, transform 0.7s ease ${i * 0.15}s`,
            }}
          >
            {/* Image */}
            <div className="w-full md:w-1/2 shrink-0">
              <div
                className="rounded-2xl overflow-hidden aspect-[4/3]"
                style={{
                  border: '1px solid rgba(59,130,246,0.15)',
                  boxShadow: '0 8px 40px -12px rgba(0,0,0,0.5)',
                }}
              >
                <img
                  src={s.img}
                  alt={s.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Text */}
            <div className="w-full md:w-1/2">
              <h3 className="text-xl md:text-2xl font-bold text-white mb-3 leading-tight">
                {s.title}
              </h3>
              <p className="text-sm md:text-base leading-relaxed text-slate-400">
                {s.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
