import type { Metadata } from "next";
import ExperienceLanding from "@/components/experience/ExperienceLanding";
import ExperienceShell from "@/components/experience/ExperienceShell";
import { getExperienceHomeData } from "./experience/data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "ShineBride | اکسسوری لوکس عروس",
  description: "اکسسوری عروس و محصولات ShineBride با تجربه‌ای سینمایی و لوکس.",
};

export default async function Home() {
  const experienceData = await getExperienceHomeData();
  return (
    <ExperienceShell>
      <ExperienceLanding {...experienceData} />
    </ExperienceShell>
  );
}
