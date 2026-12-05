import { useCallback, useState } from "react";
import { expenseService } from "../services/expenseService";
import { incomeService } from "../services/incomeService";

export function usePaytmStatementImport(onImported = () => {}) {
  const [importing, setImporting] = useState(false);

  const importTransactions = useCallback(
    async (transactions) => {
      setImporting(true);
      let importedCount = 0;

      try {
        for (const transaction of transactions) {
          try {
            if (transaction.type === "expense") {
              await expenseService.createExpense({
                amount: transaction.amount,
                category: transaction.category,
                date: transaction.date,
                description: "Paytm UPI import",
              });
            } else {
              await incomeService.createIncome({
                amount: transaction.amount,
                source: transaction.category,
                date: transaction.date,
                description: "Paytm UPI import",
              });
            }

            importedCount += 1;
          } catch (error) {
            const importError = new Error(
              error?.message || "A transaction could not be saved."
            );
            importError.importedCount = importedCount;
            throw importError;
          }
        }

        return { importedCount };
      } finally {
        if (importedCount > 0) {
          onImported();
        }
        setImporting(false);
      }
    },
    [onImported]
  );

  return { importing, importTransactions };
}
