import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Login khusus Mitra (bengkel / derek). Partner ID dipetakan ke akun pemilik bengkel:
//   workshop_bosch -> bosch@automate.test, towing_garasi -> garasi@automate.test
// Partner ID juga boleh langsung berupa email akun bengkel.
@Injectable()
export class MitraService {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  private emailFor(partnerId: string): string | null {
    const value = partnerId.trim().toLowerCase();
    if (value.includes('@')) return value;
    const match = /^(workshop|towing)_([a-z0-9]+)$/.exec(value);
    return match ? `${match[2]}@automate.test` : null;
  }

  async login(partnerId: string, password: string) {
    const fail = () => new UnauthorizedException('Partner ID atau kata sandi salah');

    const email = this.emailFor(partnerId);
    if (!email) throw fail();

    const user = await this.auth.validateUser(email, password);
    if (!user || user.role !== 'WORKSHOP') throw fail();

    const workshop = await this.prisma.workshop.findUnique({
      where: { ownerId: user.id },
      select: { id: true, name: true },
    });
    if (!workshop) throw new UnauthorizedException('Akun ini belum punya bengkel');

    const { access_token } = await this.auth.login(user);
    return {
      access_token,
      partnerId: partnerId.trim().toLowerCase(),
      name: workshop.name,
      workshopId: workshop.id,
      role: partnerId.trim().toLowerCase().startsWith('towing_') ? 'TOWING' : 'WORKSHOP',
    };
  }
}
