// Road test path: 4 steps on test day, an optional warm-up lesson, and what to
// bring for a teen or an adult, priced at the chosen location.
import { useState } from "react";
import { Link } from "wouter";
import {
  PathHero, LocationSwitch, SectionTitle, JourneyRoad, Segmented, CheckList, EnrollBar,
  useChosenLocation, usePackagesAt, dollars, enrollHref, locationLabel,
} from "@/components/journey";
import type { Package } from "@shared/schema";
import { ROAD_TEST_STEPS, ROAD_TEST_BRING, ROAD_TEST_PACKAGES } from "@/content/journeys";

type Driver = "teen" | "adult";

export default function RoadTestPage() {
  const { locations, location, choose } = useChosenLocation();
  const { byId } = usePackagesAt(location?.id);
  const [driver, setDriver] = useState<Driver>("teen");

  const test = byId.get(ROAD_TEST_PACKAGES.test);
  const retake = byId.get(ROAD_TEST_PACKAGES.retake);
  const warmUps = ROAD_TEST_PACKAGES.warmUps.map((id) => byId.get(id)).filter((p): p is Package => !!p);

  return (
    <div className="bg-[#F6F5F0] pb-8" data-testid="page-road-test">
      <PathHero kicker="ROAD TEST ONLY" title="Ready? Take the DPS road test with us">
        <LocationSwitch locations={locations} value={location?.id ?? null} onChange={choose} />
      </PathHero>

      <div className="max-w-3xl mx-auto px-4 flex flex-col gap-8 pt-6">
        <section aria-label="Your steps">
          <SectionTitle>Test day in 4 steps</SectionTitle>
          <JourneyRoad steps={ROAD_TEST_STEPS} />
        </section>

        {warmUps.length > 0 && (
          <section aria-label="Warm-up" className="flex flex-col gap-2.5">
            <SectionTitle>Warm up first?</SectionTitle>
            {warmUps.map((p) => (
              <div key={p.id} className="flex min-h-14 items-center gap-3 rounded-[14px] border border-[#E2E1DA] bg-white px-4 py-3">
                <span className="flex-1 text-[15px] font-semibold text-[#111111]">{p.name}</span>
                <span className="font-heading text-lg font-black text-[#111111]">{dollars(p)}</span>
                <Link
                  href={enrollHref("adult", p, location)}
                  className="flex min-h-11 items-center rounded-lg border-2 border-[#111111] px-3 text-sm font-bold text-[#111111] hover:bg-[#F6F5F0]"
                  data-testid={`button-warmup-${p.id}`}
                >
                  Book
                </Link>
              </div>
            ))}
            <p className="text-[13px] text-[#55554F]">Book the warm-up for the same day as your test.</p>
          </section>
        )}

        <section aria-label="What to bring" className="flex flex-col gap-2.5">
          <SectionTitle>Bring on test day</SectionTitle>
          <Segmented<Driver>
            label="Driver"
            value={driver}
            onChange={setDriver}
            options={[{ value: "teen", label: "Teen (16 to 17)" }, { value: "adult", label: "Adult (18+)" }]}
            testIdPrefix="driver"
          />
          <CheckList items={ROAD_TEST_BRING[driver]} />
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
