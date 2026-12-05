import assert from "node:assert/strict";
import test from "node:test";
import * as XLSX from "xlsx";
import { parsePaytmWorkbook } from "./paytmStatement.js";

const workbookFromRows = (rows, sheetName = "Passbook Payment History") => {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(rows),
    sheetName
  );
  return workbook;
};

test("parses only Amount, Date, and Tags and maps Paytm expense tags", () => {
  const workbook = workbookFromRows([
    ["Date", "Transaction Details", "Amount", "Tags", "Comment"],
    ["04/12/2026", "ignored description", -101, "#💵 Money Transfer", "ignored"],
    ["03/12/2026", "ignored description", -132, "#🏦 Services", "ignored"],
    ["01/12/2026", "ignored description", -50, "#🥘 Food", "ignored"],
    ["30/11/2026", "ignored description", -70, "#🛒 Groceries", "ignored"],
    ["29/11/2026", "ignored description", -150, "#🛍 Shopping", "ignored"],
    ["16/11/2026", "ignored description", -50, "#✈️ Travel", "ignored"],
    ["11/11/2026", "ignored description", -90, "#🏥 Medical", "ignored"],
    ["17/11/2026", "ignored description", -200, "#🔄 Miscellaneous", "ignored"],
    ["05/11/2026", "ignored description", 25, "#🎁 Gift", "ignored"],
  ]);

  assert.deepEqual(parsePaytmWorkbook(workbook), [
    { type: "expense", amount: 101, date: "2026-12-04", category: "Other" },
    { type: "expense", amount: 132, date: "2026-12-03", category: "Bills" },
    { type: "expense", amount: 50, date: "2026-12-01", category: "Food" },
    { type: "expense", amount: 70, date: "2026-11-30", category: "Food" },
    { type: "expense", amount: 150, date: "2026-11-29", category: "Shopping" },
    { type: "expense", amount: 50, date: "2026-11-16", category: "Travel" },
    { type: "expense", amount: 90, date: "2026-11-11", category: "Health" },
    { type: "expense", amount: 200, date: "2026-11-17", category: "Other" },
    { type: "income", amount: 25, date: "2026-11-05", category: "Gift" },
  ]);
});

test("parses Excel date cells and grouped amount strings", () => {
  const workbook = workbookFromRows([
    ["Amount", "Date", "Tags"],
    ["+1,250.50", new Date(2026, 11, 4), "Salary"],
  ]);

  assert.deepEqual(parsePaytmWorkbook(workbook), [
    { type: "income", amount: 1250.5, date: "2026-12-04", category: "Salary" },
  ]);
});

test("rejects missing sheet, malformed rows, and empty transaction sets", () => {
  assert.throws(
    () => parsePaytmWorkbook(workbookFromRows([["Date", "Amount", "Tags"]], "Summary")),
    /must contain a "Passbook Payment History" sheet/
  );
  assert.throws(
    () =>
      parsePaytmWorkbook(
        workbookFromRows([
          ["Amount", "Date", "Tags"],
          [-10, "31/02/2026", "Food"],
        ])
      ),
    /Invalid Date on spreadsheet row 2/
  );
  assert.throws(
    () => parsePaytmWorkbook(workbookFromRows([["Amount", "Date", "Tags"]])),
    /No transactions were found/
  );
});
