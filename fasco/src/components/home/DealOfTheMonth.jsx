import { useState, useEffect } from "react"
import { Link } from "react-router-dom"

function CountdownTimer({ endDate }) {
  const [time, setTime] = useState({ days: 0, hours: 0, mins: 0, secs: 0 })

  useEffect(() => {
    const target = new Date(endDate).getTime()
    const tick = () => {
      const now = Date.now()
      const diff = Math.max(0, target - now)
      setTime({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        mins: Math.floor((diff / (1000 * 60)) % 60),
        secs: Math.floor((diff / 1000) % 60),
      })
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [endDate])

  const pad = (n) => String(n).padStart(2, "0")

  const units = [
    { label: "Days", value: pad(time.days) },
    { label: "Hours", value: pad(time.hours) },
    { label: "Minutes", value: pad(time.mins) },
    { label: "Seconds", value: pad(time.secs) },
  ]

  return (
    <div className="flex items-center gap-3 lg:gap-5">
      {units.map((u, i) => (
        <div key={u.label} className="flex items-center gap-3 lg:gap-5">
          <div className="text-center">
            <span className="font-digital text-[36px] lg:text-[52px] text-white leading-none">
              {u.value}
            </span>
            <p className="font-jost text-[11px] lg:text-[12px] text-white/60 mt-1 uppercase tracking-wider">
              {u.label}
            </p>
          </div>
          {i < units.length - 1 && (
            <span className="font-digital text-[28px] text-white/40 self-start mt-1">
              :
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

export default function DealOfTheMonth() {
  return (
    <section className="bg-[#1a1a1a] py-14 lg:py-20">
      <div className="container-x">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          {/* Left content */}
          <div className="text-center lg:text-left">
            <h2 className="font-volkhov text-[30px] lg:text-[42px] font-bold text-white mb-3">
              Deals Of The Month
            </h2>
            <p className="font-jost text-white/60 text-[14px] lg:text-[15px] mb-8 max-w-md mx-auto lg:mx-0 leading-relaxed">
              Don't miss out on our incredible deals this month. Limited time offers on premium fashion items.
            </p>

            <CountdownTimer endDate="2026-12-31T23:59:59" />

            <div className="mt-8 flex flex-col sm:flex-row items-center gap-4 lg:justify-start justify-center">
              <Link
                to="/shop?collection=discount_deals"
                className="bg-white text-primary font-poppins text-[14px] font-medium px-10 py-3.5 rounded-md hover:bg-lightgray transition-colors"
              >
                Buy Now
              </Link>
              <span className="font-jost text-white/80 text-[14px]">
                Hurry, Before It's Too Late!
              </span>
            </div>
          </div>

          {/* Right product images */}
          <div className="relative flex items-center justify-center gap-4 lg:gap-6">
            <div className="relative rounded-lg overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1652374968229-a66a1c170c04?q=80&w=387&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"
                alt="Deal product"
                className="w-[200px] lg:w-[260px] h-[260px] lg:h-[340px] object-cover rounded-lg"
                loading="lazy"
              />
              <span className="absolute top-3 left-3 bg-accent-red text-white font-poppins text-[12px] font-bold px-3 py-1 rounded-sm">
                30% OFF
              </span>
            </div>
            <div className="rounded-lg overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=380&h=480&fit=crop&auto=format&q=80"
                alt="Deal product"
                className="w-[200px] lg:w-[260px] h-[260px] lg:h-[340px] object-cover rounded-lg"
                loading="lazy"
              />
              <p className="font-poppins text-white/80 text-[12px] text-center mt-3 font-medium uppercase tracking-wider">
                Spring Sale
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { CountdownTimer }