import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import {
  Search,
  User,
  Heart,
  ShoppingBag,
  X,
  Menu,
  Moon,
  Sun,
  LogOut,
} from "lucide-react"
import { useCart } from "../../context/CartContext"
import { useWishlist } from "../../context/WishlistContext"
import { useTheme } from "../../context/ThemeContext"
import { useAuth } from "../../context/AuthContext"
import MiniCart from "../cart/MiniCart"
import SearchOverlay from "./SearchOverlay"

const navLinks = [
  { label: "Home", to: "/" },
  { label: "Deals", to: "/shop?collection=discount_deals" },
  { label: "New Arrivals", to: "/shop?collection=new_arrivals" },
  { label: "Packages", to: "/shop" },
]

const adminLinks = [
  { label: "Admin Products", to: "/admin/products" },
  { label: "Admin Orders", to: "/admin/orders" },
]

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { itemCount } = useCart()
  const { ids } = useWishlist()
  const { theme, toggleTheme } = useTheme()
  const { user, loading, signOutUser } = useAuth()

  const itemCountDisplay = itemCount > 0
    ? String(itemCount).padStart(2, "0")
    : "00"

  const userLabel = user?.displayName || user?.email?.split("@")[0] || "Account"
  const visibleNavLinks = user ? [...navLinks, ...adminLinks] : navLinks

  async function handleSignOut() {
    await signOutUser()
    setMobileOpen(false)
    navigate("/")
  }

  function isActive(to) {
    if (to === "/") return location.pathname === "/"
    return (location.pathname + location.search) === to
  }

  return (
    <>
      <nav className="sticky top-0 z-40 bg-white dark:bg-[#17171a] border-b border-hairline">
        <div className="container-x flex items-center justify-between h-[72px] lg:h-[86px]">
          {/* Mobile menu button */}
          <button
            className="lg:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>

          {/* Logo */}
          <button
            onClick={() => navigate("/")}
            className="font-volkhov text-[28px] lg:text-[34px] font-bold tracking-wide cursor-pointer"
          >
            FASCO
          </button>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-10">
            {visibleNavLinks.map((link) => (
              <button
                key={link.to}
                onClick={() => navigate(link.to)}
                className={`font-jost text-[15px] tracking-wide transition-colors cursor-pointer ${
                  isActive(link.to) ? "text-primary dark:text-white font-semibold" : "text-mailgray hover:text-primary dark:text-white"
                }`}
              >
                {link.label}
              </button>
            ))}
          </div>

          {/* Right icons */}
          <div className="flex items-center gap-5 lg:gap-6">
            <button
              onClick={toggleTheme}
              className="hover:opacity-70 transition-opacity cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun size={22} strokeWidth={1.5} />
              ) : (
                <Moon size={22} strokeWidth={1.5} />
              )}
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="hover:opacity-70 transition-opacity"
              aria-label="Search"
            >
              <Search size={22} strokeWidth={1.5} />
            </button>

            {!loading && user ? (
              <div className="hidden lg:flex items-center gap-3">
                <button
                  onClick={() => navigate("/verify-email")}
                  title={user.email || ""}
                  className="flex items-center gap-2 hover:opacity-70 transition-opacity cursor-pointer max-w-[160px]"
                >
                  <User size={22} strokeWidth={1.5} className="shrink-0" />
                  <span className="font-poppins text-[13px] font-medium truncate">{userLabel}</span>
                </button>
                <button
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="hover:opacity-70 transition-opacity cursor-pointer"
                >
                  <LogOut size={20} strokeWidth={1.5} />
                </button>
              </div>
            ) : (
              !loading && (
                <button
                  onClick={() => navigate("/signin")}
                  className="hidden lg:flex items-center gap-2 hover:opacity-70 transition-opacity cursor-pointer"
                >
                  <User size={22} strokeWidth={1.5} />
                  <span className="font-poppins text-[13px] font-medium">Sign In</span>
                </button>
              )
            )}

            <button
              onClick={() => navigate("/wishlist")}
              className="relative hover:opacity-70 transition-opacity cursor-pointer"
            >
              <Heart size={22} strokeWidth={1.5} />
              {ids.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-accent text-white text-[10px] font-poppins font-medium w-[18px] h-[18px] flex items-center justify-center rounded-full">
                  {ids.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="relative hover:opacity-70 transition-opacity"
              aria-label="Open cart"
            >
              <ShoppingBag size={22} strokeWidth={1.5} />
              <span className="absolute -top-1 -right-2 bg-primary text-white text-[10px] font-poppins font-medium w-[18px] h-[18px] flex items-center justify-center rounded-full">
                {itemCountDisplay}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-hairline bg-white dark:bg-[#17171a] px-6 pb-6">
            {visibleNavLinks.map((link) => (
              <button
                key={link.to}
                onClick={() => { navigate(link.to); setMobileOpen(false) }}
                className="block w-full text-left py-3 border-b border-hairline font-jost text-[15px] text-darkgray cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            {!loading && user ? (
              <div className="flex flex-col gap-4 mt-4">
                <button
                  onClick={() => { navigate("/verify-email"); setMobileOpen(false) }}
                  className="flex items-center gap-2 text-darkgray cursor-pointer"
                >
                  <User size={18} strokeWidth={1.5} />
                  <span className="font-poppins text-[13px] truncate max-w-[220px]">{userLabel}</span>
                </button>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-2 text-darkgray cursor-pointer"
                >
                  <LogOut size={18} strokeWidth={1.5} />
                  <span className="font-poppins text-[13px]">Sign Out</span>
                </button>
              </div>
            ) : (
              !loading && (
                <button
                  onClick={() => { navigate("/signin"); setMobileOpen(false) }}
                  className="flex items-center gap-2 mt-4 text-darkgray cursor-pointer"
                >
                  <User size={18} strokeWidth={1.5} />
                  <span className="font-poppins text-[13px]">Sign In</span>
                </button>
              )
            )}
          </div>
        )}
      </nav>

      {/* Mini Cart */}
      <MiniCart open={cartOpen} onClose={() => setCartOpen(false)} />

      {/* Search Overlay */}
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}

