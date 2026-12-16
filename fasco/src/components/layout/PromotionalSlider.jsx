import { Link } from "react-router-dom"
import { formatBDT } from "../../lib/price"

export default function PromotionalSlider() {
  return (
    <section className="bg-lightgray overflow-hidden">
      <div className="container-x">
        <div className="grid lg:grid-cols-2 min-h-[420px] lg:min-h-[520px]">
          {/* Left content */}
          <div className="flex flex-col justify-center px-8 lg:px-16 py-12 lg:py-0">
            <span className="font-poppins text-accent text-[13px] font-semibold uppercase tracking-widest mb-3">
              Women Collection
            </span>
            <h2 className="font-volkhov text-[40px] lg:text-[56px] leading-tight font-bold text-primary dark:text-white mb-4">
              New Season
            </h2>
            <p className="font-jost text-darkgray text-[15px] leading-relaxed max-w-[400px] mb-8">
              Discover the latest trends in women's fashion. Exclusive styles curated just for you.
            </p>
            <div className="flex items-center gap-6">
              <Link
                to="/shop"
                className="btn-dark inline-flex items-center px-8 py-3.5 rounded-md text-[14px] font-poppins font-medium"
              >
                Buy Now
              </Link>
              <span className="font-volkhov text-[36px] font-bold text-primary dark:text-white">
                {formatBDT(100)}
              </span>
            </div>
            {/* Size selector */}
            <div className="flex items-center gap-3 mt-6">
              {["S", "M", "L", "XL"].map((s) => (
                <button
                  key={s}
                  className={`w-10 h-10 rounded border text-[13px] font-poppins font-medium flex items-center justify-center transition-colors ${s === "M"
                    ? "bg-primary text-white border-primary"
                    : "border-darkgray text-darkgray hover:bg-primary hover:text-white hover:border-primary"
                    }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Right image */}
          <div className="relative overflow-hidden">
            <img
              src="https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=600&h=700&fit=crop&auto=format&q=80"
              alt="Women Collection"
              className="w-full md:h-150 object-cover object-center"
              loading="lazy"
            />
          </div>
        </div>
        {/* Horizontal scrollbar indicator */}
        <div className="flex items-center gap-1 py-3">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-[3px] rounded-full transition-all ${i === 0 ? "w-8 bg-primary" : "w-3 bg-darkgray/20"
                }`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}