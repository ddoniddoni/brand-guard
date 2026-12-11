const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

export function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

const shortDateTimeFormatter = new Intl.DateTimeFormat("ko-KR", {
  day: "numeric",
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
  month: "short",
});

/** "12월 10일 14:05" — for dense lists where the year is implied. */
export function formatShortDateTime(value: string) {
  return shortDateTimeFormatter.format(new Date(value));
}
