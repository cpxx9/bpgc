import { z } from "zod";

const required = (label: string) => `${label} is required`;

const uuid = (
  message = "Something went wrong identifying this record. Refresh and try again.",
) => z.string({ message }).trim().uuid(message);

export const idSchema = uuid();

const name = (label: string, min = 1, max = 50) =>
  z
    .string({ message: required(label) })
    .trim()
    .min(
      min,
      min === 1
        ? required(label)
        : `${label} must be at least ${min} characters`,
    )
    .max(max, `${label} must be ${max} characters or fewer`);

const shortText = (label: string, max = 200) =>
  z
    .string({ message: required(label) })
    .trim()
    .min(1, required(label))
    .max(max, `${label} must be ${max} characters or fewer`);

const email = (label = "Email") =>
  z
    .string({ message: required(label) })
    .trim()
    .min(1, required(label))
    .email("Enter a valid email address, like name@example.com");

const year = (label: string) =>
  z.coerce
    .number({ message: `${label} must be a number, like 2027` })
    .int(`${label} must be a whole year, like 2027`)
    .min(2024, `${label} must be 2024 or later`)
    .max(2100, `${label} must be 2100 or earlier`);

const wholeNumber = (label: string, min: number, max: number) =>
  z.coerce
    .number({ message: `${label} must be a number` })
    .int(`${label} must be a whole number`)
    .min(
      min,
      min === 0
        ? `${label} can't be negative`
        : `${label} must be at least ${min}`,
    )
    .max(max, `${label} must be ${max} or less`);

const flag = (label: string) =>
  z.boolean({ message: `${label} must be checked or unchecked` });

const date = z
  .string({ message: required("Date") })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

const time = z
  .string({ message: required("Time") })
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Pick a tee time");

export const signInFormSchema = z.object({
  email: email(),
  password: z
    .string({ message: required("Password") })
    .min(1, required("Password"))
    .max(200, "Password is too long"),
});

export const signUpFormSchema = z
  .object({
    name: name("Name", 3, 100),
    email: email(),
    password: z
      .string({ message: required("Password") })
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be 72 characters or fewer"),
    confirmPassword: z
      .string({ message: "Please confirm the password" })
      .min(1, "Please confirm the password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const updateUserSchema = z.object({
  id: uuid(),
  role: z.enum(["admin", "user"], { message: "Choose a role: Admin or User" }),
  name: name("Name", 3, 100),
  email: email(),
});

const hci = z.coerce
  .number({ message: "Handicap index must be a number, like 12.4" })
  .min(-10, "Handicap index must be -10 or higher")
  .max(54, "Handicap index must be 54 or lower");

export const createGolferSchema = z.object({
  firstName: name("First name"),
  lastName: name("Last name"),
  hci,
  active: flag("Active").optional(),
});

export const updateGolferSchema = z.object({
  id: uuid(),
  firstName: name("First name"),
  lastName: name("Last name"),
  hci,
  active: flag("Active"),
});

export const createTwoManTeamSchema = z
  .object({
    golferOneID: uuid("Choose the first golfer"),
    golferTwoID: uuid("Choose the second golfer"),
  })
  .refine((d) => d.golferOneID !== d.golferTwoID, {
    message: "A team needs two different golfers",
    path: ["golferTwoID"],
  });

export const updateTwoManTeamSchema = z.object({
  teamId: uuid(),
  number: wholeNumber("Team number", 1, 999),
});

const leagueWeek = wholeNumber("League week", 1, 60);

const eventFields = {
  date,
  time,
  location: shortText("Location"),
  description: shortText("Description"),
  leagueWeek,
  isTwoManMatch: flag("Two-man match"),
  isChampionship: flag("Club championship"),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z.object({ id: uuid(), ...eventFields });

export const createMatchSchema = z
  .object({
    eventID: uuid("Choose an event"),
    twoManTeamOneID: uuid("Choose the first team"),
    twoManTeamTwoID: uuid("Choose the second team"),
  })
  .refine((d) => d.twoManTeamOneID !== d.twoManTeamTwoID, {
    message: "A team can't play itself. Choose two different teams",
    path: ["twoManTeamTwoID"],
  });

const optionalNumber = (label: string, max: number, maxMessage: string) =>
  z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? null : Number(v)),
    z
      .number({ message: `${label} must be a number` })
      .min(0, `${label} can't be negative`)
      .max(max, maxMessage)
      .nullable(),
  );

const scoreFields = {
  score: wholeNumber("Score", 1, 200),
  birdies: wholeNumber("Birdies", 0, 18),
  snowmen: wholeNumber("Snowmen", 0, 18),
  closestToPinFeet: optionalNumber("Feet", 999, "Feet must be 999 or less"),
  closestToPinInches: optionalNumber(
    "Inches",
    11.99,
    "Inches must be less than 12. Add a foot instead",
  ),
};

export const createScoreSchema = z.object({
  eventId: uuid(),
  golferId: uuid(),
  ...scoreFields,
});

export const updateScoreSchema = z.object({
  id: uuid(),
  eventId: uuid(),
  ...scoreFields,
});

export const MATCH_TOTAL_POINTS = 21;

const matchPoints = (label: string) =>
  z.coerce
    .number({ message: `${label} must be a number` })
    .min(0, `${label} can't be negative`)
    .max(
      MATCH_TOTAL_POINTS,
      `${label} can't be more than ${MATCH_TOTAL_POINTS}`,
    )
    .refine(
      (n) => Number.isInteger(n * 2),
      `${label} must be a whole or half point, like 10 or 10.5`,
    );

export const updateMatchupSchema = z
  .object({
    eventId: uuid(),
    matchupOneId: uuid(),
    matchupTwoId: uuid(),
    matchupOneScore: matchPoints("Team one's points"),
    matchupTwoScore: matchPoints("Team two's points"),
  })
  .refine((d) => d.matchupOneScore + d.matchupTwoScore === MATCH_TOTAL_POINTS, {
    message: `Points must add up to ${MATCH_TOTAL_POINTS} (a tie is ${MATCH_TOTAL_POINTS / 2}–${MATCH_TOTAL_POINTS / 2})`,
    path: ["matchupTwoScore"],
  });

const playerName = z
  .string()
  .trim()
  .max(60, "Player names must be 60 characters or fewer");

export const eventRegisterSchema = z.object({
  player1: playerName.min(1, "Enter at least one player's name"),
  player2: playerName,
  player3: playerName,
  player4: playerName,
  comment: z
    .string()
    .trim()
    .max(1000, "Comments must be 1000 characters or fewer"),
});

export const updateImageSchema = z.object({
  id: uuid(),
  displayed: flag("Show in gallery"),
  isHomeSplash: flag("Home page background"),
  isScheduleSplash: flag("Schedule background"),
  isWeeklyScoresSplash: flag("Weekly scores background"),
  isScoringAveragesSplash: flag("Scoring averages background"),
  isTwoManLeagueSplash: flag("Two-man league background"),
  isClubChampionshipSplash: flag("Club championship background"),
  isContestsSplash: flag("Contests background"),
  isVideoOfTheWeek: flag("Video of the week"),
  isTwoManChamps: flag("Two-man champs"),
  isBpgcTv: flag("BPGC TV"),
});

export const updateSiteSettingsSchema = z.object({
  id: uuid(),
  bpgcNews: z
    .string({ message: "BPGC News must be text" })
    .trim()
    .max(2000, "BPGC News must be 2000 characters or fewer")
    .optional(),
  leagueYear: year("League year"),
  clubChampionshipYear: year("Club championship year"),
  twoManLeagueYear: year("Two-man league year"),
});
