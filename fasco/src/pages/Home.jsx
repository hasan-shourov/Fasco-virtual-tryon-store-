import HeroSection from "../components/home/HeroSection"
import BrandLogos from "../components/home/BrandLogos"
import NewArrivals from "../components/home/NewArrivals"
import DealOfTheMonth from "../components/home/DealOfTheMonth"
import Testimonials from "../components/home/Testimonials"
import PromotionalSlider from "../components/layout/PromotionalSlider"
import InstagramGallery from "../components/layout/InstagramGallery"
import Newsletter from "../components/layout/Newsletter"

export default function Home() {
  return (
    <div>
      <HeroSection />
      <BrandLogos />
      <NewArrivals />
      <DealOfTheMonth />
      <PromotionalSlider />
      <Testimonials />
      <InstagramGallery />
      <Newsletter />
    </div>
  )
}