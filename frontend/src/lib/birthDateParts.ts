export type BirthDateParts = {
  day: string;
  month: string;
  year: string;
};

export type MonthOption = {
  value: string;
  label: string;
};

export const MONTH_OPTIONS_EN: readonly MonthOption[] = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

export const MONTH_OPTIONS_NL: readonly MonthOption[] = [
  { value: "01", label: "januari" },
  { value: "02", label: "februari" },
  { value: "03", label: "maart" },
  { value: "04", label: "april" },
  { value: "05", label: "mei" },
  { value: "06", label: "juni" },
  { value: "07", label: "juli" },
  { value: "08", label: "augustus" },
  { value: "09", label: "september" },
  { value: "10", label: "oktober" },
  { value: "11", label: "november" },
  { value: "12", label: "december" },
];

export const MONTH_OPTIONS_ES: readonly MonthOption[] = [
  { value: "01", label: "enero" },
  { value: "02", label: "febrero" },
  { value: "03", label: "marzo" },
  { value: "04", label: "abril" },
  { value: "05", label: "mayo" },
  { value: "06", label: "junio" },
  { value: "07", label: "julio" },
  { value: "08", label: "agosto" },
  { value: "09", label: "septiembre" },
  { value: "10", label: "octubre" },
  { value: "11", label: "noviembre" },
  { value: "12", label: "diciembre" },
];

export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return 0;
  }
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parseIsoBirthDate(iso: string): BirthDateParts {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || "").trim());
  if (!m) return { day: "", month: "", year: "" };
  const yearNum = Number(m[1]);
  const monthNum = Number(m[2]);
  const dayNum = Number(m[3]);
  if (yearNum < 1800 || yearNum > 2100 || monthNum < 1 || monthNum > 12) {
    return { day: "", month: "", year: "" };
  }
  if (dayNum < 1 || dayNum > daysInMonth(yearNum, monthNum)) {
    return { day: "", month: "", year: "" };
  }
  return {
    day: m[3],
    month: m[2],
    year: m[1],
  };
}

export function buildIsoBirthDate(day: string, month: string, year: string): string {
  const dClean = (day || "").replace(/\D/g, "");
  const mClean = (month || "").replace(/\D/g, "");
  const yClean = (year || "").replace(/\D/g, "");
  if (!dClean || !mClean || yClean.length !== 4) return "";
  const y = Number(yClean);
  const m = Number(mClean);
  const d = Number(dClean);
  if (y < 1800 || y > 2100) return "";
  if (m < 1 || m > 12) return "";
  const maxDay = daysInMonth(y, m);
  if (d < 1 || d > maxDay) return "";
  return `${yClean}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function isInvalidCompleteBirthDate(day: string, month: string, year: string): boolean {
  const dTrim = (day || "").trim();
  const mTrim = (month || "").trim();
  const yTrim = (year || "").trim();
  if (!dTrim || !mTrim || yTrim.length !== 4) return false;
  return buildIsoBirthDate(dTrim, mTrim, yTrim) === "";
}
