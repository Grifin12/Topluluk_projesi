import type { Metadata } from "next";
import { HakkimizdaContent } from "@/components/SiteContentPages";

export const metadata: Metadata = {
  title: "Hakkımızda",
};

export default function HakkimizdaPage() {
  return <HakkimizdaContent />;
}
