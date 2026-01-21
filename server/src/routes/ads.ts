import { Router } from "express";

export const adsRouter = Router();

adsRouter.get("/", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

adsRouter.post("/", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

adsRouter.patch("/:id", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

adsRouter.delete("/:id", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

adsRouter.post("/:id/upgrade-premium", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});
