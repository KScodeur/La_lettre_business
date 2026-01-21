import { Router } from "express";

export const adminRouter = Router();

adminRouter.get("/users", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

adminRouter.patch("/users/:id/status", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});
