-- Keep existing CMS edits when applying this migration.
INSERT INTO cms_sections (page_key, section_key, content_json) VALUES
  ('passes', 'pricing', $content$
{
  "tiers": [
    {
      "id": "silver",
      "name": "Silver Club Pass",
      "monthly": 3500,
      "badge": "Starter",
      "desc": "Essential access to Saltwater Pool & Co-Work Lounge.",
      "features": [
        "12 Saltwater Pool sessions / month",
        "6 Co-Work Day Passes / month",
        "5% Club Cafe privilege",
        "₹0.00 direct booking fee"
      ]
    },
    {
      "id": "gold",
      "name": "Gold Club Pass",
      "monthly": 6500,
      "badge": "Most Popular Choice",
      "highlight": true,
      "desc": "Unlimited Pool & Co-Work with Banquet & Cafe perks.",
      "features": [
        "Unlimited Saltwater Pool lap sessions",
        "Unlimited Co-Work Flexi-Desk access",
        "15% Club Cafe & Banquet discount",
        "2 Guest Passes / month"
      ]
    },
    {
      "id": "platinum",
      "name": "Platinum Elite Pass",
      "monthly": 11500,
      "badge": "All-Access VIP",
      "desc": "Dedicated desk, private coaching & priority banquet holds.",
      "features": [
        "Dedicated Co-Work Desk + 4K Pod hours",
        "Unlimited Pool + 2 Swim Coaching sessions",
        "25% Club Cafe & Priority Banquet Hold",
        "6 Guest Passes / month"
      ]
    },
    {
      "id": "quad",
      "name": "Corporate & Family Quad Pass",
      "monthly": 19500,
      "badge": "4 Members",
      "desc": "Unified club privileges for 4 family members or executives.",
      "features": [
        "4 linked Digital Member QR Passes",
        "Unlimited Pool & Co-Work for all 4",
        "20% Banquet & Catering privilege",
        "Dedicated concierge WhatsApp line"
      ]
    }
  ],
  "servicePasses": [
    {
      "id": "pool-monthly",
      "name": "Saltwater Pool Monthly Pass",
      "monthly": 2400,
      "desc": "Unlimited 25m 6-lane saltwater lap sessions (Morning & Evening)."
    },
    {
      "id": "cowork-monthly",
      "name": "Co-Working Monthly Pass",
      "monthly": 5500,
      "desc": "Unlimited 1 Gbps fiber lounge access + 4 hrs 4K Meeting Pod."
    },
    {
      "id": "cafe-refuel",
      "name": "Club Cafe Refuel Pass",
      "monthly": 1800,
      "desc": "20 artisan coffees or recovery bowls redeemable all month."
    },
    {
      "id": "banquet-priority",
      "name": "Banquet Priority Patron",
      "monthly": 4000,
      "desc": "Priority date holds & 15% off Grand Reception / Summit packages."
    }
  ],
  "bundleFacilities": [
    {
      "id": "pool",
      "label": "Saltwater Pool (Unlimited Laps)",
      "price": 2400
    },
    {
      "id": "cowork",
      "label": "Co-Work Flexi-Desk",
      "price": 4500
    },
    {
      "id": "pod",
      "label": "4K Meeting Pod (6 hrs/mo)",
      "price": 1800
    },
    {
      "id": "cafe",
      "label": "Club Cafe Daily Brew Perk",
      "price": 1500
    },
    {
      "id": "banquet",
      "label": "Banquet Priority & 15% Off",
      "price": 2000
    }
  ],
  "annualDiscount": 20,
  "bundleDiscountTwo": 10,
  "bundleDiscountThree": 15,
  "defaultBundle": [
    "pool",
    "cowork"
  ]
}
$content$::jsonb),
  ('cafe', 'gallery', $content$
{
  "heading": "Inside the Café",
  "intro": "",
  "items": [
    {
      "id": "club-cafe",
      "title_en": "Club Café",
      "caption_en": "",
      "image_url": "/images/cafe.webp",
      "alt_text_en": "Club Café",
      "focal_x": 50,
      "focal_y": 50,
      "is_featured": true,
      "sort_order": 0,
      "is_visible": true
    },
    {
      "id": "cafe-seating",
      "title_en": "Café seating",
      "caption_en": "",
      "image_url": "/coworking/9-cafe.webp",
      "alt_text_en": "Café seating",
      "focal_x": 50,
      "focal_y": 50,
      "is_featured": false,
      "sort_order": 1,
      "is_visible": true
    }
  ]
}
$content$::jsonb),
  ('visit', 'details', $content$
{
  "title": "Plan your visit",
  "description": "Find your way to Porunai Sports & Recreation Club on the Porunai Riverfront in Tirunelveli.",
  "address": [
    "Porunai Riverfront",
    "Tirunelveli, Tamil Nadu"
  ],
  "hours": "Daily, 5:30 AM to 11:00 PM",
  "hoursNote": "Check your facility for available times.",
  "image": "/images/turf-golden-hour.webp",
  "mapUrl": "https://www.google.com/maps/search/?api=1&query=Porunai%20Sports%20%26%20Recreation%20Club%2C%20Tirunelveli%2C%20Tamil%20Nadu",
  "parkingUrl": "https://wa.me/916381406998?text=Hi%20Porunai%20Club%2C%20I%E2%80%99m%20planning%20a%20visit.%20Could%20you%20send%20me%20the%20entrance%20location%20and%20parking%20details%3F",
  "facilities": [
    {
      "name": "Turf arena",
      "href": "/turf",
      "detail": "Football, box cricket and volleyball"
    },
    {
      "name": "Saltwater pool",
      "href": "/pool",
      "detail": "Lane bookings and swim academy"
    },
    {
      "name": "Coworking",
      "href": "/coworking",
      "detail": "Desks, meeting pods and day passes"
    },
    {
      "name": "Café",
      "href": "/cafe",
      "detail": "Coffee, tables and group enquiries"
    },
    {
      "name": "Banquet",
      "href": "/banquet",
      "detail": "Private celebrations and team events"
    }
  ]
}
$content$::jsonb),
  ('about', 'content', $content$
{
  "sections": {
    "hero": {
      "heading": "PORUNAI",
      "maskWord": "PORUNAI",
      "desktopImageUrl": "/images/turf-golden-hour.webp",
      "desktopImageAlt": "Porunai turf at sunset",
      "mobileImageUrl": "/images/turf-golden-hour.webp",
      "mobileImageAlt": "Porunai turf at sunset"
    },
    "story": {
      "heading": "Our Story"
    },
    "why_porunai": {
      "heading": "Why Porunai?",
      "modelUrl": "",
      "emblemSvgUrl": "/golden-leap/porunai.svg",
      "fallbackImageUrl": "/images/porunai-logo-en.webp",
      "emblemAlt": "Porunai Club",
      "enable3d": false
    },
    "vision_mission": {
      "heading": "Built With Purpose.",
      "visionTitle": "Vision",
      "visionStatement": "A place in Nellai where people can pursue their interests and grow together.",
      "visionImageUrl": "/images/turf-golden-hour.webp",
      "visionImageAlt": "Porunai turf at sunset",
      "missionTitle": "Mission",
      "missionStatement": "Bring sport, work and shared experiences together in welcoming spaces.",
      "missionImageUrl": "/banquet/01-hero/desktop.webp",
      "missionImageAlt": "Porunai banquet hall"
    },
    "leadership": {
      "heading": "Club Leadership",
      "backdropUrl": "/images/turf-golden-hour.webp",
      "backdropAlt": "Porunai turf at sunset"
    },
    "life_gallery": {
      "heading": "Life at Porunai"
    }
  },
  "storyTitle": "About the Club",
  "storyTab": "Porunai Club",
  "storyImage": "/images/turf-golden-hour.webp",
  "storyImageAlt": "Porunai turf at sunset"
}
$content$::jsonb)
ON CONFLICT (page_key, section_key) DO NOTHING;
