import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { FirebaseAdminService } from './firebase-admin.service.js';

describe('AuthService', () => {
  let service: AuthService;

  let usersService: {
    findUserByEmail: ReturnType<typeof vi.fn>;
    findUserByPhoneNumber: ReturnType<typeof vi.fn>;
    findUserWithCredentialByEmail: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
  };

  let firebaseAdminService: {
    verifyIdToken: ReturnType<typeof vi.fn>;
  };

  let jwtService: {
    sign: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService, 
          useValue: {
            createUser: vi.fn(),
            findUserByEmail: vi.fn(),
            findUserByPhoneNumber: vi.fn(),
            findUserWithCredentialByEmail: vi.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: vi.fn(),
          },
        },
        {
          provide: FirebaseAdminService,
          useValue: {
            verifyIdToken: vi.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    firebaseAdminService = module.get(FirebaseAdminService);
    jwtService = module.get(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should register a user with a verified Firebase phone number', async () => {
    const dto = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      idToken: 'valid-firebase-token',
    };

    firebaseAdminService.verifyIdToken.mockResolvedValue({
      uid: 'firebase-user-1',
      phone_number: '+6281234567890',
    });

    usersService.findUserByEmail.mockResolvedValue(null);
    usersService.findUserByPhoneNumber.mockResolvedValue(null);

    usersService.createUser.mockImplementation(async (data) => data);

    const result = await service.registerWithFirebase(dto);

    expect(firebaseAdminService.verifyIdToken).toHaveBeenCalledWith(
      dto.idToken,
    );

    const createdUserData = usersService.createUser.mock.calls[0][0];

    expect(createdUserData).toEqual(
      expect.objectContaining({
        name: dto.name,
        email: dto.email,
        phoneNumber: '+6281234567890',
      }),
    );

    expect(createdUserData.password).not.toBe(dto.password);
    expect(createdUserData.password).toMatch(/^\$2[aby]\$/);

    expect(result).toHaveProperty('phoneNumber', '+6281234567890');
  });

  it('should reject registration with an invalid Firebase token', async () => {
    firebaseAdminService.verifyIdToken.mockRejectedValue(
      new Error('Invalid token'),
    );

    await expect(
      service.registerWithFirebase({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        idToken: 'invalid-token',
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it('should reject registration when the email already exists', async () => {
    firebaseAdminService.verifyIdToken.mockResolvedValue({
      phone_number: '+6281234567890',
    });

    usersService.findUserByEmail.mockResolvedValue({
      id: 1,
      email: 'test@example.com',
    });

    await expect(
      service.registerWithFirebase({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        idToken: 'valid-token',
      }),
    ).rejects.toThrow(ConflictException);

    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it('should reject registration when the phone number already exists', async () => {
    firebaseAdminService.verifyIdToken.mockResolvedValue({
      phone_number: '+6281234567890',
    });

    usersService.findUserByEmail.mockResolvedValue(null);

    usersService.findUserByPhoneNumber.mockResolvedValue({
      id: 1,
      phoneNumber: '+6281234567890',
    });

    await expect(
      service.registerWithFirebase({
        name: 'Test User',
        email: 'new@example.com',
        password: 'password123',
        idToken: 'valid-token',
      }),
    ).rejects.toThrow(ConflictException);

    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it('should return JWT when Firebase authentication succeeds', async () => {
    const idToken = 'valid-firebase-token';
    const phoneNumber = '+6281234567890';

    const user = {
      id: 1,
      phoneNumber,
      email: 'test@example.com',
      role: 'USER',
    };

    firebaseAdminService.verifyIdToken.mockResolvedValue({
      uid: 'firebase-user-1',
      phone_number: phoneNumber,
    });

    usersService.findUserByPhoneNumber.mockResolvedValue(user);

    jwtService.sign.mockReturnValue('mock-jwt-token');

    const result = await service.loginWithFirebase(idToken);

    expect(firebaseAdminService.verifyIdToken).toHaveBeenCalledWith(idToken);

    expect(usersService.findUserByPhoneNumber).toHaveBeenCalledWith(
      phoneNumber,
    );

    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    expect(result).toEqual({
      access_token: 'mock-jwt-token',
    });
  });

  it('should reject an invalid Firebase ID token', async () => {
    firebaseAdminService.verifyIdToken.mockRejectedValue(
      new Error('Invalid token'),
    );

    await expect(
      service.loginWithFirebase('invalid-token'),
    ).rejects.toThrow(UnauthorizedException);

    expect(usersService.findUserByPhoneNumber).not.toHaveBeenCalled();
  });

  it('should reject Firebase tokens without a phone number', async () => {
    firebaseAdminService.verifyIdToken.mockResolvedValue({
      uid: 'firebase-user-1',
    });

    await expect(
      service.loginWithFirebase('valid-token'),
    ).rejects.toThrow(UnauthorizedException);

    expect(usersService.findUserByPhoneNumber).not.toHaveBeenCalled();
  });

  it('should reject Firebase authentication when no AutoMate account exists', async () => {
    const phoneNumber = '+6281234567890';

    firebaseAdminService.verifyIdToken.mockResolvedValue({
      uid: 'firebase-user-1',
      phone_number: phoneNumber,
    });

    usersService.findUserByPhoneNumber.mockResolvedValue(null);

    await expect(
      service.loginWithFirebase('valid-token'),
    ).rejects.toThrow(UnauthorizedException);

    expect(usersService.findUserByPhoneNumber).toHaveBeenCalledWith(
      phoneNumber,
    );
  });

  it('should reject registration when Prisma detects a duplicate constraint', async () => {
    firebaseAdminService.verifyIdToken.mockResolvedValue({
      phone_number: '+6281234567890',
    });

    usersService.findUserByEmail.mockResolvedValue(null);
    usersService.findUserByPhoneNumber.mockResolvedValue(null);

    usersService.createUser.mockRejectedValue({
      code: 'P2002',
    });

    await expect(
      service.registerWithFirebase({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        idToken: 'valid-token',
      }),
    ).rejects.toThrow(ConflictException);

    expect(usersService.createUser).toHaveBeenCalled();
  });
});