import { FranchiseCode } from "./types";

export interface FranchiseInfo {
  code: FranchiseCode;
  name: string;
  shortName: string;
  city: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textOnPrimary: string;
  pattern: "stripes" | "diagonal" | "chevron" | "sidepanel" | "hoops";
  tagline: string;
  titles: number;
}

export const FRANCHISES: FranchiseInfo[] = [
  {
    code: "CSK",
    name: "Chennai Super Kings",
    shortName: "Super Kings",
    city: "Chennai",
    primaryColor: "#FDB913",
    secondaryColor: "#0052A5",
    accentColor: "#FFE066",
    textOnPrimary: "#0A1931",
    pattern: "sidepanel",
    tagline: "Whistle Podu",
    titles: 5,
  },
  {
    code: "MI",
    name: "Mumbai Indians",
    shortName: "Indians",
    city: "Mumbai",
    primaryColor: "#004BA0",
    secondaryColor: "#D1AB3E",
    accentColor: "#2563EB",
    textOnPrimary: "#FFFFFF",
    pattern: "stripes",
    tagline: "Duniya Hila Denge",
    titles: 5,
  },
  {
    code: "RCB",
    name: "Royal Challengers Bengaluru",
    shortName: "Royal Challengers",
    city: "Bengaluru",
    primaryColor: "#EC1C24",
    secondaryColor: "#111111",
    accentColor: "#D4AF37",
    textOnPrimary: "#FFFFFF",
    pattern: "diagonal",
    tagline: "Play Bold",
    titles: 0,
  },
  {
    code: "KKR",
    name: "Kolkata Knight Riders",
    shortName: "Knight Riders",
    city: "Kolkata",
    primaryColor: "#3A225D",
    secondaryColor: "#B3A123",
    accentColor: "#F3D34A",
    textOnPrimary: "#FFFFFF",
    pattern: "chevron",
    tagline: "Korbo Lorbo Jeetbo",
    titles: 3,
  },
  {
    code: "SRH",
    name: "Sunrisers Hyderabad",
    shortName: "Sunrisers",
    city: "Hyderabad",
    primaryColor: "#FF822A",
    secondaryColor: "#1B1B1B",
    accentColor: "#FFB347",
    textOnPrimary: "#111111",
    pattern: "chevron",
    tagline: "Rise Up To Every Challenge",
    titles: 1,
  },
  {
    code: "RR",
    name: "Rajasthan Royals",
    shortName: "Royals",
    city: "Jaipur",
    primaryColor: "#EA1A85",
    secondaryColor: "#254AA5",
    accentColor: "#FF70B8",
    textOnPrimary: "#FFFFFF",
    pattern: "diagonal",
    tagline: "Halla Bol",
    titles: 1,
  },
  {
    code: "DC",
    name: "Delhi Capitals",
    shortName: "Capitals",
    city: "New Delhi",
    primaryColor: "#004C93",
    secondaryColor: "#EF1B23",
    accentColor: "#38BDF8",
    textOnPrimary: "#FFFFFF",
    pattern: "stripes",
    tagline: "Roar Macha",
    titles: 0,
  },
  {
    code: "PBKS",
    name: "Punjab Kings",
    shortName: "Kings",
    city: "Mohali",
    primaryColor: "#DD1F2D",
    secondaryColor: "#C0C5CE",
    accentColor: "#FDE047",
    textOnPrimary: "#FFFFFF",
    pattern: "sidepanel",
    tagline: "Sadda Punjab",
    titles: 0,
  },
  {
    code: "GT",
    name: "Gujarat Titans",
    shortName: "Titans",
    city: "Ahmedabad",
    primaryColor: "#1B2133",
    secondaryColor: "#B89D5C",
    accentColor: "#E5C97B",
    textOnPrimary: "#FFFFFF",
    pattern: "hoops",
    tagline: "Aava De",
    titles: 1,
  },
  {
    code: "LSG",
    name: "Lucknow Super Giants",
    shortName: "Super Giants",
    city: "Lucknow",
    primaryColor: "#00A99D",
    secondaryColor: "#F26522",
    accentColor: "#38BDF8",
    textOnPrimary: "#FFFFFF",
    pattern: "hoops",
    tagline: "Ab Apni Baari Hai",
    titles: 0,
  },
];

export const FRANCHISE_MAP: Record<FranchiseCode, FranchiseInfo> = FRANCHISES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<FranchiseCode, FranchiseInfo>
);

export const FRANCHISE_CODES: FranchiseCode[] = FRANCHISES.map((f) => f.code);
