export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: {
    title: string;
    body: string;
  };
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideLink {
  label: string;
  href: string;
}

export interface BuyingGuide {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  description: string;
  keywords: string[];
  intro: string;
  keyTakeaways: string[];
  sections: GuideSection[];
  faqs: GuideFaq[];
  relatedLinks: GuideLink[];
}

export const BUYING_GUIDES: BuyingGuide[] = [
  {
    slug: 'sneaker-buying-guide-india',
    title: 'Sneaker Buying Guide India: Fit, Quality & Care',
    shortTitle: 'Sneaker Buying Guide',
    category: 'Footwear',
    readTime: '5 min read',
    publishedAt: '2026-12-17',
    updatedAt: '2026-12-17',
    description:
      'Complete sneaker buying guide for India: how to pick the right UK/EU size, check stitching and sole construction, and keep your kicks clean.',
    keywords: [
      'sneaker buying guide india',
      'how to buy sneakers online india',
      'sneaker size guide uk eu',
      'fashion friday sneakers',
    ],
    intro:
      'Choosing the right pair of sneakers online comes down to accurate foot measurement, understanding silhouette sizing, and knowing what construction details hold up in Indian weather.',
    keyTakeaways: [
      'Measure both feet in centimetres at the end of the day when feet are slightly wider.',
      'Check UK, US, and EU conversions carefully—streetwear silhouettes can vary by half a size.',
      'Prioritise stitched cupsoles, clean glue lines, and breathable linings for daily Indian wear.',
      'Store pairs away from direct sunlight and clean midsoles with mild soap rather than harsh bleach.',
    ],
    sections: [
      {
        id: 'measuring-your-size',
        heading: '1. How to Measure Your Foot Size Accurately',
        paragraphs: [
          'Sizing inconsistencies happen most often when shoppers guess based on an old pair from a different brand. Instead, stand flat on a sheet of paper against a wall, mark the tip of your longest toe, and measure the distance from heel to toe in centimetres.',
          'Always measure both feet and use the larger measurement. If you wear thick crew socks with low-top or high-top sneakers, allow roughly 0.5 cm of extra toe room.',
        ],
        bullets: [
          'Narrow feet: stick true to your measured UK/EU size.',
          'Wide feet or high insteps: consider going up half or one full size on snug court silhouettes.',
          'Running & chunky mesh silhouettes: usually offer more forefoot volume than leather court pairs.',
        ],
        callout: {
          title: 'Need exact UK/EU/CM charts?',
          body: 'Cross-check your foot length in centimetres against our Size Guide before placing an order.',
        },
      },
      {
        id: 'materials-and-construction',
        heading: '2. Materials & Construction Details That Matter',
        paragraphs: [
          'Different uppers age differently in humid or dusty conditions. Smooth leather and coated synthetics wipe clean quickly during monsoon commutes, while suede and open mesh offer better airflow in peak summer heat.',
          'Look closely at midsole-to-upper bonding, heel counter stiffness, and insole cushioning. A firm heel counter keeps your ankle supported, while a stitched cupsole resists separation over months of concrete walking.',
        ],
        bullets: [
          'Leather & synthetic leather: durable, easy to wipe down, holds structured shape.',
          'Suede & nubuck: rich texture; pair with a water-repellent spray and dry suede brush.',
          'Mesh & knit: lightweight and breathable; clean gently with a soft brush and mild soap.',
        ],
      },
      {
        id: 'care-and-storage',
        heading: '3. Cleaning, Rotation & Storage',
        paragraphs: [
          'Rotating between two pairs extends midsole foam life and lets inner linings dry completely between wears. Never machine-wash structured sneakers or dry them under harsh midday sun, which can yellow midsoles and weaken adhesives.',
          'Remove laces before washing, use cedar or paper shoe trees to hold the toe-box shape, and wipe dusty outsoles after outdoor wear.',
        ],
      },
      {
        id: 'ordering-and-delivery',
        heading: '4. Ordering, Payments & Unboxing Check',
        paragraphs: [
          'Fashion Friday dispatches orders within 24–48 hours and delivers across India in 2–7 working days depending on location and local courier serviceability. Prepaid orders via Razorpay include free shipping, while Cash on Delivery (eligible items only) carries a ₹200 upfront non-refundable COD shipping charge.',
          'When your box arrives, always record a continuous, uncut 360° unboxing video before breaking the seal—this protects your eligibility under our 7-day return policy if an item arrives damaged or incorrect.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Should I size up for wide feet when buying sneakers online?',
        answer:
          'Yes. If you have wide feet and are ordering a narrow court or retro runner silhouette, sizing up by half to one full UK size typically prevents toe-box pinching.',
      },
      {
        question: 'How should I clean white sneaker midsoles without yellowing them?',
        answer:
          'Use lukewarm water with a drop of mild liquid detergent and a soft-bristle brush, then pat dry with a microfiber cloth and air-dry in the shade.',
      },
      {
        question: 'Does Fashion Friday offer free shipping on sneakers?',
        answer:
          'Yes, all prepaid orders paid via Razorpay qualify for free pan-India shipping. COD orders require a ₹200 upfront non-refundable COD shipping fee.',
      },
    ],
    relatedLinks: [
      { label: 'Shop Sneakers', href: '/snkrs' },
      { label: 'Size Guide', href: '/help/size-guide' },
      { label: 'Quality Guide', href: '/help/quality-guide' },
      { label: 'Shipping Policy', href: '/help/shipping' },
    ],
  },
  {
    slug: 'oversized-streetwear-fit-guide',
    title: 'Oversized Streetwear Fit Guide: GSM, Cuts & Sizing',
    shortTitle: 'Streetwear Fit Guide',
    category: 'Apparel',
    readTime: '5 min read',
    publishedAt: '2026-12-17',
    updatedAt: '2026-12-17',
    description:
      'Learn how to pick oversized tees, hoodies, and streetwear silhouettes: chest width, drop-shoulder drape, fabric GSM, and wash care.',
    keywords: [
      'oversized t shirt fit guide',
      'streetwear gsm guide india',
      'drop shoulder sizing guide',
      'fashion friday clothing',
    ],
    intro:
      'Great streetwear starts with proportion. Understanding garment measurements, fabric GSM, and shoulder drop makes it easy to nail a relaxed drape instead of an accidental sloppy fit.',
    keyTakeaways: [
      'Always compare chest width and garment length against a tee you already love.',
      '220–260 GSM cotton holds a structured boxy drape; 180–200 GSM is lighter for humid days.',
      'Oversized silhouettes are already cut wide—stay true to size unless you want an extra-baggy look.',
      'Wash printed and heavyweight cotton inside out in cold water to preserve graphics and collar rib.',
    ],
    sections: [
      {
        id: 'boxy-vs-oversized',
        heading: '1. Boxy Fit vs. Classic Oversized',
        paragraphs: [
          'Not every loose tee drapes the same way. A boxy fit keeps a wider chest and dropped shoulders with a slightly cropped hem that sits cleanly at the waistband, making it ideal with relaxed cargos or wide-leg denim.',
          'A classic oversized fit extends both the chest width and overall body length, giving extra coverage below the hip for layered street outfits.',
        ],
        bullets: [
          'Measure a favourite tee flat across the chest (1 inch below the armhole) and double it.',
          'Check shoulder seam width—dropped shoulders usually add 2–4 inches over regular-fit tees.',
          'Stay true to your usual size for intended oversized drape; size down one only if you prefer a neater silhouette.',
        ],
      },
      {
        id: 'understanding-gsm',
        heading: '2. Understanding Fabric Weight (GSM)',
        paragraphs: [
          'GSM stands for grams per square metre and measures fabric density rather than quality alone. Higher GSM cotton feels substantial and holds sharp creases less easily, while mid-weight jersey breathes faster in warm coastal cities.',
        ],
        bullets: [
          '180–200 GSM: breathable everyday jersey suited for peak summer layering.',
          '220–260 GSM: heavyweight streetwear sweet spot with structured shoulder drape.',
          '320–450 GSM French terry / fleece: ideal for hoodies, sweatshirts, and winter outerwear.',
        ],
      },
      {
        id: 'wash-and-print-care',
        heading: '3. Preserving Ribbed Collars & Prints',
        paragraphs: [
          'Turn graphic tees and hoodies inside out before cold-water washing on a gentle cycle. Avoid tumble drying at high heat or ironing directly over screen prints and puff ink.',
          'Hang-drying heavyweight tees on wide hangers prevents shoulder dimples and keeps necklines crisp.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Should I size up for an oversized streetwear tee?',
        answer:
          'Usually no. Oversized and drop-shoulder tees are already cut wider in the chest and sleeves, so your standard size delivers the intended silhouette.',
      },
      {
        question: 'What GSM is best for Indian weather?',
        answer:
          'A 200–240 GSM combed cotton tee balances breathable comfort with enough structure so the fabric does not cling.',
      },
      {
        question: 'How do I check my exact chest and length measurements?',
        answer:
          'Lay your best-fitting tee flat on a table, measure armpit-to-armpit and shoulder-to-hem, and match those numbers to our Size Guide.',
      },
    ],
    relatedLinks: [
      { label: 'Shop Clothing', href: '/categories/clothing' },
      { label: 'Size Guide', href: '/help/size-guide' },
      { label: 'Quality Guide', href: '/help/quality-guide' },
      { label: 'Returns & Exchanges', href: '/help/returns' },
    ],
  },
  {
    slug: 'watches-buying-and-care-guide',
    title: 'Watches Buying & Care Guide: Case Size, Straps & Daily Wear',
    shortTitle: 'Watches Buying Guide',
    category: 'Accessories',
    readTime: '4 min read',
    publishedAt: '2026-12-17',
    updatedAt: '2026-12-17',
    description:
      'How to choose the right watch case diameter, lug-to-lug proportion, strap material, and water resistance care for everyday styling.',
    keywords: [
      'watch buying guide india',
      'watch case size wrist guide',
      'stainless steel vs leather watch care',
      'fashion friday watches',
    ],
    intro:
      'A watch anchors your wrist game—whether you wear minimal everyday streetwear or sharper smart-casual layers. Focusing on case diameter, lug-to-lug length, and strap choice ensures a balanced fit on your wrist.',
    keyTakeaways: [
      'Case diameters of 38–42 mm suit most wrists; check lug-to-lug length so lugs do not overhang.',
      'Stainless steel bracelets handle humidity well; leather straps patina best when kept dry.',
      'Match water-resistance ratings realistically—splash resistance is not the same as swimming.',
      'Wipe sweat and dust off the caseback with a soft microfiber cloth after wear.',
    ],
    sections: [
      {
        id: 'wrist-proportion',
        heading: '1. Matching Case Size to Your Wrist',
        paragraphs: [
          'Case diameter gets all the attention, but lug-to-lug distance (top strap pin to bottom strap pin) determines whether a watch looks tailored or oversized on your wrist.',
          'Measure your wrist circumference with a flexible tape where you normally wear a watch—just above the wrist bone.',
        ],
        bullets: [
          '6.0–6.5 inch wrist: 36–40 mm cases sit cleanly without lug overhang.',
          '6.5–7.25 inch wrist: 39–42 mm works effortlessly for dress and sport styles.',
          '7.25+ inch wrist: 41–44 mm chronographs and bold sport cases look well-proportioned.',
        ],
      },
      {
        id: 'straps-and-bracelets',
        heading: '2. Choosing Straps & Bracelets for Indian Climate',
        paragraphs: [
          'In warm, humid weather, stainless steel bracelets and silicone/resin straps resist moisture and clean easily. Leather straps elevate minimal outfits but last longer when alternated and kept away from heavy rain.',
        ],
        bullets: [
          'Steel link bracelets: versatile, durable, easy to resize for a snug fit.',
          'Silicone / FKM rubber: sweat-proof and lightweight for all-day errands.',
          'Leather straps: comfortable and classic; avoid soaking and condition occasionally.',
        ],
      },
      {
        id: 'water-and-care',
        heading: '3. Everyday Care & Water Resistance',
        paragraphs: [
          'Keep crowns pushed in or screwed down before washing hands, and avoid exposing watches to hot showers or steam, which can stress gaskets. Store timepieces in a dry pouch or watch box away from strong magnets.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is the safest all-round watch case size?',
        answer:
          'Between 38 mm and 41 mm suits most wrist sizes and transitions easily between casual tees and layered outfits.',
      },
      {
        question: 'Can I wear a splash-resistant watch in the shower?',
        answer:
          'No. Warm water, soap, and steam can degrade watch seals over time even on watches rated for light splashes.',
      },
      {
        question: 'How should I clean a stainless steel watch bracelet?',
        answer:
          'Wipe with a damp microfiber cloth, use a soft dry brush around clasp links if needed, and dry thoroughly.',
      },
    ],
    relatedLinks: [
      { label: 'Shop Watches', href: '/categories/watches' },
      { label: 'Quality Guide', href: '/help/quality-guide' },
      { label: 'Payments & COD', href: '/help/payments' },
      { label: 'Returns & Exchanges', href: '/help/returns' },
    ],
  },
  {
    slug: 'clogs-and-slides-buying-guide',
    title: 'Clogs & Slides Buying Guide: Comfort, Grip & Sizing',
    shortTitle: 'Clogs & Slides Guide',
    category: 'Footwear',
    readTime: '4 min read',
    publishedAt: '2026-12-17',
    updatedAt: '2026-12-17',
    description:
      'Find the right fit and cushioning in EVA clogs and slides: indoor/outdoor grip, wet-weather care, and sizing tips for barefoot or sock wear.',
    keywords: [
      'clogs buying guide india',
      'slides size guide',
      'eva foam clogs care',
      'fashion friday slippers slides',
    ],
    intro:
      'Molded foam clogs and recovery slides have become everyday essentials. Getting the right footbed length and arch support keeps them comfortable for long walks, travel, and post-gym wear.',
    keyTakeaways: [
      'Choose a footbed with ~0.5 cm margin at both heel and toes—never let your heel hang off.',
      'If you wear slides with thick socks, size up when you sit between two sizes.',
      'Look for textured wet-grip outsoles if you wear clogs outdoors during monsoon months.',
      'Never leave EVA foam clogs in hot parked cars or direct afternoon sun, as heat can shrink foam.',
    ],
    sections: [
      {
        id: 'fit-and-sock-clearance',
        heading: '1. Sizing for Barefoot vs. Socks',
        paragraphs: [
          'Unlike laced sneakers, slip-on slides and clogs rely on forefoot strap volume and contoured heel cups to stay secure. If your toes press against the front rim of a clog, you need the next size up.',
          'If you regularly pair slides with crew socks, check instep height and size up when you sit on a half-size boundary.',
        ],
        bullets: [
          'Exact fit: heel sits neatly inside the rear rim with a small gap ahead of your longest toe.',
          'High instep: look for adjustable straps or wider-band slides.',
        ],
      },
      {
        id: 'cushioning-and-grip',
        heading: '2. Cushioning, Arch Support & Wet Traction',
        paragraphs: [
          'Dual-density or molded EVA footbeds absorb impact without feeling mushy. Textured footbed ridges stop your foot from slipping forward, while siped rubber or deep-lug outsoles improve traction on tiled floors and wet pavements.',
        ],
      },
      {
        id: 'heat-and-cleaning',
        heading: '3. Cleaning & Heat Protection',
        paragraphs: [
          'Rinse foam clogs and slides with cool water and mild soap, then dry in the shade. High heat—including car dashboards, balconies in peak sun, or dryers—can warp or shrink molded EVA foam.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Why should I keep EVA clogs out of direct sun?',
        answer:
          'Closed-cell EVA foam can soften, warp, or shrink when exposed to prolonged high heat.',
      },
      {
        question: 'Should I size up in slides if I wear socks?',
        answer:
          'If you sit between sizes or have a high instep, sizing up gives comfortable room for thicker socks.',
      },
      {
        question: 'How do I claim a return if my slides arrive with a sizing/order defect?',
        answer:
          'Keep tags intact and record an uncut 360° unboxing video upon delivery so our team can assist within our 7-day return window.',
      },
    ],
    relatedLinks: [
      { label: 'Shop Slippers & Slides', href: '/categories/slippers' },
      { label: 'Size Guide', href: '/help/size-guide' },
      { label: 'Shipping Policy', href: '/help/shipping' },
      { label: 'Returns & Exchanges', href: '/help/returns' },
    ],
  },
];

export function getBuyingGuideBySlug(slug: string): BuyingGuide | undefined {
  return BUYING_GUIDES.find((guide) => guide.slug === slug);
}
