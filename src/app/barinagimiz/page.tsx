import type { Metadata } from "next";
import { BarinagimizContent } from "@/components/SiteContentPages";

export const metadata: Metadata = {
  title: "Barınağımız & Yaşam Alanı",
};

export default function BarinagimizPage() {
  return <BarinagimizContent />;
}
