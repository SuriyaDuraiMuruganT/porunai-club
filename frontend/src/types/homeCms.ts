export interface HeroCardItem {
  id: string;
  title: string;
  imageUrl: string;
  href: string;
}

export interface HeroCmsData {
  videoUrl: string;
  posterUrl: string;
  goatImageUrl: string;
  headlineLine1: string;
  headlineLine2: string;
  headlineLine3: string;
  orbitDurationSec: number;
  bookNowLabel: string;
  bookNowHref: string;
  aboutLabel: string;
  aboutHref: string;
  cards: HeroCardItem[];
}

export interface ServiceCardFeature {
  label: string;
  icon: string;
}

export interface ServiceCardItem {
  id: string;
  title: string;
  topBadge: string;
  bannerText: string;
  bannerIcon: string;
  /** Optional, shown on the card as the price line, e.g. "From ₹800 / hour". Empty = not shown. */
  priceText?: string;
  actionLabel: string;
  imageUrl: string;
  href: string;
  spotlightRgb: string;
  staggerDirection: "up" | "down";
  isVisible: boolean;
  features: ServiceCardFeature[];
}

export interface ServicesCmsData {
  heading: string;
  subheading: string;
  staggerMs: number;
  items: ServiceCardItem[];
}

export interface ReelItem {
  id: string;
  title: string;
  serviceTag: string;
  videoUrl: string;
  posterUrl: string;
  ctaHref: string;
  isVisible: boolean;
  sortOrder: number;
}

export interface ReelsGridCmsData {
  heading: string;
  subheading: string;
  items: ReelItem[];
}

export interface FounderSocialLink {
  id: string;
  label: string;
  href: string;
  platform: string;
}

export interface FounderMilestoneItem {
  id: string;
  title: string;
  detail: string;
  href: string;
}

export interface FounderCmsData {
  headingPrimary: string;
  headingAccent: string;
  bio: string;
  founderQuote?: string;
  aboutHeroTitle?: string;
  pillars: string[];
  locationText: string;
  aboutCtaLabel: string;
  aboutCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  founderName: string;
  founderRole: string;
  badgeTitle: string;
  badgeCode: string;
  portraitUrl: string;
  safetyTitle?: string;
  safetyDesc?: string;
  refundTitle?: string;
  refundDesc?: string;
  privacyTitle?: string;
  privacyDesc?: string;
  socialLinks: FounderSocialLink[];
  milestones: FounderMilestoneItem[];
}

export interface MembershipTierItem {
  id: string;
  tierLabel: string;
  title: string;
  subtitle: string;
  price: string;
  period: string;
  ctaLabel: string;
  ctaHref: string;
  featured: boolean;
  tone: "silver" | "gold" | "emerald" | "amber";
  perks: string[];
}

export interface MembershipCmsData {
  heading: string;
  subheading: string;
  backgroundImageUrl: string;
  tiers: MembershipTierItem[];
}

export interface FooterColumnLink {
  label: string;
  href: string;
}

export interface FooterColumn {
  title: string;
  links: FooterColumnLink[];
}

export interface FooterSocialLink {
  label: string;
  href: string;
  platform: string;
}

export interface FooterCmsData {
  tagline: string;
  hoursLocationText: string;
  wordmark: string;
  ctaLabel: string;
  ctaHref: string;
  inputPlaceholder: string;
  noSpamCaption: string;
  logoUrl?: string;
  columns: FooterColumn[];
  socialLinks: FooterSocialLink[];
}

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface NavFacilityItem extends NavLinkItem {
  desc: string;
}

export interface NavbarCmsData {
  logoUrl: string;
  loginLabel: string;
  bookNowLabel: string;
  facilitiesLabel: string;
  facilities: NavFacilityItem[];
  /** In order: Home, Membership, Events, About Us. */
  links: NavLinkItem[];
}

export interface TestimonialsCmsData {
  headingLine1: string;
  headingLine2: string;
  /** Big words looping behind the reviews. */
  marqueeWords: string[];
  /** Photo per amenity tag: turf, pool, co-working, banquet, cafe. */
  photos: Record<string, string>;
}

export interface GlobalHomeCmsBundle {
  testimonials_section?: TestimonialsCmsData;
  navbar?: NavbarCmsData;
  hero?: HeroCmsData;
  services?: ServicesCmsData;
  reels_grid?: ReelsGridCmsData;
  founder_section?: FounderCmsData;
  membership_section?: MembershipCmsData;
  footer?: FooterCmsData;
}
