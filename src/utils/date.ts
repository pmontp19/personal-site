/** Strip file extension from legacy content collection entry.id to get URL slug */
export const getSlug = (id: string) => id.replace(/\.[^.]+$/, "");

const defaultOptions = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
} as const;

const defaultFormatter = new Intl.DateTimeFormat("ca-ES", {
  timeZone: "UTC",
  ...defaultOptions,
});

export const formatDate = (
  date: Date,
  options: Intl.DateTimeFormatOptions = defaultOptions,
  locale: string = "ca-ES",
): string => {
  const dateObj = date instanceof Date ? date : new Date(date);
  // les dates de les col·leccions són mitjanit UTC: formatar-les en UTC
  if (
    options === defaultOptions &&
    locale === "ca-ES" &&
    !Number.isNaN(dateObj.getTime())
  ) {
    return defaultFormatter.format(dateObj);
  }
  return dateObj.toLocaleDateString(locale, { timeZone: "UTC", ...options });
};
