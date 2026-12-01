import { TableRow, TableCell } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Event } from "@/types";
import { APP_TZ } from "@/lib/constants";
import { formatEventTime, startOfTodayUTC } from "@/lib/datetime";

interface PropTypes {
  events: Event[];
}

const EventScheduleMonths = ({ events }: PropTypes) => {
  const todayStart = startOfTodayUTC();
  return (
    <>
      {events.map((event) => {
        const month = event.startsAt.toLocaleDateString("en-US", {
          month: "long",
          timeZone: APP_TZ,
        });
        const day = event.startsAt.toLocaleDateString("en-US", {
          day: "2-digit",
          timeZone: APP_TZ,
        });
        return (
          <TableRow
            className={cn(
              "border-none text-white",
              `${!event.isTwoManMatch && !event.isChampionship ? "text-blue-300/75" : ""}`,
              `${event.isChampionship && !event.isTwoManMatch ? "text-orange-400/80" : ""}`,
              `${event.startsAt < todayStart ? "text-gray-400" : ""}`,
            )}
            key={event.id}
          >
            <TableCell className="text-[1.11em] md:font-semibold py-0 px-0 md:text-lg md:pl-0 md:pr-4">
              {month} {day}
              {`${event.isTwoManMatch && event.isChampionship ? "*" : ""}`}
            </TableCell>
            <TableCell className="text-[1.1em] md:font-semibold py-0 px-0 md:px-5 md:text-lg">
              {formatEventTime(event.startsAt)}
            </TableCell>
            <TableCell className="text-[1.1em] md:font-semibold py-0 px-0 md:px-5 md:text-lg">
              {event.location}
            </TableCell>
            <TableCell className="hidden text-[1.1em] md:font-semibold py-0 px-0 md:pr-5 md:pl-8 md:table-cell md:text-lg">
              {event.description}
            </TableCell>
          </TableRow>
        );
      })}
    </>
  );
};

export default EventScheduleMonths;
