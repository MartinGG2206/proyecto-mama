import { CustomerSegment } from '@prisma/client';
import { AiAssistantService } from './ai-assistant.service';

describe('AiAssistantService', () => {
  it('classifies customer as active when recent order exists', async () => {
    const prisma = {
      product: { findMany: jest.fn().mockResolvedValue([]) },
      customer: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'customer-1',
            firstName: 'Maria',
            lastName: 'Gomez',
            segment: CustomerSegment.NEW,
            orders: [{ createdAt: new Date() }],
            followUpTasks: [],
          },
        ]),
      },
      $transaction: jest.fn().mockResolvedValue([2, 1, 0, 3]),
      order: { count: jest.fn() },
      followUpTask: { count: jest.fn() },
      productionLot: { count: jest.fn() },
    } as any;

    const service = new AiAssistantService(prisma);
    const [customer] = await service.customerClassification();

    expect(customer.suggestedSegment).toBe(CustomerSegment.ACTIVE);
  });
});
