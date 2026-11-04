"use server";

import { revalidatePublic } from "@/lib/revalidate-public";

import { prisma } from "@/db/prisma";
import { requireAdminAction } from "@/lib/auth-guard";
import { PAGE_SIZE } from "@/lib/constants";
import { computeTotal, formatError, isPhantomGolfer } from "@/lib/utils";
import { createEventSchema, updateEventSchema } from "@/lib/validators";
import {
  ActionResult,
  Event,
  EventSearchParams,
  EventWithScores,
  FilterResolvers,
  TwoManTeamStandingsPublic,
  UpdateEvent,
  WeeklyMatchupsPublic,
} from "@/types";
import { revalidatePath } from "next/cache";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { buildFilterWhere, paginate } from "@/lib/paginate";
import { Prisma } from "@prisma/client";
import {
  getLeagueYear,
  getTwoManLeagueYear,
} from "@/lib/actions/siteSettings.actions";
import {
  zonedToUTC,
  monthIndex,
  startOfTodayUTC,
  yearRangeUTC,
} from "@/lib/datetime";

const EVENT_FILTERS: FilterResolvers<Prisma.EventWhereInput> = {
  year: (v) => {
    const y = Number(v);
    if (!Number.isInteger(y)) return null;
    const { start, end } = yearRangeUTC(y);
    return { startsAt: { gte: start, lt: end } };
  },
  twoman: (v) =>
    v === "true"
      ? { isTwoManMatch: true }
      : v === "false"
        ? { isTwoManMatch: false }
        : null,
  championship: (v) =>
    v === "true"
      ? { isChampionship: true }
      : v === "false"
        ? { isChampionship: false }
        : null,
};

export async function createEvent(prevState: unknown, formData: FormData) {
  try {
    // let timeString = String(formData.get("time"));
    // timeString = String(`2000-01-01T${timeString}:00-05:00`);
    const isTwoManMatch = formData.get("isTwoManMatch");
    const isChampionship = formData.get("isChampionship");

    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const parsed = createEventSchema.parse({
      // date: new Date(String(formData.get("date"))),
      // time: new Date(timeString),
      date: formData.get("date"),
      time: formData.get("time"),
      location: formData.get("location"),
      description: formData.get("description"),
      leagueWeek: Number(formData.get("leagueWeek")),
      isTwoManMatch: isTwoManMatch ? true : false,
      isChampionship: isChampionship ? true : false,
    });

    const { date, time, ...rest } = parsed;
    const startsAt = zonedToUTC(date, time);
    if (startsAt.getTime() < Date.now() - 24 * 60 * 60 * 1000) {
      throw new Error("Date cannot be in the past.");
    }

    await prisma.event.create({
      data: { ...rest, startsAt },
    });

    revalidatePath("/admin/events");
    revalidatePublic("events", "teams", "scores");

    return { success: true, message: "Event created successfully." };
  } catch (err) {
    if (isRedirectError(err)) {
      throw err;
    }

    return { success: false, message: formatError(err) };
  }
}

export async function getEventCount() {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const eventCount = await prisma.event.count();

    return { success: true, eventCount };
  } catch (err) {
    return { success: false, message: formatError(err) };
  }
}

export async function getEventById(
  eventId: string | undefined,
): Promise<ActionResult<Event>> {
  try {
    if (!eventId) throw new Error("No id passed");
    const event = await prisma.event.findFirst({
      where: { id: eventId },
    });

    if (!event) throw new Error("Event not found");

    return { success: true, data: event };
  } catch (err) {
    return { success: false, message: formatError(err) };
  }
}

export async function getNextEvent() {
  try {
    const nextEvent = await prisma.event.findFirst({
      where: {
        startsAt: { gte: new Date() },
      },
      orderBy: {
        date: "asc",
      },
    });

    if (!nextEvent) throw new Error("Event not found");

    return {
      success: true,
      data: nextEvent as Event,
    };
  } catch (err) {
    return { success: false, message: formatError(err) };
  }
}

export async function getPreviousEvent(): Promise<
  ActionResult<EventWithScores>
