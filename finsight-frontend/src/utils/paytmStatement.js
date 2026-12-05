import * as XLSX from "xlsx";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from "../constants/categories.js";

const SHEET_NAME = "Passbook Payment History";
const REQUIRED_HEADERS = ["Amount", "Date", "Tags"];

const EXPENSE_TAG_CATEGORIES = {
  food: "Food",
  groceries: "Food",
  dining: "Food",
  services: "Bills",
  "bill payments": "Bills",
  bills: "Bills",
  utilities: "Bills",
  shopping: "Shopping",
  travel: "Travel",
  medical: "Health",
  health: "Health",
  education: "Education",
  entertainment: "Entertainment",
  subscriptions: "Subscriptions",
  "money transfer": "Other",
  miscellaneous: "Other",
};

const INCOME_TAG_CATEGORIES = {
  salary: "Salary",
  freelance: "Freelance",
  business: "Business",
  investment: "Investment",
  bonus: "Bonus",
  gift: "Gift",
};

const normalizeText = (value) =>
  String(value ?? "")
    .replace(/^#/, "")
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();

const formatDateParts = (year, month, day, rowNumber) => {
  const date = new Date(year, month - 1, day);

  if (
    !year ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new Error(`Invalid Date on spreadsheet row ${rowNumber}.`);
  }

  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const parseDate = (value, rowNumber, date1904) => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatDateParts(
      value.getFullYear(),
      value.getMonth() + 1,
      value.getDate(),
      rowNumber
    );
  }

  if (typeof value === "number") {
    const parts = XLSX.SSF.parse_date_code(value, { date1904 });

    if (parts) {
      return formatDateParts(parts.y, parts.m, parts.d, rowNumber);
    }
  }

  const text = String(value ?? "").trim();
  const dmy = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);

  if (dmy) {
    return formatDateParts(Number(dmy[3]), Number(dmy[2]), Number(dmy[1]), rowNumber);
  }

  if (iso) {
    return formatDateParts(Number(iso[1]), Number(iso[2]), Number(iso[3]), rowNumber);
  }

  throw new Error(`Invalid Date on spreadsheet row ${rowNumber}.`);
};

const parseAmount = (value, rowNumber) => {
  const text =
    typeof value === "string"
      ? value.replace(/[,\s₹]/g, "")
      : String(value ?? "");

  if (!/^[+-]?\d+(?:\.\d+)?$/.test(text)) {
    throw new Error(`Invalid Amount on spreadsheet row ${rowNumber}.`);
  }

  const amount = Number(text);

  if (!Number.isFinite(amount) || amount === 0) {
    throw new Error(`Amount must be non-zero on spreadsheet row ${rowNumber}.`);
  }

  return amount;
};

const cellValue = (sheet, row, column) => {
  if (column === undefined) {
    return undefined;
  }

  return sheet[XLSX.utils.encode_cell({ r: row, c: column })]?.v;
};

export const parsePaytmWorkbook = (workbook) => {
  const sheet = workbook?.Sheets?.[SHEET_NAME];

  if (!sheet) {
    throw new Error(`The workbook must contain a "${SHEET_NAME}" sheet.`);
  }

  if (!sheet["!ref"]) {
    throw new Error(`The "${SHEET_NAME}" sheet is empty.`);
  }

  const range = XLSX.utils.decode_range(sheet["!ref"]);
  let headerRow = -1;
  let columns = {};

  for (let row = range.s.r; row <= range.e.r; row += 1) {
    const headerColumns = {};

    for (let column = range.s.c; column <= range.e.c; column += 1) {
      const header = String(cellValue(sheet, row, column) ?? "").trim();

      if (REQUIRED_HEADERS.includes(header)) {
        headerColumns[header] = column;
      }
    }

    if (REQUIRED_HEADERS.every((header) => headerColumns[header] !== undefined)) {
      headerRow = row;
      columns = headerColumns;
      break;
    }
  }

  if (headerRow < 0) {
    throw new Error(
      `Could not find the Amount, Date, and Tags columns in "${SHEET_NAME}".`
    );
  }

  const date1904 = Boolean(workbook.Workbook?.WBProps?.date1904);
  const transactions = [];

  for (let row = headerRow + 1; row <= range.e.r; row += 1) {
    const rawAmount = cellValue(sheet, row, columns.Amount);

    if (rawAmount === undefined || rawAmount === null || String(rawAmount).trim() === "") {
      continue;
    }

    const rowNumber = row + 1;
    const signedAmount = parseAmount(rawAmount, rowNumber);
    const type = signedAmount < 0 ? "expense" : "income";
    const tag = normalizeText(cellValue(sheet, row, columns.Tags));
    const mappedCategory =
      type === "expense"
        ? EXPENSE_TAG_CATEGORIES[tag]
        : INCOME_TAG_CATEGORIES[tag];
    const allowedCategories =
      type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    const category = allowedCategories.includes(mappedCategory)
      ? mappedCategory
      : "Other";

    transactions.push({
      type,
      amount: Math.abs(signedAmount),
      date: parseDate(cellValue(sheet, row, columns.Date), rowNumber, date1904),
      category,
    });
  }

  if (!transactions.length) {
    throw new Error(`No transactions were found in "${SHEET_NAME}".`);
  }

  return transactions;
};

export const readPaytmStatement = async (file) => {
  const workbook = XLSX.read(await file.arrayBuffer(), {
    type: "array",
    cellDates: true,
  });

  return parsePaytmWorkbook(workbook);
};
