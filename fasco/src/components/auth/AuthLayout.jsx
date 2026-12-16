import { Link } from "react-router-dom"

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid lg:grid-cols-2 min-h-screen">
      {/* Left: Form */}
      <div className="flex flex-col items-center justify-center px-6 py-12 lg:py-16 bg-white dark:bg-[#17171a]">
        <div className="w-full max-w-[420px]">
          {/* Logo */}
          <Link
            to="/"
            className="font-volkhov text-[34px] font-bold text-primary dark:text-white block text-center mb-8"
          >
            FASCO
          </Link>

          <h1 className="font-volkhov text-[24px] lg:text-[28px] font-bold text-primary dark:text-white text-center mb-2">
            {title}
          </h1>
          {subtitle && (
            <p className="font-jost text-[14px] text-mediumgray text-center mb-8 leading-relaxed">
              {subtitle}
            </p>
          )}

          {children}

          {/* Footer link */}
          <div className="mt-8 text-center">
            <Link to="#" className="font-jost text-[12px] text-mediumgray underline underline-offset-2 hover:text-darkgray transition-colors">
              FASCO Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>

      {/* Right: Fashion image */}
      <div className="hidden lg:block relative">
        <img
          src="https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=900&h=1100&fit=crop&auto=format&q=80"
          alt="Fashion"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/10" />
        <div className="absolute bottom-10 left-10 right-10">
          <h2 className="font-volkhov text-[36px] font-bold text-white mb-3">
            Elevate Your Style
          </h2>
          <p className="font-jost text-[15px] text-white/85 max-w-[360px] leading-relaxed">
            Discover premium fashion pieces crafted for every moment and every mood.
          </p>
        </div>
      </div>
    </div>
  )
}