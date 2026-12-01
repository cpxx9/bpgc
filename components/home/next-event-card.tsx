import { getNextEvent } from "@/lib/actions/event.actions";
import { formatEventDate, formatEventTime } from "@/lib/datetime";

const NextEventCard = async () => {
  // Uncomment for delay to test suspense layout
  // await new Promise((resolve) => setTimeout(resolve, 3000));

  const { data: event } = await getNextEvent();
  if (!event) {
    return (
      <>
        <h3 className="text-3xl sm:text-4xl font-black tracking-[0.1em] sm:tracking-[0.2em] text-center mb-4 text-yellow-300 break-words">
          No event scheduled yet...
        </h3>
        <h4 className="text-2xl font-extrabold text-[rgb(247,154,14)]">
          Check back soon!
        </h4>
      </>
    );
  } else {
    const checkIn = new Date(event.startsAt.getTime() - 30 * 60 * 1000);
    checkIn.setMinutes(checkIn.getMinutes() - 30);
    return (
      <>
        <h3 className="text-4xl font-black tracking-[0.2em] text-center mb-4 text-yellow-300text-3xl sm:text-4xl font-black tracking-[0.1em] sm:tracking-[0.2em] text-center mb-4 text-yellow-300 break-words">
          {event.description.toUpperCase()}
        </h3>
        <h4 className="text-2xl font-extrabold text-[rgb(247,154,14)]">
          DATE: {formatEventDate(event.startsAt)}
        </h4>
        <h4 className="text-2xl font-extrabold text-[rgb(247,154,14)]">
          COURSE: {event.location.toUpperCase()}
        </h4>
        <h4 className="text-2xl font-extrabold text-[rgb(247,154,14)]">
          CHECK-IN: {formatEventTime(checkIn)}
        </h4>
        <h4 className="text-2xl font-extrabold text-[rgb(247,154,14)]">
          1ST TEE TIME: {formatEventTime(event.startsAt)}
        </h4>
        <h4 className="text-xl font-extrabold text-blue-300 underline hover:text-blue-300/75">
          <a target="_blank" href="https://www.nbcconnecticut.com/weather/">
            WEATHER FORECAST (CLICK HERE)
          </a>
        </h4>
      </>
    );
  }
};

export default NextEventCard;
