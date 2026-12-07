export type NavKey = "home" | "problems" | "results" | "organisers";

export const NAV_LINKS: { key: NavKey; href: string; label: string; mobileLabel: string }[] = [
  { key: "home", href: "/", label: "Home", mobileLabel: "Home" },
  { key: "problems", href: "/problem-statements", label: "Problem Statements", mobileLabel: "Problem statements" },
  { key: "results", href: "/results", label: "Last Year’s Results", mobileLabel: "Last year’s results" },
  { key: "organisers", href: "/organisers", label: "Organisers", mobileLabel: "Organisers" },
];

export const RULEBOOK_URL = "/files/sahyog-rulebook.pdf";

export const SOCIALS = [
  { key: "instagram", label: "Instagram", href: "https://www.instagram.com/swb_iitg/" },
  { key: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/" },
  { key: "discord", label: "Discord", href: "https://discord.com/" },
  { key: "mail", label: "Email", href: "mailto:swb@iitg.ac.in" },
] as const;
