import { formatNumberWithDecimal } from "@/lib/utils";
import { z } from "zod";

// const currency = z
//   .string()
//   .refine(
//     (value) => /^\d+(\.\d{2})?$/.test(formatNumberWithDecimal(Number(value))),
//     "Price must have exactly two decimal places"
//   );
const threeCharError = " must be at least 3 characters";
const isRequiredError = " is required";
const nameString = z.string().min(1, "Name cannot be empty").trim();

const getYesterday = () => {
  let d = new Date(); // Gets the current date and time
  d.setDate(d.getDate() - 1); // Subtracts one day
  return d;
};

export const signInFormSchema = z.object({
  email: z.string().email("Invalid email address").trim(),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const signUpFormSchema = z
  .object({
    name: z.string().min(3, "Name must be at least 3 characters").trim(),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z
      .string()
      .min(6, "Confirmed password must be at least 6 characters."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const updateUserSchema = z.object({
  id: z.string().min(1, `ID${isRequiredError}`).trim(),
  role: z.string().min(1, `Role${isRequiredError}`).trim(),
  name: z.string().min(3, `Name${threeCharError}`).trim(),
  email: z.string().min(3, `Email${threeCharError}`).trim(),
});

export const createGolferSchema = z.object({
  firstName: nameString,
  lastName: nameString,
  hci: z.number({ message: "HCI must be a number!" }),
  // new changes, remove twoManTeam
  // twoManTeam: z.string().uuid("Must be a valid UUID!").trim().optional(),
  active: z.boolean().optional(),
});

export const updateGolferSchema = z.object({
  id: z.string().min(1, `ID${isRequiredError}`).trim(),
  firstName: nameString,
  lastName: nameString,
  hci: z.coerce.number({ message: "HCI must be a number!" }),
  active: z.boolean({ message: `Active status${isRequiredError}` }),
});

export const createTwoManTeamSchema = z.object({
  golferOneID: z.string().min(1, `ID${isRequiredError}`).uuid().trim(),
  golferTwoID: z.string().min(1, `ID${isRequiredError}`).uuid().trim(),
});

export const createMatchSchema = z.object({
  eventID: z.string().min(1, `ID${isRequiredError}`).uuid().trim(),
  twoManTeamOneID: z.string().min(1, `ID${isRequiredError}`).uuid().trim(),
  twoManTeamTwoID: z.string().min(1, `ID${isRequiredError}`).uuid().trim(),
});

export const createEventSchema = z.object({
  // date: z
  //   .date()
  //   .min(getYesterday(), { message: "Date cannot be in the past." }),
  // time: z.date(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date is required."),
  time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Time is required."),
  location: z.string().min(1, `Location${isRequiredError}`).trim(),
  description: z.string().min(1, `Description${isRequiredError}`).trim(),
  leagueWeek: z.coerce.number().min(1, `League Week${isRequiredError}`),
  isTwoManMatch: z.boolean({ message: `Two Man Match${isRequiredError}` }),
  isChampionship: z.boolean({
    message: `Club Championship${isRequiredError}`,
  }),
});

const playerName = z
  .string()
  .trim()
  .max(60, "Names must be 60 characters or fewer");

export const eventRegisterSchema = z.object({
  player1: playerName.min(1, `Player 1${isRequiredError}`),
  player2: playerName,
  player3: playerName,
  player4: playerName,
  comment: z
    .string()
    .trim()
    .max(1000, "Comments must be 1000 characters or fewer"),
});

export const updateEventSchema = z.object({
  id: z.string().min(1, `ID${isRequiredError}`).trim(),
  date: z.string(),
  time: z.string(),
  location: z.string().min(1, `Location${isRequiredError}`).trim(),
  description: z.string().min(1, `Description${isRequiredError}`).trim(),
  leagueWeek: z.coerce.number({ message: `League Week${isRequiredError}` }),
  isTwoManMatch: z.boolean({ message: `Two Man Match${isRequiredError}` }),
  isChampionship: z.boolean({
    message: `Club Championship${isRequiredError}`,
  }),
});

export const createScoreSchema = z.object({
  eventId: z.string().min(1, `Event ID${isRequiredError}`),
  golferId: z.string().min(1, `Golfer ID${isRequiredError}`),
  score: z.coerce.number({ message: `Score${isRequiredError}` }),
  birdies: z.coerce.number({ message: `Birdies${isRequiredError}` }),
  snowmen: z.coerce.number({ message: `Snowmen${isRequiredError}` }),
  closestToPinFeet: z.preprocess((value) => {
    if (value === "" || value === undefined || value === null) {
      return null;
    }
    if (typeof value === "string") {
      return Number(value);
    }
    return value;
  }, z.number().nullable()),
  closestToPinInches: z.preprocess((value) => {
    if (value === "" || value === undefined || value === null) {
      return null;
    }
    if (typeof value === "string") {
      return Number(value);
    }
    return value;
  }, z.number().nullable()),
});

export const updateScoreSchema = z.object({
  id: z.string().min(1, `ID${isRequiredError}`).trim(),
  eventId: z.string().min(1, `Event ID${isRequiredError}`),
  score: z.coerce.number({ message: `Score${isRequiredError}` }),
  birdies: z.coerce.number({ message: `Birdies${isRequiredError}` }),
  snowmen: z.coerce.number({ message: `Snowmen${isRequiredError}` }),
  closestToPinFeet: z.preprocess((value) => {
    if (value === "" || value === undefined || value === null) {
      return null;
    }
    if (typeof value === "string") {
      return Number(value);
    }
    return value;
  }, z.number().nullable()),
  closestToPinInches: z.preprocess((value) => {
    if (value === "" || value === undefined || value === null) {
      return null;
    }
    if (typeof value === "string") {
      return Number(value);
    }
    return value;
  }, z.number().nullable()),
});

export const updateMatchupSchema = z.object({
  eventId: z.string().min(1, `Event ID${isRequiredError}`).trim(),
  matchupOneId: z.string().min(1, `MatchupOne ID${isRequiredError}`).trim(),
  matchupTwoId: z.string().min(1, `MatchupTwo ID${isRequiredError}`).trim(),
  matchupOneScore: z.coerce.number({
    message: `MatchupOne Score${isRequiredError}`,
  }),
  matchupTwoScore: z.coerce.number({
    message: `MatchupTwo Score${isRequiredError}`,
  }),
});

export const updateTwoManTeamSchema = z.object({
  teamId: z.string().min(1, `Team ID${isRequiredError}`).trim(),
  number: z.coerce.number({ message: `Team Number${isRequiredError}` }),
});

export const updateImageSchema = z.object({
  id: z.string().min(1, `Image ID${isRequiredError}`).trim(),
  displayed: z.boolean({ message: `Displayed status${isRequiredError}` }),
  isHomeSplash: z.boolean({
    message: `isHomeSplash status${isRequiredError}`,
  }),
  isScheduleSplash: z.boolean({
    message: `isScheduleSplash status${isRequiredError}`,
  }),
  isWeeklyScoresSplash: z.boolean({
    message: `isWeeklyScoresSplash status${isRequiredError}`,
  }),
  isScoringAveragesSplash: z.boolean({
    message: `isScoringAveragesSplash status${isRequiredError}`,
  }),
  isTwoManLeagueSplash: z.boolean({
    message: `isTwoManLeagueSplash status${isRequiredError}`,
  }),
  isClubChampionshipSplash: z.boolean({
    message: `isClubChampionshipSplash status${isRequiredError}`,
  }),
  isContestsSplash: z.boolean({
    message: `isContestsSplash status${isRequiredError}`,
  }),
  isVideoOfTheWeek: z.boolean({
    message: `isVideoOfTheWeek status${isRequiredError}`,
  }),
  isTwoManChamps: z.boolean({
    message: `isTwoManChamps status${isRequiredError}`,
  }),
  isBpgcTv: z.boolean({ message: `isBpgcTv status${isRequiredError}` }),
});

export const updateSiteSettingsSchema = z.object({
  id: z.string().min(1, `ID${isRequiredError}`).trim(),
  bpgcNews: z
    .string({ message: "BPGC News must be a string!" })
    .trim()
    .optional(),
  leagueYear: z.coerce
    .number({ message: "League Year must be a number!" })
    .min(4, `Year${isRequiredError} and must be 4 digits!`),
  clubChampionshipYear: z.coerce
    .number({
      message: "CC Year must be a number!",
    })
    .min(4, `Year${isRequiredError}`),
  twoManLeagueYear: z.coerce
    .number({
      message: "Two-Man League Year must be a number!",
    })
    .min(4, `Year${isRequiredError}`),
});
