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

    // Utiliser la facture Stripe au lieu de générer notre propre PDF
    if (transaction.provider === "stripe" && transaction.providerRef) {
      const Stripe = (await import("stripe")).default;
      const stripe = new Stripe(config.STRIPE_SECRET_KEY ?? '', { apiVersion: "2024-06-20" });

      // Récupérer la session Stripe
      const session = await stripe.checkout.sessions.retrieve(transaction.providerRef);

      // Récupérer les factures associées à cette session
      const invoices = await stripe.invoices.list({
        limit: 1,
      });

      // Chercher une facture liée à cette session
      let invoiceUrl: string | null = null;
      for (const invoice of invoices.data) {
        if (invoice.payment_intent === session.payment_intent) {
          invoiceUrl = invoice.invoice_pdf;
          break;
        }
      }

      // Si on trouve une facture Stripe, on redirige vers celle-ci
      if (invoiceUrl) {
        return res.redirect(invoiceUrl);
      }

      // Sinon, essayer de récupérer via le PaymentIntent
      if (session.payment_intent) {
        const paymentIntent = await stripe.paymentIntents.retrieve(session.payment_intent as string);
        const charges = paymentIntent.charges?.data || [];

        if (charges.length > 0 && charges[0].receipt_pdf_url) {
          return res.redirect(charges[0].receipt_pdf_url);
        }
      }
    }

    // Fallback: générer notre propre facture si Stripe n'est pas disponible
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="invoice-${transaction.id}.pdf"`,
    );

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    doc.pipe(res);

    // Brand colors
    const brandColor = "#4F46E5";
    const secondaryColor = "#0F172A";
    const lightGray = "#F1F5F9";
    const mediumGray = "#64748B";

    // Header with gradient-like effect
    doc.rect(0, 0, doc.page.width, 100).fill(brandColor);
    doc.fill("#FFFFFF").fontSize(26).font("Helvetica-Bold").text("BUSINESS LETTER 2.0", 50, 30, { align: "left" });
    doc.fontSize(10).font("Helvetica").text("Plateforme de Newsletters & Affiliate Marketing", 50, 60, { align: "left" });

    // Invoice title and number
    doc.fill(secondaryColor).fontSize(36).font("Helvetica-Bold").text("FACTURE", 400, 30, { align: "right" });
    doc.fill(mediumGray).fontSize(12).font("Helvetica").text(`N° ${transaction.id.toUpperCase()}`, 400, 70, { align: "right" });

    doc.moveDown(3);

    // Invoice details box
    doc.roundedRect(50, 120, doc.page.width - 100, 80, 5).fillAndStroke(lightGray, "#E2E8F0");
    doc.fill(secondaryColor).fontSize(12).font("Helvetica-Bold").text("Détails de la facture", 65, 130);
    doc.fill(mediumGray).fontSize(10).font("Helvetica").text(`Date d'émission: ${transaction.createdAt.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })}`, 65, 150);
    doc.text(`Référence: TX-${transaction.id.slice(-8).toUpperCase()}`, 65, 165);

    // Customer section
    doc.fill(secondaryColor).fontSize(14).font("Helvetica-Bold").text("Client", 50, 220);
    doc.moveDown(0.5);

    doc.fill(mediumGray).fontSize(10).font("Helvetica-Bold").text("INFORMATIONS DU CLIENT");
    doc.fill(secondaryColor).fontSize(11).font("Helvetica").text(transaction.user.name, { continued: true }).text(` (${transaction.user.email})`);
    if (transaction.user.companyName) {
      doc.font("Helvetica-Bold").text(transaction.user.companyName);
    }
    doc.font("Helvetica");
    if (transaction.user.address) {
      doc.text(transaction.user.address);
    }
    if (transaction.user.vatNumber) {
      doc.text(`TVA: ${transaction.user.vatNumber}`);
    }
    if (transaction.user.siret) {
      doc.text(`SIRET: ${transaction.user.siret}`);
    }

    // Table header
    const tableTop = 340;
    const tableLeft = 50;
    const tableWidth = doc.page.width - 100;

    doc.roundedRect(tableLeft, tableTop, tableWidth, 30, 5).fill(brandColor);

    doc.fill("#FFFFFF").fontSize(11).font("Helvetica-Bold").text("DESCRIPTION", tableLeft + 15, tableTop + 10);
    doc.text("QUANTITÉ", tableLeft + 250, tableTop + 10, { width: 80, align: "center" });
    doc.text("PRIX UNITAIRE", tableLeft + 350, tableTop + 10, { width: 80, align: "center" });
    doc.text("TOTAL", tableLeft + 450, tableTop + 10, { width: 80, align: "right" });

    // Table row
    const rowTop = tableTop + 30;
    doc.rect(tableLeft, rowTop, tableWidth, 40).fillAndStroke("#FFFFFF", "#E2E8F0");

    doc.fill(secondaryColor).fontSize(11).font("Helvetica-Bold").text(transaction.pack?.name ?? "Crédits", tableLeft + 15, rowTop + 12);
    doc.fill(mediumGray).fontSize(10).font("Helvetica").text(transaction.credits.toString(), tableLeft + 250, rowTop + 12, { width: 80, align: "center" });
    const unitPrice = transaction.credits > 0 ? (transaction.amount / transaction.credits).toFixed(2) : "0.00";
    doc.text(`${unitPrice} €`, tableLeft + 350, rowTop + 12, { width: 80, align: "center" });
    doc.font("Helvetica-Bold").fill(secondaryColor).text(`${transaction.amount.toFixed(2)} €`, tableLeft + 450, rowTop + 12, { width: 80, align: "right" });

    // Total section
    const totalTop = rowTop + 60;
    doc.roundedRect(tableLeft, totalTop, tableWidth, 80, 5).fillAndStroke(lightGray, "#E2E8F0");

    doc.fill(secondaryColor).fontSize(14).font("Helvetica-Bold").text("TOTAL TTC", tableLeft + 15, totalTop + 20);
    doc.fontSize(28).font("Helvetica-Bold").fill(brandColor).text(`${transaction.amount.toFixed(2)} €`, tableLeft + 15, totalTop + 45);

    doc.fill(mediumGray).fontSize(10).font("Helvetica").text("Statut: PAYÉ", doc.page.width - 150, totalTop + 35, { align: "right" });

    // Footer
    const footerTop = doc.page.height - 100;
    doc.moveTo(50, footerTop).lineTo(doc.page.width - 50, footerTop).stroke(lightGray);

    doc.fill(mediumGray).fontSize(9).font("Helvetica").text("Business Letter 2.0 - Plateforme de Newsletters & Affiliate Marketing", 50, footerTop + 15, { align: "center" });
    doc.text("contact@businessletter2.com | www.businessletter2.com", 50, footerTop + 30, { align: "center" });
    doc.text("SIRET: [Votre SIRET] | TVA: [Votre Numéro TVA]", 50, footerTop + 45, { align: "center" });

    doc.end();
  } catch (error) {
    return next(error);
  }
});