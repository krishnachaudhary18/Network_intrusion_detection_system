/**
 * Polaris NIDS — Alert Model
 * Alert data structure and factory function.
 */

/**
 * Create an alert object from a prediction result.
 * @param {object} prediction - Single prediction result from ML service.
 * @param {object} [meta] - Optional metadata (source IP, record index, etc.)
 * @returns {object} Alert data object ready for storage.
 */
function createAlertFromPrediction(prediction, meta = {}) {
  return {
    // Prediction data
    rf_prediction: prediction.rf_prediction,
    rf_confidence: prediction.rf_confidence,
    rf_probabilities: prediction.rf_probabilities,
    ae_rmse: prediction.ae_rmse,
    ae_is_anomaly: prediction.ae_is_anomaly,
    ae_threshold: prediction.ae_threshold,
    combined_verdict: prediction.combined_verdict,
    severity: prediction.severity,

    // Metadata
    source_ip: meta.source_ip || null,
    dest_ip: meta.dest_ip || null,
    record_index: meta.record_index || null,
    batch_id: meta.batch_id || null,

    // Raw features (for investigation)
    raw_features: meta.raw_features || null,
  };
}

module.exports = { createAlertFromPrediction };
