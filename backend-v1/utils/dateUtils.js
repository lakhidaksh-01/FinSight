export const getStartOfDay = (date = new Date()) => {
  const result = new Date(date);

  result.setHours(0, 0, 0, 0);

  return result;
};

export const getEndOfDay = (date = new Date()) => {
  const result = new Date(date);

  result.setHours(23, 59, 59, 999);

  return result;
};

export const getStartOfMonth = (
  date = new Date()
) => {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    1
  );
};

export const getEndOfMonth = (
  date = new Date()
) => {
  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  );
};

export const getMonthRange = (
  year,
  month
) => {
  const startDate = new Date(
    year,
    month - 1,
    1
  );

  const endDate = new Date(
    year,
    month,
    0,
    23,
    59,
    59,
    999
  );

  return {
    startDate,
    endDate
  };
};

export const isValidTimeZone = (timeZone) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
};

export const getDatePartsInTimeZone = (
  date,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)])
  );

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
};

export const getZonedDateTime = (
  parts,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
) => {
  const target = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour || 0,
    parts.minute || 0,
    parts.second || 0,
    parts.millisecond || 0
  );
  let timestamp = target;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const observed = getDatePartsInTimeZone(new Date(timestamp), timeZone);
    const observedAsUtc = Date.UTC(
      observed.year,
      observed.month - 1,
      observed.day,
      observed.hour,
      observed.minute,
      observed.second
    );
    const adjustment = target - observedAsUtc;

    if (adjustment === 0) {
      break;
    }

    timestamp += adjustment;
  }

  return new Date(timestamp);
};

export const getMonthRangeInTimeZone = (
  reference = new Date(),
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
) => {
  const { year, month } = getDatePartsInTimeZone(reference, timeZone);

  return {
    startDate: getZonedDateTime({ year, month, day: 1 }, timeZone),
    endDate: getZonedDateTime(
      { year: month === 12 ? year + 1 : year, month: (month % 12) + 1, day: 1 },
      timeZone
    ),
  };
};