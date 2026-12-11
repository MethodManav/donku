export interface InfoPageContent {
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  updatedAt: string;
  sections: {
    heading: string;
    body: string[];
  }[];
}

export const INFO_PAGES: Record<string, InfoPageContent> = {
  about: {
    slug: "about",
    eyebrow: "Our Identity",
    title: "Built Different. Made To Last.",
    subtitle:
      "Born in India for a generation that refuses disposable trends, DONKU crafts architectural streetwear rooted in fabric density and timeless silhouette.",
    updatedAt: "December 2026",
    sections: [
      {
        heading: "The DONKU Ethos",
        body: [
          "DONKU began with a simple frustration: streetwear silhouettes often looked sharp on screen yet lacked weight, structure, and longevity in person. We set out to build garments where every millimeter of ribbing, stitch density, and GSM weight feels unmistakable the moment you put it on.",
          "Rather than chasing weekly micro-trends, our studio develops limited capsule drops anchored around 260 GSM combed jersey tees, 500 GSM loop-back French terry hoodies, and 14oz wide-leg denim milled to hold form for years.",
        ],
      },
      {
        heading: "Crafted in India, Worn Globally",
        body: [
          "Every piece is pattern-engineered in-house with dropped shoulders, boxy proportions, and custom pigment washes tested across multiple wash cycles before release.",
          "From raw Tiruppur organic cotton yarns to heavy Japanese-inspired twill outerwear, our supply chain balances heritage Indian textile mastery with contemporary global street tailoring.",
        ],
      },
    ],
  },
  contact: {
    slug: "contact",
    eyebrow: "Client Concierge",
    title: "Contact DONKU",
    subtitle:
      "Questions regarding sizing, dispatch timelines, or order modifications? Our concierge team responds within 24 business hours.",
    updatedAt: "Mon – Sat · 10:00 AM – 7:00 PM IST",
    sections: [
      {
        heading: "Customer Care & Orders",
        body: [
          "Email: concierge@donku.in",
          "WhatsApp Concierge: +91 98200 00412 (Order inquiries & size assistance)",
          "Press & Collaborations: studio@donku.in",
        ],
      },
      {
        heading: "Studio & Flagship Dispatch",
        body: [
          "DONKU Atelier Pvt. Ltd., Unit 14, Raghuvanshi Mills Compound, Lower Parel, Mumbai — 400013, Maharashtra, India.",
        ],
      },
    ],
  },
  shipping: {
    slug: "shipping",
    eyebrow: "Fulfillment",
    title: "Shipping Policy",
    subtitle:
      "Fast, insured Pan-India delivery from our Mumbai fulfillment studio with live tracking from dispatch to doorstep.",
    updatedAt: "Effective December 2026",
    sections: [
      {
        heading: "Dispatch & Delivery Timelines",
        body: [
          "All in-stock orders are dispatched within 24–48 business hours from our Mumbai warehouse. During limited capsule drop launches, please allow up to 72 hours for quality inspection and packing.",
          "Metro cities (Mumbai, Delhi NCR, Bengaluru, Hyderabad, Pune, Chennai, Kolkata): 2–4 business days after dispatch. Rest of India: 4–7 business days.",
        ],
      },
      {
        heading: "Shipping Rates",
        body: [
          "Complimentary express shipping across India on all orders of ₹2,999 and above.",
          "A flat ₹199 shipping fee applies to orders below ₹2,999. Cash on Delivery (COD) is available across serviceable pin codes.",
        ],
      },
    ],
  },
  returns: {
    slug: "returns",
    eyebrow: "Care & Assurance",
    title: "Return & Exchange Policy",
    subtitle:
      "Seamless 7-day size exchanges and returns on unworn garments with original tags intact.",
    updatedAt: "Effective December 2026",
    sections: [
      {
        heading: "7-Day Exchange & Return Window",
        body: [
          "We offer a hassle-free 7-day return and size exchange window from the date of delivery. Garments must be unworn, unwashed, free of scent or marks, and returned with original woven tags and packaging intact.",
          "Size exchanges are completely complimentary on your first request, subject to stock availability. Reverse pickup is arranged across 18,000+ Indian pin codes.",
        ],
      },
      {
        heading: "Refund Processing",
        body: [
          "Prepaid orders returned in original condition are refunded to the original payment method or issued as instant DONKU Store Credit within 5–7 business days after quality check at our studio.",
        ],
      },
    ],
  },
  privacy: {
    slug: "privacy",
    eyebrow: "Legal",
    title: "Privacy Policy",
    subtitle:
      "How DONKU collects, protects, and uses your personal information responsibly.",
    updatedAt: "Effective December 2026",
    sections: [
      {
        heading: "Information We Collect",
        body: [
          "When you place an order or subscribe to DONKU dispatches, we collect your name, email address, phone number, and delivery address solely to process orders, provide tracking updates, and share requested drop announcements.",
          "We never sell, rent, or trade customer contact data with third-party marketers.",
        ],
      },
      {
        heading: "Payment Security",
        body: [
          "All digital payments (UPI, Cards, Netbanking) are processed over TLS-encrypted gateways compliant with RBI and PCI-DSS security standards. DONKU never stores raw card credentials.",
        ],
      },
    ],
  },
  terms: {
    slug: "terms",
    eyebrow: "Legal",
    title: "Terms & Conditions",
    subtitle:
      "Terms governing purchases, intellectual property, and use of the DONKU online storefront.",
    updatedAt: "Effective December 2026",
    sections: [
      {
        heading: "Pricing & Availability",
        body: [
          "All prices listed on DONKU are in Indian Rupees (INR) and inclusive of applicable GST unless otherwise specified at checkout.",
          "Limited-edition capsule releases are available strictly while stocks last. Adding an item to your shopping bag does not reserve inventory until checkout is completed.",
        ],
      },
      {
        heading: "Intellectual Property",
        body: [
          "All DONKU trademarks, crests, garment designs, photography, and editorial copy remain the exclusive property of DONKU Atelier Pvt. Ltd. Unauthorized reproduction or commercial use is strictly prohibited.",
        ],
      },
    ],
  },
};
