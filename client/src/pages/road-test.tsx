// Road test path: 4 steps on test day, who can test and what to bring (teen or
// adult), the car check, an optional warm-up lesson, fees, and what happens
// after a pass, priced at the chosen location.
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  PathHero, LocationSwitch, SectionTitle, JourneyRoad, Segmented, CheckList, EnrollBar, BookRow, InfoRows, InfoCard, FaqList, PoliciesLink,
  useChosenLocation, usePackagesAt, dollars, enrollHref, locationLabel,
} from "@/components/journey";
import type { Package } from "@shared/schema";
import {
  ROAD_TEST_STEPS, ROAD_TEST_BRING, ROAD_TEST_PACKAGES, ROAD_TEST_VEHICLE, ROAD_TEST_CAR_RENTAL, ROAD_TEST_ADMIN_FEE,
  ROAD_TEST_AFTER, ROAD_TEST_FAQS,
} from "@/content/journeys";

type Driver = "teen" | "adult";

export default function RoadTestPage() {
  const { locations, location, choose } = useChosenLocation();
  const { byId } = usePackagesAt(location?.id);
  const [driver, setDriver] = useState<Driver>("teen");

  const test = byId.get(ROAD_TEST_PACKAGES.test);
  const retake = byId.get(ROAD_TEST_PACKAGES.retake);
  const warmUps = ROAD_TEST_PACKAGES.warmUps.map((id) => byId.get(id)).filter((p): p is Package => !!p);

  const feeRows = [
    ...(test ? [{ label: "Road test, 1 attempt", values: [dollars(test)] }] : []),
    ...(retake ? [{ label: "Each extra attempt", values: [dollars(retake)] }] : []),
    { label: "Use our car for the test", values: [ROAD_TEST_CAR_RENTAL] },
    { label: "Admin fee to cancel or reschedule", values: [ROAD_TEST_ADMIN_FEE] },
  ];

  return (
    <div className="bg-[#F6F5F0] pb-8" data-testid="page-road-test">
      <PathHero kicker="ROAD TEST ONLY" title="Ready? Take the DPS road test with us">
        <p className="text-base leading-relaxed text-[#CFCFC8] max-w-xl">
          We are a DPS-authorized test site for teens and adults. Learned online, with a parent or at another school? You can still test here.
        </p>
        <LocationSwitch locations={locations} value={location?.id ?? null} onChange={choose} />
      </PathHero>

      <div className="max-w-3xl mx-auto px-4 flex flex-col gap-8 pt-6">
        <section aria-label="Your steps">
          <SectionTitle>Test day in 4 steps</SectionTitle>
          <JourneyRoad steps={ROAD_TEST_STEPS} />
        </section>

        <section aria-label="Who can test" className="flex flex-col gap-2.5">
          <SectionTitle>Who can test, and what to bring</SectionTitle>
          <Segmented<Driver>
            label="How you got your permit"
            value={driver}
            onChange={setDriver}
            options={[{ value: "teen", label: "Teen driver's ed" }, { value: "adult", label: "Adult (18+)" }]}
            testIdPrefix="driver"
          />
          <CheckList items={ROAD_TEST_BRING[driver]} />
          <p className="text-[13px] text-[#55554F]">Missing something on test day means a reschedule and the {ROAD_TEST_ADMIN_FEE} admin fee.</p>
        </section>

        <section aria-label="Car check" className="flex flex-col gap-2.5">
          <SectionTitle>The car must have</SectionTitle>
          <CheckList items={ROAD_TEST_VEHICLE} />
          <p className="text-[13px] text-[#55554F]">No car that passes? Use ours for {ROAD_TEST_CAR_RENTAL}. Adult lesson packages with the road test include the car.</p>
        </section>

        {warmUps.length > 0 && (
          <section aria-label="Warm-up" className="flex flex-col gap-2.5">
            <SectionTitle>Warm up first?</SectionTitle>
            {warmUps.map((p) => <BookRow key={p.id} pkg={p} href={enrollHref("adult", p, location)} />)}
            <p className="text-[13px] text-[#55554F]">Book the warm-up for the same day as your test.</p>
          </section>
        )}

        <section aria-label="Fees" className="flex flex-col gap-2.5">
          <SectionTitle>Fees{location ? ` at ${locationLabel(location)}` : ""}</SectionTitle>
          <InfoRows rows={feeRows} />
          <p className="text-[13px] text-[#55554F]">
            Cancel at least 48 hours ahead. If you cancel, we refund everything except the admin fee and the car rental.
          </p>
        </section>

        <section aria-label="After you pass" className="flex flex-col gap-2.5">
          <SectionTitle>After you pass</SectionTitle>
          {ROAD_TEST_AFTER.map((a) => (
            <InfoCard key={a.title} title={a.title}>
              {a.detail}
              {a.href && (
                <a href={a.href} target="_blank" rel="noopener noreferrer" className="mt-1.5 flex items-center gap-1 font-semibold text-[#111111] underline underline-offset-4">
                  {a.linkText} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </InfoCard>
          ))}
        </section>

        <section aria-label="Top questions">
          <SectionTitle>Drivers ask us</SectionTitle>
          <FaqList faqs={ROAD_TEST_FAQS} />
          <div className="mt-4"><PoliciesLink section="road-test" /></div>
        </section>
      </div>

      <EnrollBar
        href={enrollHref("adult", test, location)}
        disabled={!test}
        label={test && location ? `Book road test · ${dollars(test)} at ${locationLabel(location)}` : "Loading prices…"}
        note={retake ? `Didn't pass? A retake is ${dollars(retake)}, booked from your account.` : undefined}
      />
    </div>
  );
}
