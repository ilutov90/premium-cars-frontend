// Text templates: one shared by Facebook and Instagram (stored as FACEBOOK), one for Viber and one for mobile.bg's
// "Допълнителна информация". The admin edits
// them under "Шаблони" (stored by the backend, post_template); without a saved one the defaults below apply. Publishing fills in the placeholders from
// the car and leaves out every line whose placeholder is empty for that car (e.g. the battery of a diesel).
import { fullModel, hashtags, locationLine, powertrainLines, shortTitle } from "./description";
import {
  bodyTypeLabel,
  colorLabel,
  drivetrainLabels,
  fuelLabels,
  listingId,
  originLabels,
  transmissionLabels,
} from "./format";
import { contactDetails, site, whyUs } from "./site";
import type { AdminCar, Origin, PostSettings, PostTemplate, SocialNetwork } from "./types";

const enNumber = new Intl.NumberFormat("en-US");

export const networkLabels: Record<SocialNetwork, string> = {
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  VIBER: "Viber",
};

/** The templates: Facebook and Instagram share one (stored by the backend as FACEBOOK), Viber has its own. */
export type TemplateKind = "FACEBOOK" | "VIBER" | "VIBER_SHORT" | "MOBILE_BG";
export const templateKinds: TemplateKind[] = ["FACEBOOK", "VIBER", "VIBER_SHORT", "MOBILE_BG"];
export const templateLabels: Record<TemplateKind, string> = {
  FACEBOOK: "Facebook и Instagram",
  VIBER: "Viber",
  VIBER_SHORT: "Viber (линк + описание)",
  MOBILE_BG: "mobile.bg",
};
export const templateOf = (network: SocialNetwork): TemplateKind => (network === "VIBER" ? "VIBER" : "FACEBOOK");

/** Every placeholder, with what it becomes (shown in the templates page). Values use the posting script's format. */
export const placeholders: { key: string; description: string; example: string }[] = [
  { key: "title", description: "Марка и модел (заглавие на поста)", example: "Kia Sportage" },
  { key: "price", description: "Крайна цена в евро", example: "22,300" },
  { key: "model", description: "Марка, модел и версия", example: "Kia Sportage Diesel 2.0 2WD Prestige" },
  { key: "year", description: "Година", example: "2024" },
  { key: "mileage", description: "Километри", example: "43,213 Km" },
  { key: "engine", description: "Двигател (кубатура и гориво; за електрически — мощност)", example: "1,998cc Дизел" },
  { key: "fuel", description: "Гориво", example: "Дизел" },
  { key: "power", description: "Мощност", example: "186 к.с." },
  { key: "transmission", description: "Скоростна кутия", example: "Автоматична" },
  { key: "drivetrain", description: "Задвижване", example: "4x4 (AWD)" },
  { key: "battery", description: "Батерия (електрически и хибриди)", example: "77.4 kWh" },
  { key: "range", description: "Пробег на ток по каталог", example: "530 км (CLTC)" },
  { key: "motor", description: "Електромотор(и)", example: "160 kW" },
  { key: "body", description: "Купе", example: "SUV" },
  { key: "color", description: "Цвят", example: "Бял" },
  { key: "seats", description: "Места", example: "5" },
  { key: "country", description: "Държава", example: "Южна Корея" },
  { key: "location", description: "Ред за местоположението и доставката", example: "🇰🇷Автомобилът се намира в Южна Корея. 🚢 Доставка до 3 месеца" },
  { key: "listing_id", description: "Номер на обявата при източника", example: "IC5548563" },
  { key: "hashtags", description: "Хаштагове (марка, модел и номер на обявата)", example: "#вноснаколи #cars #автомобили #kia #киа #sportage #kiasportage #IC5548563" },
  {
    key: "link",
    description: "Линк към колата в сайта (само за публикувани коли; с UTM, за да се вижда в „Отчет“ откъде е дошъл клиентът)",
    example: "https://…/cars/kia-sportage-2024-7?utm_source=facebook&utm_medium=social&utm_campaign=car-post",
  },
  {
    key: "short_link",
    description: "Кратък линк към колата в сайта (само за публикувани коли; препраща към колата с UTM като {{link}})",
    example: "premiumcarsimport.bg/k/7",
  },
  { key: "phone", description: "Телефон (общ за всички коли, от „Общи данни“)", example: site.phone },
  { key: "viber_link", description: "Линк към Viber канала (общ, от „Общи данни“)", example: site.viberLink },
  { key: "office", description: "Офис (общ, от „Общи данни“)", example: site.office },
];

