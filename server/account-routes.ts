// DFW-3: student and parent sign-in, stateless. The upstream student token is
// kept in an HttpOnly cookie that this proxy only reads and forwards as
// X-Student-Token next to the school's API key. Nothing is stored here, and
// neither the token nor any account payload is logged.

import express, { type Express, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";

const COOKIE = "dfw_student";
const MAX_AGE_S = 30 * 24 * 3600; // upstream tokens last 30 days

interface Upstream {
  base: () => string;
  headers: () => Record<string, string>;
}

function readToken(req: Request): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    if (part.slice(0, i).trim() === COOKIE) {
      const v = decodeURIComponent(part.slice(i + 1).trim());
      return /^[A-Za-z0-9._~-]{16,512}$/.test(v) ? v : null;
    }
  }
  return null;
}

function cookie(value: string, maxAgeS: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/api/account; HttpOnly; SameSite=Lax; Max-Age=${maxAgeS}${secure}`;
}

const signInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many tries. Please wait a few minutes." },
});

async function forward(res: Response, upstream: globalThis.Response) {
  res.setHeader("Cache-Control", "no-store");
  const text = await upstream.text();
  res.status(upstream.status).type("application/json").send(text || "{}");
}

export function registerAccountRoutes(app: Express, up: Upstream) {
  // Cheap check for the header: is there a token cookie at all? No upstream call.
  app.get("/api/account/status", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ signedIn: !!readToken(req) });
  });

  app.post("/api/account/login-code", signInLimiter, async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 254) : "";
    if (!email) return res.status(400).json({ error: "Enter your email address." });
    try {
      const r = await fetch(`${up.base()}/student/login-code`, { method: "POST", headers: up.headers(), body: JSON.stringify({ email }) });
      await forward(res, r);
    } catch (err) {
      console.error("[account] login-code failed:", (err as Error).message);
      res.status(502).json({ error: "We couldn't send the code. Please try again." });
    }
  });

  app.post("/api/account/session", signInLimiter, async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 254) : "";
    const code = typeof req.body?.code === "string" ? req.body.code.replace(/\D/g, "").slice(0, 6) : "";
    if (!email || code.length !== 6) return res.status(400).json({ error: "Enter the 6-digit code from the email." });
    try {
      const r = await fetch(`${up.base()}/student/session`, { method: "POST", headers: up.headers(), body: JSON.stringify({ email, code }) });
      res.setHeader("Cache-Control", "no-store");
      if (!r.ok) {
        return res.status(r.status === 401 ? 401 : r.status).json({ error: r.status === 401 ? "That code didn't work. Check it, or send a new one." : "We couldn't sign you in. Please try again." });
      }
      const data = (await r.json()) as { token?: string; expiresAt?: string; email?: string };
      if (!data.token) return res.status(502).json({ error: "We couldn't sign you in. Please try again." });
      const left = data.expiresAt ? Math.floor((Date.parse(data.expiresAt) - Date.now()) / 1000) : MAX_AGE_S;
      res.setHeader("Set-Cookie", cookie(data.token, Math.max(60, Math.min(left, MAX_AGE_S))));
      res.json({ signedIn: true, email: data.email ?? email });
    } catch (err) {
      console.error("[account] session failed:", (err as Error).message);
      res.status(502).json({ error: "We couldn't sign you in. Please try again." });
    }
  });

  app.post("/api/account/logout", async (req, res) => {
    const token = readToken(req);
    res.setHeader("Set-Cookie", cookie("", 0));
    res.setHeader("Cache-Control", "no-store");
    if (token) {
      try {
        await fetch(`${up.base()}/student/logout`, { method: "POST", headers: { ...up.headers(), "X-Student-Token": token } });
      } catch (err) {
        console.error("[account] logout upstream failed:", (err as Error).message);
      }
    }
    res.json({ signedIn: false });
  });

  // Signed-in reads and writes: forward with the token; a 401 clears the cookie.
  const signedIn = (method: "GET" | "POST", path: string, upstreamPath: (req: Request) => string) => {
    const handler = async (req: Request, res: Response) => {
      const token = readToken(req);
      if (!token) return res.status(401).json({ code: "STUDENT_SIGN_IN_REQUIRED" });
      try {
        const qs = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
        const r = await fetch(`${up.base()}${upstreamPath(req)}${method === "GET" ? qs : ""}`, {
          method,
          headers: { ...up.headers(), "X-Student-Token": token },
          body: method === "POST" ? JSON.stringify(req.body ?? {}) : undefined,
        });
        if (r.status === 401) res.setHeader("Set-Cookie", cookie("", 0));
        await forward(res, r);
      } catch (err) {
        console.error(`[account] ${method} ${path} failed:`, (err as Error).message);
        res.status(502).json({ error: "Something went wrong. Please try again." });
      }
    };
    if (method === "GET") app.get(path, handler); else app.post(path, handler);
  };

  // Ids go into the upstream path, so only digits get through.
  const id = (v: unknown) => (/^\d{1,12}$/.test(String(v)) ? String(v) : "0");

  signedIn("GET", "/api/account/family", () => "/student/family");
  // DFW-4: open times, book or move, list and cancel lessons.
  signedIn("GET", "/api/account/slots", () => "/student/slots");
  signedIn("POST", "/api/account/slots/:id/book", (req) => `/student/slots/${id(req.params.id)}/book`);
  signedIn("GET", "/api/account/lessons", () => "/student/lessons");
  signedIn("POST", "/api/account/lessons/:id/cancel", (req) => `/student/lessons/${id(req.params.id)}/cancel`);
  // DFW-7: fees, and a card checkout that comes back to /account/payments.
  signedIn("GET", "/api/account/charges", () => "/student/charges");
  app.post("/api/account/charges/checkout", returnTo("/account/payments", []));
  signedIn("POST", "/api/account/charges/checkout", () => "/student/charges/checkout");
  app.post("/api/account/balance/checkout", returnTo("/account/payments", []));
  signedIn("POST", "/api/account/balance/checkout", () => "/student/balance/checkout");
  // DFW-8: buy more hours (add-ons) for an enrollment the family already has.
  signedIn("GET", "/api/account/add-ons", () => "/student/add-ons");
  app.post("/api/account/add-ons/checkout", returnTo("/account/shop", ["packageId"]));
  signedIn("POST", "/api/account/add-ons/checkout", () => "/student/add-ons/checkout");

  // PERMIT-1: a photo of the learner permit (the body) and its issue date.
  // Only an image body and the two known query fields go upstream.
  const photo = express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: "6mb" });
  app.post("/api/account/permit", (req, res, next) => photo(req, res, (err?: any) => {
    if (err?.type === "entity.too.large") return res.status(413).json({ message: "The photo is too large. Try a smaller one.", code: "PHOTO_TOO_LARGE" });
    if (err) return res.status(400).json({ message: "Couldn't read the photo." });
    next();
  }), async (req, res) => {
    const token = readToken(req);
    if (!token) return res.status(401).json({ code: "STUDENT_SIGN_IN_REQUIRED" });
    const issuedAt = String(req.query.issuedAt ?? "");
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({ message: "Add a photo of the permit.", code: "PHOTO_REQUIRED" });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(issuedAt)) return res.status(400).json({ message: "Enter the issue date printed on the permit.", code: "INVALID_DATE" });
    try {
      const qs = new URLSearchParams({ enrollmentId: id(req.query.enrollmentId), issuedAt });
      const r = await fetch(`${up.base()}/student/permit?${qs}`, {
        method: "POST",
        headers: { ...up.headers(), "X-Student-Token": token, "Content-Type": String(req.headers["content-type"]).split(";")[0] },
        body: req.body,
      });
      if (r.status === 401) res.setHeader("Set-Cookie", cookie("", 0));
      await forward(res, r);
    } catch (err) {
      console.error("[account] POST /api/account/permit failed:", (err as Error).message);
      res.status(502).json({ error: "Something went wrong. Please try again." });
    }
  });
}

/**
 * Checkout bodies: only our own page may be the return address, and only the
 * named fields go upstream.
 */
function returnTo(pathname: string, extra: string[]) {
  return (req: Request, res: Response, next: () => void) => {
    const ok = (u: unknown) => {
      if (u === undefined) return true;
      try { const url = new URL(String(u)); return url.host === req.headers.host && url.pathname === pathname; } catch { return false; }
    };
    if (!ok(req.body?.successUrl) || !ok(req.body?.cancelUrl)) return res.status(400).json({ error: "Invalid return address." });
    const body: Record<string, unknown> = { enrollmentId: req.body?.enrollmentId, successUrl: req.body?.successUrl, cancelUrl: req.body?.cancelUrl };
    for (const k of extra) body[k] = req.body?.[k];
    req.body = body;
    next();
  };
}
