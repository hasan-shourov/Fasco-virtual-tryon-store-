function Badge({ children }) {
  return (
    <div className="bg-white rounded h-[26px] px-2 flex items-center justify-center">
      {children}
    </div>
  )
}

function VisaBadge() {
  return (
    <Badge>
      <svg width="30" height="18" viewBox="0 0 30 18" className="block">
        <text
          x="1"
          y="14"
          fontFamily="Arial, Helvetica, sans-serif"
          fontSize="13"
          fontWeight="bold"
          fontStyle="italic"
          fill="#1A1F71"
        >
          VISA
        </text>
      </svg>
    </Badge>
  )
}

function MastercardBadge() {
  return (
    <Badge>
      <svg width="32" height="20" viewBox="0 0 40 24" className="block">
        <circle cx="14" cy="12" r="10" fill="#EB001B" />
        <circle cx="26" cy="12" r="10" fill="#F79E1B" opacity="0.7" />
      </svg>
    </Badge>
  )
}

function PayPalBadge() {
  return (
    <Badge>
      <span className="italic font-bold text-[15px] leading-none tracking-tight">
        <span className="text-[#179BD7]">Pay</span>
        <span className="text-[#1A1F71]">Pal</span>
      </span>
    </Badge>
  )
}

function GooglePayBadge() {
  return (
    <Badge>
      <span
        className="text-[17px] leading-none font-bold mr-0.5"
        style={{
          background:
            "linear-gradient(90deg, #4285F4 0% 25%, #EA4335 25% 50%, #FBBC05 50% 75%, #34A853 75% 100%)",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          color: "transparent",
        }}
      >
        G
      </span>
      <span className="text-[#5F6368] font-medium text-[12px] leading-none">Pay</span>
    </Badge>
  )
}

export default function PaymentBadges({ className = "" }) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <VisaBadge />
      <MastercardBadge />
      <PayPalBadge />
      <GooglePayBadge />
    </div>
  )
}