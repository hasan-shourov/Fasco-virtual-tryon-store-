function InstagramIcon({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}

const igImages = [
  {
    url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=400&h=500&fit=crop&auto=format&q=80",
    handle: "@fasco.style",
  },
  {
    url: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=400&h=520&fit=crop&auto=format&q=80",
    handle: "@fasco.official",
  },
  {
    url: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&h=500&fit=crop&auto=format&q=80",
    handle: "@fasco.collection",
  },
  {
    url: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=400&h=540&fit=crop&auto=format&q=80",
    handle: "@fasco.style",
  },
  {
    url: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=400&h=500&fit=crop&auto=format&q=80",
    handle: "@fasco.official",
  },
  {
    url: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=400&h=520&fit=crop&auto=format&q=80",
    handle: "@fasco.collection",
  },
  {
    url: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&h=500&fit=crop&auto=format&q=80",
    handle: "@fasco.style",
  },
]

export default function InstagramGallery() {
  return (
    <section className="bg-white dark:bg-[#17171a] overflow-hidden" style={{ padding: "60px 0 40px" }}>
      {/* Header */}
      <div className="text-center mb-10 px-4">
        <h2 className="font-editorial text-[30px] sm:text-[34px] lg:text-[36px] font-semibold text-[#1f1f1f] dark:text-white mb-3 leading-tight">
          Follow Us On Instagram
        </h2>
        <p className="font-inter text-[13px] lg:text-[14px] text-[#7a7a7a] leading-[1.6] max-w-[600px] mx-auto">
          Stay inspired by our latest styles and fashion ideas.
          <br className="hidden sm:block" /> Follow us on Instagram for daily inspiration.
        </p>
      </div>

      {/* Full-width 7-column gallery */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-0 w-full">
        {igImages.map((img, i) => (
          <div
            key={i}
            className="group relative overflow-hidden cursor-pointer"
            style={{ height: [320, 380, 330, 400, 310, 370, 320][i] }}
          >
            <img
              src={img.url}
              alt={`Instagram post ${i + 1}`}
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
              loading="lazy"
            />
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
              <div className="flex items-center gap-2 text-white translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                <InstagramIcon size={20} />
                <span className="font-inter text-[13px] font-medium tracking-wide">
                  {img.handle}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}