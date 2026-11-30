// Home: one question, "Who is driving?", with a tile for each path, why
// families pick us, three reviews, then a call-or-visit card for each
// location. Approved design, 2026-11-30.
import { Link } from "wouter";
import { ArrowRight, Check, Mail, MapPin, Phone } from "lucide-react";
import { useSchool } from "@/hooks/use-school";
import { useAccountStatus } from "@/hooks/use-account";
import { telHref } from "@/components/location-phones";
import { locationLabel } from "@/components/journey";
import { HOME_TILES, LOCATION_EXTRAS, LOCATION_EMAILS, HOME_POINTS, SERVICE_AREA } from "@/content/journeys";
import { SCHOOL_REVIEWS } from "@/content/reviews";
import { IMAGES } from "@/content/images";
import { cn } from "@/lib/utils";

const TILE_STYLE: Record<string, { box: string; detail: string; arrow: string }> = {
  teen: { box: "bg-[#FFCC00] text-[#111111] hover:bg-[#F5C400]", detail: "text-[#111111]", arrow: "text-[#111111]" },
  adult: { box: "bg-white text-[#111111] hover:bg-[#F6F5F0]", detail: "text-[#3D3D39]", arrow: "text-[#111111]" },
  "road-test": { box: "bg-[#111111] text-white border-2 border-[#FFCC00] hover:bg-[#1C1C1A]", detail: "text-[#CFCFC8]", arrow: "text-[#FFCC00]" },
};

export default function HomePage() {
  const { data: school } = useSchool();
  const signedIn = !!useAccountStatus().data?.signedIn;
  const locations = school?.locations ?? [];
  const cities = locations.map((l) => locationLabel(l).toUpperCase()).join(" · ");

  return (
    <div data-testid="page-home">
      <section className="bg-[#111111]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-6 md:pt-16 md:pb-12 flex flex-wrap items-center gap-10">
          <div className="flex-[1_1_420px] min-w-0 flex flex-col gap-3 px-1">
            {cities && <span className="text-[13px] md:text-sm font-semibold tracking-[0.08em] text-[#FFCC00]">{cities}</span>}
            <h1 className="font-heading font-black text-[44px] leading-none md:text-7xl text-white" data-testid="text-home-question">Who is driving?</h1>
            <p className="text-base md:text-lg leading-relaxed text-[#CFCFC8] max-w-md">
              Pick one. You'll see every step to the license, the price, and how to start.
            </p>
          </div>
          <img
            src={IMAGES.drivingLesson}
            alt="A student driver with an instructor"
            className="hidden md:block flex-[1_1_420px] min-w-0 h-80 object-cover rounded-[20px]"
          />
        </div>

        <nav aria-label="Choose a path" className="max-w-6xl mx-auto px-4 sm:px-6 pb-6 md:pb-16 grid gap-3 md:gap-4 md:grid-cols-3">
          {HOME_TILES.map((t) => {
            const s = TILE_STYLE[t.key];
            return (
              <Link
                key={t.key}
                href={t.href}
                className={cn("flex items-center gap-3.5 rounded-2xl p-5 md:p-7 min-h-24 md:min-h-[200px] md:flex-col md:items-start transition-colors", s.box)}
                data-testid={`tile-${t.key}`}
              >
                <div className="flex flex-1 flex-col gap-1">
                  <span className="font-heading font-black text-[30px] md:text-[40px] leading-none">{t.title}</span>
                  <span className={cn("text-sm md:text-base font-medium", s.detail)}>{t.detail}</span>
                  {t.steps && <span className="mt-1 text-[13px] md:text-[15px] font-bold">{t.steps}</span>}
                </div>
                <ArrowRight className={cn("h-7 w-7 shrink-0 md:self-end", s.arrow)} strokeWidth={2.5} aria-hidden="true" />
              </Link>
            );
          })}
          <Link
            href={signedIn ? "/account" : "/account/sign-in"}
            className="md:col-span-3 py-3 text-center text-[15px] font-semibold text-[#FFCC00] underline-offset-4 hover:underline"
            data-testid="link-home-account"
          >
            {signedIn ? "Go to your account" : "Already enrolled? See where you are"}
          </Link>
        </nav>
      </section>

      <section aria-label="Why DFW Driving School" className="bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12 flex flex-col gap-6">
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4" data-testid="list-home-points">
            {HOME_POINTS.map((t) => (
              <li key={t} className="flex gap-2.5 text-[15px] font-semibold leading-snug text-[#111111]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFCC00]"><Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /></span>
                {t}
              </li>
            ))}
          </ul>
          <div>
            <h2 className="font-heading font-extrabold text-xl md:text-2xl text-[#111111] mb-3">What students say</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {SCHOOL_REVIEWS.slice(0, 3).map((r) => (
                <figure key={r.id} className="flex flex-col gap-2 rounded-[14px] border border-[#E2E1DA] bg-[#F6F5F0] p-4" data-testid={`home-review-${r.id}`}>
                  <blockquote className="text-sm leading-relaxed text-[#111111]">“{r.quote}”</blockquote>
                  <figcaption className="text-[13px] font-bold text-[#111111]">{r.name}{r.role && <span className="font-normal text-[#55554F]"> · {r.role}</span>}</figcaption>
                </figure>
              ))}
            </div>
            <Link href="/testimonials" className="mt-3 inline-block text-[15px] font-semibold text-[#111111] underline underline-offset-4">Read more reviews</Link>
          </div>
        </div>
      </section>

      {locations.length > 0 && (
        <section aria-label="Locations" className="bg-[#F6F5F0]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12">
            <h2 className="font-heading font-extrabold text-xl md:text-2xl text-[#111111] mb-3">Call or visit</h2>
            <div className="grid gap-3 md:gap-4 md:grid-cols-2 lg:grid-cols-3">
              {locations.map((l) => {
                const extra = LOCATION_EXTRAS[l.id];
                return (
                  <div key={l.id} className="flex flex-col gap-1.5 rounded-[14px] border border-[#E2E1DA] bg-white p-4 md:p-5" data-testid={`location-card-${l.id}`}>
                    <span className="font-heading text-lg font-extrabold text-[#111111]">{locationLabel(l)}</span>
                    <span className="flex gap-1.5 text-sm text-[#3D3D39]">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{[l.address, extra?.suite].filter(Boolean).join(", ")}, {l.city}</span>
                    </span>
                    {extra?.hours && <span className="text-[13px] text-[#55554F]">{extra.hours}</span>}
                    {LOCATION_EMAILS[l.id] && (
                      <a href={`mailto:${LOCATION_EMAILS[l.id]}`} className="flex items-center gap-1.5 text-[13px] text-[#3D3D39] underline-offset-4 hover:underline" data-testid={`link-email-${l.id}`}>
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {LOCATION_EMAILS[l.id]}
                      </a>
                    )}
                    {l.phone && (
                      <a
                        href={telHref(l.phone)}
                        className="mt-1.5 flex min-h-12 items-center justify-center gap-2 rounded-[10px] bg-[#111111] text-[15px] font-bold text-[#FFCC00] hover:bg-black"
                        data-testid={`link-call-${l.id}`}
                      >
                        <Phone className="h-4 w-4" aria-hidden="true" /> Call {l.phone}
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-6 text-center text-[13px] leading-relaxed text-[#55554F]" data-testid="text-service-area">
              State of Texas approved driver education for {SERVICE_AREA.cities.join(", ")}.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
