// @ts-nocheck
import { z } from "zod";
import { router, publicProcedure } from "../trpc.js";
import {
  createBill,
  upsertTransactionAccountByOrderNo,
} from "../services/billplz.service.js";
import { AppDataSource } from "../datasource.js";
import {
  DeathCharityPayment,
  Donation,
  OnlineTransaction,
  Quotation,
  TahlilRequest,
} from "../db/entities.js";
import { rateLimited } from "../middleware/rateLimit.js";

// Gateway-neutral DB lookup by order no (native status polling).
const getTransactionStatusByOrderNo = publicProcedure
  .input(z.object({ orderNo: z.string().trim().min(1) }))
  .query(async ({ input }) => {
    return await AppDataSource.getRepository(OnlineTransaction).findOne({
      where: { orderno: input.orderNo },
      order: { createdat: "DESC" },
    });
  });

const toSen = (rm: unknown) => Math.round(Number(rm || 0) * 100);

// The page that started the payment picks the order-no prefix and saves its own
// record with referenceno = that order no (= OnlineTransaction.orderno).
const RECEIPT_PURPOSES = {
  "DON-": "donation",
  "THL-": "tahlil",
  "DCP-": "deathcharity",
  "QUO-": "quotation",
} as const;

async function findReceiptRecipientName(purpose: string, orderNo: string) {
  const where = { referenceno: orderNo };
  if (purpose === "donation") {
    const donation = await AppDataSource.getRepository(Donation).findOne({
      where,
      relations: { organisation: true, tahfizcenter: true },
      select: {
        id: true,
        organisation: { id: true, name: true },
        tahfizcenter: { id: true, name: true },
      },
    });
    return donation?.organisation?.name ?? donation?.tahfizcenter?.name ?? null;
  }
  if (purpose === "tahlil") {
    const tahlil = await AppDataSource.getRepository(TahlilRequest).findOne({
      where,
      relations: { tahfizcenter: true },
      select: { id: true, tahfizcenter: { id: true, name: true } },
    });
    return tahlil?.tahfizcenter?.name ?? null;
  }
  if (purpose === "deathcharity") {
    const payment = await AppDataSource.getRepository(DeathCharityPayment).findOne({
      where,
      relations: { member: { deathcharity: true } },
      select: {
        id: true,
        member: { id: true, deathcharity: { id: true, name: true } },
      },
    });
    return payment?.member?.deathcharity?.name ?? null;
  }
  if (purpose === "quotation") {
    const quotation = await AppDataSource.getRepository(Quotation).findOne({
      where,
      relations: { organisation: true },
      select: { id: true, organisation: { id: true, name: true } },
    });
    return quotation?.organisation?.name ?? null;
  }
  return null;
}

// Public on purpose (guest payers have no session): the order no is the only
// key, so this returns receipt fields only — never payer name/IC/phone/email
// (PDPA). Null unless the payment succeeded.
const getReceipt = rateLimited(30, 60 * 1000, "Too many requests. Please try again shortly.")
  .input(z.object({ orderNo: z.string().trim().min(1).max(50) }))
  .query(async ({ input }) => {
    const transaction = await AppDataSource.getRepository(OnlineTransaction).findOne({
      where: { orderno: input.orderNo, gatewaystatus: "success" },
      order: { createdat: "DESC" },
    });
    if (!transaction) return null;

    const prefix = Object.keys(RECEIPT_PURPOSES).find((p) =>
      transaction.orderno.startsWith(p),
    );
    const purpose = prefix ? RECEIPT_PURPOSES[prefix] : null;
    const recipientName = purpose
      ? await findReceiptRecipientName(purpose, transaction.orderno)
      : null;
    const paidAt = transaction.ordertime ?? transaction.createdat;

    return {
      orderNo: transaction.orderno,
      billId: transaction.billcode ?? null,
      transactionId: transaction.transactionid ?? null,
      paidAt: paidAt ? new Date(paidAt).toISOString() : null,
      amountSen: toSen(transaction.originalamount),
      maintenanceFeeSen: toSen(transaction.maintenancefee),
      purpose,
      recipientName,
    };
  });

const saveTransactionAccount = publicProcedure
  .input(
    z.object({
      orderNo: z.string().trim().min(1),
      accountNo: z.string().trim().min(1),
      bankName: z.string().trim().min(1),
      type: z.string().trim().min(1),
    }),
  )
  .mutation(async ({ input }) => {
    return await upsertTransactionAccountByOrderNo({
      orderNo: input.orderNo,
      accountNo: input.accountNo,
      bankName: input.bankName,
      type: input.type,
    });
  });

export const billplzRouter = router({
  getTransactionStatusByOrderNo,
  getReceipt,
  saveTransactionAccount,
  createBill: publicProcedure
    .input(
      z.object({
        amount: z.number(),
        referenceNo: z.string().optional().nullable(),
        name: z.string().optional().nullable(),
        email: z.string().optional().nullable(),
        phone: z.string().optional().nullable(),
        returnTo: z.string().optional().nullable(),
        // Google users get no JWT (authRouter.loginGoogle), so the page sends their id.
        // Lenient on purpose: a bad id must never block the payment, it's just not recorded.
        googleUserId: z.union([z.number(), z.string()]).optional().nullable(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      // Who is paying → OnlineTransaction.userid / usertablereference.
      // The page's Google user wins: the public payment pages are the Google-user flow,
      // and an admin JWT cookie on the same browser doesn't mean the admin is paying.
      let userTable: "Users" | "GoogleUser" | null = null;
      let userId: string | number | null = null;
      const googleUserId = Number(input.googleUserId);
      if (Number.isInteger(googleUserId) && googleUserId > 0) {
        userTable = "GoogleUser";
        userId = googleUserId;
      } else if (ctx.user?.id && ctx.user.type !== "refresh") {
        userTable = "Users";
        userId = ctx.user.id;
      }

      const bill = await createBill({
        amount: input.amount,
        referenceNo: input.referenceNo || "",
        name: input.name || "ANONYMOUS",
        email: input.email || "noreply@gmail.com",
        phone: input.phone || null,
        returnTo: input.returnTo || "config",
        userTable,
        userId,
      });

      if (!bill?.status || !bill?.data?.id) {
        return {
          message: bill?.message ?? "Payment Failed",
          billCode: null,
          paymentUrl: null,
        };
      }

      return {
        billCode: bill.data.id,
        paymentUrl: bill.data.url,
      };
    }),
});
