import EventSchedule from "@/components/schedule/event-schedule";
import BackgroundImage from "@/components/shared/background-image";
import EventScheduleSkeleton from "@/components/skeletons/event-schedule-skeleton";
import { Metadata } from "next";
import { Suspense } from "react";

export const revalidate = 900;

export const metadata: Metadata = {
  title: "Schedule",
  description: `View the schedule for the ${new Date().getFullYear()} BPGC season. `,
};

const SchedulePage = () => {
  return (
    <div className="min-h-[100%] flex justify-center items-start p-1 md:p-8 relative">
      <BackgroundImage page="schedule" />
      <div className="bg-slate-500/90 p-2">
        <Suspense fallback={<EventScheduleSkeleton />}>
          <EventSchedule />
        </Suspense>
        <ul className="mt-5">
          <li className="text-white">
            <i>- Two man Match</i>
          </li>
          <li className="text-white">
            <i>* Two Man Playoff Rounds</i>
          </li>
          <li className="text-blue-300/75">
            <i>- Special Event!</i>
          </li>
          <li className="text-orange-400/80">
            <i>- Club Championship</i>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default SchedulePage;
