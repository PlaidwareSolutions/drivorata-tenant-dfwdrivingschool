import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { useSchool } from "@/hooks/use-school";
import { useAnnouncement } from "@/hooks/use-announcement";
import type { AnnouncementData } from "@shared/schema";
import { CallLocationsButton, telHref } from "@/components/location-phones";
import { locationLabel } from "@/components/journey";
import { LOCATION_EXTRAS } from "@/content/journeys";
import { Menu, X, Phone, ChevronRight, UserRound } from "lucide-react";
import { useAccountStatus } from "@/hooks/use-account";
import { cn } from "@/lib/utils";

// Journey-first navigation (approved design, 2026-11-30): the three paths,
// support, and the family account. Everything else lives in the footer.
const NAV_LINKS = [
  { href: "/teen", label: "Teen" },
  { href: "/adult", label: "Adult" },
  { href: "/road-test", label: "Road test" },
  { href: "/contact", label: "Support" },
];

const FOOTER_LINKS = [
  { href: "/schedule", label: "Class schedule" },
  { href: "/packages", label: "All prices" },
  { href: "/policies", label: "Fees and policies" },
  { href: "/online-courses", label: "Online courses" },
  { href: "/locations", label: "Locations" },
  { href: "/resources", label: "Resources" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
];

const LS_KEY = "drv-dismissed-announcement";

function AnnouncementBar({ announcement, onDismiss }: { announcement: AnnouncementData; onDismiss: () => void }) {
  return (
    <div
      className="text-sm py-2 px-4 relative"
      style={{ backgroundColor: announcement.bgColor, color: announcement.textColor }}
      data-testid="announcement-bar"
      role="region"
      aria-label="Site announcement"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 flex-wrap">
        <span className="font-medium" data-testid="text-announcement">
          {announcement.message}
        </span>
        {announcement.ctaHref && announcement.ctaLabel && (
          <a
            href={announcement.ctaHref}
            className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2"
            data-testid="link-announcement-cta"
            style={{ color: announcement.textColor }}
          >
            {announcement.ctaLabel} <ChevronRight className="h-3 w-3" />
          </a>
        )}
        {announcement.phone && (
          <a
            href={`tel:${announcement.phone}`}
            className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
            data-testid="link-announcement-phone"
            style={{ color: announcement.textColor }}
          >
            <Phone className="h-3 w-3" />
            {announcement.phone}
          </a>
        )}
      </div>
      {announcement.dismissable && (
        <button
          onClick={onDismiss}
          className="absolute right-3 top-1/2 -translate-y-1/2 opacity-80 hover:opacity-100 transition-opacity"
          aria-label="Dismiss announcement"
          data-testid="button-dismiss-announcement"
          style={{ color: announcement.textColor }}
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function SchoolMark({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 min-w-0 min-h-11" data-testid="link-home-logo">
      {logoUrl ? (
        <img src={logoUrl} alt={name} className="h-10 w-auto" data-testid="img-logo" />
      ) : (
        <>
          <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFCC00] font-heading text-[13px] font-black text-[#111111]">DFW</span>
          <span className="font-heading text-base md:text-lg font-bold text-white truncate" data-testid="text-school-name">{name}</span>
        </>
      )}
    </Link>
  );
}

function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [location] = useLocation();
  const signedIn = !!useAccountStatus().data?.signedIn;
  const { data: school } = useSchool();
  const schoolName = school?.tenant?.name || "DFW Driving School";
  const accountHref = signedIn ? "/account" : "/account/sign-in";

  useEffect(() => setMobileOpen(false), [location]);

  const isActive = (href: string) => location === href || location.startsWith(href + "/");

  return (
    <header className="sticky top-0 z-50 bg-[#111111] border-b border-[#2A2A27]" data-testid="header">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 md:h-[72px] flex items-center gap-3">
        <SchoolMark name={schoolName} logoUrl={school?.tenant?.logoUrl} />
        <span className="flex-1" />
        <nav className="hidden md:flex items-center gap-1" data-testid="nav-desktop">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn("px-3 py-3 text-[15px] font-semibold text-white hover:text-[#FFCC00]", isActive(l.href) && "text-[#FFCC00]")}
              data-testid={`link-nav-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {l.label}
            </Link>
          ))}
          <Link href={accountHref} className="ml-2 inline-flex items-center gap-1.5 rounded-[10px] bg-[#FFCC00] px-4 py-2.5 text-[15px] font-bold text-[#111111] hover:bg-[#F5C400]" data-testid="link-account-header">
            <UserRound className="h-4 w-4" aria-hidden="true" />{signedIn ? "My account" : "Sign in"}
          </Link>
        </nav>
        <div className="flex items-center gap-1 md:hidden">
          <CallLocationsButton variant="ghost" className="text-white hover:bg-white/10 hover:text-white" />
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-md text-white hover:bg-white/10"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            data-testid="button-mobile-menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav className="md:hidden border-t border-[#2A2A27] px-4 py-2" data-testid="nav-mobile">
          {[{ href: "/", label: "Who is driving?" }, ...NAV_LINKS].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn("block rounded-md px-3 py-3 text-base font-semibold text-white", location === l.href && "text-[#FFCC00]")}
              data-testid={`link-mobile-${l.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
            >
              {l.label}
            </Link>
          ))}
          <Link href={accountHref} className="mt-1 mb-2 flex min-h-12 items-center justify-center gap-1.5 rounded-[10px] bg-[#FFCC00] text-base font-bold text-[#111111]" data-testid="link-account-mobile">
            <UserRound className="h-4 w-4" aria-hidden="true" />{signedIn ? "My account" : "Student and parent sign in"}
          </Link>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { data: school } = useSchool();
  const schoolName = school?.tenant?.name || "DFW Driving School";
  const email = school?.tenant?.email || "";
  const slug = school?.tenant?.slug || "";
  const domain = (school?.tenant?.customDomain ?? "").replace(/^www\./, "");
  const staffLoginUrl = domain ? `https://portal.${domain}/login?tenant=${slug}` : `https://drivorata.com/login?tenant=${slug}`;
  const locations = school?.locations ?? [];

  return (
    <footer className="bg-[#111111] text-[#CFCFC8]" data-testid="footer">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid gap-8 md:grid-cols-[2fr_1fr]">
        <div className="grid gap-6 sm:grid-cols-2">
          {locations.map((l) => (
            <div key={l.id} className="flex flex-col gap-1 text-sm">
              <span className="font-heading text-base font-bold text-white">{locationLabel(l)}</span>
              <span>{[l.address, LOCATION_EXTRAS[l.id]?.suite].filter(Boolean).join(", ")}</span>
              <span>{[l.city, l.state, l.zip].filter(Boolean).join(" ")}</span>
              {LOCATION_EXTRAS[l.id]?.hours && <span>{LOCATION_EXTRAS[l.id]?.hours}</span>}
              {l.phone && (
                <a href={telHref(l.phone)} className="mt-1 inline-flex items-center gap-1.5 font-semibold text-[#FFCC00] hover:underline" data-testid={`link-footer-phone-${l.id}`}>
                  <Phone className="h-4 w-4" aria-hidden="true" />{l.phone}
                </a>
              )}
            </div>
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm content-start">
          {FOOTER_LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="hover:text-white" data-testid={`link-footer-${l.label.toLowerCase().replace(/\s+/g, "-")}`}>{l.label}</Link>
            </li>
          ))}
          <li><a href={staffLoginUrl} className="hover:text-white" data-testid="link-staff-login">Staff login</a></li>
        </ul>
      </div>
      <div className="border-t border-[#2A2A27]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row gap-2 justify-between text-xs">
          <span data-testid="text-copyright">&copy; {new Date().getFullYear()} {schoolName}{email && <> · <a href={`mailto:${email}`} className="hover:text-white" data-testid="link-footer-email">{email}</a></>}</span>
          <a href="https://drivorata.com" target="_blank" rel="noopener noreferrer" className="hover:text-white" data-testid="link-powered-by">Powered by Drivorata</a>
        </div>
      </div>
    </footer>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { data: announcementRes } = useAnnouncement();
  // The announcement's phone is shown exactly as the admin entered it — never
  // swapped for the school-wide number (that one is Sugar Land's line).
  const resolvedAnnouncement = announcementRes?.announcement ?? null;

  const [dismissedId, setDismissedId] = useState<string | null>(() => {
    try { return localStorage.getItem(LS_KEY); } catch { return null; }
  });

  const isDismissed = resolvedAnnouncement ? dismissedId === String(resolvedAnnouncement.id) : true;
  const showAnnouncement = !!(resolvedAnnouncement && !isDismissed);

  function handleDismiss() {
    if (!resolvedAnnouncement) return;
    try { localStorage.setItem(LS_KEY, String(resolvedAnnouncement.id)); } catch { /* ignore */ }
    setDismissedId(String(resolvedAnnouncement.id));
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {showAnnouncement && resolvedAnnouncement && (
        <div>
          <AnnouncementBar announcement={resolvedAnnouncement} onDismiss={handleDismiss} />
        </div>
      )}
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
