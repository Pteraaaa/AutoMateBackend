import { Test, TestingModule } from '@nestjs/testing';
import { TowingController } from './towing.controller.js';
import { TowingService } from './towing.service.js';

describe('TowingController', () => {
  let controller: TowingController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TowingController],
      providers: [TowingService],
    }).compile();

    controller = module.get<TowingController>(TowingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
