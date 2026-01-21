import { Router } from "express";

export const analyticsRouter = Router();

analyticsRouter.get("/overview", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

analyticsRouter.get("/ads/:id", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});
