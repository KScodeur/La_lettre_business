import { Router } from "express";

export const checkoutRouter = Router();

checkoutRouter.post("/pack", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

checkoutRouter.post("/upsell", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});
