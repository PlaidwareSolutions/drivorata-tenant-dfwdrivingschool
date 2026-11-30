// Policies: cancellations, refunds, the teen 180-day contract, missed classes,
// payments and the office's other fees, in one place every price links to.
import { useEffect } from "react";
import { PathHero, SectionTitle, InfoRows } from "@/components/journey";
import { POLICY_SECTIONS, OTHER_FEES } from "@/content/policies";

export default function PoliciesPage() {
  // Land on the section a link pointed at (wouter doesn't scroll to hashes).
  useEffect(() => {
    // Runs after the app's scroll-to-top on navigation.
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 50);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="bg-[#F6F5F0] pb-12" data-testid="page-policies">
      <PathHero kicker="POLICIES" title="Fees, cancellations and refunds">
        <p className="text-base leading-relaxed text-[#CFCFC8] max-w-xl">
          The rules for every program at both locations. Questions? Call your location.
        </p>
        <nav aria-label="On this page" className="mt-2 flex flex-wrap gap-2">
          {POLICY_SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="rounded-full border border-[#3D3D39] px-3 py-1.5 text-[13px] font-semibold text-white hover:border-[#FFCC00]">
              {s.title}
            </a>
          ))}
          <a href="#fees" className="rounded-full border border-[#3D3D39] px-3 py-1.5 text-[13px] font-semibold text-white hover:border-[#FFCC00]">Other fees</a>
        </nav>
      </PathHero>

      <div className="max-w-3xl mx-auto px-4 flex flex-col gap-8 pt-6">
        {POLICY_SECTIONS.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-24" data-testid={`policy-${s.id}`}>
            <h2 id={`${s.id}-title`} className="font-heading font-extrabold text-xl md:text-2xl text-[#111111] mb-3">{s.title}</h2>
            <div className="flex flex-col gap-2.5 rounded-[14px] border border-[#E2E1DA] bg-white px-4 py-4">
              {s.intro && <p className="text-[15px] leading-relaxed text-[#111111]">{s.intro}</p>}
              <ul className="flex flex-col gap-2 pl-5 list-disc marker:text-[#FFCC00]">
                {s.points.map((p) => <li key={p} className="text-sm leading-relaxed text-[#3D3D39]">{p}</li>)}
              </ul>
            </div>
          </section>
        ))}

        <section id="fees" aria-label="Other fees" className="scroll-mt-24" data-testid="policy-fees">
          <SectionTitle>Other fees</SectionTitle>
          <InfoRows
            head={["Fee", "Plano", "Frisco East"]}
            rows={OTHER_FEES.map((f) => ({ label: f.name, values: [f.plano, f.frisco ?? f.plano] }))}
          />
          <p className="mt-2 text-[13px] text-[#55554F]">Course, lesson and road test prices are on each program page, priced for your location.</p>
        </section>
      </div>
    </div>
  );
}
