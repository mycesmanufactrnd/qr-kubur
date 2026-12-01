import { TRPCError } from "@trpc/server";
import { AppDataSource } from "../datasource.js";
import { Organisation, User } from "../db/entities.js";

/**
 * The organisations a staff user may act on, from the logged-in user — never
 * from client input. Their own organisation plus its direct children (a parent
 * organisation manages its branches, same rule as
 * deathCharityMember.getOrganisations). null = superadmin (every organisation).
 */
export const resolveScopeOrgIds = async (ctx: any): Promise<number[] | null> => {
  if (ctx.user?.role === "superadmin") return null;
  const user = await AppDataSource.getRepository(User).findOne({
    where: { id: Number(ctx.user?.id) },
    relations: ["organisation"],
  });
  const orgId = user?.organisation?.id;
  if (!orgId) throw new TRPCError({ code: "FORBIDDEN" });

  const children = await AppDataSource.getRepository(Organisation)
    .createQueryBuilder("organisation")
    .select("organisation.id", "id")
    .where('organisation."parentorganisationId" = :orgId', { orgId })
    .getRawMany<{ id: number }>();
  return [orgId, ...children.map((c: { id: number }) => Number(c.id))];
};
