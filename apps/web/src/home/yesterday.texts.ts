import type { HomeDish } from "./home-dishes";

export const yesterdayTexts = {
  title: "Gårdagens middag",
  ask: ({ title }: HomeDish) => `I går: ${title}. Blev den inte av?`,
  eaten: "Vi åt den",
  move: "Flytta",
  firstFree: "Första lediga dagen",
  moved: "Rätten är flyttad",
  dayIsTaken: "Dagen har blivit upptagen. Rätten är inte flyttad.",
  movedToNextWeek: "Rätten ligger i nästa vecka, och varorna på den veckans lista. Markera det ni redan har hemma.",
  isInNextWeek: "Rätten finns redan i nästa vecka",
  isInBothWeeks: "Rätten ligger i nästa vecka, men gick inte att ta bort från i går",
};
