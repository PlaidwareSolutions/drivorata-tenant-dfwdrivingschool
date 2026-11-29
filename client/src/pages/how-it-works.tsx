import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSchool } from "@/hooks/use-school";
import { FALLBACK_SCHOOL_NAME } from "@/lib/constants";
import { useActiveLocationId, withLocation } from "@/hooks/use-location-preference";
import {
  Shield,
  ArrowRight,
  Server,
  Globe,
  Lock,
  Layers,
  Cpu,
  RefreshCw,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Context Diagram
// ---------------------------------------------------------------------------

type DiagramNode = {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
  textColor: string;
  icon: string;
};

type DiagramEdge = {
  from: string;
  to: string;
  label: string;
  fromSide: "top" | "bottom" | "left" | "right";
  toSide: "top" | "bottom" | "left" | "right";
};

const CTX_W = 1060;
const CTX_H = 790;

const CTX_NODES: DiagramNode[] = [
  {
    id: "students",
    label: "Students / Prospects",
    sublabel: "Browse packages · View schedule · Enroll online",
    x: 390, y: 30, w: 280, h: 72,
    fill: "#f8fafc", stroke: "#94a3b8", textColor: "#1e293b", icon: "👤",
  },
  {
    id: "staff",
    label: "Staff / Admins",
    sublabel: "Manage school data · View enrollments",
    x: 390, y: 688, w: 280, h: 72,
    fill: "#f8fafc", stroke: "#94a3b8", textColor: "#1e293b", icon: "🔐",
  },
  {
    id: "system",
    label: "All Ages Driving School Website",
    sublabel:
      "React SPA  +  Express.js Proxy Server\nVite · TypeScript · TanStack Query · Tailwind\n8 customer-facing pages\nAll data sourced from Drivorata API",
    x: 290, y: 280, w: 480, h: 230,
    fill: "#1e3a5f", stroke: "#1e40af", textColor: "#ffffff", icon: "🌐",
  },
  {
    id: "drivorata",
    label: "Drivorata SaaS",
    sublabel: "Core API backend\nSchool data · Sessions · Packages\nEnrollments · Payments · Instructors",
    x: 820, y: 270, w: 220, h: 120,
    fill: "#f5f3ff", stroke: "#7c3aed", textColor: "#1e293b", icon: "⚙️",
  },
  {
    id: "stripe",
    label: "Stripe / PayPal",
    sublabel: "Payment processing\nvia Drivorata redirect",
    x: 830, y: 450, w: 200, h: 85,
    fill: "#f0fdf4", stroke: "#16a34a", textColor: "#1e293b", icon: "💳",
  },
  {
    id: "maps",
    label: "Google Maps Embed",
    sublabel: "Location page iframes\n/locations page only",
    x: 830, y: 120, w: 200, h: 85,
    fill: "#fefce8", stroke: "#ca8a04", textColor: "#1e293b", icon: "📍",
  },
  {
    id: "tdlr",
    label: "Texas TDLR",
    sublabel: "Driver Ed Licensing\n& Compliance context",
    x: 20, y: 330, w: 190, h: 85,
    fill: "#fff7ed", stroke: "#ea580c", textColor: "#1e293b", icon: "📋",
  },
];

const CTX_EDGES: DiagramEdge[] = [
  { from: "students", to: "system", label: "browses & enrolls", fromSide: "bottom", toSide: "top" },
  { from: "system", to: "staff", label: "footer link → Drivorata portal", fromSide: "bottom", toSide: "top" },
  { from: "system", to: "drivorata", label: "REST API calls\n(server-side + API key)", fromSide: "right", toSide: "left" },
  { from: "drivorata", to: "stripe", label: "payment redirect", fromSide: "bottom", toSide: "top" },
  { from: "system", to: "maps", label: "map iframe embed", fromSide: "right", toSide: "left" },
  { from: "tdlr", to: "system", label: "compliance context", fromSide: "right", toSide: "left" },
];

function getPort(node: DiagramNode, side: string): [number, number] {
  const cx = node.x + node.w / 2;
  const cy = node.y + node.h / 2;
  if (side === "top") return [cx, node.y];
  if (side === "bottom") return [cx, node.y + node.h];
  if (side === "left") return [node.x, cy];
  if (side === "right") return [node.x + node.w, cy];
  return [cx, cy];
}

function CtxArrow({ edge, nodes }: { edge: DiagramEdge; nodes: DiagramNode[] }) {
  const fromNode = nodes.find((n) => n.id === edge.from)!;
  const toNode = nodes.find((n) => n.id === edge.to)!;
  const [x1, y1] = getPort(fromNode, edge.fromSide);
  const [x2, y2] = getPort(toNode, edge.toSide);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  let path = "";
  if (edge.fromSide === "bottom" && edge.toSide === "top") {
    path = `M ${x1} ${y1} C ${x1} ${y1 + 40}, ${x2} ${y2 - 40}, ${x2} ${y2}`;
  } else if (edge.fromSide === "right" && edge.toSide === "left") {
    path = `M ${x1} ${y1} C ${x1 + 40} ${y1}, ${x2 - 40} ${y2}, ${x2} ${y2}`;
  } else {
    path = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
  }

  const labelLines = edge.label.split("\n");
  const lx = mx;
  const ly = edge.fromSide === "bottom" || edge.fromSide === "top" ? my : my - 20;

  return (
    <g>
      <defs>
        <marker
          id={`arrow-${edge.from}-${edge.to}`}
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="3"
          orient="auto"
        >
          <path d="M0,0 L0,6 L8,3 z" fill="#64748b" />
        </marker>
      </defs>
      <path
        d={path}
        fill="none"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeDasharray="5,3"
        markerEnd={`url(#arrow-${edge.from}-${edge.to})`}
      />
      <rect
        x={lx - 70}
        y={ly - labelLines.length * 8}
        width={140}
        height={labelLines.length * 16 + 4}
        rx={4}
        fill="white"
        opacity={0.9}
      />
      {labelLines.map((line, i) => (
        <text
          key={i}
          x={lx}
          y={ly - (labelLines.length - 1) * 8 + i * 16}
          textAnchor="middle"
          fontSize="10"
          fill="#475569"
          fontFamily="Inter, system-ui, sans-serif"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

function CtxNode({ node }: { node: DiagramNode }) {
  const lines = node.sublabel.split("\n");
  const isSystem = node.id === "system";
  return (
    <g>
      <rect
        x={node.x}
        y={node.y}
        width={node.w}
        height={node.h}
        rx={8}
        fill={node.fill}
        stroke={node.stroke}
        strokeWidth={isSystem ? 2.5 : 1.5}
      />
      <text
        x={node.x + node.w / 2}
        y={node.y + 22}
        textAnchor="middle"
        fontSize={isSystem ? "14" : "12"}
        fontWeight="700"
        fill={node.textColor}
        fontFamily="Inter, system-ui, sans-serif"
      >
        {node.icon} {node.label}
      </text>
      {lines.map((line, i) => (
        <text
          key={i}
          x={node.x + node.w / 2}
          y={node.y + (isSystem ? 44 : 38) + i * 18}
          textAnchor="middle"
          fontSize={isSystem ? "11" : "10"}
          fill={isSystem ? "rgba(255,255,255,0.82)" : "#64748b"}
          fontFamily="Inter, system-ui, sans-serif"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

function ContextDiagram() {
  return (
    <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
      <svg width="100%" viewBox={`0 0 ${CTX_W} ${CTX_H}`} style={{ display: "block" }}>
        <rect width={CTX_W} height={CTX_H} fill="#f8fafc" />
        <rect
          x={260} y={245} width={540} height={305} rx={12}
          fill="none" stroke="#93c5fd" strokeWidth={1.5} strokeDasharray="8,4"
        />
        <text x={270} y={265} fontSize="10" fill="#3b82f6" fontFamily="Inter, system-ui" fontStyle="italic">
          « System Boundary »
        </text>
        {CTX_EDGES.map((e) => (
          <CtxArrow key={`${e.from}-${e.to}`} edge={e} nodes={CTX_NODES} />
        ))}
        {CTX_NODES.map((n) => (
          <CtxNode key={n.id} node={n} />
        ))}
      </svg>
      <div className="px-5 py-3 border-t border-border bg-muted/30 flex gap-5 flex-wrap text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-muted border border-border inline-block" /> External Actor
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#1e3a5f] inline-block" /> This System
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#f5f3ff] border border-[#7c3aed] inline-block" /> External Service
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-8 border-t border-dashed border-muted-foreground inline-block" /> Dependency / Interaction
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Architecture Diagram
// ---------------------------------------------------------------------------

const PROXY_ROUTES = [
  { method: "GET",  path: "/api/school",          desc: "Tenant info, theme, packages, locations" },
  { method: "GET",  path: "/api/packages",         desc: "Full package catalog" },
  { method: "GET",  path: "/api/sessions",         desc: "Schedule (with type / location / date filters)" },
  { method: "GET",  path: "/api/locations",        desc: "Location details & addresses" },
  { method: "GET",  path: "/api/instructors",      desc: "Instructor profiles" },
  { method: "GET",  path: "/api/payment-methods",  desc: "Transforms Drivorata shape → {stripe, paypal, cash}" },
  { method: "POST", path: "/api/enroll",           desc: "Start checkout — returns redirect URL" },
  { method: "GET",  path: "/api/enrollment/:id",   desc: "Poll enrollment / payment status" },
  { method: "POST", path: "/api/contact",          desc: "Contact form submission" },
];

const DRIVORATA_ENDPOINTS = [
  "GET  /api/public/tenant/{slug}",
  "GET  /sessions?from=&to=&type=&locationId=",
  "GET  /packages",
  "GET  /locations",
  "GET  /instructors",
  "GET  /payment-methods",
  "POST /enrollment/checkout",
];

const DRIVORATA_OWNS = [
  "School profile & branding theme",
  "Session schedule (all classes & drives)",
  "Package catalog with pricing",
  "Student enrollment records",
  "Payment records & history",
  "Instructor profiles",
  "Custom domain configuration",
  "Staff portal access",
];

function MethodBadge({ method }: { method: string }) {
  return (
    <span
      className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded font-mono shrink-0 w-10 text-center ${
        method === "GET"
          ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
          : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
      }`}
    >
      {method}
    </span>
  );
}

function LayerDivider({ label, sublabel }: { label: string; sublabel?: string }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="flex-1 h-px bg-border" />
      <div className="text-center">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        {sublabel && <p className="text-[10px] text-muted-foreground/60">{sublabel}</p>}
        <p className="text-muted-foreground/60 text-base leading-none">⇅</p>
      </div>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

function ArchitectureDiagram() {
  return (
    <div className="space-y-3">
      {/* Browser layer */}
      <div className="rounded-xl border border-blue-200 dark:border-blue-800 overflow-hidden">
        <div className="bg-blue-50 dark:bg-blue-950/50 border-b border-blue-200 dark:border-blue-800 px-4 py-2.5 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
            1
          </span>
          <span className="font-semibold text-blue-900 dark:text-blue-200 text-sm">
            BROWSER — Client Layer
          </span>
        </div>
        <div className="p-4 grid md:grid-cols-2 gap-4">
          <div className="bg-background rounded-lg border border-blue-100 dark:border-blue-900 p-3">
            <p className="text-xs font-bold text-blue-800 dark:text-blue-300 mb-2">React SPA</p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>⚡ Vite + TypeScript build tooling</li>
              <li>🗂 TanStack Query — data fetching & caching</li>
              <li>🔀 Wouter — client-side routing</li>
              <li>🎨 Tailwind CSS + Shadcn/UI components</li>
              <li>🔍 IntersectionObserver scroll-reveal animations</li>
              <li>📄 8 pages: Home, Packages, Schedule, Locations,</li>
              <li className="pl-4">About, Enroll, Contact, Thank-you</li>
            </ul>
          </div>
          <div className="bg-background rounded-lg border border-blue-100 dark:border-blue-900 p-3">
            <p className="text-xs font-bold text-blue-800 dark:text-blue-300 mb-2">Security boundary</p>
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>🔒 No Drivorata URL in browser code</li>
              <li>🔒 No API key ever sent to the browser</li>
              <li>📡 All calls go to <code className="bg-muted px-1 rounded">/api/*</code> same-origin</li>
              <li>♻️ TanStack Query caches and revalidates responses</li>
              <li>⚡ Stale-while-revalidate for instant page navigation</li>
            </ul>
          </div>
        </div>
      </div>

      <LayerDivider label="HTTP  /api/*  requests (same origin)" sublabel="JSON responses ↑" />

      {/* Express Proxy layer */}
      <div className="rounded-xl border border-violet-200 dark:border-violet-800 overflow-hidden">
        <div className="bg-violet-50 dark:bg-violet-950/50 border-b border-violet-200 dark:border-violet-800 px-4 py-2.5 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-violet-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
            2
          </span>
          <span className="font-semibold text-violet-900 dark:text-violet-200 text-sm">
            EXPRESS.JS PROXY SERVER — Node.js (server/routes.ts)
          </span>
        </div>
        <div className="p-4 grid md:grid-cols-2 gap-4">
          <div className="bg-background rounded-lg border border-violet-100 dark:border-violet-900 p-3">
            <p className="text-xs font-bold text-violet-800 dark:text-violet-300 mb-2">API Proxy Routes</p>
            <div className="space-y-1.5">
              {PROXY_ROUTES.map((r) => (
                <div key={r.path} className="flex items-start gap-1.5 text-xs">
                  <MethodBadge method={r.method} />
                  <div>
                    <code className="text-foreground font-mono text-[10px]">{r.path}</code>
                    <span className="text-muted-foreground text-[10px] block">{r.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-background rounded-lg border border-violet-100 dark:border-violet-900 p-3">
            <p className="text-xs font-bold text-violet-800 dark:text-violet-300 mb-2">
              Security — injected on every request
            </p>
            <div className="bg-slate-900 rounded-md p-3 text-[11px] font-mono text-green-400 space-y-1 mb-3">
              <p className="text-slate-400">// Header added server-side only</p>
              <p>Authorization: Bearer</p>
              <p className="pl-4 text-yellow-300">&#123;DRIVORATA_API_KEY&#125;</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Secrets live in environment variables only. They are never transmitted to the browser under any
              circumstance.
            </p>
            <p className="text-xs text-muted-foreground/60 mt-2 italic">
              No database — contact form submissions are forwarded to Drivorata.
            </p>
          </div>
        </div>
      </div>

      <LayerDivider
        label="HTTPS  +  Authorization: Bearer {API_KEY}"
        sublabel="JSON data ↑"
      />

      {/* Drivorata layer */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="bg-muted/50 border-b border-border px-4 py-2.5 flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-slate-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
            3
          </span>
          <span className="font-semibold text-foreground text-sm">
            DRIVORATA SAAS — drivorata.com (external)
          </span>
        </div>
        <div className="p-4 grid md:grid-cols-2 gap-4">
          <div className="bg-background rounded-lg border border-border p-3">
            <p className="text-xs font-bold text-foreground mb-2">API Endpoints consumed</p>
            <div className="space-y-1">
              {DRIVORATA_ENDPOINTS.map((e) => (
                <p key={e} className="text-[11px] font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
                  {e}
                </p>
              ))}
            </div>
          </div>
          <div className="bg-background rounded-lg border border-border p-3">
            <p className="text-xs font-bold text-foreground mb-2">Drivorata owns all persistent data</p>
            <ul className="text-xs text-muted-foreground space-y-1">
              {DRIVORATA_OWNS.map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="text-muted-foreground/50 mt-0.5">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

const DESIGN_DECISIONS = [
  {
    icon: Lock,
    title: "API key never leaves the server",
    body: "The Drivorata API key and school slug are stored as environment secrets and injected by the Express proxy on every outbound request. The browser only ever talks to the same-origin /api/* routes — the Drivorata domain is never referenced in client code.",
  },
  {
    icon: Server,
    title: "Thin proxy, no database",
    body: "The Express server is purely a proxy layer. It forwards requests, injects auth headers, and lightly transforms a couple of payloads (e.g. normalising the payment-methods shape). There is no database — all persistent data is owned and stored by Drivorata.",
  },
  {
    icon: RefreshCw,
    title: "Stale-while-revalidate caching",
    body: "TanStack Query caches every API response in the browser. Navigating between pages is instant because cached data renders immediately while a background refetch validates freshness. Session and package data that changes infrequently benefits the most.",
  },
  {
    icon: Globe,
    title: "School identity from the API",
    body: "The school's name, logo, colours, contact details, and payment methods are all read from Drivorata at runtime via the /api/school endpoint. The site carries no hardcoded school data — point it at a different Drivorata tenant and it rebuilds its identity automatically.",
  },
  {
    icon: Layers,
    title: "TDLR-aware content",
    body: "Texas requires driving schools to display licence numbers, age requirements, and course hours. These are surfaced through Drivorata package metadata and rendered on the Packages page so the site stays compliant without manual content updates.",
  },
  {
    icon: Cpu,
    title: "Enrollment handed off to Drivorata",
    body: "The /enroll flow collects the student's package choice and personal details, then POSTs to /api/enroll which calls the Drivorata checkout endpoint. Drivorata returns a payment redirect URL. Payment and record-keeping are entirely Drivorata's responsibility.",
  },
];

const TECH_STACK = [
  { layer: "Frontend", items: ["React 18", "TypeScript", "Vite", "Tailwind CSS", "Shadcn/UI", "TanStack Query v5", "Wouter"] },
  { layer: "Backend", items: ["Node.js", "Express.js", "Zod validation", "node-fetch proxy"] },
  { layer: "Infrastructure", items: ["Railway hosting", "Railway variables (env vars)", "Single-port Express + Vite"] },
  { layer: "Third-party", items: ["Drivorata SaaS API", "Google Maps Embed", "Stripe (via Drivorata)", "PayPal (via Drivorata)"] },
];

export default function HowItWorksPage() {
  const { data: school } = useSchool();
  const schoolName = school?.tenant?.name || FALLBACK_SCHOOL_NAME;
  const activeLocationId = useActiveLocationId();

  const introRef = useScrollReveal<HTMLDivElement>();
  const ctxRef = useScrollReveal<HTMLDivElement>();
  const archRef = useScrollReveal<HTMLDivElement>();
  const decisionsRef = useScrollReveal<HTMLDivElement>();
  const stackRef = useScrollReveal<HTMLDivElement>();

  return (
    <div>
      {/* Banner */}
      <section className="bg-primary text-primary-foreground py-10 md:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Badge variant="secondary" className="mb-3 bg-white/15 text-primary-foreground border-0">
            Technical Documentation
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold mb-3">How It Works</h1>
          <p className="text-primary-foreground/80 text-lg max-w-2xl mx-auto">
            A technical overview of how the {schoolName} website is built, what external services it
            connects to, and how data flows from Drivorata to your browser.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-20">

        {/* Intro */}
        <div ref={introRef} className="scroll-reveal prose prose-slate dark:prose-invert max-w-none">
          <h2 className="text-2xl font-bold text-foreground mb-4">Overview</h2>
          <p className="text-muted-foreground leading-relaxed">
            The {schoolName} website is a <strong>mobile-first marketing and enrollment front-end</strong> that
            connects entirely to{" "}
            <strong>
              <a href="https://drivorata.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                Drivorata
              </a>
            </strong>
            , a SaaS platform purpose-built for driving schools. The site carries no
            student data, no payment details, and no school configuration of its own — everything is read
            from Drivorata at runtime.
          </p>
          <p className="text-muted-foreground leading-relaxed mt-3">
            The architecture has two layers: a <strong>React single-page application</strong> that runs in
            the browser, and a thin <strong>Express.js proxy server</strong> that sits between the browser
            and Drivorata. The proxy exists for one primary reason: to keep the Drivorata API key out of
            the browser entirely.
          </p>
        </div>

        {/* Context Diagram */}
        <div ref={ctxRef} className="scroll-reveal space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground">System Context</h2>
            <p className="text-muted-foreground mt-1">
              Who interacts with the site and which external services it depends on.
            </p>
          </div>
          <ContextDiagram />
          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="font-semibold text-foreground mb-1">Students & Prospects</p>
              <p className="text-muted-foreground text-xs">
                The primary audience. They browse package options, view the session schedule, read about
                instructors and locations, and complete the enrollment flow.
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="font-semibold text-foreground mb-1">Staff & Admins</p>
              <p className="text-muted-foreground text-xs">
                Staff do not manage anything through this site. The footer Staff Login link redirects them
                to the Drivorata portal, which is where all school management happens.
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="font-semibold text-foreground mb-1">Drivorata SaaS</p>
              <p className="text-muted-foreground text-xs">
                The system of record. Drivorata owns every piece of school data — packages, sessions,
                instructors, enrollments, and payments. This site is purely a front-end window into that data.
              </p>
            </div>
          </div>
        </div>

        {/* Architecture Diagram */}
        <div ref={archRef} className="scroll-reveal space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Request Flow</h2>
            <p className="text-muted-foreground mt-1">
              How a page load travels from the browser through the proxy server to Drivorata and back.
            </p>
          </div>
          <ArchitectureDiagram />
        </div>

        {/* Key Design Decisions */}
        <div ref={decisionsRef} className="scroll-reveal space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Key Design Decisions</h2>
            <p className="text-muted-foreground mt-1">
              The reasoning behind the major architectural choices.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DESIGN_DECISIONS.map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-xl border border-border bg-card p-5 hover:shadow-md transition-shadow"
              >
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <p className="font-semibold text-foreground text-sm mb-2">{title}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tech Stack */}
        <div ref={stackRef} className="scroll-reveal space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Technology Stack</h2>
            <p className="text-muted-foreground mt-1">Libraries and services used across the project.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {TECH_STACK.map(({ layer, items }) => (
              <div key={layer} className="rounded-xl border border-border bg-card p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
                  {layer}
                </p>
                <div className="flex flex-wrap gap-2">
                  {items.map((item) => (
                    <Badge key={item} variant="secondary" className="text-xs">
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="rounded-2xl bg-primary/5 border border-primary/15 p-8 text-center">
          <h3 className="text-xl font-bold text-foreground mb-2">Ready to enroll?</h3>
          <p className="text-muted-foreground text-sm mb-5 max-w-md mx-auto">
            Browse available packages and get started — the enrollment flow takes about three minutes.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link href={withLocation("/packages", activeLocationId)}>
              <Button data-testid="button-hiw-view-packages">
                View Packages <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
            <Link href="/contact">
              <Button variant="outline" data-testid="button-hiw-contact">
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
