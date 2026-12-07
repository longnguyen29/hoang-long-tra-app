"use client";
import HouseHome from "@/components/public/HouseHome";
import { useLocale } from "@/components/i18n/LocaleProvider";

// The national homepage is Vietnamese-first. Visitors who switched the site to
// English keep the existing English house page, exactly as before.
export default function HomeLocaleGate({ children }) {
  const { locale } = useLocale();
  return locale === "en" ? <HouseHome/> : children;
}
