// Teen path: the 6 steps to a license, Full course or Behind the wheel only
// at the chosen location, permit and license rules, what DPS asks for, how
// classes and lessons run, other options, the questions parents ask, and one
// Enroll button.
import { useState } from "react";
import { Link } from "wouter";
import {
  PathHero, LocationSwitch, AlreadyEnrolledLink, SectionTitle, JourneyRoad, ChoiceCard, FaqList, EnrollBar, CheckList, InfoCard, BookRow, PoliciesLink,
  useChosenLocation, usePackagesAt, dollars, enrollHref, locationLabel,
} from "@/components/journey";
import type { Package } from "@shared/schema";
import {
  TEEN_STEPS, TEEN_PROGRAMS, TEEN_FAQS, TEEN_PACKAGES, TEEN_BTW_DONE_STEPS, TEEN_LICENSE_RULES, TEEN_PERMIT_DOCS,
  TEEN_CLASS_INFO, TEEN_LESSON_RULES, TEEN_EXTRAS, TEEN_PRIVATE_LESSONS,
} from "@/content/journeys";

export default function TeenPage() {
  const { locations, location, choose } = useChosenLocation();
  const { byId } = usePackagesAt(location?.id);
  const [programId, setProgramId] = useState<number>(TEEN_PACKAGES.full);

  const programs = TEEN_PROGRAMS.filter((p) => byId.has(p.id) || byId.size === 0);
  const chosen = byId.get(programId) ?? byId.get(programs[0]?.id ?? -1);
  const btw = chosen?.id === TEEN_PACKAGES.behindTheWheel;
  const lessons = TEEN_PRIVATE_LESSONS.map((id) => byId.get(id)).filter((p): p is Package => !!p);
  const doneTags = btw ? Object.fromEntries(TEEN_BTW_DONE_STEPS.map((i) => [i, { text: "Already done" }])) : {};

  return (
    <div className="bg-[#F6F5F0] pb-8" data-testid="page-teen">
      <PathHero kicker="TEEN · AGES 14 TO 17" title="Classroom to license in 6 steps">
        <LocationSwitch locations={locations} value={location?.id ?? null} onChange={choose} />
        <AlreadyEnrolledLink />
      </PathHero>

      <div className="max-w-3xl mx-auto px-4 flex flex-col gap-8 pt-6">
        <section aria-label="Your steps">
          <SectionTitle>Your road to a license</SectionTitle>
          <JourneyRoad steps={TEEN_STEPS} dimmed={btw ? TEEN_BTW_DONE_STEPS : []} tags={doneTags} />
        </section>

        <section aria-label="Choose your program">
          <SectionTitle>Choose your program</SectionTitle>
          <div role="radiogroup" aria-label="Program" className="flex flex-col gap-2.5">
            {programs.map((p) => (
              <ChoiceCard
                key={p.id}
                selected={chosen?.id === p.id}
                onSelect={() => setProgramId(p.id)}
                title={p.name}
                detail={p.detail}
                price={dollars(byId.get(p.id))}
                testId={`program-${p.id}`}
              />
            ))}
          </div>
        </section>

        <section aria-label="Permit and license" className="flex flex-col gap-2.5">
          <SectionTitle>Permit at 15, license at 16</SectionTitle>
          {TEEN_LICENSE_RULES.map((r) => (
            <InfoCard key={r.age} title={`Age ${r.age}: ${r.title}`}>{r.detail}</InfoCard>
          ))}
        </section>

        <section aria-label="Permit documents" className="flex flex-col gap-2.5">
          <SectionTitle>Take to DPS for the permit</SectionTitle>
          <CheckList items={TEEN_PERMIT_DOCS} />
          <a href="https://public.txdpsscheduler.com/" target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold text-[#111111] underline underline-offset-4">
            Book a DPS appointment
          </a>
        </section>

        <section aria-label="How the course runs" className="flex flex-col gap-2.5">
          <SectionTitle>How the course runs</SectionTitle>
          <CheckList items={TEEN_CLASS_INFO} />
          <Link href="/schedule" className="text-[15px] font-semibold text-[#111111] underline underline-offset-4">See class dates</Link>
        </section>

        <section aria-label="Other options" className="flex flex-col gap-2.5">
          <SectionTitle>Other options</SectionTitle>
          {TEEN_EXTRAS.map((x) => <InfoCard key={x.title} title={x.title} price={x.price}>{x.detail}</InfoCard>)}
        </section>

        {lessons.length > 0 && (
          <section aria-label="Private lessons" className="flex flex-col gap-2.5">
            <SectionTitle>Extra private lessons</SectionTitle>
            <p className="text-sm text-[#3D3D39]">One-on-one practice for a teen with a learner permit.</p>
            {lessons.map((p) => <BookRow key={p.id} pkg={p} href={enrollHref("teen", p, location)} />)}
          </section>
        )}

        <section aria-label="Lesson rules" className="flex flex-col gap-2.5">
          <SectionTitle>Driving lesson rules</SectionTitle>
          <CheckList items={TEEN_LESSON_RULES} />
        </section>

        <section aria-label="Top questions">
          <SectionTitle>Parents ask us</SectionTitle>
          <FaqList faqs={TEEN_FAQS} />
          <div className="mt-4 flex flex-col items-start gap-3">
            <PoliciesLink />
            <Link href="/account/sign-in" className="inline-block text-[15px] font-semibold text-[#111111] underline underline-offset-4">
              Already enrolled? See where you are
            </Link>
          </div>
        </section>
      </div>

      <EnrollBar
        href={enrollHref("teen", chosen, location)}
        disabled={!chosen}
        label={chosen && location ? `Enroll · ${dollars(chosen)} at ${locationLabel(location)}` : "Loading prices…"}
        note="Pay online. Our office confirms your spot."
      />
    </div>
  );
}
