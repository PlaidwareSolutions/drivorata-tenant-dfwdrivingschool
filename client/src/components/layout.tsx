import { Link, useLocation } from "wouter";
import { useState, useEffect, useRef } from "react";
import { useSchool } from "@/hooks/use-school";
import { useAnnouncement } from "@/hooks/use-announcement";
import { useActiveLocationId, withLocation } from "@/hooks/use-location-preference";
import type { AnnouncementData } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { LocationPhoneLinks, CallLocationsButton } from "@/components/location-phones";
import { Menu, X, Phone, Mail, MapPin, Clock, ChevronRight, UserRound } from "lucide-react";
import { useAccountStatus } from "@/hooks/use-account";
import { SiFacebook, SiInstagram, SiGoogle } from "react-icons/si";

const LOCATION_AWARE_PATHS = new Set(["/packages", "/online-courses", "/schedule"]);

const NAV_LINKS = [
  { href: "/schedule", label: "Schedule" },
  { href: "/teen", label: "Teen", matchPrefix: true },
  { href: "/adult", label: "Adult", matchPrefix: true },
  { href: "/online-courses", label: "Online Courses", matchPrefix: true },
  { href: "/locations", label: "Locations", matchPrefix: true },
  { href: "/packages", label: "Packages" },
  { href: "/road-test", label: "Road Test", matchPrefix: true },
  { href: "/resources", label: "Resources", matchPrefix: true },
];

const MORE_LINKS = [
  { href: "/testimonials", label: "Testimonials" },
  { href: "/contact", label: "Contact" },
];

