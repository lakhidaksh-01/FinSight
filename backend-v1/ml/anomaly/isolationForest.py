import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

MIN_ACTIVE_MONTHS = 3
MIN_RELATIVE_DEVIATION = 0.30
MIN_MODIFIED_Z_SCORE = 2.0


def detect_anomalies(
    df,
    target_column="amount"
):
    """
    Detect unusual positive monthly expense totals using Isolation Forest
    with a robust deviation guard to avoid false positives on small histories.
    """

    result = df.copy()
    result["anomaly"] = False
    result["typicalAmount"] = np.nan
    result["deviationPercent"] = 0.0

    if result.empty or target_column not in result.columns:
        return result

    amounts = pd.to_numeric(result[target_column], errors="coerce")
    valid_amounts = np.isfinite(amounts) & (amounts > 0)
    candidate_indices = result.index[valid_amounts]

    if len(candidate_indices) < MIN_ACTIVE_MONTHS:
        return result

    active_values = amounts.loc[candidate_indices].astype(float)
    median = float(np.median(active_values))
    abs_dev = np.abs(active_values - median)
    mad = float(np.median(abs_dev))

    model = IsolationForest(
        contamination="auto",
        random_state=42
    )

    predictions = model.fit_predict(
        active_values.to_frame(name=target_column)
    )

    rel_dev = abs_dev / median if median > 0 else np.zeros_like(abs_dev)
    if mad > 0:
        modified_z = 0.6745 * abs_dev / mad
        statistically_unusual = (rel_dev >= MIN_RELATIVE_DEVIATION) & (
            modified_z >= MIN_MODIFIED_Z_SCORE
        )
    else:
        statistically_unusual = (rel_dev >= MIN_RELATIVE_DEVIATION) & (abs_dev > 0)

    is_anomaly = (predictions == -1) & statistically_unusual.to_numpy()

    result.loc[candidate_indices, "anomaly"] = is_anomaly
    result.loc[candidate_indices, "typicalAmount"] = round(median, 2)
    if median > 0:
        result.loc[candidate_indices, "deviationPercent"] = np.round(
            ((active_values - median) / median) * 100.0,
            1,
        )

    return result
