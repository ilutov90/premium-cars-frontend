import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getBlogPage, getContact, getDeliveredCars, getFilterOptions, getLogo, searchCars } from "@/lib/api";
import { homeJsonLd, jsonLdScript } from "@/lib/seo";
import { contactDetails, phoneHref, viberChatHref, type Contact } from "@/lib/site";
import { PhoneIcon, ViberIcon } from "@/components/icons";
import { DeliveredCarCards } from "@/components/delivered-cars";
import { BlogCards } from "@/components/blog-cards";
import { CarCard } from "@/components/car-card";
import { CardGridSkeleton, Notice } from "@/components/notice";
import { ImportStepsCompact } from "@/components/import-steps";
import { InquiryCta, inquiryHref } from "@/components/inquiry-link";
import { QuickSearch, QuickSearchSkeleton } from "@/components/quick-search";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const promises = [
  ["Крайна цена", "Виждате цената в България с транспорт, мито и ДДС — не само цената на място."],
  ["Проверени коли", "Работим с големите платформи в Корея и Китай и проверяваме всяка кола."],
  ["Един контакт", "Един човек води поръчката ви от избора до ключовете."],
];

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <HomeJsonLd />
      </Suspense>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-paper">
        <div className="pointer-events-none absolute -top-40 -right-40 h-[520px] w-[520px] rounded-full bg-accent/25 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pt-15 pb-10 sm:px-6 sm:pt-16 sm:pb-14 lg:grid-cols-[1fr_400px]">
          <div>
            <h1 className="max-w-3xl text-3xl leading-[1.1] font-extrabold tracking-tight sm:text-5xl">
              Твоят следващ автомобил с до 40% по-добра цена – директно от Азия!
            </h1>
            <p className="mt-3 text-lg font-bold sm:text-xl">Внос на автомобили от Южна Корея и Китай.</p>
            <p className="mt-4 max-w-xl text-base leading-snug text-paper sm:text-lg">
              Избери автомобил и виж крайната му цена до България – с включени транспорт, мито и ДДС.
            </p>
            <p className="max-w-xl text-base leading-snug text-paper sm:text-lg">
              Ние организираме проверката, покупката, транспорта и документите, както и осигуряваме технотест. Без
              излишни усложнения и с ясни условия още преди поръчката. Получаваш готов автомобил за регистрация в
              България.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/cars" className="btn-accent px-6! py-3! text-base!">
                Разгледай каталога с автомобили
              </Link>
              <Link
                href="/zapitvane"
                className="btn border border-paper/25 px-6! py-3! text-base! text-paper hover:border-paper"
              >
                Изпрати ни запитване
              </Link>
            </div>
          </div>
          <Suspense fallback={<QuickSearchSkeleton />}>
            <HomeSearch />
          </Suspense>
        </div>
      </section>

      {/* Promises */}
      <section className="mx-auto -mt-10 max-w-6xl px-4 sm:px-6">
        <div className="relative grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
          {promises.map(([title, text]) => (
            <div key={title} className="bg-card p-6">
              <p className="font-bold">{title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
        <Suspense fallback={<ContactButtons contact={contactDetails(null)} />}>
          <SavedContactButtons />
        </Suspense>
      </section>

      {/* Latest cars */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Последно добавени</h2>
          <Link href="/cars" className="text-sm font-semibold text-accent hover:text-accent-dark">
            Всички коли →
          </Link>
        </div>
        <Suspense fallback={<CardGridSkeleton count={3} />}>
          <LatestCars />
        </Suspense>
      </section>

      {/* Delivered cars: only once there are published ones */}
      <Suspense fallback={null}>
        <LatestDelivered />
      </Suspense>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-24 sm:px-6">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Как работи вносът</h2>
        <div className="mt-8">
          <ImportStepsCompact />
        </div>
        <p className="mt-6">
          <Link href="/kak-raboti-vnosat" className="text-sm font-semibold text-accent hover:text-accent-dark">
            Виж подробно всяка стъпка →
          </Link>
        </p>
      </section>

      {/* The blog: only once there are published articles */}
      <Suspense fallback={null}>
        <LatestArticles />
      </Suspense>

      {/* Inquiry: the form itself is on /zapitvane ("#contact" kept for old links) */}
      <InquiryCta
        id="contact"
        title="Не намирате вашата кола?"
        text="Кажете ни марка, модел и година и оставете телефон — ще намерим подходящи коли в Корея и Китай и ще ви се обадим с оферти с крайна цена."
        href={inquiryHref()}
      >
        <Suspense fallback={<ViberChatButton phone={contactDetails(null).phone} />}>
          <SavedViberChatButton />
        </Suspense>
      </InquiryCta>
    </>
  );
}

async function HomeJsonLd() {
  const [saved, logo] = await Promise.all([getContact(), getLogo()]);
  return homeJsonLd(contactDetails(saved), logo?.url ?? null).map((data, i) => (
    <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }} />
  ));
}

async function SavedContactButtons() {
  const saved = await getContact();
  return <ContactButtons contact={contactDetails(saved)} />;
}

function ContactButtons({ contact }: { contact: Contact }) {
  return (
    // one line on every phone: the text shrinks with a narrow screen instead of wrapping
    <div className="mt-6 flex flex-col items-center gap-3">
      <a href={phoneHref(contact.phone)} className="btn-accent justify-center gap-2 px-5! py-3! text-[clamp(0.8125rem,4.4vw,1.125rem)]! whitespace-nowrap sm:px-6!">
        <PhoneIcon /> Свържи се с нас: {contact.phone}
      </a>
      <a
        href={viberChatHref(contact.phone)}
        className="btn justify-center gap-2 bg-[#7360f2] px-5! py-3! text-[clamp(0.8125rem,4.4vw,1.125rem)]! whitespace-nowrap sm:px-6! text-white hover:bg-[#5e4bd8]"
      >
        <ViberIcon /> Пиши ни във Viber
      </a>
    </div>
  );
}

async function SavedViberChatButton() {
  const saved = await getContact();
  return <ViberChatButton phone={contactDetails(saved).phone} />;
}

/** The Viber chat button under "Изпрати запитване", the same size as it. */
function ViberChatButton({ phone }: { phone: string }) {
  return (
    <a
      href={viberChatHref(phone)}
      className="btn justify-center gap-2 bg-[#7360f2] px-6! py-3! text-base! text-white hover:bg-[#5e4bd8]"
    >
      <ViberIcon /> Пиши ни във Viber
    </a>
  );
}

async function HomeSearch() {
  const options = await getFilterOptions().catch(() => null);
  return options ? <QuickSearch options={options} /> : null;
}

async function LatestCars() {
  const result = await searchCars({}, 6).then(
    (page) => ({ cars: page.items, error: null }),
    (e: unknown) => ({ cars: [], error: e instanceof Error ? e.message : "Грешка" }),
  );
  if (result.error) {
    return <Notice title="Каталогът временно не е достъпен">{result.error}</Notice>;
  }
  if (result.cars.length === 0) {
    return <Notice title="Все още няма публикувани коли">Добавете първата от админ панела.</Notice>;
  }
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {result.cars.map((car) => (
        <CarCard key={car.id} car={car} />
      ))}
    </div>
  );
}

async function LatestArticles() {
  const page = await getBlogPage(0, 3).catch(() => null);
  if (!page || page.items.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-24 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Полезно от блога</h2>
        <Link href="/blog" className="text-sm font-semibold text-accent hover:text-accent-dark">
          Всички статии →
        </Link>
      </div>
      <BlogCards items={page.items} heading="h3" />
    </section>
  );
}

async function LatestDelivered() {
  const items = await getDeliveredCars(3);
  if (items.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-24 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Доставени на клиенти</h2>
        <Link href="/delivered" className="text-sm font-semibold text-accent hover:text-accent-dark">
          Всички доставени →
        </Link>
      </div>
      <DeliveredCarCards items={items} />
    </section>
  );
}
