// Online courses the office sells by phone or email, shown while none are in
// the online catalog.
import { Mail, Phone } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PathHero, SectionTitle, InfoCard, FaqList, locationLabel } from "@/components/journey";
import { telHref } from "@/components/location-phones";
import { ONLINE_OPTIONS, ONLINE_FAQS, LOCATION_EMAILS } from "@/content/journeys";
import type { Location } from "@shared/schema";

export function OnlineOptions() {
  const { data: locations } = useQuery<Location[]>({ queryKey: ["/api/locations"] });
  return (
    <div className="bg-[#F6F5F0] pb-12" data-testid="page-online-options">
      <PathHero kicker="ONLINE COURSES" title="Learn at home, at your own pace">
        <p className="text-base leading-relaxed text-[#CFCFC8] max-w-xl">
          State-approved online courses for teens and adults. Call or email your location to register.
        </p>
      </PathHero>
      <div className="max-w-3xl mx-auto px-4 flex flex-col gap-8 pt-6">
        <section aria-label="Courses" className="flex flex-col gap-2.5">
          <SectionTitle>Courses</SectionTitle>
          {ONLINE_OPTIONS.map((o) => <InfoCard key={o.title} title={o.title} price={o.price}>{o.detail}</InfoCard>)}
        </section>
        {(locations?.length ?? 0) > 0 && (
          <section aria-label="Register" className="flex flex-col gap-2.5">
            <SectionTitle>Register</SectionTitle>
            <div className="grid gap-3 md:grid-cols-2">
              {locations!.map((l) => (
                <div key={l.id} className="flex flex-col gap-2 rounded-[14px] border border-[#E2E1DA] bg-white p-4">
                  <span className="font-heading text-lg font-extrabold text-[#111111]">{locationLabel(l)}</span>
                  {l.phone && (
                    <a href={telHref(l.phone)} className="flex min-h-12 items-center justify-center gap-2 rounded-[10px] bg-[#111111] text-[15px] font-bold text-[#FFCC00] hover:bg-black">
                      <Phone className="h-4 w-4" aria-hidden="true" /> Call {l.phone}
                    </a>
                  )}
                  {LOCATION_EMAILS[l.id] && (
                    <a href={`mailto:${LOCATION_EMAILS[l.id]}`} className="flex items-center justify-center gap-1.5 text-sm font-semibold text-[#111111] underline underline-offset-4">
                      <Mail className="h-4 w-4" aria-hidden="true" /> {LOCATION_EMAILS[l.id]}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
        <section aria-label="Questions">
          <SectionTitle>Questions</SectionTitle>
          <FaqList faqs={ONLINE_FAQS} />
        </section>
      </div>
    </div>
  );
}
