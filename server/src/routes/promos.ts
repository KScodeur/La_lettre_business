import { Router } from "express";

export const promosRouter = Router();

promosRouter.get("/", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

promosRouter.post("/", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

promosRouter.patch("/:id", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

promosRouter.delete("/:id", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

promosRouter.post("/verify", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});
