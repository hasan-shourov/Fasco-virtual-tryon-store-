import { Gem, ShieldCheck, Truck, Headphones } from "lucide-react"

const features = [
  {
    icon: Gem,
    title: "High Quality",
    desc: "crafted from top materials",
  },
  {
    icon: ShieldCheck,
    title: "Warranty Protection",
    desc: "Over 2 years",
  },
  {
    icon: Truck,
    title: "Free Shipping",
    desc: "Order over ৳18,000",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    desc: "Dedicated support",
  },
]

export default function FeaturesBanner() {
  return (
    <div className="bg-primary text-white">
      <div className="container-x">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-0 divide-x divide-white/20">
          {features.map((f) => (
            <div
              key={f.title}
              className="flex items-center justify-center gap-4 px-4 lg:px-8 py-5 lg:py-6"
            >
              <f.icon size={28} strokeWidth={1.5} className="shrink-0 text-white/80" />
              <div>
                <p className="font-poppins text-[13px] lg:text-[14px] font-semibold text-white leading-tight">
                  {f.title}
                </p>
                <p className="font-jost text-[12px] lg:text-[13px] text-white/70 mt-0.5">
                  {f.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}