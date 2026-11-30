// Railway IaC for the DFW Driving School storefront.
//
//   railway link          # link this directory to the dfwdrivingschool project
//   railway config plan   # preview changes (ALWAYS run first and read it)
//   railway config apply  # apply after reviewing the plan
//
// If a plan says ANYTHING is to be destroyed, stop — resource names must match
// Railway exactly, including case, or the plan proposes destroy+recreate.
//
// Custom domains are NOT managed here — Railway config rejects them. Add them
// with `railway domain <name>` (or the dashboard), then create the CNAME +
// _railway-verify TXT records it prints. See docs/DEPLOYMENT.md.
//
// This is deliberately its own Railway project, separate from the `drivorata`
// backend project: each repo's config file declares its project's full
// resource list, so sharing a project across repos would make either apply
// plan the other's resources for destruction.
import { defineRailway, github, project, service } from "railway/iac";

const secret = (description: string) => ({ description, preserveExisting: true });

export default defineRailway(() => {
  const web = service("storefront", {
    source: github("PlaidwareSolutions/drivorata-tenant-dfwdrivingschool", {
      branch: "main",
    }),
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    deploy: {
      startCommand: "node dist/index.cjs",
      healthcheckPath: "/api/health",
      healthcheckTimeout: 120,
      numReplicas: 1,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 5,
      drainingSeconds: 15,
    },
    env: {
      NODE_ENV: "production",
      // Backend origin — unchanged by either replatform (the backend kept its
      // hostname when it moved to Railway).
      DRIVORATA_URL: "https://drivorata.com",
      // Fallback only: the live slug is resolved from the API key via
      // GET /api/public/me at startup and refreshed periodically.
      SCHOOL_SLUG: "dfw-driving-school",
      DRIVORATA_API_KEY: secret(
        "DFW's own bearer key for the Drivorata /api/public API (drivorata.com Platform > Tenants > DFW > API keys).",
      ),
      // Canonical origin for canonical links, sitemap.xml and JSON-LD.
      // Interim preview host until dfwdrivingschool.com is cut over
      // (docs/DEPLOYMENT.md, "Interim domain"); then set the real domain and
      // drop SITE_NOINDEX.
      PUBLIC_SITE_URL: "https://dfw.drivorata.com",
      SITE_NOINDEX: "1",
      // Analytics (optional; unset = no tag loaded). Set in the dashboard.
      GA4_MEASUREMENT_ID: secret("GA4 measurement ID, e.g. G-XXXXXXXXXX. Optional."),
      GOOGLE_ADS_ID: secret("Google Ads tag ID, e.g. AW-123456789. Optional."),
      GOOGLE_ADS_CONVERSION_LABEL: secret("Google Ads purchase conversion label. Optional; needs GOOGLE_ADS_ID."),
    },
  });

  // The practice storefront: the same code pointed at DFW's practice school
  // (drivorata.com Settings > School > Practice school), so owners can test the
  // family side with made-up students. Domain: practice-dfw.drivorata.com.
  const practice = service("practice-storefront", {
    source: github("PlaidwareSolutions/drivorata-tenant-dfwdrivingschool", {
      branch: "main",
    }),
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    deploy: {
      startCommand: "node dist/index.cjs",
      healthcheckPath: "/api/health",
      healthcheckTimeout: 120,
      numReplicas: 1,
      restartPolicyType: "ON_FAILURE",
      restartPolicyMaxRetries: 5,
      drainingSeconds: 15,
    },
    env: {
      NODE_ENV: "production",
      DRIVORATA_URL: "https://drivorata.com",
      SCHOOL_SLUG: "dfw-driving-school-practice",
      DRIVORATA_API_KEY: secret(
        "The PRACTICE school's bearer key (drivorata.com Platform > Tenants > DFW Driving School (practice) > API keys). Never DFW's real key.",
      ),
      PUBLIC_SITE_URL: "https://practice-dfw.drivorata.com",
      // Never indexed: it is a test copy.
      SITE_NOINDEX: "1",
    },
  });

  return project("dfwdrivingschool", { resources: [web, practice] });
});
