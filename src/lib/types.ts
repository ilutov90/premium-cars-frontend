// Shapes returned by the Spring Boot API (see backend CarDtos / InquiryDtos).

export type FuelType =
  | "PETROL"
  | "DIESEL"
  | "HYBRID"
  | "PLUGIN_HYBRID"
  | "RANGE_EXTENDER"
  | "ELECTRIC"
  | "LPG"
  | "OTHER";
export type Drivetrain = "FWD" | "RWD" | "AWD";

/**
 * Car extras: one per mobile.bg checkbox (backend CarFeature, same names and order).
 * Labels and groups are in format.ts.
 */
export type CarFeature =
  | "GPS_TRACKING"
  | "ADAPTIVE_HEADLIGHTS"
  | "ABS"
  | "AIRBAGS_REAR"
  | "AIRBAGS_FRONT"
  | "AIRBAGS_SIDE"
  | "EBD"
  | "ESP"
  | "TIRE_PRESSURE_MONITORING"
  | "PARKING_SENSORS"
  | "ISOFIX"
  | "DYNAMIC_STABILITY"
  | "TRACTION_CONTROL"
  | "DISTANCE_CONTROL"
  | "HILL_DESCENT_CONTROL"
  | "CAMERA"
  | "CARPLAY_ANDROID_AUTO"
  | "START_STOP"
  | "BLUETOOTH"
  | "DVD_TV"
  | "HEAD_UP_DISPLAY"
  | "MANUAL_SHIFT_MODE"
  | "USB_AUX"
  | "POWER_TAILGATE"
  | "AIR_SUSPENSION"
  | "KEYLESS_START"
  | "DIFFERENTIAL_LOCK"
  | "TRIP_COMPUTER"
  | "LOW_RANGE"
  | "VENTILATED_SEATS"
  | "LIGHT_SENSOR"
  | "POWER_MIRRORS"
  | "POWER_WINDOWS"
  | "POWER_SEATS"
  | "ELECTRIC_POWER_STEERING"
  | "AIR_CONDITIONING"
  | "CLIMATE_CONTROL"
  | "MULTIFUNCTION_STEERING_WHEEL"
  | "NAVIGATION"
  | "HEATED_STEERING_WHEEL"
  | "HEATER"
  | "HEATED_WINDSHIELD"
  | "HEATED_SEATS"
  | "STEERING_WHEEL_ADJUSTMENT"
  | "RAIN_SENSOR"
  | "POWER_STEERING"
  | "HEADLIGHT_WASHERS"
  | "CRUISE_CONTROL"
  | "HEAT_PUMP"
  | "COOLED_GLOVEBOX"
  | "FOUR_BY_FOUR"
  | "SEVEN_SEATS"
  | "BUY_BACK"
  | "BARTER"
  | "LPG"
  | "LONG_WHEELBASE"
  | "RESERVED_OR_SOLD"
  | "CRASHED"
  | "SHORT_WHEELBASE"
  | "LEASING"
  | "CNG"
  | "FOR_PARTS"
  | "FULLY_SERVICED"
  | "NEW_IMPORT"
  | "REGISTERED"
  | "SERVICE_BOOK"
  | "TUNING"
  | "DOORS_2_3"
  | "DOORS_4_5"
  | "LED_HEADLIGHTS"
  | "XENON_HEADLIGHTS"
  | "ALLOY_WHEELS"
  | "METALLIC_PAINT"
  | "PANORAMIC_ROOF"
  | "ROOF_RAILS"
  | "SPOILERS"
  | "TOW_BAR"
  | "HALOGEN_HEADLIGHTS"
  | "SUNROOF"
  | "OFFROAD_PACKAGE"
  | "ALARM"
  | "ARMORED"
  | "CASCO"
  | "WINCH"
  | "CENTRAL_LOCKING"
  | "VELOUR_INTERIOR"
  | "RIGHT_HAND_DRIVE"
  | "LEATHER_INTERIOR"
  | "LIGHT_INTERIOR"
  | "TAXI"
  | "DISABLED_ACCESS"
  | "HEARSE"
  | "AMBULANCE"
  | "DRIVING_SCHOOL"
  | "REFRIGERATED"
  | "N1_HOMOLOGATION";
export type Transmission = "AUTOMATIC" | "MANUAL";
export type Origin = "KR" | "CN" | "CA";
export type CarStatus = "DRAFT" | "PUBLISHED" | "RESERVED" | "SOLD" | "ARCHIVED";
export type CarSource = "AUTOHOME" | "AUTOWINI" | "GUAZI" | "AUTOTRADER_CA" | "OTHER" | "MANUAL";

