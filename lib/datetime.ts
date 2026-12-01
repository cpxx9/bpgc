import { DateTime } from "luxon";
import { APP_TZ } from "@/lib/constants";

export function zonedToUTC(date: string, time: string): Date {
  const dateTime = DateTime.fromISO(`${date}T${time}`, { zone: APP_TZ });
  if (!dateTime.isValid) throw new Error("Invalid date or time.");
  return dateTime.toUTC().toJSDate();
}

export function dateTimeFormParts(date: Date) {
  const dateTime = DateTime.fromJSDate(date, { zone: APP_TZ });
  return {
    date: dateTime.toFormat("yyyy-MM-dd"),
    time: dateTime.toFormat("HH:mm"),
  };
}

export function yearRangeUTC(year: number) {
  const start = DateTime.fromObject(
    { year, month: 1, day: 1 },
    { zone: APP_TZ },
  );
  return {
    start: start.toUTC().toJSDate(),
    end: start.plus({ years: 1 }).toUTC().toJSDate(),
  };
}

export const monthIndex = (date: Date) =>
  DateTime.fromJSDate(date, { zone: APP_TZ }).month - 1;

export const formatEventDate = (date: Date) =>
  date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: APP_TZ,
  });

export const formatEventTime = (date: Date) =>
  date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: APP_TZ,
  });

export const startOfTodayUTC = () =>
  DateTime.now().setZone(APP_TZ).startOf("day").toUTC().toJSDate();