/** UTM parameters of {{link}} per template, so the admin report shows which posts bring inquiries. */
export const postUtm: Record<TemplateKind, { source: string; medium: string; campaign: string }> = {
  FACEBOOK: { source: "facebook", medium: "social", campaign: "car-post" },
  VIBER: { source: "viber", medium: "social", campaign: "car-post" },
  VIBER_SHORT: { source: "viber", medium: "social", campaign: "car-post" },
  MOBILE_BG: { source: "mobile.bg", medium: "listing", campaign: "car-listing" },
};

/** The car's address on the site with the template's UTM parameters. */
export function carLink(siteOrigin: string, slug: string, kind?: TemplateKind): string {
  const base = `${siteOrigin}/cars/${slug}`;
  if (!kind) return base;
  const u = postUtm[kind];
  const qs = new URLSearchParams({ utm_source: u.source, utm_medium: u.medium, utm_campaign: u.campaign });
  return `${base}?${qs}`;
}

/** The letter after the car's number in a short link, per template ("" = Facebook / Instagram). */
const shortLinkSuffix: Record<TemplateKind, string> = { FACEBOOK: "", VIBER: "v", VIBER_SHORT: "v", MOBILE_BG: "m" };

/**
 * The car's short link for a post, "premiumcarsimport.bg/k/{id}" (+ a letter per template, no "https://", no "www."):
 * the site's /k/{ref} redirects it to the car's page with the template's UTM parameters (`shortLinkTarget`).
 */
export function carShortLink(siteOrigin: string, id: number, kind?: TemplateKind): string {
  const host = siteOrigin.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
  return `${host}/k/${id}${kind ? shortLinkSuffix[kind] : ""}`;
}

/** The number and the template of a short link's "{id}[letter]"; null when it is not one. */
export function parseShortLink(ref: string): { id: number; kind: TemplateKind } | null {
  const m = /^(\d{1,15})([a-z]?)$/.exec(ref);
  if (!m) return null;
  const kind = (Object.keys(shortLinkSuffix) as TemplateKind[]).find((k) => shortLinkSuffix[k] === m[2]);
  return kind ? { id: Number(m[1]), kind } : null;
}

/**
 * The link of a car shared by hand in a Facebook group: its own UTM, with the group's id in utm_content so the report
 * shows which group brought an inquiry. Never "facebook", "fb", "ig" or "meta" as the source (those count as paid ads).
 */
export const fbGroupUtm = { source: "fb_group", medium: "social", campaign: "group_share" };

export function fbGroupLink(siteOrigin: string, slug: string, groupId: number): string {
  const qs = new URLSearchParams({
    utm_source: fbGroupUtm.source,
    utm_medium: fbGroupUtm.medium,
    utm_campaign: fbGroupUtm.campaign,
    utm_content: String(groupId),
  });
  return `${siteOrigin}/cars/${slug}?${qs}`;
}

/** The shared details with the site.ts defaults filled in where nothing is saved. */
export const effectiveSettings = (saved: PostSettings | null | undefined) => contactDetails(saved);

/** Placeholders no longer offered: saved templates may still have them; they render empty (the line is dropped). */
const RETIRED = ["first_registration"];
const KNOWN = new Set([...placeholders.map((p) => p.key), ...RETIRED]);
const PLACEHOLDER = /\{\{\s*([a-zA-Z_]+)\s*\}\}/g;

const carPart = [
  "🎯{{title}}",
  "🔢Крайна цена: 💰 {{price}} евро с включен транспорт и всички допълнителни разходи до България + Карго застраховка и Технотест‼️",
  "🔹Модел: {{model}}",
  "🔹Година: {{year}}",
  "🔹Километри: {{mileage}}",
  "🔹Двигател: {{engine}}",
  "🔹Батерия: {{battery}}",
  "🔹Пробег по каталог: {{range}}",
  "🔹Трансмисия: {{transmission}}",
  "{{location}}",
];

const fullPost = [
  ...carPart,
  `❓ Защо ${site.brandName} 👑`,
  ...whyUs.map((w) => `${w.icon} ${w.text}`),
  "📞 За контакти: Офис {{office}} - {{phone}} или на Viber",
  "💬 Влез във Viber канала ни от линка:",
  "{{viber_link}}",
  "",
  "{{hashtags}}",
].join("\n");

/** The templates used until the admin saves their own (same text as the posting script). */
export const defaultTemplates: Record<TemplateKind, string> = {
  FACEBOOK: fullPost,
  VIBER: [...carPart, "{{hashtags}}"].join("\n"),
  // the text under the car's link in a Viber "link + description" post (the link itself shows the photo and title)
  VIBER_SHORT: "Крайна цена до България - {{price}} евро",
  // mobile.bg's "Допълнителна информация": the admins write their own text under "Шаблони"
  MOBILE_BG: "попълни шаблона за мобиле",
};

