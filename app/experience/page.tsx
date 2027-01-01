import type { Metadata } from "next";
import ExperienceLanding from "@/components/experience/ExperienceLanding";
import { getExperienceHomeData } from "./data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "تجربه سینمایی | ShineBride",
  description: "نگاهی تازه به جهان ShineBride.",
};

export default async function ExperiencePage() {
  const experienceData = await getExperienceHomeData();

  return <ExperienceLanding {...experienceData} />;
}
