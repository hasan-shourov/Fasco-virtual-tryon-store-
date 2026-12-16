import { brandLogos } from "../../data/products"

export default function BrandLogos() {
  const doubled = [...brandLogos, ...brandLogos]

  return (
    <section className="py-10 lg:py-14 bg-lightgray overflow-hidden">
      <div className="container-x">
        <div className="overflow-hidden">
          <div className="flex w-max animate-marquee">
            {doubled.map((brand, i) => (
              <div
                key={i}
                className="shrink-0 flex items-center justify-center px-8 lg:px-12 opacity-50 hover:opacity-80 transition-opacity"
              >
                <span className="font-volkhov text-[22px] lg:text-[26px] font-bold text-darkgray whitespace-nowrap tracking-wider">
                  {brand}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}