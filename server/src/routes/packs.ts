import { Router } from "express";

export const packsRouter = Router();

packsRouter.get("/", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});
