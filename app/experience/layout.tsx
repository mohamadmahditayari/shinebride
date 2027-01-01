import type { ReactNode } from "react";
import type { Metadata } from "next";
import ExperienceShell from "@/components/experience/ExperienceShell";

export const metadata: Metadata = {
  title: {
    default: "فروشگاه سینمایی ShineBride",
    template: "%s | ShineBride",
  },
};

export default function ExperienceLayout({ children }: { children: ReactNode }) {
  return <ExperienceShell>{children}</ExperienceShell>;
}
