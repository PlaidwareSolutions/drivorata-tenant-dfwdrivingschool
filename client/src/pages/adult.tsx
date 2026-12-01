// Adult path: 4 steps, the 6-hour permit class (required at 18 to 24), and a
// lesson package built from hours plus the road test, priced at the chosen
// location. Each program is its own checkout. Below: what DPS asks for, what
// lessons cover, single lessons, and the questions adults ask.
import { useState } from "react";
import { Link } from "wouter";
import {
  PathHero, LocationSwitch, AlreadyEnrolledLink, SectionTitle, JourneyRoad, Segmented, FaqList, EnrollBar, CheckList, TagCloud, BookRow, PoliciesLink,
  useChosenLocation, usePackagesAt, dollars, enrollHref, locationLabel,
} from "@/components/journey";
import {
  ADULT_STEPS, ADULT_FAQS, ADULT_LESSONS, ADULT_PERMIT_CLASS, ADULT_PERMIT_CLASS_INFO, ADULT_PERMIT_DOCS,
  ADULT_LESSON_TOPICS, ADULT_SINGLE_LESSONS,
} from "@/content/journeys";
import { cn } from "@/lib/utils";

type Age = "young" | "older";

export default function AdultPage() {
  const { locations, location, choose } = useChosenLocation();
  const { byId } = usePackagesAt(location?.id);
  const [age, setAge] = useState<Age>("young");
  const [hours, setHours] = useState<number>(6);
  const [withTest, setWithTest] = useState(true);

  const young = age === "young";
  const permitClass = byId.get(ADULT_PERMIT_CLASS);
  const singles = ADULT_SINGLE_LESSONS.flatMap((l) => {
    const pkg = byId.get(l.id);
    return pkg ? [{ pkg, note: l.note }] : [];
  });

  const hourOptions = Object.keys(ADULT_LESSONS)
    .map(Number)
    .filter((h) => byId.size === 0 || [ADULT_LESSONS[h].plain, ADULT_LESSONS[h].withTest].some((id) => id && byId.has(id)));
  const option = ADULT_LESSONS[hours] ?? {};
  const plainPkg = option.plain ? byId.get(option.plain) : undefined;
  const testPkg = option.withTest ? byId.get(option.withTest) : undefined;
  const testLocked = !plainPkg && !!testPkg;
  const noTestLocked = !!plainPkg && !testPkg;
  const lessonPkg = testLocked ? testPkg : noTestLocked ? plainPkg : withTest ? testPkg : plainPkg;
  const includesTest = lessonPkg === testPkg && !!testPkg;

  return (
    <div className="bg-[#F6F5F0] pb-8" data-testid="page-adult">
      <PathHero kicker="ADULT · 18 AND UP" title="Permit to license in 4 steps" aside={<AlreadyEnrolledLink />}>
        <LocationSwitch locations={locations} value={location?.id ?? null} onChange={choose} />
      </PathHero>

      <div className="max-w-3xl mx-auto px-4 flex flex-col gap-8 pt-6">
        <section aria-label="Age">
          <h2 className="font-heading font-extrabold text-lg text-[#111111] mb-2">How old is the driver?</h2>
          <Segmented<Age>
            label="Age"
            value={age}
            onChange={setAge}
            options={[{ value: "young", label: "18 to 24" }, { value: "older", label: "25 or older" }]}
            testIdPrefix="age"
          />
        </section>

        <section aria-label="Your steps">
          <SectionTitle>Your road to a license</SectionTitle>
          <JourneyRoad steps={ADULT_STEPS} tags={{ 1: young ? { text: "Required at 18 to 24", strong: true } : { text: "Optional at 25+" } }} />
        </section>

        {permitClass && (
          <section aria-label="Permit class" className="flex flex-col gap-3">
            <SectionTitle>Start with the permit class</SectionTitle>
            <div className="flex flex-col gap-3 rounded-[14px] border border-[#E2E1DA] bg-white px-4 py-4">
              <div className="flex items-start gap-3">
                <div className="flex flex-1 flex-col gap-0.5">
                  <span className="text-base font-bold text-[#111111]">6-hour permit class</span>
                  <span className="text-sm text-[#3D3D39]">{young ? "Required for your first permit at your age." : "Optional at your age. It lets you take the permit test with us."}</span>
                </div>
                <span className="font-heading text-[22px] font-black text-[#111111]">{dollars(permitClass)}</span>
              </div>
              <ul className="flex flex-col gap-1 border-t border-[#EEEDE6] pt-3 pl-5 list-disc marker:text-[#FFCC00]">
                {ADULT_PERMIT_CLASS_INFO.map((t) => <li key={t} className="text-[13px] leading-snug text-[#3D3D39]">{t}</li>)}
              </ul>
              <Link
                href={enrollHref("adult", permitClass, location)}
                className={cn("flex min-h-12 items-center justify-center rounded-xl text-base font-bold", young ? "bg-[#111111] text-[#FFCC00] hover:bg-black" : "border-2 border-[#111111] text-[#111111] hover:bg-[#F6F5F0]")}
                data-testid="button-enroll-permit-class"
              >
                Pick a class date
              </Link>
            </div>
            <Link href="/online-courses" className="text-[15px] font-semibold text-[#111111] underline underline-offset-4">Rather take it online?</Link>
          </section>
        )}

        <section aria-label="Permit documents" className="flex flex-col gap-2.5">
          <SectionTitle>Take to DPS for the permit</SectionTitle>
          <CheckList items={young ? ADULT_PERMIT_DOCS : ADULT_PERMIT_DOCS.slice(1)} />
          <a href="https://public.txdpsscheduler.com/" target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold text-[#111111] underline underline-offset-4">
            Book a DPS appointment
          </a>
        </section>

        {hourOptions.length > 0 && (
          <section aria-label="Driving lessons" className="flex flex-col gap-3">
            <SectionTitle>Build your lesson package</SectionTitle>
            <div className="flex flex-col gap-3 rounded-[14px] border border-[#E2E1DA] bg-white px-4 py-4">
              <span className="text-[15px] font-bold text-[#111111]">Hours with an instructor</span>
              <Segmented<number>
                label="Driving hours"
                value={hours}
                onChange={setHours}
                options={hourOptions.map((h) => ({ value: h, label: `${h} h` }))}
                testIdPrefix="hours"
              />
              <span className="text-[13px] text-[#55554F]">10 hours suits a first-time driver. 2 to 4 hours is a refresher.</span>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-[#EEEDE6] pt-3">
                <input
                  type="checkbox"
                  checked={includesTest}
                  disabled={testLocked || noTestLocked}
                  onChange={(e) => setWithTest(e.target.checked)}
                  className="h-[22px] w-[22px] accent-[#111111]"
                  data-testid="checkbox-road-test"
                />
                <span className="flex flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-bold text-[#111111]">Include the road test</span>
                  <span className="text-[13px] text-[#55554F]">
                    {testLocked ? `The ${hours}-hour package always comes with the road test.` : noTestLocked ? `The ${hours}-hour package doesn't include the road test.` : "Take the DPS road test at our school."}
                  </span>
                </span>
              </label>
            </div>
          </section>
        )}

        <section aria-label="What lessons cover" className="flex flex-col gap-2.5">
          <SectionTitle>What lessons cover</SectionTitle>
          <p className="text-sm leading-relaxed text-[#3D3D39]">One-on-one with a state-certified instructor, in an insured dual-control car. We set the plan from your skill level.</p>
          <TagCloud items={ADULT_LESSON_TOPICS} />
        </section>

        {singles.length > 0 && (
          <section aria-label="Single lessons" className="flex flex-col gap-2.5">
            <SectionTitle>Just need one lesson?</SectionTitle>
            {singles.map(({ pkg, note }) => <BookRow key={pkg.id} pkg={pkg} note={note} href={enrollHref("adult", pkg, location)} />)}
            <p className="text-[13px] text-[#55554F]">Pick-up and drop-off are available for an extra fee. Call the office.</p>
          </section>
        )}

        <section aria-label="Top questions">
          <SectionTitle>Adults ask us</SectionTitle>
          <FaqList faqs={ADULT_FAQS} />
          <div className="mt-4 flex flex-col items-start gap-3">
            <PoliciesLink />
            <Link href="/account/sign-in" className="inline-block text-[15px] font-semibold text-[#111111] underline underline-offset-4">
              Already enrolled? See where you are
            </Link>
          </div>
        </section>
      </div>

      <EnrollBar
        href={enrollHref("adult", lessonPkg, location)}
        disabled={!lessonPkg}
        summary={lessonPkg && location ? (
          <>
            <span>{hours} h lessons{includesTest ? " + road test" : ""}</span>
            <span>{locationLabel(location)}</span>
          </>
        ) : undefined}
        label={lessonPkg ? `Enroll in lessons · ${dollars(lessonPkg)}` : "Loading prices…"}
      />
    </div>
  );
}
