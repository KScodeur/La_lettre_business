import { Router } from "express";
import PDFDocument from "pdfkit";
import { z } from "zod";
import { prisma } from "../db/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ApiError } from "../middleware/errors.js";

export const usersRouter = Router();

usersRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new ApiError(404, "User not found");
    }
    return res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      credits: user.credits,
      companyName: user.companyName,
      vatNumber: user.vatNumber,
      siret: user.siret,
      address: user.address,
      status: user.status,
      avatarInitials: user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
    });
  } catch (error) {
    return next(error);
  }
});

usersRouter.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const payload = z
      .object({
        name: z.string().min(2).optional(),
        companyName: z.string().optional(),
        vatNumber: z.string().optional(),
        siret: z.string().optional(),
        address: z.string().optional(),
      })
      .parse(req.body);

    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const user = await prisma.user.update({
      where: { id: userId },
      data: payload,
    });

    return res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      credits: user.credits,
      companyName: user.companyName,
      vatNumber: user.vatNumber,
      siret: user.siret,
      address: user.address,
      status: user.status,
      avatarInitials: user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2),
    });
  } catch (error) {
    return next(error);
  }
});

usersRouter.get("/me/transactions", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const transactions = await prisma.transaction.findMany({
      where: { userId },
      include: { pack: true },
      orderBy: { createdAt: "desc" },
    });
    return res.json(
      transactions.map((tx) => ({
        id: tx.id,
        amount: tx.amount,
        credits: tx.credits,
        status: tx.status,
        packName: tx.pack?.name ?? "N/A",
        date: tx.createdAt,
      })),
    );
  } catch (error) {
    return next(error);
  }
});

usersRouter.get("/me/transactions/:id/invoice", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user?.sub;
    if (!userId) {
      throw new ApiError(401, "Unauthorized");
    }
    const transaction = await prisma.transaction.findFirst({
      where: { id: req.params.id, userId },
      include: { pack: true, user: true },
    });
    if (!transaction) {
      throw new ApiError(404, "Transaction not found");
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="invoice-${transaction.id}.pdf"`,
    );

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    doc.pipe(res);

    doc.fontSize(18).text("Business Letter 2.0", { align: "left" });
    doc.fontSize(12).text("Invoice", { align: "left" });
    doc.moveDown();
    doc.fontSize(10).text(`Invoice ID: ${transaction.id}`);
    doc.text(`Date: ${transaction.createdAt.toISOString().slice(0, 10)}`);
    doc.moveDown();

    doc.fontSize(12).text("Customer");
    doc.fontSize(10).text(transaction.user.name);
    doc.text(transaction.user.email);
    if (transaction.user.companyName) {
      doc.text(transaction.user.companyName);
    }
    if (transaction.user.vatNumber) {
      doc.text(`VAT: ${transaction.user.vatNumber}`);
    }
    if (transaction.user.siret) {
      doc.text(`SIRET: ${transaction.user.siret}`);
    }
    if (transaction.user.address) {
      doc.text(transaction.user.address);
    }
    doc.moveDown();

    doc.fontSize(12).text("Details");
    doc.fontSize(10).text(`Pack: ${transaction.pack?.name ?? "N/A"}`);
    doc.text(`Credits: ${transaction.credits}`);
    doc.text(`Amount: ${transaction.amount} EUR`);
    doc.text(`Status: ${transaction.status}`);

    doc.end();
  } catch (error) {
    return next(error);
  }
});
