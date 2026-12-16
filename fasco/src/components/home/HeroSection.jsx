import { Link } from "react-router-dom"

export default function HeroSection() {
  return (
    <section className="relative bg-white dark:bg-[#0d0d0f] overflow-hidden">
      <div className="container-x">
        <div className="grid lg:grid-cols-2 min-h-[500px] lg:min-h-[640px]">
          {/* Left content */}
          <div className="flex flex-col justify-center px-6 lg:px-12 py-12 lg:py-0 z-10">
            <span className="font-poppins text-mediumgray text-[12px] lg:text-[13px] font-medium uppercase tracking-[3px] mb-4">
              New Collection
            </span>
            <h1 className="font-volkhov text-[52px] sm:text-[68px] lg:text-[92px] xl:text-[110px] font-bold leading-[0.95] text-primary dark:text-white mb-6 uppercase">
              Ultimate<br />Sale
            </h1>
            <p className="font-jost text-darkgray text-[15px] lg:text-[16px] max-w-[360px] mb-8 leading-relaxed">
              Discover the most fashionable items that match your style. Explore our curated collection.
            </p>
            <Link
              to="/shop"
              className="btn-dark inline-flex items-center justify-center px-10 py-4 rounded-md text-[14px] font-poppins font-medium w-fit"
            >
              Shop Now
            </Link>
          </div>

          {/* Right collage */}
          <div className="relative min-h-[400px] lg:min-h-0">
            {/* Main hero image */}
            <img
              src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=700&h=900&fit=crop&auto=format&q=80"
              alt="Fashion model"
              className="absolute right-0 top-0 w-[70%] h-full object-cover object-top"
              loading="eager"
            />
            {/* Secondary overlapping image */}
            <img
              src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=350&h=420&fit=crop&auto=format&q=80"
              alt="Fashion model"
              className="absolute left-[2%] bottom-[10%] w-[42%] h-[55%] object-cover object-top rounded-sm z-10 shadow-lg hidden lg:block"
              loading="eager"
            />
            {/* SALE badge */}
            <div className="absolute top-[12%] right-[15%] z-20">
              <span className="bg-accent-red text-white font-poppins text-[18px] font-bold px-5 py-2 rounded-sm shadow-md">
                SALE
              </span>
            </div>
            {/* SALE badge 2 */}
            <div className="absolute bottom-[15%] left-[30%] z-20 hidden lg:block">
              <span className="bg-accent-red text-white font-poppins text-[14px] font-bold px-4 py-1.5 rounded-sm shadow-md">
                SALE
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}