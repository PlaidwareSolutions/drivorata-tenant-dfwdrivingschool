// Teen path: the 6 steps to a license, Full course or Behind the wheel only
// at the chosen location, the questions parents ask, and one Enroll button.
import { useState } from "react";
import { Link } from "wouter";
import {
  PathHero, LocationSwitch, SectionTitle, JourneyRoad, ChoiceCard, FaqList, EnrollBar,
  useChosenLocation, usePackagesAt, dollars, enrollHref, locationLabel,
} from "@/components/journey";
import { TEEN_STEPS, TEEN_PROGRAMS, TEEN_FAQS, TEEN_PACKAGES, TEEN_BTW_DONE_STEPS } from "@/content/journeys";

export default function TeenPage() {
  const { locations, location, choose } = useChosenLocation();
  const { byId } = usePackagesAt(location?.id);
  const [programId, setProgramId] = useState<number>(TEEN_PACKAGES.full);

  const programs = TEEN_PROGRAMS.filter((p) => byId.has(p.id) || byId.size === 0);
  const chosen = byId.get(programId) ?? byId.get(programs[0]?.id ?? -1);
  const btw = chosen?.id === TEEN_PACKAGES.behindTheWheel;
  const doneTags = btw ? Object.fromEntries(TEEN_BTW_DONE_STEPS.map((i) => [i, { text: "Already done" }])) : {};

  return (
    <div className="bg-[#F6F5F0] pb-8" data-testid="page-teen">
      <PathHero kicker="TEEN · AGES 14 TO 17" title="Classroom to license in 6 steps">
        <LocationSwitch locations={locations} value={location?.id ?? null} onChange={choose} />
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

        <section aria-label="Top questions">
          <SectionTitle>Parents ask us</SectionTitle>
          <FaqList faqs={TEEN_FAQS} />
          <Link href="/account/sign-in" className="mt-4 inline-block text-[15px] font-semibold text-[#111111] underline underline-offset-4">
            Already enrolled? See where you are
          </Link>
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
