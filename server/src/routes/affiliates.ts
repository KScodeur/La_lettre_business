import { Router } from "express";

export const affiliatesRouter = Router();

affiliatesRouter.get("/", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

affiliatesRouter.post("/", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

affiliatesRouter.patch("/:id", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

affiliatesRouter.delete("/:id", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});
