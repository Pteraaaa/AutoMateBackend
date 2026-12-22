
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import { ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;

  let usersService: {
    findUserByEmail: ReturnType<typeof vi.fn>;
    findUserByPhoneNumber: ReturnType<typeof vi.fn>;
    findUserWithCredentialByEmail: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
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
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    const registerDto = {
      name: 'Test User',
      email: 'test@example.com',
      phoneNumber: '+6281234567890',
      password: 'password123',
    };

    it('should register a user with a hashed password', async () => {
      const createdAt = new Date();

      usersService.findUserByEmail.mockResolvedValue(null);
      usersService.findUserByPhoneNumber.mockResolvedValue(null);

      usersService.createUser.mockImplementation(async (data) => ({
        id: 1,
        ...data,
        role: 'USER',
        createdAt,
      }));

      const result = await service.register(registerDto);

      expect(usersService.findUserByEmail).toHaveBeenCalledWith(
        registerDto.email,
      );

      expect(usersService.findUserByPhoneNumber).toHaveBeenCalledWith(
        registerDto.phoneNumber,
      );

      const createdUserData = usersService.createUser.mock.calls[0][0];

      expect(createdUserData).toEqual(
        expect.objectContaining({
          name: registerDto.name,
          email: registerDto.email,
          phoneNumber: registerDto.phoneNumber,
        }),
      );

      expect(createdUserData.password).not.toBe(registerDto.password);
      expect(
        await bcrypt.compare(
          registerDto.password,
          createdUserData.password,
        ),
      ).toBe(true);

      expect(result).toEqual({
        id: 1,
        name: registerDto.name,
        email: registerDto.email,
        phoneNumber: registerDto.phoneNumber,
        role: 'USER',
        createdAt,
      });
    });

    it('should reject registration when the email already exists', async () => {
      usersService.findUserByEmail.mockResolvedValue({
        id: 1,
        email: registerDto.email,
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );

      expect(usersService.createUser).not.toHaveBeenCalled();
      expect(
        usersService.findUserByPhoneNumber,
      ).not.toHaveBeenCalled();
    });

    it('should reject registration when the phone number already exists', async () => {
      usersService.findUserByEmail.mockResolvedValue(null);

      usersService.findUserByPhoneNumber.mockResolvedValue({
        id: 1,
        phoneNumber: registerDto.phoneNumber,
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );

      expect(usersService.createUser).not.toHaveBeenCalled();
    });

    it('should reject registration when Prisma detects a duplicate constraint', async () => {
      usersService.findUserByEmail.mockResolvedValue(null);
      usersService.findUserByPhoneNumber.mockResolvedValue(null);

      usersService.createUser.mockRejectedValue({
        code: 'P2002',
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );

      expect(usersService.createUser).toHaveBeenCalled();
    });
  });

  describe('validateUser', () => {
    it('should return user data when the password is valid', async () => {
      const password = 'password123';
      const hashedPassword = await bcrypt.hash(password, 10);

      const user = {
        id: 1,
        name: 'Test User',
        email: 'test@example.com',
        phoneNumber: '+6281234567890',
        role: 'USER',
        credential: {
          password: hashedPassword,
        },
      };

      usersService.findUserWithCredentialByEmail.mockResolvedValue(user);

      const result = await service.validateUser(
        user.email,
        password,
      );

      expect(
        usersService.findUserWithCredentialByEmail,
      ).toHaveBeenCalledWith(user.email);

      expect(result).toEqual({
        id: user.id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
      });

      expect(result).not.toHaveProperty('credential');
    });

    it('should return null when the password is incorrect', async () => {
      const hashedPassword = await bcrypt.hash('correct-password', 10);

      usersService.findUserWithCredentialByEmail.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        credential: {
          password: hashedPassword,
        },
      });

      const result = await service.validateUser(
        'test@example.com',
        'wrong-password',
      );

      expect(result).toBeNull();
    });

    it('should return null when the user does not exist', async () => {
      usersService.findUserWithCredentialByEmail.mockResolvedValue(null);

      const result = await service.validateUser(
        'unknown@example.com',
        'password123',
      );

      expect(result).toBeNull();
    });

    it('should return null when the user has no credentials', async () => {
      usersService.findUserWithCredentialByEmail.mockResolvedValue({
        id: 1,
        email: 'test@example.com',
        credential: null,
      });

      const result = await service.validateUser(
        'test@example.com',
        'password123',
      );

      expect(result).toBeNull();
    });
  });

  describe('login', () => {
    it('should return a JWT when authentication succeeds', async () => {
      const user = {
        id: 1,
        email: 'test@example.com',
        role: 'USER',
      };

      jwtService.sign.mockReturnValue('mock-jwt-token');

      const result = await service.login(user);

      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: user.id,
        email: user.email,
        role: user.role,
      });

      expect(result).toEqual({
        access_token: 'mock-jwt-token',
        role: user.role,
      });
    });
  });
});
