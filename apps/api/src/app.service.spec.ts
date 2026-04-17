import { AppService } from './app.service';

describe('AppService', () => {
  it('returns api health payload', () => {
    const service = new AppService();
    const health = service.getHealth();

    expect(health.status).toBe('ok');
    expect(health.name).toBe('Anita Platform API');
    expect(health.sourceOfTruth).toBe('admin-backend');
  });
});
