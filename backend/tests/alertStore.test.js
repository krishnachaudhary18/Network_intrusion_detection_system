const { AlertStore } = require('../src/config/database');

describe('AlertStore (In-Memory Database)', () => {
  let store;

  beforeEach(() => {
    store = new AlertStore();
  });

  test('should create and retrieve an alert', () => {
    const alertData = {
      source_ip: '192.168.1.100',
      dest_ip: '10.0.0.1',
      rf_prediction: 'dos',
      rf_confidence: 0.95,
      ae_rmse: 0.85,
      ae_is_anomaly: true,
      combined_verdict: 'ATTACK',
      severity: 'CRITICAL',
    };

    const created = store.create(alertData);
    expect(created.id).toBeDefined();
    expect(created.timestamp).toBeDefined();
    expect(created.source_ip).toBe('192.168.1.100');
    expect(created.combined_verdict).toBe('ATTACK');

    const found = store.findById(created.id);
    expect(found).toEqual(created);
  });

  test('should handle bulk creation', () => {
    const items = [
      { combined_verdict: 'ATTACK', severity: 'HIGH', rf_prediction: 'dos' },
      { combined_verdict: 'NORMAL', severity: 'LOW', rf_prediction: 'normal' },
      { combined_verdict: 'SUSPICIOUS', severity: 'MEDIUM', rf_prediction: 'normal' },
    ];

    const created = store.createBulk(items);
    expect(created.length).toBe(3);

    const stats = store.getStats();
    expect(stats.total).toBe(3);
    expect(stats.byVerdict.ATTACK).toBe(1);
    expect(stats.byVerdict.NORMAL).toBe(1);
    expect(stats.byVerdict.SUSPICIOUS).toBe(1);
    expect(stats.bySeverity.HIGH).toBe(1);
    expect(stats.bySeverity.LOW).toBe(1);
    expect(stats.bySeverity.MEDIUM).toBe(1);
  });

  test('should filter and paginate alerts', () => {
    for (let i = 0; i < 25; i++) {
      store.create({
        combined_verdict: i % 2 === 0 ? 'ATTACK' : 'NORMAL',
        severity: i % 2 === 0 ? 'HIGH' : 'LOW',
      });
    }

    const attacksPage1 = store.findAll({ verdict: 'ATTACK', page: 1, limit: 5 });
    expect(attacksPage1.total).toBe(13);
    expect(attacksPage1.alerts.length).toBe(5);
    expect(attacksPage1.totalPages).toBe(3);
    expect(attacksPage1.alerts.every((a) => a.combined_verdict === 'ATTACK')).toBe(true);

    const attacksPage3 = store.findAll({ verdict: 'ATTACK', page: 3, limit: 5 });
    expect(attacksPage3.alerts.length).toBe(3);
  });

  test('should clear all alerts', () => {
    store.create({ combined_verdict: 'ATTACK' });
    expect(store.findAll().total).toBe(1);

    store.clear();
    expect(store.findAll().total).toBe(0);
    expect(store.getStats().total).toBe(0);
  });
});
