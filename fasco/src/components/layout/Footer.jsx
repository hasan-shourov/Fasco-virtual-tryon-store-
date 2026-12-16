import { Link } from "react-router-dom"
import { footerLinks } from "../../data/staticPages"
import PaymentBadges from "../common/PaymentBadges"

export default function Footer() {
  return (
    <footer className="bg-[#1a1a1a] text-white">
      <div className="container-x py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-16">
          {/* Logo & Brand */}
          <div>
            <Link to="/" className="font-volkhov text-[34px] font-bold text-white">
              FASCO
            </Link>
            <p className="font-jost text-mediumgray mt-4 text-[14px] leading-relaxed max-w-[280px]">
              Premium fashion store offering the latest styles from top designers around the world.
            </p>
          </div>

          {/* Link columns */}
          {footerLinks.map((col) => (
            <div key={col.title}>
              <h4 className="font-jost font-semibold text-white text-[16px] mb-6">
                {col.title}
              </h4>
              <ul className="space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="font-jost text-mediumgray text-[14px] hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Newsletter mini */}
          <div>
            <h4 className="font-jost font-semibold text-white text-[16px] mb-6">
              Stay Connected
            </h4>
            <p className="font-jost text-mediumgray text-[14px] mb-4 leading-relaxed">
              Subscribe to receive updates, access to exclusive deals, and more.
            </p>
            <div className="flex">
              <input
                type="email"
                placeholder="Email address"
                className="flex-1 bg-white/10 border border-white/20 rounded-l-md px-4 py-2.5 text-[14px] font-jost text-white placeholder:text-mediumgray focus:outline-none focus:border-white/40"
              />
              <button className="btn-dark px-4 py-2.5 rounded-r-md text-[13px] font-poppins font-medium">
                Join
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="container-x py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-jost text-mediumgray text-[13px]">
            Copyright © 2022 FASCO. All Rights Reserved.
          </p>
          <div className="flex items-center gap-4">
            <PaymentBadges />
          </div>
        </div>
      </div>
    </footer>
  )
}