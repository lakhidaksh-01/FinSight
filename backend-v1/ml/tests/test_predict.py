import unittest
from unittest.mock import patch

import pandas as pd

from anomaly.isolationForest import detect_anomalies
from predict import evaluate_forecast, run_prediction


FEATURES = [
    "year",
    "month",
    "dayOfWeek",
    "dayOfYear",
    "lag_1",
    "lag_2",
    "lag_3",
    "rolling_mean_3",
    "rolling_mean_7",
]


class PredictionEvaluationTests(unittest.TestCase):
    def test_trend_uses_the_full_history_not_only_the_last_month_pair(self):
        data = [
            {
                "date": f"2026-{month:02d}-01",
                "amount": amount,
                "category": "Expense",
            }
            for month, amount in enumerate([100, 200, 300, 290], start=1)
        ]

        self.assertEqual(run_prediction(data, horizon=1)["trend"], "up")

    def test_evaluation_reports_rolling_holdout_samples_and_fit_score(self):
        data = [
            {
                "date": f"2026-{month:02d}-01",
                "amount": amount,
                "category": "Expense",
            }
            for month, amount in enumerate(
                [100, 120, 115, 150, 145, 180, 170, 200],
                start=1,
            )
        ]

        result = run_prediction(data, horizon=2)

        self.assertTrue(result["success"])
        self.assertEqual(result["evaluation"]["samples"], 2)
        self.assertGreaterEqual(result["evaluation"]["mae"], 0)
        self.assertGreaterEqual(result["evaluation"]["rmse"], 0)
        self.assertGreaterEqual(result["fitScore"], 0)
        self.assertLessEqual(result["fitScore"], 100)
        self.assertNotIn("confidence", result)
        self.assertEqual(
            result["anomalies"]["count"],
            len(result["anomalies"]["records"]),
        )
        self.assertEqual(
            result["anomalies"]["granularity"],
            "positive_monthly_expense_totals",
        )
        self.assertEqual(result["anomalies"]["minimumActiveMonths"], 3)

    def test_isolation_forest_ignores_empty_months_and_flags_extreme_active_month(self):
        frame = pd.DataFrame({
            "amount": [0, 0, 100, 120, 115, 150, 10000],
        })

        result = detect_anomalies(frame)

        self.assertEqual(
            result.loc[result["anomaly"], "amount"].tolist(),
            [10000],
        )

    def test_isolation_forest_does_not_force_an_anomaly_for_small_or_flat_history(self):
        small = detect_anomalies(pd.DataFrame({"amount": [0, 0, 100, 120]}))
        flat = detect_anomalies(pd.DataFrame({"amount": [100, 100, 100, 100, 100]}))
        smooth = detect_anomalies(pd.DataFrame({"amount": [13000, 13500, 14000, 14500, 15000, 15500]}))

        self.assertFalse(small["anomaly"].any())
        self.assertFalse(flat["anomaly"].any())
        self.assertFalse(smooth["anomaly"].any())

    def test_isolation_forest_flags_extreme_month_with_three_active_months(self):
        frame = pd.DataFrame({
            "amount": [10000, 10500, 28000],
        })

        result = detect_anomalies(frame)

        self.assertEqual(
            result.loc[result["anomaly"], "amount"].tolist(),
            [28000],
        )

    def test_linear_regression_forecasts_clean_trend_without_overfitting(self):
        data = [
            {
                "date": f"2026-{month:02d}-01",
                "amount": 13000 + (month - 6) * 500,
                "category": "Expense",
            }
            for month in range(6, 12)
        ]

        result = run_prediction(data, horizon=3)

        self.assertEqual(result["prediction"]["linearRegression"], [16000.0, 16500.0, 17000.0])
        self.assertEqual(result["trend"], "up")
        self.assertEqual(result["anomalies"]["count"], 0)

    def test_isolation_forest_flags_unusual_individual_expense_across_three_months(self):
        monthly_data = [
            {"date": "2026-10-01", "amount": 5300, "category": "Expense"},
            {"date": "2026-11-01", "amount": 7900, "category": "Expense"},
            {"date": "2026-12-01", "amount": 7051, "category": "Expense"},
        ]
        transactions = [
            {"date": "2026-10-05", "amount": 400, "category": "Food"},
            {"date": "2026-10-12", "amount": 600, "category": "Transport"},
            {"date": "2026-10-20", "amount": 800, "category": "Bills"},
            {"date": "2026-11-03", "amount": 500, "category": "Food"},
            {"date": "2026-11-15", "amount": 700, "category": "Shopping"},
            {"date": "2026-11-22", "amount": 450, "category": "Transport"},
            {"date": "2026-12-02", "amount": 350, "category": "Food"},
            {"date": "2026-12-10", "amount": 500, "category": "Transport"},
            {"date": "2026-12-18", "amount": 5000, "category": "Medical"},
        ]

        result = run_prediction(monthly_data, horizon=3, transactions=transactions)

        self.assertEqual(result["anomalies"]["granularity"], "expense_transactions")
        self.assertEqual(result["anomalies"]["count"], 1)
        self.assertEqual(result["anomalies"]["records"][0]["amount"], 5000.0)
        self.assertEqual(result["anomalies"]["records"][0]["category"], "Medical")

    def test_fit_score_uses_unrounded_holdout_error(self):
        data = pd.DataFrame({
            "date": pd.date_range("2026-01-01", periods=4, freq="MS"),
            "amount": [0.1, 0.1, 0.1, 0.1],
            "category": ["Expense"] * 4,
        })

        with patch("predict.predict_next_period", return_value=0.096):
            evaluation, fit_score = evaluate_forecast(data, FEATURES)

        self.assertEqual(evaluation["mae"], 0.0)
        self.assertEqual(evaluation["samples"], 1)
        self.assertEqual(fit_score, 96.0)

    def test_fit_score_is_unavailable_for_zero_mean_holdout(self):
        data = pd.DataFrame({
            "date": pd.date_range("2026-01-01", periods=4, freq="MS"),
            "amount": [0, 0, 0, 0],
            "category": ["Expense"] * 4,
        })

        evaluation, fit_score = evaluate_forecast(data, FEATURES)

        self.assertEqual(evaluation["mae"], 0.0)
        self.assertIsNone(fit_score)


if __name__ == "__main__":
    unittest.main()
