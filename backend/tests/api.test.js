const request = require('supertest');
const { app } = require('../src/index');
const { alertStore } = require('../src/config/database');
const mlService = require('../src/services/mlService');

// Mock mlService so backend tests don't require ML service to be running
jest.mock('../src/services/mlService', () => ({
  checkHealth: jest.fn().mockResolvedValue({
    status: 'healthy',
    models_loaded: true,
    rf_model: 'loaded',
    ae_model: 'loaded',
    version: '1.0.0',
  }),
  predict: jest.fn().mockResolvedValue({
    predictions: [
      {
        rf_prediction: 'normal',
        rf_confidence: 0.99,
        rf_probabilities: { normal: 0.99, dos: 0.01 },
        ae_rmse: 0.12,
        ae_is_anomaly: false,
        ae_threshold: 0.448,
        combined_verdict: 'NORMAL',
        severity: 'LOW',
      },
    ],
    total_records: 1,
    attack_count: 0,
    normal_count: 1,
    suspicious_count: 0,
  }),
}));

describe('Backend API Endpoints', () => {
  beforeEach(() => {
    alertStore.clear();
  });

  test('GET / should return service info and endpoint list', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.body.name).toBe('Polaris NIDS Backend API');
    expect(res.body.status).toBe('running');
    expect(res.body.endpoints).toBeDefined();
  });

  test('GET /api/v1/alerts should return empty alerts list initially', async () => {
    const res = await request(app).get('/api/v1/alerts');
    expect(res.statusCode).toBe(200);
    expect(res.body.alerts).toEqual([]);
    expect(res.body.total).toBe(0);
  });

  test('GET /api/v1/alerts/stats should return aggregate metrics', async () => {
    alertStore.create({
      combined_verdict: 'ATTACK',
      severity: 'CRITICAL',
      rf_prediction: 'dos',
    });
    alertStore.create({
      combined_verdict: 'NORMAL',
      severity: 'LOW',
      rf_prediction: 'normal',
    });

    const res = await request(app).get('/api/v1/alerts/stats');
    expect(res.statusCode).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.byVerdict.ATTACK).toBe(1);
    expect(res.body.byVerdict.NORMAL).toBe(1);
    expect(res.body.bySeverity.CRITICAL).toBe(1);
  });

  test('GET /api/v1/models/info should return model metadata', async () => {
    const res = await request(app).get('/api/v1/models/info');
    expect(res.statusCode).toBe(200);
    expect(res.body.models.length).toBe(2);
    expect(res.body.classes).toContain('dos');
    expect(res.body.classes).toContain('normal');
    expect(res.body.verdict_rules).toBeDefined();
  });

  test('POST /api/v1/detect/json should accept JSON traffic records and return predictions', async () => {
    const sampleRecord = {
      duration: 0,
      protocol_type: 'tcp',
      service: 'http',
      flag: 'SF',
      src_bytes: 181,
      dst_bytes: 5450,
    };

    const res = await request(app)
      .post('/api/v1/detect/json')
      .send({ records: [sampleRecord] });

    expect(res.statusCode).toBe(200);
    expect(res.body.total_records).toBe(1);
    expect(res.body.alerts.length).toBe(1);
    expect(res.body.alerts[0].combined_verdict).toBe('NORMAL');
  });

  test('GET /api/v1/nonexistent should return 404', async () => {
    const res = await request(app).get('/api/v1/nonexistent');
    expect(res.statusCode).toBe(404);
  });
});
