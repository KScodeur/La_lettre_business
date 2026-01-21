import { Router } from "express";

export const newslettersRouter = Router();

newslettersRouter.get("/configs", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

newslettersRouter.patch("/configs/:id", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

newslettersRouter.post("/preview", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

newslettersRouter.post("/send", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});

newslettersRouter.get("/jobs", (_req, res) => {
  res.status(501).json({ message: "Not implemented" });
});
