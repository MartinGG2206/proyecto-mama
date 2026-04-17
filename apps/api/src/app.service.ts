import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      name: 'Anita Platform API',
      status: 'ok',
      timestamp: new Date().toISOString(),
      sourceOfTruth: 'admin-backend',
    };
  }
}
