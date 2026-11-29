import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { renderHead } from "./seo";

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }
  const template = fs.readFileSync(path.resolve(distPath, "index.html"), "utf-8");

  // index: false so "/" also goes through renderHead below.
  app.use(express.static(distPath, { index: false }));

  // Every page is the SPA shell with a per-route <head>; unknown paths get
  // the same shell (the client shows its Not Found page) with a 404 status.
  app.use("/{*path}", async (req, res, next) => {
    try {
      const { html, status } = await renderHead(template, req.originalUrl.split("?")[0]);
      res.status(status).set({ "Content-Type": "text/html; charset=utf-8" }).end(html);
    } catch (err) {
      next(err);
    }
  });
}
