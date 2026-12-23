import { Router } from "express";
import "dotenv/config";
import {
  generateProverb,
  MAX_INPUT_CHARS,
  randomFallback,
} from "../lib/proverb.js";

const router = Router();

// Always responds with { proverb, fallback } so the client has something to show.
router.post("/", async (req, res) => {
  const insight = req.body?.insight;
  if (typeof insight !== "string" || !insight.trim()) {
    return res.status(400).json({ error: "Missing insight" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set");
    return res.json({ proverb: randomFallback(), fallback: true, reason: "not_configured" });
  }

  const result = await generateProverb(insight.trim().slice(0, MAX_INPUT_CHARS), apiKey);
  if (result) {
    return res.json({ proverb: result.proverb, model: result.model, fallback: false });
  }
  res.json({ proverb: randomFallback(), fallback: true, reason: "generation_failed" });
});

export default router;
