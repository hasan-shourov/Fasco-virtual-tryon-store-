export const staticPages = {
  faq: {
    title: "FAQ's",
    intro:
      "Everything you need to know about shopping with FASCO. Can't find your answer? Contact our support team.",
    sections: [
      {
        heading: "Shipping & Delivery",
        body: "Orders over ৳18,000 enjoy free standard shipping. Standard delivery takes 3-5 business days, express delivery takes 1-2 business days. International shipping is available to most countries.",
      },
      {
        heading: "Returns & Exchanges",
        body: "We offer a 30-day return policy on all items. Items must be unworn with original tags attached. Refunds are processed within 5-7 business days after we receive your return.",
      },
      {
        heading: "Sizing & Fit",
        body: "Our size guide follows standard international sizing. We recommend checking the product measurements on each item's page before ordering. Exchange for a different size is always free.",
      },
      {
        heading: "Payment Methods",
        body: "We accept Visa, Mastercard, American Express, PayPal, and Google Pay. All transactions are secured with 256-bit SSL encryption.",
      },
      {
        heading: "Order Tracking",
        body: "Once your order ships, you will receive a tracking number via email. You can track your delivery directly from your FASCO account dashboard.",
      },
    ],
  },
  contact: {
    title: "Contact Us",
    intro:
      "Our dedicated support team is available 24/7 to help you with any questions or concerns.",
    sections: [
      {
        heading: "Customer Support",
        body: "support@fasco.com   ·   +1 (800) 555-0199",
      },
      {
        heading: "Head Office",
        body: "FASCO Fashion House, 245 Madison Avenue, New York, NY 10016, USA",
      },
      {
        heading: "Business Hours",
        body: "Live chat: 24/7. Phone support: Mon–Sat, 9:00 AM – 9:00 PM (EST).",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    intro:
      "Your privacy is important to us. This policy explains how FASCO collects, uses, and protects your personal information.",
    sections: [
      {
        heading: "Information We Collect",
        body: "When you create an account or place an order, we collect your name, email address, shipping address, phone number, and payment details. We also gather anonymous analytics about browsing behavior to improve our service.",
      },
      {
        heading: "How We Use Your Information",
        body: "We use your information to process orders, personalize your shopping experience, send promotional offers you have opted into, and improve our products and services. We never sell your personal data to third parties.",
      },
      {
        heading: "Data Security",
        body: "All sensitive data is encrypted using industry-standard SSL technology. Payment information is processed by certified payment gateways and is never stored on our servers.",
      },
      {
        heading: "Your Rights",
        body: "You may request access to, correction of, or deletion of your personal data at any time by contacting support@fasco.com.",
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    intro:
      "Please read these terms carefully before using the FASCO website or placing an order.",
    sections: [
      {
        heading: "Account & Orders",
        body: "You agree to provide accurate information when creating an account and placing orders. FASCO reserves the right to cancel any order suspected of fraud.",
      },
      {
        heading: "Prices & Payment",
        body: "All prices are listed in USD and may change without notice. Payment is due at the time of purchase. Sale prices apply only while stock lasts.",
      },
      {
        heading: "Intellectual Property",
        body: "All content on this website, including product designs, logos, and imagery, is the property of FASCO and protected by copyright law.",
      },
      {
        heading: "Limitation of Liability",
        body: "FASCO is not liable for delays caused by carriers or events beyond our control, nor for minor variations in product color due to screen settings.",
      },
    ],
  },
  careers: {
    title: "Careers",
    intro:
      "Join the FASCO family and help shape the future of fashion retail. We're always looking for passionate, creative people.",
    sections: [
      {
        heading: "Fashion Designer",
        body: "Full-time · New York · Own seasonal collections from concept to production, working closely with our creative director and mill partners.",
      },
      {
        heading: "E-Commerce Specialist",
        body: "Full-time · Remote · Manage our online storefront, optimize product pages, and drive conversion through campaigns and email marketing.",
      },
      {
        heading: "Customer Experience Lead",
        body: "Full-time · New York · Lead our 24/7 support team, resolve escalations, and champion a five-star experience for every customer.",
      },
      {
        heading: "How To Apply",
        body: "Send your resume and portfolio to careers@fasco.com with the role name in the subject line. Our team reviews applications within two weeks.",
      },
    ],
  },
  blog: {
    title: "Blog",
    intro:
      "Style guides, behind-the-scenes stories, and the latest from the FASCO fashion world.",
    sections: [
      {
        heading: "The Denim Edit: 6 Ways To Style Your Jacket",
        body: "From oversized streetwear fits to tailored classics, our stylists break down how to make the iconic denim jacket work for every season. Read our full guide in the Journal.",
      },
      {
        heading: "Behind The Collection: Designing With Monochrome",
        body: "Our creative director talks about the black-and-white philosophy that drives every FASCO collection, from material selection to the final stitch.",
      },
      {
        heading: "Accessorize Like A Pro: The Complete Guide",
        body: "Hats, sunglasses, belts, and bags — discover how thoughtful accessories can transform any outfit from simple to editorial-worthy.",
      },
    ],
  },
  invoicing: {
    title: "Invoicing",
    intro:
      "Manage your FASCO invoices, business accounts, and bulk orders in one place.",
    sections: [
      {
        heading: "Business Accounts",
        body: "Create a tax-exempt business account to enjoy net-30 payment terms on qualifying orders. Contact invoicing@fasco.com to get set up within 24 hours.",
      },
      {
        heading: "VAT & Tax Invoices",
        body: "Electronic tax invoices are generated automatically for every order and available for download in your account under the Invoices tab.",
      },
      {
        heading: "Bulk & Wholesale Orders",
        body: "For orders over ৳240,000, our wholesale team offers tiered discounts and dedicated support. Request a quote from invoicing@fasco.com.",
      },
    ],
  },
  contract: {
    title: "Contract",
    intro:
      "Information for partners, suppliers, and brands interested in working with FASCO.",
    sections: [
      {
        heading: "Become A Partner",
        body: "We collaborate with established and emerging designers who share our commitment to quality and timeless design. Submit your brand deck to partnerships@fasco.com.",
      },
      {
        heading: "Distribution Terms",
        body: "All partnership agreements cover distribution rights, shipping schedules, payment terms, and marketing commitments. Standard agreements run for 12 months with renewal options.",
      },
      {
        heading: "Supplier Standards",
        body: "We require all suppliers to meet our ethical sourcing standards, including fair labor practices and sustainable material sourcing. Compliance is audited annually.",
      },
    ],
  },
}

export const contactPage = {
  ...staticPages.contact,
}

export const footerLinks = [
  {
    title: "Support Center",
    links: [
      { label: "FAQ's", to: "/faq" },
      { label: "Contact Us", to: "/contact" },
      { label: "Privacy Policy", to: "/privacy-policy" },
      { label: "Terms & Conditions", to: "/terms" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Careers", to: "/careers" },
      { label: "Blog", to: "/blog" },
      { label: "Invoicing", to: "/invoicing" },
      { label: "Contract", to: "/contract" },
    ],
  },
]