/** The saved templates over the defaults (an old INSTAGRAM row, if any, is ignored). */
export function templatesFrom(saved: PostTemplate[]): Record<TemplateKind, string> {
  const t = { ...defaultTemplates };
  for (const row of saved) {
    if (row.network in t) t[row.network as TemplateKind] = row.body;
  }
  return t;
}

const originOf = (car: AdminCar): Origin | null =>
  car.source === "AUTOHOME" || car.source === "GUAZI"
    ? "CN"
    : car.source === "AUTOWINI"
      ? "KR"
      : car.source === "AUTOTRADER_CA"
        ? "CA"
        : null;

/**
 * The placeholder values of a car; "" = unknown (lines using it are left out).
 *
 * @param siteOrigin the site's address for {{link}} (e.g. window.location.origin)
 * @param settings   the saved shared details (phone, Viber link, office); missing ones fall back to site.ts
 * @param kind       the template the text is for: {{link}} gets its UTM parameters (none without it)
 */
export function templateValues(
  car: AdminCar,
  siteOrigin?: string,
  settings?: PostSettings | null,
  kind?: TemplateKind,
): Record<string, string> {
  const shared = effectiveSettings(settings);
  const s = car.specs;
  const origin = originOf(car);
  const id = listingId(car.source, car.sourceRef);
  const engineLine = powertrainLines(s).find((l) => l.label === "Двигател")?.text;
  const modelForTags = [s.model, s.trim].filter(Boolean).join(" ");
  let tags = hashtags(s.make, modelForTags || s.title);
  if (id) tags += ` #${id}`;
  const publicCar = car.status === "PUBLISHED" || car.status === "RESERVED";
  const price = car.price?.totalEur;
  return {
    title: shortTitle(s),
    price: price != null ? enNumber.format(Math.round(price)) : "",
    model: fullModel(s),
    year: s.year?.toString() ?? "",
    mileage: s.mileageKm != null ? `${enNumber.format(s.mileageKm)} Km` : "",
    engine: engineLine && engineLine !== "—" ? engineLine : "",
    fuel: s.fuelType ? fuelLabels[s.fuelType] : "",
    power: s.powerHp != null ? `${s.powerHp} к.с.` : "",
    // the posting script assumes an automatic when the listing does not say
    transmission: s.transmission ? transmissionLabels[s.transmission] : "Автоматична",
    drivetrain: s.drivetrain ? drivetrainLabels[s.drivetrain] : "",
    battery: s.batteryKwh != null ? `${enNumber.format(s.batteryKwh)} kWh` : "",
    range:
      s.electricRangeKm != null
        ? `${enNumber.format(s.electricRangeKm)} км${s.rangeStandard ? ` (${s.rangeStandard})` : ""}`
        : "",
    motor: s.motorPowerKw != null ? `${enNumber.format(s.motorPowerKw)} kW` : "",
    body: bodyTypeLabel(s.bodyType) ?? "",
    color: colorLabel(s.color) ?? "",
    seats: s.seats?.toString() ?? "",
    country: origin ? originLabels[origin] : "",
    location: locationLine(origin, settings) ?? "",
    listing_id: id ?? "",
    hashtags: tags,
    link: publicCar && siteOrigin ? carLink(siteOrigin, car.slug, kind) : "",
    short_link: publicCar && siteOrigin ? carShortLink(siteOrigin, car.id, kind) : "",
    phone: shared.phone,
    viber_link: shared.viberLink,
    office: shared.office,
  };
}

/**
 * Fills in the placeholders. A line with a known placeholder that is empty for this car is left out; unknown
 * placeholders stay as they are (the templates page warns about them).
 */
export function renderTemplate(template: string, values: Record<string, string>): string {
  const out: string[] = [];
  for (const line of template.replace(/\r\n/g, "\n").split("\n")) {
    let missing = false;
    const filled = line.replace(PLACEHOLDER, (match, key: string) => {
      if (!KNOWN.has(key)) return match;
      const value = values[key]?.trim() ?? "";
      if (!value) missing = true;
      return value;
    });
    if (!missing) out.push(filled);
  }
  return out.join("\n").replace(/\n+$/, "");
}

/** Placeholders in a template that do not exist (typos). */
export function unknownPlaceholders(template: string): string[] {
  const found = new Set<string>();
  for (const m of template.matchAll(PLACEHOLDER)) {
    if (!KNOWN.has(m[1])) found.add(m[1]);
  }
  return [...found];
}
