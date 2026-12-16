import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { testimonials } from "../../data/products"

export default function Testimonials() {
  const [index, setIndex] = useState(0)
  const maxIndex = Math.max(0, testimonials.length - 3)

  const prev = () => setIndex((i) => (i <= 0 ? maxIndex : i - 1))
  const next = () => setIndex((i) => (i >= maxIndex ? 0 : i + 1))

  const visible = testimonials.slice(index, index + 3)

  return (
    <section className="py-[60px] bg-white dark:bg-[#17171a]">
      <div className="container-x">
        {/* Header */}
        <div className="text-center mb-12 lg:mb-16">
          <h2 className="font-editorial text-[30px] sm:text-[34px] lg:text-[36px] font-semibold text-[#1f1f1f] dark:text-white mb-3 leading-tight">
            This Is What Our Customers Say
          </h2>
          <p className="font-inter text-[13px] lg:text-[14px] text-[#7a7a7a] leading-[1.6] max-w-[600px] mx-auto">
            Real stories from real people who love our fashion.
          </p>
        </div>

        {/* 3D perspective carousel */}
        <div className="relative max-w-[1100px] mx-auto px-2 sm:px-8 lg:px-14">
          <div className="flex items-center justify-center gap-4 lg:gap-6">
            {visible.map((t, relIdx) => {
              const isCenter = relIdx === 1
              return (
                <div
                  key={`${index}-${t.id}`}
                  className={`shrink-0 rounded-xl p-5 sm:p-6 lg:p-8 transition-all duration-500 ease-out ${
                    isCenter
                      ? "z-10 lg:scale-[1.12] bg-white dark:bg-[#1d1d22] shadow-[0_20px_40px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.4)] border border-[#f0f0f0] dark:border-[#2a2a31]"
                      : "lg:scale-[0.92] opacity-55 lg:opacity-60 bg-[#f8f8f8] dark:bg-[#222226] hidden sm:block"
                  }`}
                  style={{ flex: isCenter ? "1.35" : "1" }}
                >
                  <div className="flex gap-4 lg:gap-5">
                    {/* Avatar with offset accent box */}
                    <div className="relative shrink-0 hidden sm:block">
                      <div className="absolute -bottom-2 -left-2 w-[72px] h-[72px] rounded-lg bg-[#ebebeb] dark:bg-[#2e2e33]" />
                      <img
                        src={t.avatar}
                        alt={t.name}
                        className="relative w-[68px] h-[68px] rounded-lg object-cover"
                        loading="lazy"
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className="font-jost text-[13px] sm:text-[14px] lg:text-[15px] text-[#555] dark:text-[#b0b0b8] leading-relaxed italic mb-4">
                        &ldquo;{t.quote}&rdquo;
                      </p>

                      {/* Star rating */}
                      <div className="flex items-center gap-0.5 mb-3">
                        {Array.from({ length: 5 }).map((_, si) => (
                          <svg
                            key={si}
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill={si < t.rating ? "#f59e0b" : "#e5e7eb"}
                            stroke="none"
                          >
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                          </svg>
                        ))}
                      </div>

                      {/* Divider */}
                      <div className="border-b border-[#e5e5e5] dark:border-[#333] mb-3" />

                      {/* Author */}
                      <p className="font-jost text-[16px] lg:text-[18px] font-bold text-[#111827] dark:text-white mb-0.5">
                        {t.name}
                      </p>
                      <p className="font-inter text-[12px] lg:text-[13px] text-[#6b7280] dark:text-[#9ca3af]">
                        {t.title}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Navigation arrows */}
          <div className="flex items-center justify-center gap-4 mt-10 lg:mt-12">
            <button
              onClick={prev}
              className="w-10 h-10 rounded-full border border-[#e0e0e0] dark:border-[#444] bg-white dark:bg-[#1d1d22] text-[#111] dark:text-white flex items-center justify-center hover:bg-[#f5f5f5] dark:hover:bg-[#2a2a31] transition-colors"
              aria-label="Previous testimonial"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={next}
              className="w-10 h-10 rounded-full border border-[#e0e0e0] dark:border-[#444] bg-white dark:bg-[#1d1d22] text-[#111] dark:text-white flex items-center justify-center hover:bg-[#f5f5f5] dark:hover:bg-[#2a2a31] transition-colors"
              aria-label="Next testimonial"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}