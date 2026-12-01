"use server";

import { revalidatePublic } from "@/lib/revalidate-public";

import { prisma } from "@/db/prisma";
import { createMatchSchema, idSchema } from "@/lib/validators";
import { requireAdminAction } from "@/lib/auth-guard";
import { PAGE_SIZE } from "@/lib/constants";
import { formatError } from "@/lib/utils";
import { Match } from "@/types";
import { revalidatePath } from "next/cache";
import { isRedirectError } from "next/dist/client/components/redirect-error";

export async function createMatch(input: Match) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const matchInfo = createMatchSchema.parse(input);
    if (matchInfo.twoManTeamOneID === matchInfo.twoManTeamTwoID) {
      throw new Error("Opponents cannot be the same team!");
    }

    await prisma.$transaction(async (tx) => {
      const newMatch = await tx.match.create({
        data: { eventId: matchInfo.eventID },
      });

      await tx.matchups.create({
        data: {
          twoManTeamId: matchInfo.twoManTeamOneID,
          matchId: newMatch.id,
        },
      });

      await tx.matchups.create({
        data: {
          twoManTeamId: matchInfo.twoManTeamTwoID,
          matchId: newMatch.id,
        },
      });
    });

    revalidatePath(`/admin/events/${matchInfo.eventID}`, "page");
    revalidatePublic("teams", "scores");

    return { success: true, message: "Match created successfully." };
  } catch (err) {
    if (isRedirectError(err)) {
      throw err;
    }

    return { success: false, message: formatError(err) };
  }
}

export async function getMatchesByEventId(eventId: string) {
  try {
    if (!eventId) throw new Error("No id passed");
    const matches = await prisma.match.findMany({
      where: {
        eventId: eventId,
      },
      include: {
        teams: {
          include: {
            twoManTeam: {
              include: {
                memberships: {
                  include: {
                    golfer: {
                      select: { firstName: true, lastName: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const shaped = matches.map((m) => ({
      ...m,
      teams: m.teams.map((t) => ({
        ...t,
        twoManTeam: {
          ...t.twoManTeam,
          golfers: t.twoManTeam.memberships.map((mem) => mem.golfer),
        },
      })),
    }));

    shaped.sort(
      (a, b) => a.teams[0].twoManTeam.number - b.teams[0].twoManTeam.number,
    );

    return { success: true, data: shaped };
  } catch (err) {
    if (isRedirectError(err)) {
      throw err;
    }
    return { success: false, message: formatError(err) };
  }
}

export async function deleteMatch(rawId: string, rawEventId: string) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const id = idSchema.parse(rawId);
    const eventId = idSchema.parse(rawEventId);
    await prisma.match.delete({ where: { id: id } });

    revalidatePath(`/admin/events/${eventId}`);
    revalidatePublic("teams", "scores");

    return {
      success: true,
      message: "Match deleted successfully",
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}