> {
  try {
    const previousEvent = await prisma.event.findFirstOrThrow({
      where: {
        startsAt: {
          lte: new Date(),
        },
      },
      include: {
        scores: {
          orderBy: {
            score: "asc",
          },
          include: {
            golfer: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: {
        startsAt: "desc",
      },
    });

    return {
      success: true,
      data: previousEvent,
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}

export async function getAllEvents({
  limit,
  page,
  query,
  filters,
}: {
  limit?: number;
  page: number;
  query?: string;
  filters?: EventSearchParams;
}) {
  return paginate<Event, Prisma.EventWhereInput>({
    page,
    limit,
    query,
    searchFields: ["location", "description"],
    baseWhere: buildFilterWhere(EVENT_FILTERS, filters),
    findMany: ({ where, take, skip }) =>
      prisma.event.findMany({
        where,
        take,
        skip,
        orderBy: { leagueWeek: "asc" },
      }),
    count: ({ where }) => prisma.event.count({ where }),
  });
}

export async function getEventSchedule() {
  try {
    const result = await getLeagueYear();
    if (!result.success) throw new Error("Could not get league year");
    const leagueYear = result.data;
    const { start, end } = yearRangeUTC(leagueYear);

    const events = await prisma.event.findMany({
      where: { startsAt: { gte: start, lt: end } },
      orderBy: { startsAt: "asc" },
    });

    const month = (m: number) =>
      events.filter((e) => monthIndex(e.startsAt) === m);

    return {
      success: true,
      data: {
        april: month(3),
        may: month(4),
        june: month(5),
        july: month(6),
        august: month(7),
        september: month(8),
        october: month(9),
      },
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}

export async function getWeeklyMatchesPublic(): Promise<
  ActionResult<WeeklyMatchupsPublic[]>
> {
  try {
    const yearResult = await getTwoManLeagueYear();
    if (!yearResult.success) throw new Error("No year found in site settings!");
    const targetYear = yearResult.data;
    const { start, end } = yearRangeUTC(targetYear);
    const todayStart = startOfTodayUTC();

    const events = await prisma.event.findMany({
      where: {
        isTwoManMatch: true,
        isChampionship: false,
        startsAt: { gte: start, lt: end },
      },
      orderBy: { leagueWeek: "asc" },
      select: {
        id: true,
        startsAt: true,
        leagueWeek: true,
        match: {
          select: {
            id: true,
            teams: {
              select: {
                twoManTeam: {
                  select: { number: true },
                },
              },
            },
          },
        },
      },
    });

    const data = events.map((event, index) => ({
      week: index + 1,
      completed: event.startsAt < todayStart,
      matchups: event.match
        .map((m) => {
          const nums = m.teams
            .map((t) => t.twoManTeam.number)
            .sort((a, b) => a - b);
          return {
            id: m.id,
            teamOne: nums[0],
            teamTwo: nums[1],
          };
        })
        .sort((a, b) => a.teamOne - b.teamOne),
    }));

    return { success: true, data, year: targetYear };
  } catch (err) {
    return { success: false, message: formatError(err) };
  }
}

export async function getTwoManTeamsStandingsPublic(): Promise<
  ActionResult<TwoManTeamStandingsPublic[]>
> {
  try {
    const yearResult = await getTwoManLeagueYear();
    if (!yearResult.success) throw new Error("No year found in site settings!");
    const targetYear = yearResult.data;
    const { start, end } = yearRangeUTC(targetYear);
    const todayStart = startOfTodayUTC();

    const events = await prisma.event.findMany({
      where: {
        isTwoManMatch: true,
        isChampionship: false,
        startsAt: { gte: start, lt: end },
      },
      orderBy: { leagueWeek: "asc" },
      select: {
        id: true,
        startsAt: true,
        match: {
          select: {
            teams: { select: { twoManTeamId: true, score: true } },
          },
        },
      },
    });

    const playedWeeks = new Set<number>();
    events.forEach((event, i) => {
      const anyScored = event.match.some((m) =>
        m.teams.some((t) => t.score > 0),
      );
      if (anyScored) playedWeeks.add(i + 1);
    });

    const scoreLookup = new Map<string, number>();
    for (const e of events) {
      for (const match of e.match) {
        for (const t of match.teams) {
          const key = `${e.id}::${t.twoManTeamId}`;
          scoreLookup.set(key, (scoreLookup.get(key) ?? 0) + t.score);
        }
      }
    }

    const teams = await prisma.twoManTeam.findMany({
      where: { active: true },
      select: {
        id: true,
        number: true,
        memberships: {
          where: { endDate: null },
          select: { golfer: { select: { firstName: true, lastName: true } } },
        },
      },
    });

    const data: TwoManTeamStandingsPublic[] = teams
      .filter(
        (team) => !team.memberships.some((m) => isPhantomGolfer(m.golfer)),
      )
      .map((team) => {
        const weeklyScores = events.map((e, i) => {
          const week = i + 1;
          const raw = scoreLookup.get(`${e.id}::${team.id}`) ?? 0;

          if (raw > 0) return { week, score: raw };
          if (e.startsAt < todayStart) return { week, score: "DNP" as const };
          return { week, score: null };
        });

        const total = computeTotal(weeklyScores, playedWeeks);

        return {
          id: team.id,
          number: team.number,
          golfers: team.memberships.map((m) => m.golfer),
          weeklyScores,
          total,
        };
      });

    data.sort((a, b) => b.total - a.total);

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

export async function updateEvent(event: UpdateEvent) {
  let timeString = String(event.time);
  timeString = String(`2000-01-01T${timeString}-05:00`);
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    const { id, date, time, ...rest } = updateEventSchema.parse(event);
    await prisma.event.update({
      where: { id },
      data: { ...rest, startsAt: zonedToUTC(date, time) },
    });

    revalidatePath("/admin/events");
    revalidatePublic("events", "teams", "scores");

    return {
      success: true,
      message: "Event updated successfully",
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}

export async function deleteEvent(id: string) {
  try {
    const admin = await requireAdminAction();
    if (!admin) throw new Error("You are not authorized!");
    await prisma.event.delete({ where: { id } });

    revalidatePath("/admin/events");
    revalidatePublic("events", "teams", "scores");

    return {
      success: true,
      message: "Event deleted successfully",
    };
  } catch (err) {
    return {
      success: false,
      message: formatError(err),
    };
  }
}
