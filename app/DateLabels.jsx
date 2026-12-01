"use client";

import { useEffect, useState } from "react";

const TIME_ZONE = "Asia/Jakarta";

export function getIndonesiaDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return { year: Number(values.year), month: Number(values.month) - 1, day: Number(values.day) };
}

function useIndonesiaNow() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function TodayDate({ className }) {
  const now = useIndonesiaNow();
  if (!now) return null;
  const value = new Intl.DateTimeFormat("id-ID", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
  return <time className={className} dateTime={now.toISOString()}>{value}</time>;
}

export function CurrentWeekLabel() {
  const now = useIndonesiaNow();
  if (!now) return null;
  const { year, month, day } = getIndonesiaDateParts(now);
  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    timeZone: TIME_ZONE,
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(year, month, day, 12)));
  return <>Minggu ke-{Math.ceil(day / 7)} {monthLabel}</>;
}

export function getRecentMonthLabels(count = 3, date = new Date()) {
  const { year, month } = getIndonesiaDateParts(date);
  return Array.from({ length: count }, (_, index) => {
    const offset = count - index - 1;
    const monthDate = new Date(Date.UTC(year, month - offset, 15, 12));
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: TIME_ZONE,
      month: "long",
      year: "numeric",
    }).format(monthDate);
  });
}
