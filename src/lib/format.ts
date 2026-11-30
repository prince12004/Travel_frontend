import { format, parseISO } from "date-fns";

export const formatDate = (iso: string, pattern = "d MMM yyyy") => format(parseISO(iso), pattern);
export const toIsoDate = (date: Date) => format(date, "yyyy-MM-dd");
export const minutesToDuration = (minutes: number) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
