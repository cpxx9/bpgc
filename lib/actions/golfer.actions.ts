"use server";

import { revalidatePublic } from "@/lib/revalidate-public";

import { prisma } from "@/db/prisma";
import { deleteTwoManTeam } from "@/lib/actions/two-man-team.actions";
import { requireAdminAction } from "@/lib/auth-guard";
import { PAGE_SIZE } from "@/lib/constants";
import { formatError } from "@/lib/utils";
import {
  createGolferSchema,
  idSchema,
  updateGolferSchema,
} from "@/lib/validators";
import {
  ActionResult,
  FilterResolvers,
  Golfer,
  GolferSearchParams,
  GolferWithScoreAverage,
  GolferWithTeammate,
  UpdateGolfer,
} from "@/types";
import { revalidatePath } from "next/cache";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { Prisma } from "@prisma/client";
import { buildFilterWhere, paginate } from "@/lib/paginate";
import { getLeagueYear } from "@/lib/actions/siteSettings.actions";
import { yearRangeUTC } from "@/lib/datetime";

const GOLFER_FILTERS: FilterResolvers<Prisma.GolferWhereInput> = {
  status: (v) =>
    v === "active"
      ? { active: true }
      : v === "inactive"
        ? { active: false }
        : null,
};

export async function createGolfer(prevState: unknown, formData: FormData) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const golfer = createGolferSchema.parse({
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      hci: Number(formData.get("hci")),
    });

    await prisma.golfer.create({
      data: {
        firstName: golfer.firstName,
        lastName: golfer.lastName,
        hci: golfer.hci,
      },
    });

    revalidatePath("/admin/golfers");
    revalidatePublic("golfers", "teams", "scores");

    return { success: true, message: "Golfer registered successfully." };
  } catch (err) {
    if (isRedirectError(err)) {
      throw err;
    }

    return { success: false, message: formatError(err) };
  }
}

export async function getGolferCount() {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const golferCount = await prisma.golfer.count();

    return { success: true, golferCount };
  } catch (err) {
    return { success: false, message: formatError(err) };
  }
}

export async function getGolferById(golferId: string | undefined) {
  if (!golferId) throw new Error("No id passed");
  const golfer = await prisma.golfer.findFirst({
    where: { id: golferId },
  });
  if (!golfer) throw new Error("Golfer not found");
  return golfer;
}

export async function getFreeAgents() {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const data: Golfer[] = await prisma.golfer.findMany({
      // new changes, change where statement
      // where: {
      //   OR: [
      //     { twoManTeamId: null, active: true },
      //     { twoManTeam: { active: false }, active: true },
      //   ],
      // },
      where: {
        active: true,
        memberships: { none: { endDate: null } },
      },
      orderBy: { lastName: "asc" },
    });

    return {
      success: true,
      data,
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}

export async function getAllGolfersWithScoreAverages(): Promise<
  ActionResult<GolferWithScoreAverage[]>
> {
  try {
    const yearResult = await getLeagueYear();
    if (!yearResult.success) throw new Error("No year found in site settings!");
    const targetYear = yearResult.data;
    const { start, end } = yearRangeUTC(targetYear);

    const avgs = await prisma.score.groupBy({
      by: ["golferId"],
      where: { event: { startsAt: { gte: start, lt: end } } },
      _avg: { score: true },
    });

    const golfers = await prisma.golfer.findMany({
      where: { id: { in: avgs.map((a) => a.golferId) } },
      select: { id: true, firstName: true, lastName: true },
    });

    const avgById = new Map(avgs.map((a) => [a.golferId, a._avg.score]));

    const data = golfers

      .map((g) => ({
        id: g.id,
        firstName: g.firstName,
        lastName: g.lastName,
        avgScore: avgById.get(g.id)!,
      }))
      .sort((a, b) => {
        const diff = a.avgScore - b.avgScore;
        if (diff !== 0) return diff;

        return (
          a.lastName.localeCompare(b.lastName) ||
          a.firstName.localeCompare(b.firstName)
        );
      });

    return {
      success: true,
      data,
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}

export async function getAllGolfersWithEventScoreList(eventId: string) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const data = await prisma.golfer.findMany({
      where: {
        AND: [
          { active: true },
          { firstName: { not: { contains: "phantom" }, mode: "insensitive" } },
        ],
      },
      orderBy: [
        {
          lastName: "asc",
        },
        {
          firstName: "asc",
        },
      ],
      include: {
        scores: {
          where: {
            eventId: eventId,
          },
        },
      },
    });

    return {
      success: true,
      data,
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}

export async function getAllGolfers({
  limit = PAGE_SIZE,
  page,
  query,
  filters,
}: {
  limit?: number;
  page: number;
  query?: string;
  filters?: GolferSearchParams;
}) {
  return paginate<GolferWithTeammate, Prisma.GolferWhereInput>({
    page,
    limit,
    query,
    searchFields: ["firstName", "lastName"],
    baseWhere: buildFilterWhere(GOLFER_FILTERS, filters),
    findMany: async ({ where, take, skip }) => {
      const raw = await prisma.golfer.findMany({
        where,
        take,
        skip,
        orderBy: [
          { active: "desc" },
          { lastName: "asc" },
          { firstName: "asc" },
        ],
        include: {
          memberships: {
            where: { endDate: null },
            include: {
              twoManTeam: {
                include: { memberships: { include: { golfer: true } } },
              },
            },
          },
        },
      });
      return raw.map((golfer) => {
        const team = golfer.memberships[0]?.twoManTeam ?? null;
        return {
          ...golfer,
          twoManTeam: team
            ? { ...team, golfers: team.memberships.map((m) => m.golfer) }
            : null,
        };
      }) as GolferWithTeammate[];
    },
    count: ({ where }) => prisma.golfer.count({ where }),
  });
}

export async function updateGolfer(input: UpdateGolfer) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const golfer = updateGolferSchema.parse(input);
    await prisma.golfer.update({
      where: { id: golfer.id },
      data: {
        firstName: golfer.firstName,
        lastName: golfer.lastName,
        hci: golfer.hci,
        active: golfer.active,
      },
    });

    revalidatePath("/admin/golfers");
    revalidatePublic("golfers", "teams", "scores");

    return {
      success: true,
      message: "Golfer updated successfully",
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}

export async function deleteGolfer(rawId: string) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const id = idSchema.parse(rawId);
    // new changes, different delete logic
    // await prisma.$transaction(async (tx) => {
    //   const twoManTeamToDelete = await tx.twoManTeam.findFirst({
    //     where: {
    //       golfers: {
    //         some: {
    //           id: id,
    //         },
    //       },
    //     },
    //   });
    //   twoManTeamToDelete?.id && (await deleteTwoManTeam(twoManTeamToDelete.id));
    //   await tx.golfer.delete({ where: { id } });
    // });

    await prisma.$transaction(async (tx) => {
      const currentMembership = await tx.teamMembership.findFirst({
        where: { golferId: id, endDate: null },
      });
      currentMembership?.twoManTeamId &&
        (await deleteTwoManTeam(currentMembership.twoManTeamId));
      await tx.golfer.delete({ where: { id } });
    });

    revalidatePath("/admin/golfers");
    revalidatePublic("golfers", "teams", "scores");

    return {
      success: true,
      message: "Golfer deleted successfully",
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}
