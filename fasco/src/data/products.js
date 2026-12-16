const categories = [
  { id: "men", name: "Men's Fashion" },
  { id: "women", name: "Women's Fashion" },
  { id: "wacc", name: "Women Accessories" },
  { id: "macc", name: "Men Accessories" },
  { id: "deals", name: "Discount Deals" },
]

const testimonials = [
  {
    id: 1,
    quote:
      "FASCO has completely changed the way I shop for fashion. The quality is unmatched and the pieces are stunning. Highly recommended!",
    name: "James K.",
    title: "Traveler",
    rating: 5,
    avatar: "https://i.pravatar.cc/150?img=12",
  },
  {
    id: 2,
    quote:
      "Amazing selection of designer clothes at great prices. Shipping was fast and the customer service was exceptional throughout.",
    name: "Megen W.",
    title: "UI Designer",
    rating: 5,
    avatar: "https://i.pravatar.cc/150?img=47",
  },
  {
    id: 3,
    quote:
      "I've ordered multiple times and every single piece exceeded my expectations. FASCO is now my go-to for everything fashion.",
    name: "Suzan B.",
    title: "UI Designer",
    rating: 5,
    avatar: "https://i.pravatar.cc/150?img=45",
  },
  {
    id: 4,
    quote:
      "The attention to detail in every garment is remarkable. I received so many compliments wearing FASCO pieces. Absolutely love it!",
    name: "Emily R.",
    title: "Content Creator",
    rating: 5,
    avatar: "https://i.pravatar.cc/150?img=32",
  },
  {
    id: 5,
    quote:
      "Fast delivery, beautiful packaging, and the clothes fit perfectly. This is what premium online shopping should feel like.",
    name: "Daniel M.",
    title: "Photographer",
    rating: 4,
    avatar: "https://i.pravatar.cc/150?img=68",
  },
  {
    id: 6,
    quote:
      "I was hesitant at first but the quality speaks for itself. The denim jacket I bought is now my favorite piece of clothing.",
    name: "Lily C.",
    title: "Fashion Blogger",
    rating: 5,
    avatar: "https://i.pravatar.cc/150?img=44",
  },
  {
    id: 7,
    quote:
      "Great range of sizes and the color accuracy of the photos is spot on. What you see is exactly what you get. Very impressed.",
    name: "Mikael N.",
    title: "Software Engineer",
    rating: 4,
    avatar: "https://i.pravatar.cc/150?img=53",
  },
  {
    id: 8,
    quote:
      "From casual wear to formal outfits, FASCO covers every occasion. The deals section is an absolute gem for budget shoppers.",
    name: "Aria S.",
    title: "Marketing Manager",
    rating: 5,
    avatar: "https://i.pravatar.cc/150?img=25",
  },
]

const brandLogos = [
  "Chanel",
  "Louis Vuitton",
  "Prada",
  "Calvin Klein",
  "Gucci",
  "Zara",
  "Armani",
  "Versace",
]

const filters = {
  sizes: ["S", "M", "L", "XL"],
  prices: [
    { label: "৳0 - ৳6,000", min: 0, max: 50 },
    { label: "৳6,000 - ৳12,000", min: 50, max: 100 },
    { label: "৳12,000 - ৳18,000", min: 100, max: 150 },
    { label: "৳18,000 - ৳24,000", min: 150, max: 200 },
    { label: "৳36,000 - ৳48,000", min: 300, max: 400 },
  ],
  brands: [
    "Minimog",
    "Retrolie",
    "Abby",
    "Brook",
    "Learts",
    "Vagabond",
    "Fasco",
    "Denim",
  ],
  collections: [
    "All products",
    "Best sellers",
    "New arrivals",
    "Accessories",
    "Discount Deals",
  ],
  tags: [
    "Fashion",
    "Hats",
    "Sandal",
    "Belt",
    "Bags",
    "Snacker",
    "Denim",
    "Minimog",
    "Vagabond",
    "Sunglasses",
    "Beachwear",
    "Dress",
    "T-shirt",
    "Jacket",
    "Blazer",
    "Knitwear",
    "Trousers",
    "Skirt",
    "Shirt",
    "Top",
    "Outerwear",
  ],
  colors: [
    { name: "Black", hex: "#000000" },
    { name: "White", hex: "#ffffff" },
    { name: "Gray", hex: "#8A8A8A" },
    { name: "Red", hex: "#DA3F3F" },
    { name: "Blue", hex: "#8DB4D2" },
    { name: "Pink", hex: "#FFD1DC" },
    { name: "Beige", hex: "#D2B48C" },
    { name: "Green", hex: "#6B8E23" },
  ],
}

const dealTimerEndDate = "2026-12-31T23:59:59"

const priceOptions = filters.prices

export {
  categories,
  testimonials,
  brandLogos,
  filters,
  priceOptions,
  dealTimerEndDate,
}