const FOOTER_NAV_LINKS = [
  { href: "/", label: "Home" },
  ...NAV_LINKS,
  ...MORE_LINKS,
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

function Header({ showAnnouncement }: { showAnnouncement: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [location] = useLocation();
  const signedIn = !!useAccountStatus().data?.signedIn;
  const { data: school } = useSchool();
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const activeLocationId = useActiveLocationId();

  const schoolName = school?.tenant?.name || "";
  const logoUrl = school?.tenant?.logoUrl;
  const isHomePage = location === "/";

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isHeroMode = isHomePage && !scrolled;

  const headerClasses = isHeroMode
    ? "fixed top-0 left-0 right-0 z-50 bg-black/65 backdrop-blur-sm border-b border-white/10 transition-all duration-300"
    : "fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border shadow-md transition-all duration-300";

  const textClass = isHeroMode ? "text-white" : "text-foreground";

  const isLinkActive = (link: { href: string; matchPrefix?: boolean }) => {
    if (link.matchPrefix) {
      return location === link.href || location.startsWith(link.href + "/");
    }
    return location === link.href;
  };

  const navLinkClass = (isActive: boolean) => {
    const base = "px-3 py-2 rounded-md text-base font-semibold transition-colors whitespace-nowrap";
    if (isHeroMode) {
      return isActive
        ? `${base} text-white font-semibold border-b-2 border-white/80 rounded-none pb-[6px]`
        : `${base} text-white hover:bg-white/15`;
    }
    return isActive
      ? `${base} text-primary font-semibold bg-accent`
      : `${base} text-foreground hover:bg-accent`;
  };

  const topOffset = showAnnouncement ? "top-[36px]" : "top-0";

  return (
    <>
      <div className={showAnnouncement ? "h-[116px] md:h-[148px]" : "h-20 md:h-28"} />

      <header
        className={`${headerClasses} ${topOffset}`}
        data-testid="header"
        style={{ willChange: "background-color, box-shadow" }}
      >
        <div
          className={`hidden md:block border-b text-xs ${
            isHeroMode ? "border-white/10 text-white/85" : "border-border text-muted-foreground"
          }`}
          data-testid="header-phones"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-end gap-4">
            <span className="whitespace-nowrap">Call your location:</span>
            <LocationPhoneLinks
              className="flex items-center gap-4"
              itemClassName={`whitespace-nowrap transition-colors ${isHeroMode ? "hover:text-white" : "hover:text-foreground"}`}
              testIdPrefix="link-header-phone"
            />
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 h-20">
            <Link href="/" className="flex items-center gap-2 shrink-0" data-testid="link-home-logo">
              {logoUrl ? (
                <img src={logoUrl} alt={schoolName} className="h-9 w-auto" data-testid="img-logo" />
              ) : (
                <span className={`text-xl font-bold tracking-tight ${textClass}`} data-testid="text-school-name">{schoolName}</span>
              )}
            </Link>

            <nav className="hidden md:flex items-center gap-1" data-testid="nav-desktop">
              {NAV_LINKS.map((link) => {
                const href = LOCATION_AWARE_PATHS.has(link.href)
                  ? withLocation(link.href, activeLocationId)
                  : link.href;
                return (
                  <Link key={link.href} href={href} data-testid={`link-nav-${link.label.toLowerCase().replace(/\s+/g, "-")}`}>
                    <span className={navLinkClass(isLinkActive(link))}>
                      {link.label}
                    </span>
                  </Link>
                );
              })}
            </nav>

            <div className="hidden md:flex items-center gap-3">
              <Link href={signedIn ? "/account" : "/account/sign-in"} data-testid="link-account-header">
                <span className={navLinkClass(location.startsWith("/account"))}>
                  <UserRound className="h-4 w-4 inline mr-1 -mt-0.5" />{signedIn ? "My account" : "Sign in"}
                </span>
              </Link>
              <Link href="/schedule">
                {isHeroMode ? (
                  <Button
                    className="bg-white text-gray-900 hover:bg-white/90 font-semibold shadow-md"
                    data-testid="button-enroll-header"
                  >
                    Enroll Now
                  </Button>
                ) : (
                  <Button data-testid="button-enroll-header">Enroll Now</Button>
                )}
              </Link>

            </div>

            <div className="flex items-center gap-1 md:hidden">
              <CallLocationsButton
                variant="ghost"
                className={isHeroMode ? "text-white hover:bg-white/15 hover:text-white" : ""}
              />
              <Button
                size="icon"
                variant="ghost"
                className={isHeroMode ? "text-white hover:bg-white/15" : ""}
                onClick={() => setMobileOpen(!mobileOpen)}
                data-testid="button-mobile-menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </div>

        <div
          ref={mobileMenuRef}
          className={`md:hidden border-t border-border bg-background overflow-hidden transition-all duration-300 ease-in-out ${
            mobileOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0 border-t-transparent"
          }`}
          data-testid="nav-mobile"
        >
          <div className="px-4 py-3 space-y-1">
            {NAV_LINKS.map((link) => {
              const href = LOCATION_AWARE_PATHS.has(link.href)
                ? withLocation(link.href, activeLocationId)
                : link.href;
              return (
                <Link key={link.href} href={href} data-testid={`link-mobile-${link.label.toLowerCase().replace(/\s+/g, "-")}`}>
                  <span
                    className={`block px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                      isLinkActive(link)
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-foreground hover:bg-accent"
                    }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {link.label}
                  </span>
                </Link>
              );
            })}
            <div className="pt-2 space-y-2">
              <Link href={signedIn ? "/account" : "/account/sign-in"}>
                <Button variant="outline" className="w-full" onClick={() => setMobileOpen(false)} data-testid="button-account-mobile">
                  <UserRound className="h-4 w-4 mr-2" />{signedIn ? "My account" : "Student and parent sign in"}
                </Button>
              </Link>
              <Link href="/schedule">
                <Button className="w-full" onClick={() => setMobileOpen(false)} data-testid="button-enroll-mobile">
                  Enroll Now
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

function Footer() {
  const { data: school } = useSchool();
  const activeLocationId = useActiveLocationId();
  const schoolName = school?.tenant?.name || "";
  const email = school?.tenant?.email || "";
  const slug = school?.tenant?.slug || "";
  const rawDomain = school?.tenant?.customDomain ?? "";
  const domain = rawDomain.replace(/^www\./, "");
  const staffLoginUrl = domain
    ? `https://portal.${domain}/login?tenant=${slug}`
    : `https://drivorata.com/login?tenant=${slug}`;
  const year = new Date().getFullYear();
  const locations = school?.locations || [];
  const locationCities = locations.map((l) => l.city).filter(Boolean);
  const servingText = locationCities.length > 0
    ? "Serving " + (locationCities.length === 1
        ? locationCities[0]
        : locationCities.slice(0, -1).join(", ") + " & " + locationCities[locationCities.length - 1])
    : "Serving Texas Communities";

  return (
    <footer className="relative bg-card border-t-0" data-testid="footer">
      <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <h3 className="font-heading font-bold text-foreground text-lg mb-3" data-testid="text-footer-school">{schoolName}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Your road to confidence starts here. TDLR-certified driver education serving Texas communities.
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <Phone className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <LocationPhoneLinks className="space-y-1" itemClassName="gap-2" showIcon={false} testIdPrefix="link-footer-phone" />
              </div>
              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-2" data-testid="link-footer-email">
                  <Mail className="h-4 w-4 text-primary" /> {email}
                </a>
              )}
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <span>Mon–Fri: 2pm–7pm · Sat: 9am–2pm · Sun: Closed</span>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-4">
              <a
                href="#"
                className="flex items-center justify-center h-9 w-9 rounded-md bg-muted text-muted-foreground transition-colors"
                aria-label="Facebook"
                data-testid="link-social-facebook"
              >
                <SiFacebook className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="flex items-center justify-center h-9 w-9 rounded-md bg-muted text-muted-foreground transition-colors"
                aria-label="Instagram"
                data-testid="link-social-instagram"
              >
                <SiInstagram className="h-4 w-4" />
              </a>
              <a
                href="#"
                className="flex items-center justify-center h-9 w-9 rounded-md bg-muted text-muted-foreground transition-colors"
                aria-label="Google"
                data-testid="link-social-google"
              >
                <SiGoogle className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-heading font-semibold text-foreground mb-3 text-sm">Navigation</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {FOOTER_NAV_LINKS.map((link) => {
                const href = LOCATION_AWARE_PATHS.has(link.href)
                  ? withLocation(link.href, activeLocationId)
                  : link.href;
                return (
                  <li key={link.href}>
                    <Link href={href} data-testid={`link-footer-${link.label.toLowerCase().replace(/\s+/g, "-")}`}>
                      <span className="transition-colors">{link.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-semibold text-foreground mb-3 text-sm">Get Started</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/teen" data-testid="link-footer-teen">
                  <span>Teen Program</span>
                </Link>
              </li>
              <li>
                <Link href="/adult" data-testid="link-footer-adult">
                  <span>Adult Program</span>
                </Link>
              </li>
              <li>
                <Link href={withLocation("/online-courses", activeLocationId)} data-testid="link-footer-online-courses">
                  <span>Online Courses</span>
                </Link>
              </li>
              <li>
                <Link href="/resources" data-testid="link-footer-resources">
                  <span>Resources</span>
                </Link>
              </li>
              <li>
                <Link href="/locations" data-testid="link-footer-locations">
                  <span>Locations</span>
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-semibold text-foreground mb-3 text-sm">Staff</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a
                  href={staffLoginUrl}
                  className="flex items-center gap-1"
                  data-testid="link-staff-login"
                >
                  Staff Login
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border">
          <div className="flex items-center justify-center gap-2 mb-4 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 text-accent" />
            <span className="font-medium" data-testid="text-serving-tagline">{servingText}</span>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <span data-testid="text-copyright">&copy; {year} {schoolName}. All rights reserved.</span>
            <a
              href="https://drivorata.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1"
              data-testid="link-powered-by"
            >
              Powered by Drivorata
            </a>
          </div>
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
        <div className="fixed top-0 left-0 right-0 z-[60]">
          <AnnouncementBar announcement={resolvedAnnouncement} onDismiss={handleDismiss} />
        </div>
      )}
      <Header showAnnouncement={showAnnouncement} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
