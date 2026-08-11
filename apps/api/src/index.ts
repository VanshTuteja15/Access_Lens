import "./env.js";
import cors from "cors";
import express from "express";
import multer from "multer";
import { type AuthedRequest, isAuthConfigured, requireAuth } from "./auth.js";
import { getCachedReport } from "./cache.js";
import { getNvidiaApiKey, isNvidiaKeyConfigured } from "./nvidiaKeys.js";
import { analyzeImage } from "./pipeline/analyze.js";
import type { ContrastStandard, ScanSource } from "./types/report.js";

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
});

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  const key = Boolean(getNvidiaApiKey());
  res.json({
    ok: true,
    service: "designlens-api",
    nvidiaConfigured: isNvidiaKeyConfigured(),
    llamaConfigured: key,
    authConfigured: isAuthConfigured(),
    pipeline:
      "ocr-nim (nemotron/paddle) → llama fallback → local contrast/text-size",
    mode: key ? "live" : "demo",
  });
});

app.get("/reports/:id", requireAuth, (req, res) => {
  const report = getCachedReport(req.params.id);
  if (!report) {
    res.status(404).json({ error: "Report not found or expired from cache." });
    return;
  }
  res.json(report);
});

app.post(
  "/analyze",
  requireAuth,
  upload.single("image"),
  async (req: AuthedRequest, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: "Missing image file field 'image'." });
        return;
      }

      const mime = req.file.mimetype;
      if (
        !["image/jpeg", "image/png", "image/webp", "image/jpg"].includes(mime)
      ) {
        res.status(400).json({
          error: "Unsupported image type. Use PNG or JPG under 8 MB.",
        });
        return;
      }

      const source = (
        req.body?.source === "camera" ? "camera" : "upload"
      ) as ScanSource;
      const contrastStandard = (
        req.body?.contrastStandard === "AAA" ? "AAA" : "AA"
      ) as ContrastStandard;

      const report = await analyzeImage({
        buffer: req.file.buffer,
        mimeType: mime === "image/jpg" ? "image/jpeg" : mime,
        source,
        contrastStandard,
      });

      res.json(report);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Analysis failed";
      console.error(err);
      res.status(502).json({ error: message });
    }
  },
);

const port = Number(process.env.PORT ?? 3001);
app.listen(port, "0.0.0.0", () => {
  console.log(`Design Lens API listening on http://0.0.0.0:${port}`);
  if (!isAuthConfigured()) {
    console.warn(
      "[Design Lens] FIREBASE_PROJECT_ID is missing — sign-in and /analyze will return errors. " +
        "It ships in the committed apps/api/.env; restore that file or copy the id from the Firebase console.",
    );
  }
  console.log(
    getNvidiaApiKey()
      ? "[Design Lens] Live analysis enabled (NVIDIA key found in .env.local)."
      : "[Design Lens] DEMO MODE — no NVIDIA key. Scans return sample findings so the " +
          "app is fully explorable. Add NVIDIA_EXPLAINER_API_KEY to apps/api/.env.local for live analysis.",
  );
});
