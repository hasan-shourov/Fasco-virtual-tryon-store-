import { useState } from "react"

export default function Newsletter() {
  const [email, setEmail] = useState("")

  return (
    <section className="py-12 lg:py-20 bg-lightgray overflow-hidden relative">
      <div className="container-x text-center relative z-10">
        <h2 className="font-volkhov text-[26px] lg:text-[34px] font-bold text-primary dark:text-white mb-3">
          Subscribe To Our Newsletter
        </h2>
        <p className="font-jost text-darkgray text-[14px] lg:text-[15px] mb-8 max-w-lg mx-auto">
          Subscribe now and get exclusive access to new arrivals, discounts, and fashion tips.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setEmail("")
          }}
          className="flex items-center max-w-[480px] mx-auto border border-darkgray/30 bg-white dark:bg-[#17171a]"
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="michael@ymail.com"
            className="flex-1 px-5 py-3.5 font-jost text-[14px] text-primary dark:text-white placeholder:text-mediumgray focus:outline-none bg-transparent"
          />
          <button
            type="submit"
            className="btn-dark px-6 py-3.5 font-poppins text-[13px] font-medium whitespace-nowrap"
          >
            Subscribe Now
          </button>
        </form>
      </div>

      {/* Decorative images */}
      <div className="absolute left-0 top-0 h-full w-[180px] lg:w-[280px] hidden lg:block">
        <img
          src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300&h=600&fit=crop&auto=format&q=80"
          alt=""
          className="h-full object-cover opacity-20"
          loading="lazy"
        />
      </div>
      <div className="absolute right-0 top-0 h-full w-[180px] lg:w-[280px] hidden lg:block">
        <img
          src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=300&h=600&fit=crop&auto=format&q=80"
          alt=""
          className="h-full object-cover opacity-20"
          loading="lazy"
        />
      </div>
    </section>
  )
}