/** The admin list's counts (backend AdminCarCounts): cars matching the search and source, in all and per status. */
export interface AdminCarCounts {
  total: number;
  byStatus: Partial<Record<CarStatus, number>>;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface CarSummary {
  id: number;
  slug: string;
  title: string;
  make: string | null;
  model: string | null;
  year: number | null;
  mileageKm: number | null;
  fuelType: FuelType | null;
  transmission: Transmission | null;
  powerHp: number | null;
  batteryKwh: number | null;
  electricRangeKm: number | null;
  origin: Origin | null;
  status: CarStatus;
  totalPriceEur: number | null;
  coverImageUrl: string | null;
  /** the first photos in order, cover first (the card swipes through them) */
  imageUrls: string[];
}

/** A row of the admin car list (backend AdminCarSummary): where the car was imported from, too. */
export interface AdminCarSummary {
  id: number;
  slug: string;
  title: string;
  year: number | null;
  mileageKm: number | null;
  status: CarStatus;
  totalPriceEur: number | null;
  coverImageUrl: string | null;
  source: CarSource;
  sourceRef: string | null;
  sourceUrl: string | null;
  /** where the car is posted through the panel: Facebook, Instagram, Viber, mobile.bg, cars.bg */
  posted: PostedChannel[];
}

/** Public description of a car (backend CarSpecs). */
export interface CarSpecs {
  title: string;
  make: string | null;
  model: string | null;
  trim: string | null;
  year: number | null;
  mileageKm: number | null;
  fuelType: FuelType | null;
  transmission: Transmission | null;
  drivetrain: Drivetrain | null;
  engineCc: number | null;
  engine: string | null;
  powerHp: number | null;
  batteryKwh: number | null;
  electricRangeKm: number | null;
  /** CLTC, NEDC, WLTP, EPA ... */
  rangeStandard: string | null;
  /** The range on the WLTP cycle, from the backend (CLTC × 0.82, rounded to 5 km; WLTP as it is); read-only, never sent */
  wltpRangeKm?: number | null;
  motorPowerKw: number | null;
  /** Traction battery state of health (SOH), percent; from guazi's battery report */
  batteryHealthPct: number | null;
  /** Euro emission class 1-6 (China VI counts as 6) */
  euroStandard: number | null;
  bodyType: string | null;
  seats: number | null;
  doors: number | null;
  color: string | null;
  curbWeightKg: number | null;
  dimensions: string | null;
  description: string | null;
  extraSpecs: Record<string, string>;
  /** extras in the mobile.bg form's order */
  features: CarFeature[];
  /**
   * The source site's full specification sheet as imported (English; the car page translates it). Read-only: the
   * admin editor does not send it, and saving a car keeps the stored one.
   */
  sheet?: SpecGroup[];
  /** The source's inspection report as imported (guazi; English, the car page translates it). Read-only. */
  inspection?: Inspection | null;
}

/** The source's inspection report (backend Inspection). */
export interface Inspection {
  /** guazi's condition grade: S, A, B, C, D */
  grade: string | null;
  /** "No Accident Damage" ...; passed = the car is free of it */
  checks: { title: string; passed: boolean }[];
  /** every checked area: points without and with remarks */
  categories: { name: string; normal: number; abnormal: number }[];
  /** the points with a defect, with the inspector's note and video */
  findings: {
    category: string | null;
    item: string | null;
    result: string | null;
    note: string | null;
    imageUrl: string | null;
    videoUrl: string | null;
  }[];
}

/** A group of the source's specification sheet (backend SpecGroup); value "" = fitted, nothing more to say. */
export interface SpecGroup {
  name: string;
  items: { name: string; value: string }[];
}

/** Price formula of a source site (backend PriceProfile). */
export type PriceProfile = "AUTOHOME" | "AUTOWINI" | "AUTOTRADER_CA";

/** Admin-only price inputs (backend PricingInputs). */
export interface PricingInputs {
  sourcePrice: number | null;
  sourceCurrency: string | null;
  /** null = the formula of the car's source site */
  profile: PriceProfile | null;
  /** profit for this car instead of the formula's; null = the formula's */
  profitEur: number | null;
  /** final price set by hand, replacing the calculation; null = calculated */
  fixedTotalEur: number | null;
}

/**
 * One site's price formula (backend PricingProfile), EUR, on the FOB price:
 * final = FOB + seaFreight + landTransport + commission + dutyVatPct % × (FOB + seaFreight)
 *         + max(profitMin, profitPct % × FOB).
 */
export interface PricingProfile {
  id: PriceProfile;
  seaFreight: number;
  landTransport: number;
  commission: number;
  /** duty and VAT, percent of FOB + sea freight (20 = 20 %); unused when the formula has a table */
  dutyVatPct: number;
  /** duty and VAT by FOB (autowini), ascending, the open row last; empty = the percent */
  dutyBrackets: DutyBracket[];
  /** our markup: markupLow up to markupThreshold FOB (inclusive), markupHigh above */
  markupLow: number;
  markupHigh: number;
  markupThreshold: number;
  /** added to the sea freight of the cars of extraSeaModels (autowini) */
  extraSeaFreight: number;
  extraSeaModels: ExtraSeaModel[];
  updatedAt: string;
}

/** A make (model null = all its models) or one model whose cars pay the formula's extra sea freight. */
export interface ExtraSeaModel {
  /** the source menu's make code, for the admin panel */
  brandCode: string | null;
  make: string;
  model: string | null;
}

/** A row of a duty and VAT table: dutyVat for a FOB up to fobUpTo (inclusive); fobUpTo null = above all rows. */
export interface DutyBracket {
  fobUpTo: number | null;
  dutyVat: number;
}

export interface CarDetail {
  id: number;
  slug: string;
  status: CarStatus;
  origin: Origin | null;
  specs: CarSpecs;
  imageUrls: string[];
  /** final price with everything included; the only price customers see */
  priceEur: number | null;
}

export interface FilterOptions {
  makes: string[];
  /** make -> the models of the public cars of that make */
  models: Record<string, string[]>;
  fuelTypes: FuelType[];
  transmissions: Transmission[];
  origins: Origin[];
}

/** The exchange rates the prices use (backend EcbExchangeRateProvider.Rates): EUR per 1 unit of each currency. */
export interface ExchangeRates {
  /** "ECB" = the ECB daily reference rates of `date`; "CONFIG" = the configured fallback (ECB not reached yet) */
  source: "ECB" | "CONFIG";
  date: string | null;
  eurPerUnit: Record<string, number>;
}

/** How the final price was built. The calculated parts are null when the price was set by hand without a source price. */
export interface PriceBreakdown {
  profile: PriceProfile | null;
  sourcePrice: number | null;
  sourceCurrency: string | null;
  /** the FOB price in EUR */
  carPriceEur: number | null;
  seaFreightEur?: number | null;
  landTransportEur?: number | null;
  commissionEur?: number | null;
  dutyVatPct?: number | null;
  dutyVatEur?: number | null;
  /** old formula (prices calculated before October 2026, until recalculated) */
  baseCostsEur?: number | null;
  steps?: number | null;
  stepCostsEur?: number | null;
  profitEur: number | null;
  profitOverridden: boolean;
  /** the formula's profit percent and minimum (null when overridden or calculated before the change) */
  profitPct?: number | null;
  profitMinEur?: number | null;
  /** what the formula gives; null when it cannot be calculated */
  calculatedTotalEur: number | null;
  totalEur: number;
  /** totalEur was set by hand */
  fixedTotal: boolean;
  /** the exchange rate the price was calculated with: EUR per 1 unit of sourceCurrency (null when not calculated) */
  eurPerUnit?: number | null;
  /** duty and VAT came from the formula's table, and its row ("FOB up to"; null = above all rows) */
  dutyVatTable?: boolean | null;
  dutyVatFobUpToEur?: number | null;
  /** the extra sea freight of the car's make / model, already in seaFreightEur (null = none) */
  extraSeaFreightEur?: number | null;
  /** the step of 31.10.2026 (autowini, until recalculated): stepBaseEur + stepPct % of the FOB above stepFromEur */
  stepEur?: number | null;
  stepBaseEur?: number | null;
  stepFromEur?: number | null;
  stepPct?: number | null;
  /** the markup's threshold FOB (null when the markup was set for the car, or before the change) */
  markupLowEur?: number | null;
  markupHighEur?: number | null;
  markupThresholdEur?: number | null;
}

export interface AdminImage {
  id: number;
  /** where the browser shows it from: our /media, or the source site's CDN when linked */
  url: string;
  sourceUrl: string | null;
  position: number;
  /** shown straight from the source site (guazi, autohome), not stored by us */
  linked: boolean;
  /** the photo from our own origin, stored or linked alike: downloads and the mobile.bg extension */
  fileUrl: string;
}

export interface AdminCar {
  id: number;
  slug: string;
  status: CarStatus;
  source: CarSource;
  sourceUrl: string | null;
  sourceRef: string | null;
  sourceLocation: string | null;
  specs: CarSpecs;
  pricing: PricingInputs;
  price: PriceBreakdown | null;
  images: AdminImage[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  /** the car's active order (backend `orders`), null = none */
  orderId: number | null;
}

export interface ImportResult {
  car: AdminCar;
  alreadyImported: boolean;
  importedImages: number;
  warnings: string[];
}

export type InquiryStatus = "NEW" | "CONTACTED" | "CLOSED";

export interface AdminInquiry {
  id: number;
  carId: number | null;
  carTitle: string | null;
  carSlug: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  status: InquiryStatus;
  createdAt: string;
  attribution: Attribution;
  /** the order made from this inquiry ("Свързахме се" makes a potential one) */
  orderId: number | null;
  orderStatus: OrderStatus | null;
  otherInquiryIds: number[];
  otherOrderIds: number[];
}

/** How a visitor reached the site (backend Attribution): the first page of the visit, kept until they write. */
export interface Attribution {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  landingPath: string | null;
  referrer: string | null;
}

/** Inquiries per key (backend InquiryDtos.Count); key null = not answered / none. */
export interface ReportCount {
  key: string | null;
  count: number;
}

/** The admin report (backend InquiryReport); dates yyyy-MM-dd, Sofia days. */
export interface InquiryReport {
  from: string;
  to: string;
  total: number;
  byStatus: ReportCount[];
  byUtmSource: ReportCount[];
  byUtmCampaign: ReportCount[];
  byCar: { carId: number | null; carTitle: string | null; carSlug: string | null; count: number }[];
  byWeek: { weekStart: string; count: number }[];
  funnelBySource: Funnel[];
  funnelByCampaign: Funnel[];
  /** key = LostReason name or null */
  lostReasons: ReportCount[];
  /**
   * what the inquiries asked about (backend InquiryCarFacts): per make, model and year together, the most first
   * (up to 100); key = the year (a car's, or the general form's "from" year)
   */
  byCarMakeModelYear: CarFactCount[];
  /** the inquiries about a car per fuel and engine size (cc rounded to 100) */
  byCarEngine: EngineCount[];
}

/** cars = inquiries about a car on the site, searches = the general form; null names = not known. */
export interface CarFactCount {
  make: string | null;
  model: string | null;
  key: string | null;
  cars: number;
  searches: number;
}

export interface EngineCount {
  fuel: FuelType | null;
  engineCc: number | null;
  count: number;
}

/** How far one channel's inquiries got (backend InquiryDtos.Funnel). */
export interface Funnel {
  key: string | null;
  inquiries: number;
  orders: number;
  agreed: number;
  delivered: number;
  lost: number;
}

/** "Доставени коли" on the site (backend PublicDeliveredCar). carSlug only while the car is in the catalog. */
export interface PublicDeliveredCar {
  id: number;
  carTitle: string;
  customerName: string;
  city: string | null;
  quote: string | null;
  deliveredOn: string | null;
  photoUrl: string | null;
  carSlug: string | null;
}

/** Backend AdminDeliveredCar. */
export interface AdminDeliveredCar {
  id: number;
  carId: number | null;
  carSlug: string | null;
  carTitle: string;
  customerName: string;
  city: string | null;
  quote: string | null;
  deliveredOn: string | null;
  photoUrl: string | null;
  consent: boolean;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Backend DeliveredCarRequest. */
export interface DeliveredCarRequest {
  carId: number | null;
  carTitle: string;
  customerName: string;
  city: string;
  quote: string;
  deliveredOn: string | null;
  consent: boolean;
  published: boolean;
}

/** A photo inside a blog article; its text names it "image:{id}" (backend BlogImage). */
export interface BlogImage {
  id: number;
  url: string;
}

/** Backend BlogCard. */
export interface BlogCard {
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  readingMinutes: number;
  publishedAt: string;
}

/** A published article (backend BlogArticle); the texts for search engines are always filled in. */
export interface BlogArticle extends BlogCard {
  body: string;
  images: BlogImage[];
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
}

export interface BlogSitemapEntry {
  slug: string;
  updatedAt: string;
  imageUrl: string | null;
}

/** Backend AdminBlogRow. */
export interface AdminBlogRow {
  id: number;
  slug: string;
  title: string;
  coverUrl: string | null;
  published: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

/** Backend AdminBlogPost: a null text is an automatic one. */
export interface AdminBlogPost extends AdminBlogRow {
  excerpt: string | null;
  body: string;
  images: BlogImage[];
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt: string;
}

/** Backend BlogPostRequest. */
export interface BlogPostRequest {
  title: string;
  excerpt: string;
  body: string;
  seoTitle: string;
  seoDescription: string;
  published: boolean;
}

export type SocialNetwork = "FACEBOOK" | "INSTAGRAM" | "VIBER";

/** A car published to Facebook/Instagram/Viber from the admin panel (backend SocialPost). */
export interface SocialPost {
  id: number;
  carId: number;
  network: SocialNetwork;
  externalId: string;
  permalink: string | null;
  photos: number;
  createdAt: string;
}

export type ScheduledPostStatus = "SCHEDULED" | "PUBLISHING" | "PUBLISHED" | "FAILED" | "CANCELLED";

/** A post planned for later (backend ScheduledPost); the backend publishes it at publishAt. */
export interface ScheduledPost {
  id: number;
  carId: number;
  carTitle: string;
  network: SocialNetwork;
  body: string;
  /** Viber post without photos: only the car's link, or with linkUrl the link and the text under it */
  linkOnly: boolean;
  /** the link of a Viber "link + description" post (sent before the text); null otherwise */
  linkUrl: string | null;
  /** photos in posting order; empty = the first ones of the gallery */
  imageIds: number[];
  publishAt: string;
  status: ScheduledPostStatus;
  attempts: number;
  /** why it failed (FAILED) */
  error: string | null;
  socialPostId: number | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The logged-in admin (backend AdminAuthController.Me). */
export interface AdminMe {
  username: string;
  /** logged in with a one-time password: must choose an own one before anything else */
  mustChangePassword: boolean;
}

/** An admin user (backend AdminUserController.AdminUserView). */
export interface AdminUser {
  id: number;
  username: string;
  createdAt: string;
  lastLoginAt: string | null;
  passwordChangedAt: string;
  mustChangePassword: boolean;
  locked: boolean;
  /** the logged-in admin */
  you: boolean;
}

/** A new or reset admin with the one-time password to hand over (shown once). */
export interface OneTimePassword {
  user: AdminUser;
  oneTimePassword: string;
}

/** Which networks the backend can publish to (backend SocialPublisher.Status). */
export interface SocialStatus {
  facebook: boolean;
  instagram: boolean;
  viber: boolean;
}

/** A post text template saved in the admin panel (backend PostTemplate): FACEBOOK is shared with Instagram. */
export interface PostTemplate {
  network: SocialNetwork | "VIBER_SHORT" | "MOBILE_BG";
  body: string;
  updatedAt: string;
}

/** Business details shared by all post templates (backend PostSettings); null = the default from site.ts. */
export interface PostSettings {
  phone: string | null;
  viberLink: string | null;
  office: string | null;
  /** The Meta Pixel the site loads after the visitor accepts marketing cookies; null = none. */
  metaPixelId: string | null;
  /** Google Ads tag id ("AW-1234567890"), loaded after consent like the pixel; null = none. */
  googleAdsId: string | null;
  /** Google Analytics 4 measurement id ("G-XXXXXXXXXX"); null = none. */
  googleAnalyticsId: string | null;
  /** Google Ads conversion labels (the part after "/" in send_to): sent inquiry, phone click, Viber click. */
  googleLeadLabel: string | null;
  googlePhoneLabel: string | null;
  googleViberLabel: string | null;
  /** The post templates' location line per origin ({{location}}, max 300); null = the default line. */
  locationKr: string | null;
  locationCn: string | null;
  locationCa: string | null;
}

/** The site's logo uploaded in the admin panel (backend SiteLogo); null url = the built-in one. */
export type SiteLogo = {
  url: string | null;
  /** Style set in the admin panel (px / px / percent); missing or null = the default look (an older backend sends only url). */
  height?: number | null;
  radius?: number | null;
  feather?: number | null;
};

export interface ViberConnectResponse {
  callbackUrl: string;
}

/** One publication to several networks with the same photos (backend AdminSocialController.PublishRequest). */
export interface PublishRequest {
  /**
   * linkOnly: Viber only, no photos: the post is just the car's link (Viber shows the preview), or with `link` that
   * link first and the text under it
   */
  posts: { network: SocialNetwork; text: string; linkOnly?: boolean; link?: string }[];
  imageIds: number[];
  /** ISO instant; absent = now */
  publishAt?: string;
}

/** mobile.bg's "Добави обява" form filled in from a car, in mobile.bg's values (backend MobileBgDraft). */
export interface MobileBgDraft {
  brand: string | null;
  model: string | null;
  modification: string | null;
  engineType: string | null;
  /** "0" used, "1" new, "3" damaged, "2" for parts */
  condition: string | null;
  powerHp: number | null;
  euroStandard: number | null;
  gearbox: string | null;
  category: string | null;
  engineCc: number | null;
  price: number | null;
  /** "1" private/exempt, "2" with VAT, "3" without VAT */
  vat: string | null;
  currency: string | null;
  mileageKm: number | null;
  /** "януари" … "декември" */
  month: string | null;
  year: number | null;
  color: string | null;
  region: string | null;
  city: string | null;
  rangeKm: number | null;
  batteryKwh: number | null;
  extras: CarFeature[];
}

export type MobileBgWarningCode =
  | "CATALOG_MISSING"
  | "BRAND_NOT_FOUND"
  | "MODEL_NOT_FOUND"
  | "MODEL_SUGGESTED"
  | "MODEL_UNAVAILABLE"
  | "RANGE_EXTENDER"
  | "CATEGORY_UNKNOWN"
  | "COLOR_UNKNOWN"
  | "RANGE_NOT_WLTP"
  | "NO_PRICE";

/** Where a car was posted on mobile.bg (backend MobileBgListing). */
export interface MobileBgListing {
  carId: number;
  listingId: string | null;
  url: string | null;
  publishedAt: string;
  publishedBy: string | null;
}

/** GET /api/admin/cars/{id}/mobile-bg */
export interface MobileBgForm {
  draft: MobileBgDraft;
  warnings: { code: MobileBgWarningCode; value: string | null }[];
  /** every extra's checkbox value in mobile.bg */
  extraValues: Record<CarFeature, string>;
  listing: MobileBgListing | null;
  catalogCapturedAt: string | null;
}

/** mobile.bg's lists, as the browser extension read them from the form (backend MobileBgCatalog). */
export interface MobileBgCatalog {
  brands: { name: string; models: string[] }[];
  /** by mobile.bg field name, e.g. f17 = colours */
  selects: Record<string, { value: string; text: string }[]>;
  extras: { field: string; value: string }[];
  capturedAt: string | null;
}

// ---------------------------------------------------------------- cars.bg (backend carsbg)

/** cars.bg's "Публикувай обява" form filled in from a car, in cars.bg's ids (backend CarsBgDraft). */
export interface CarsBgDraft {
  brandId: string | null;
  brandName: string | null;
  modelId: string | null;
  modelName: string | null;
  /** "Двигател/модификация", at most 15 characters */
  engine: string | null;
  /** make, model and trim as we name them: the description's first line */
  fullName: string | null;
  categoryId: number | null;
  fuelId: number | null;
  gearId: number | null;
  power: number | null;
  cubature: number | null;
  productionYear: number | null;
  monthId: number | null;
  run: number | null;
  doorId: number | null;
  colorId: number | null;
  metallic: boolean;
  euroId: number | null;
  price: number | null;
  currencyId: number;
  stateId: number;
  conditionId: number;
  inBulgaria: boolean;
  usageId: number;
  leasing: boolean;
  barter: boolean;
  /** ids of the e[] checkboxes */
  extras: number[];
}

export type CarsBgWarningCode =
  | "CATALOG_MISSING"
  | "BRAND_NOT_FOUND"
  | "MODEL_NOT_FOUND"
  | "MODEL_SUGGESTED"
  | "MODEL_UNAVAILABLE"
  | "CATEGORY_UNKNOWN"
  | "CATEGORY_MPV"
  | "COLOR_UNKNOWN"
  | "DOORS_UNKNOWN"
  | "YEAR_ADJUSTED"
  | "NO_PRICE";

/** Where a car was posted on cars.bg (backend CarsBgListing). */
export interface CarsBgListing {
  carId: number;
  offerId: string | null;
  url: string | null;
  publishedAt: string;
  publishedBy: string | null;
}

export type ModelMatchStatus =
  | "NO_CATALOG"
  | "BRAND_MISSING"
  | "MODEL_MISSING"
  | "SUGGESTED"
  | "AUTO"
  | "MANUAL"
  | "UNAVAILABLE";

/** GET /api/admin/cars/{id}/cars-bg */
export interface CarsBgForm {
  draft: CarsBgDraft;
  warnings: { code: CarsBgWarningCode; value: string | null }[];
  match: ModelMatchStatus;
  listing: CarsBgListing | null;
  catalogCapturedAt: string | null;
}

/** cars.bg's makes and models with ids, as the browser extension read them (backend CarsBgCatalog). */
export interface CarsBgCatalog {
  brands: { id: string; name: string; models: { id: string; name: string }[] }[];
  capturedAt: string | null;
}

// ---------------------------------------------------------------- model mapping (backend marketplace)

export type MarketplaceSite = "MOBILE_BG" | "CARS_BG";

export interface SiteMatch {
  status: ModelMatchStatus;
  brand: string | null;
  model: string | null;
  suggestions: string[];
  setBy: string | null;
  setAt: string | null;
}

export interface MarketplaceRow {
  make: string;
  model: string;
  cars: number;
  publicCars: number;
  sites: Record<MarketplaceSite, SiteMatch>;
}

/** GET /api/admin/marketplace/models */
export interface MarketplaceOverview {
  rows: MarketplaceRow[];
  /** per site: when its lists were read, how many makes, the models of the makes the rows matched */
  sites: Record<MarketplaceSite, { capturedAt: string | null; brandCount: number; brands: Record<string, string[]> }>;
}

// ---------------------------------------------------------------- automatic import (backend AutoImportDtos)

export type AutoImportSource = "AUTOWINI" | "GUAZI" | "AUTOTRADER_CA";

/** autotrader.ca's search filters (backend AutotraderFilters); the other sources never have them. */
export interface AutotraderFilters {
  postalCode: string;
  radiusKm: number;
  latitude: number | null;
  longitude: number | null;
  excludePrivate: boolean;
  excludeDamaged: boolean;
  excludeNoPrice: boolean;
  usedOnly: boolean;
}

/**
 * autowini: inspected + actual mileage + `koreaOnly` (the listing's "Location" S.Korea; the backend answers true when
 * it was never saved); guazi: condition grades; autotrader.ca: `autotrader`. Each site ignores the others'.
 */
export interface AutoImportFilters {
  inspected: boolean;
  actualMileage: boolean;
  grades: string[];
  autotrader?: AutotraderFilters;
  koreaOnly?: boolean;
  /** Any site: the import queue leaves the new cars drafts (not on the site) until "Публикувай черновите". */
  hideNew?: boolean;
}

export interface AutoImportModel {
  code: string;
  name: string;
  /** autowini: the model's fuel types not imported (absent or empty = all) */
  excludedFuels?: string[];
}

/** A make to import; models empty = all models. */
export interface AutoImportBrand {
  code: string;
  name: string;
  enabled: boolean;
  yearFrom: number;
  models: AutoImportModel[];
  /** autowini, no model chosen: the whole make's fuel types not imported */
  excludedFuels: string[];
}

/** One of autowini's fuel types for a make or model, with its listings now (GET .../catalog/{brand}/fuels). */
export interface AutoImportFuel {
  code: string;
  name: string;
  count: number;
}

export interface AutoImportSourceView {
  source: AutoImportSource;
  enabled: boolean;
  filters: AutoImportFilters;
  brands: AutoImportBrand[];
  /** listings per state: QUEUED, IMPORTED, FAILED */
  queue: Record<string, number>;
  /** the site refused the server (HTTP 403/429): its queue waits until then; null when not paused */
  pausedUntil: string | null;
  /** this server imports the site (backend app.auto-import.sources); false = another server (e.g. a laptop) does */
  runsHere: boolean;
  /** cars that lack photos of their listing; null (or missing, an older backend) for a source that shows us all */
  photos?: AutoImportPhotoGaps | null;
}

/** Cars imported with fewer photos than their listing (autowini shows visitors 5); the backend completes them. */
export interface AutoImportPhotoGaps {
  waiting: number;
  /** of them, asked 3 times or more */
  stuck: number;
  /** completed in the last 7 days */
  completed: number;
  /** the backend's last sign-in to the source; null = none since its start */
  signIn: {
    at: string;
    problem: "NOT_CONFIGURED" | "WRONG_PASSWORD" | "PASSWORD_CHANGE" | "TOO_MANY_ATTEMPTS" | "REFUSED" | "FAILED" | null;
    retryAt: string | null;
    browser: boolean;
  } | null;
}

export interface AutoImportPhotoGap {
  carId: number;
  slug: string;
  title: string;
  status: CarStatus;
  photos: number;
  total: number | null;
  attempts: number;
  lastError: string | null;
  notedAt: string;
  lastTryAt: string | null;
}

export interface AutoImportBrandPass {
  code: string;
  name: string;
  expected: number;
  found: number;
  complete: boolean;
  error: string | null;
}

export type AutoImportRunStatus = "RUNNING" | "DONE" | "INCOMPLETE" | "STOPPED" | "FAILED";

export interface AutoImportRun {
  id: number;
  source: AutoImportSource;
  dryRun: boolean;
  status: AutoImportRunStatus;
  startedAt: string;
  finishedAt: string | null;
  found: number;
  newCount: number;
  goneCount: number;
  brands: AutoImportBrandPass[];
  message: string | null;
  /** cars added by hand (or of makes not imported) checked at the source, and of them hidden */
  manualChecked: number;
  manualGone: number;
}

/** Where a car was posted through the admin panel (backend PostedChannels.Post). */
export interface PostedChannel {
  network: "FACEBOOK" | "INSTAGRAM" | "VIBER" | "MOBILE_BG" | "CARS_BG";
  url: string | null;
  at: string;
}

/** A car a run deleted (backend AutoImportRunRepository.Removed). */
export interface AutoImportRemoved {
  id: number;
  carId: number | null;
  source: AutoImportSource;
  title: string | null;
  slug: string | null;
  sourceUrl: string | null;
  /** added by hand (or of a make not imported) */
  manual: boolean;
  posted: PostedChannel[];
  removedAt: string;
}

export interface AutoImportFailure {
  source: AutoImportSource;
  listingId: string;
  url: string;
  title: string | null;
  price: number | null;
  state: string;
  attempts: number;
  error: string | null;
  updatedAt: string;
}

/** The failures tab (backend AutoImportDtos.Failures). */
export interface AutoImportFailures {
  page: PageResponse<AutoImportFailure>;
  /** the failures grouped by reason (URLs as "…", numbers as "N"), most first */
  reasons: { reason: string; count: number }[];
}

/** A price recalculation started by hand (backend PriceRecalcRepository.Run). */
export interface PriceRecalcRun {
  id: number;
  /** "ALL" or a CarSource */
  scope: string;
  /**
   * STORED: the FOB kept at the import; SOURCE: read again from each listing; CHANGED: the nightly import's, the cars
   * whose price changed in the site's search, read again from their listings
   */
  mode: "STORED" | "SOURCE" | "CHANGED";
  status: "RUNNING" | "DONE" | "FAILED";
  startedBy: string | null;
  startedAt: string;
  finishedAt: string | null;
  total: number;
  processed: number;
  changed: number;
  /** cars with a final price set by hand: kept */
  fixedPrice: number;
  /** SOURCE: listings that could not be read (recalculated from the kept FOB) */
  failed: number;
  message: string | null;
}

export interface PriceRecalcItem {
  id: number;
  carId: number | null;
  kind: "CHANGED" | "FAILED" | "FIXED";
  title: string | null;
  slug: string | null;
  carStatus: CarStatus | null;
  source: CarSource | null;
  sourceUrl: string | null;
  oldPriceEur: number | null;
  newPriceEur: number | null;
  oldSourcePrice: number | null;
  newSourcePrice: number | null;
  sourceCurrency: string | null;
  note: string | null;
  posted: PostedChannel[];
}

export interface AutoImportOverview {
  /** the main switch */
  enabled: boolean;
  /** the runs going on now, e.g. "GUAZI, AUTOWINI (dry run)" */
  running: string | null;
  /** listings with more km are not imported (both sites); null = no limit */
  maxMileageKm: number | null;
  /** listings with a higher FOB price in EUR are not imported (both sites); null = no limit */
  maxPriceEur: number | null;
  sources: AutoImportSourceView[];
  runs: AutoImportRun[];
  /** this server runs the automatic import; false: another one does (e.g. a laptop), runs and previews are refused */
  runsHere: boolean;
}

export interface AutoImportCatalogEntry {
  code: string;
  name: string;
}

/** GET /api/admin/auto-import/{source}/check: our cars of the source against what the import knows. */
export interface AutoImportCatalogCheck {
  /** our cars of the source on the site or drafts */
  cars: number;
}

/** GET /api/admin/auto-import/{source}/duplicates: cars that are one listing more than once. */
export interface AutoImportDuplicates {
  /** listings with more than one car */
  groups: number;
  /** cars in excess (deleted by "Изтрий дубликатите") */
  cars: number;
  /** keep: the car that stays; posted: cars of the group posted through the panel; cars: all of the group's cars */
  sample: {
    title: string | null;
    keep: number;
    delete: number[];
    posted: number[];
    cars: { id: number; slug: string; status: CarStatus }[];
  }[];
}

export interface AutoImportPreview {
  source: AutoImportSource;
  /** leftOut: of the count, set aside by the limits (km, price, no FOB price) as far as the last runs saw */
  brands: { code: string; name: string; count: number | null; leftOut: number | null; error: string | null }[];
  total: number;
  leftOut: number;
  error: string | null;
}

/** Statistics of cars that disappeared from the source sites (backend removed report). */
export type RemovedSource = "AUTOWINI" | "GUAZI" | "AUTOTRADER_CA";
export type RemovedGroupBy = "make" | "model" | "year" | "make_year" | "model_year";

export interface RemovedRow {
  make: string | null;
  model: string | null;
  year: number | null;
  count: number;
  sharePct: number;
  avgPriceEur: number | null;
  avgDaysListed: number | null;
}

export interface RemovedReport {
  total: number;
  unrecognized: number;
  firstRemovedAt: string | null;
  /** Only cars removed after this instant are counted; null/absent = everything. */
  statsFrom?: string | null;
  rows: RemovedRow[];
  weeks: { weekStart: string; count: number }[];
  makes: string[];
  models: string[];
}

/** A page of the public cars for the sitemap (backend sitemap endpoint). */
export interface SitemapCars {
  total: number;
  items: { slug: string; updatedAt: string; imageUrl: string | null }[];
}

/** A model of a make with public cars (backend SeoDtos.ModelEntry); prices are final customer prices in EUR. */
export interface SeoModelEntry {
  model: string;
  slug: string;
  count: number;
  minPriceEur: number | null;
  maxPriceEur: number | null;
  yearFrom: number | null;
  yearTo: number | null;
}

/** A make with public cars (backend SeoDtos.MakeEntry), the most cars first. */
export interface SeoMakeEntry {
  make: string;
  slug: string;
  count: number;
  minPriceEur: number | null;
  maxPriceEur: number | null;
  yearFrom: number | null;
  yearTo: number | null;
  origins: Origin[];
  models: SeoModelEntry[];
}

/**
 * The data of a landing page /koli/{make} or /koli/{make}/{model} (backend SeoDtos.SeoPage). `makeNames` /
 * `modelNames` are the catalog's spellings that make up the page (the public search's repeated make / model).
 * title / description / text are the admins' overrides: null = the automatic text.
 */
export interface SeoPage {
  make: string;
  makeSlug: string;
  model: string | null;
  modelSlug: string | null;
  makeNames: string[];
  modelNames: string[];
  count: number;
  minPriceEur: number | null;
  maxPriceEur: number | null;
  yearFrom: number | null;
  yearTo: number | null;
  origins: Origin[];
  fuels: FuelType[];
  /** the make's models (make page only; empty on a model page) */
  models: SeoModelEntry[];
  title: string | null;
  description: string | null;
  text: string | null;
}

/** A row of the admin's SEO pages (backend SeoDtos.AdminSeoPage); modelSlug null = the make page. */
export interface AdminSeoPage {
  make: string;
  makeSlug: string;
  model: string | null;
  modelSlug: string | null;
  count: number;
  title: string | null;
  description: string | null;
  text: string | null;
  updatedAt: string | null;
}

/** PUT /api/admin/seo/pages: blank/null clears a text; all three empty deletes the override. */
export interface SaveSeoPageRequest {
  makeSlug: string;
  modelSlug: string | null;
  title: string | null;
  description: string | null;
  text: string | null;
}

export type OrderStatus = "LEAD" | "CONTRACT_SIGNED" | "PAID" | "SHIPPED" | "ARRIVED" | "DELIVERED" | "CANCELLED";

export type OrderDocumentKind =
  | "INVOICE_KOREA"
  | "INVOICE_PORT"
  | "INVOICE_ROTTERDAM"
  | "CONTRACT"
  | "BILL_OF_LADING"
  | "CUSTOMS"
  | "OTHER";

/** The car as it was when the order was made (backend `OrderCarSnapshot`). */
export interface OrderCarSnapshot {
  title: string | null;
  slug: string | null;
  make: string | null;
  model: string | null;
  year: number | null;
  mileageKm: number | null;
  source: CarSource | null;
  sourceUrl: string | null;
  sourceRef: string | null;
  priceEur: number | null;
}

export interface OrderCustomer {
  name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  idNumber: string | null;
  companyName: string | null;
  companyEik: string | null;
}

export interface OrderSummary {
  id: number;
  carId: number | null;
  car: OrderCarSnapshot;
  carStatus: CarStatus | null;
  coverUrl: string | null;
  customer: OrderCustomer;
  vin: string | null;
  agreedPriceEur: number | null;
  depositEur: number | null;
  status: OrderStatus;
  containerNumber: string | null;
  contractDate: string | null;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
  nextContactAt: string | null;
  lostReason: LostReason | null;
  /** cars offered to the customer (a potential order) */
  candidateCount: number;
  inquiryId: number | null;
}

export interface OrderDocument {
  id: number;
  kind: OrderDocumentKind;
  title: string | null;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedBy: string | null;
}

export interface AdminOrder {
  id: number;
  carId: number | null;
  car: OrderCarSnapshot;
  carStatus: CarStatus | null;
  coverUrl: string | null;
  customer: OrderCustomer;
  vin: string | null;
  agreedPriceEur: number | null;
  depositEur: number | null;
  status: OrderStatus;
  containerNumber: string | null;
  contractDate: string | null;
  notes: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  carPhotos: string[];
  documents: OrderDocument[];
  nextContactAt: string | null;
  lostReason: LostReason | null;
  inquiry: OrderInquiryInfo | null;
  candidates: OrderCandidate[];
  /** what was said with the customer, newest first */
  contacts: OrderContact[];
  /** other orders / inquiries of the same phone */
  otherOrderIds: number[];
  otherInquiryIds: number[];
}

export type LostReason = "PRICE" | "BOUGHT_ELSEWHERE" | "NO_ANSWER" | "CHANGED_MIND" | "OTHER";

export type ContactKind = "CALL" | "VIBER" | "EMAIL" | "MEETING" | "NOTE" | "INQUIRY";

/** The site inquiry an order was made from (backend `InquiryInfo`). */
export interface OrderInquiryInfo {
  id: number;
  createdAt: string;
  message: string | null;
  carId: number | null;
  carTitle: string | null;
  carSlug: string | null;
  status: string;
  attribution: Attribution | null;
}

/** A car offered to the customer (backend `CandidateView`); carId / carStatus null = the car is gone. */
export interface OrderCandidate {
  id: number;
  carId: number | null;
  title: string | null;
  slug: string | null;
  priceEur: number | null;
  coverUrl: string | null;
  carStatus: CarStatus | null;
  addedAt: string;
  addedBy: string | null;
}

export interface OrderContact {
  id: number;
  kind: ContactKind;
  body: string;
  happenedAt: string;
  createdBy: string | null;
  updatedAt: string;
}

export interface ContactRequest {
  kind: ContactKind;
  body: string;
  happenedAt: string | null;
}

export interface OrderRequest {
  carId: number | null;
  customer: OrderCustomer;
  vin: string | null;
  agreedPriceEur: number | null;
  depositEur: number | null;
  status: OrderStatus;
  containerNumber: string | null;
  contractDate: string | null;
  notes: string | null;
  nextContactAt: string | null;
  lostReason: LostReason | null;
}

export interface OrderCarLookup {
  id: number;
  title: string;
  slug: string;
  status: CarStatus;
  coverUrl: string | null;
  priceEur: number | null;
  activeOrderId: number | null;
}

/** A car on the site that is not posted anywhere yet, suggested for publishing (backend `suggestions`). */
export interface PostSuggestion {
  carId: number;
  slug: string;
  title: string;
  make: string | null;
  model: string | null;
  year: number | null;
  mileageKm: number | null;
  fuelType: string | null;
  priceEur: number;
  coverUrl: string | null;
  rank: number;
  score: number;
  inquiries: number;
  posted: number;
  removed: number;
  modelAvgPriceEur: number | null;
  belowAvgPct: number;
  priceDropEur: number | null;
}

export interface PostSuggestions {
  generatedAt: string | null;
  sources: { source: CarSource; items: PostSuggestion[] }[];
}

/** Income and expenses (backend `finance`). Money in EUR, dates `yyyy-MM-dd` (Sofia days). */
export type FinanceKind = "INCOME" | "EXPENSE";
export type FinanceChannel = "FACEBOOK" | "GOOGLE";

export interface FinanceCategory {
  id: number;
  kind: FinanceKind;
  name: string;
  channel: FinanceChannel | null;
  sortOrder: number;
  archived: boolean;
  used: boolean;
}

export interface FinanceCategoryRequest {
  kind: FinanceKind;
  name: string;
  channel: FinanceChannel | null;
  sortOrder: number;
  archived: boolean;
}

export interface FinanceEntryFile {
  id: number;
  fileName: string;
  contentType: string;
  size: number;
}

export interface FinanceEntry {
  id: number;
  kind: FinanceKind;
  categoryId: number;
  categoryName: string;
  date: string;
  amountEur: number;
  originalAmount: number | null;
  originalCurrency: string | null;
  description: string | null;
  orderId: number | null;
  orderTitle: string | null;
  recurringId: number | null;
  files: FinanceEntryFile[];
  createdBy: string | null;
  createdAt: string;
}

export interface FinanceEntryRequest {
  kind: FinanceKind;
  categoryId: number;
  date: string;
  amountEur: number;
  originalAmount: number | null;
  originalCurrency: string | null;
  description: string | null;
  orderId: number | null;
}

export interface FinanceEntryPage extends PageResponse<FinanceEntry> {
  incomeEur: number;
  expenseEur: number;
  netEur: number;
}

export interface FinanceTotals {
  incomeEur: number;
  expenseEur: number;
  netEur: number;
}

export interface FinanceChannelStats {
  channel: FinanceChannel;
  spendEur: number;
  inquiries: number;
  orders: number;
  costPerInquiryEur: number | null;
  costPerOrderEur: number | null;
}

export interface FinanceSummary {
  from: string;
  to: string;
  carProfitCategoryId: number | null;
  period: FinanceTotals;
  allTime: FinanceTotals;
  byCategory: { categoryId: number; name: string; kind: FinanceKind; amountEur: number }[];
  byMonth: { month: string; incomeEur: number; expenseEur: number; netEur: number }[];
  channels: FinanceChannelStats[];
}

export interface FinanceOrderProfit {
  orderId: number;
  orderTitle: string | null;
  customerName: string | null;
  status: OrderStatus;
  contractDate: string | null;
  agreedPriceEur: number | null;
  suggestedEur: number | null;
  entryId: number | null;
  entryAmountEur: number | null;
  carProfitCategoryId: number;
}

export type FinanceFrequency = "MONTHLY" | "YEARLY";

export interface FinanceRecurringRequest {
  kind: FinanceKind;
  categoryId: number;
  amountEur: number;
  description: string | null;
  frequency: FinanceFrequency;
  dayOfMonth: number;
  month: number | null;
  startDate: string;
  endDate: string | null;
  active: boolean;
}

export interface FinanceRecurring extends FinanceRecurringRequest {
  id: number;
  categoryName: string;
  nextDate: string | null;
}

/** A Facebook group the cars are shared to by hand (backend FbGroup); `shares` = cars shared there. */
export interface FbGroup {
  id: number;
  name: string;
  url: string;
  note: string | null;
  active: boolean;
  sortOrder: number;
  shares: number;
}

export interface FbGroupRequest {
  name: string;
  url: string;
  note: string;
  active: boolean;
  sortOrder: number;
}

/** An active group with this car's share (backend FbGroupShare); sharedAt null = not shared yet. */
export interface FbGroupShare {
  groupId: number;
  name: string;
  url: string;
  note: string | null;
  sharedAt: string | null;
  sharedBy: string | null;
}
