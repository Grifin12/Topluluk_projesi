import type { Metadata } from "next";
import { HesabimClient } from "@/components/HesabimClient";

export const metadata: Metadata = {
  title: "Hesabım & Başvuru Takibi",
  description:
    "Sahiplendirme başvurularınızı, ilan taleplerinizi, erişilebilirlik ayarlarınızı ve KVKK veri haklarınızı yönetin.",
};

export default function HesabimPage() {
  return <HesabimClient />;
}
