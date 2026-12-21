import { ForbiddenException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  // Percakapan yang boleh dibuka: milik pelanggan, atau bengkel milik pemilik.
  private async access(userId: number, conversationId: number) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { workshop: true, booking: true, user: { select: { name: true } } },
    });
    if (!conversation) throw new NotFoundException('Percakapan tidak ditemukan');

    const isCustomer = conversation.userId === userId;
    const isWorkshop = conversation.workshop.ownerId === userId;
    if (!isCustomer && !isWorkshop) {
      throw new ForbiddenException('Anda tidak punya akses ke percakapan ini');
    }
    return { conversation, isCustomer: isCustomer && !isWorkshop };
  }

  private mapMessage(m: any, viewerIsCustomer: boolean) {
    return {
      id: m.id,
      sender: m.sender,
      type: m.type,
      mine: m.sender === (viewerIsCustomer ? 'CUSTOMER' : 'WORKSHOP'),
      text: m.text,
      title: m.title,
      note: m.note,
      imageKey: m.imageKey,
      createdAt: m.createdAt,
      readAt: m.readAt,
      estimate:
        m.type === 'ESTIMATE'
          ? {
              title: m.title ?? '',
              description: m.description ?? '',
              note: m.note ?? '',
              price: m.price ? Number(m.price) : 0,
              status: m.estimateStatus ?? 'WAITING',
            }
          : null,
    };
  }

  // Pesan terakhir tiap percakapan dalam SATU query (sebelumnya satu query per percakapan)
  private lastMessages(conversationWhere: object) {
    return this.prisma.message.findMany({
      where: { conversation: conversationWhere },
      distinct: ['conversationId'],
      orderBy: [{ conversationId: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
      select: { conversationId: true, type: true, text: true, title: true, createdAt: true },
    });
  }

  async listConversations(userId: number) {
    // Semua query berdiri sendiri dan dijalankan bersamaan, jadi cukup menunggu sekali
    const [rows, lastMessages, unreadRows, pending, active] = await Promise.all([
      this.prisma.conversation.findMany({
        where: { userId },
        include: { workshop: { select: { name: true } } },
      }),
      this.lastMessages({ userId }),
      this.prisma.message.groupBy({
        by: ['conversationId'],
        where: { sender: 'WORKSHOP', readAt: null, conversation: { userId } },
        _count: { _all: true },
      }),
      this.prisma.message.findMany({
        where: { type: 'ESTIMATE', estimateStatus: 'WAITING', conversation: { userId } },
        select: { conversationId: true },
      }),
      // Status servis ditentukan dari reservasi pelanggan di bengkel yang sama
      this.prisma.booking.findMany({
        where: { userId, status: { in: ['CONFIRMED', 'IN_PROGRESS'] } },
        select: { workshopId: true, status: true },
      }),
    ]);

    const lastBy = new Map(lastMessages.map((m) => [m.conversationId, m] as const));
    const unreadBy = new Map(unreadRows.map((r) => [r.conversationId, r._count._all] as const));
    const pendingIds = new Set(pending.map((p) => p.conversationId));
    const statusByWorkshop = new Map<number, string>();
    for (const b of active) {
      if (!statusByWorkshop.has(b.workshopId) || b.status === 'IN_PROGRESS') {
        statusByWorkshop.set(b.workshopId, b.status);
      }
    }

    const result = rows.map((c) => {
      const last = lastBy.get(c.id);
      const status = statusByWorkshop.get(c.workshopId);
      return {
        id: c.id,
        name: c.contactName ?? c.workshop.name,
        subtitle: c.subtitle ?? c.workshop.name,
        preview: last ? this.preview(last) : '',
        lastMessageAt: last?.createdAt ?? c.createdAt,
        unread: unreadBy.get(c.id) ?? 0,
        badge: c.badge,
        tag: c.tag ?? '',
        detail: c.detail ?? '',
        avatarKey: c.avatarKey ?? '',
        kind: c.kind,
        isActiveService: status === 'CONFIRMED' || status === 'IN_PROGRESS',
        isLive: status === 'IN_PROGRESS',
        hasPendingEstimate: pendingIds.has(c.id),
        workshopId: c.workshopId,
        bookingId: c.bookingId,
      };
    });

    result.sort(
      (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime(),
    );
    return result;
  }

  // Untuk pemilik bengkel: daftar percakapan dengan pelanggan
  async listForWorkshop(userId: number) {
    const scope = { workshop: { ownerId: userId } };
    const [rows, lastMessages, unreadRows, pending, active] = await Promise.all([
      this.prisma.conversation.findMany({
        where: scope,
        include: {
          user: { select: { name: true } },
          workshop: { select: { name: true } },
        },
      }),
      this.lastMessages(scope),
      // Pesan dari pelanggan yang belum dibaca bengkel
      this.prisma.message.groupBy({
        by: ['conversationId'],
        where: { sender: 'CUSTOMER', readAt: null, conversation: scope },
        _count: { _all: true },
      }),
      this.prisma.message.findMany({
        where: { type: 'ESTIMATE', estimateStatus: 'WAITING', conversation: scope },
        select: { conversationId: true },
      }),
      // Servis berjalan = reservasi pelanggan itu yang CONFIRMED / IN_PROGRESS
      this.prisma.booking.findMany({
        where: { workshop: { ownerId: userId }, status: { in: ['CONFIRMED', 'IN_PROGRESS'] } },
        select: { userId: true, status: true },
      }),
    ]);

    const lastBy = new Map(lastMessages.map((m) => [m.conversationId, m] as const));
    const unreadBy = new Map(unreadRows.map((r) => [r.conversationId, r._count._all] as const));
    const pendingIds = new Set(pending.map((p) => p.conversationId));
    const statusByUser = new Map<number, string>();
    for (const b of active) {
      if (!statusByUser.has(b.userId) || b.status === 'IN_PROGRESS') {
        statusByUser.set(b.userId, b.status);
      }
    }

    const result = rows.map((c) => {
      const last = lastBy.get(c.id);
      const status = statusByUser.get(c.userId);
      return {
        id: c.id,
        name: c.user.name,
        subtitle: c.workshop.name,
        preview: last ? this.preview(last) : '',
        lastMessageAt: last?.createdAt ?? c.createdAt,
        unread: unreadBy.get(c.id) ?? 0,
        badge: null,
        tag: '',
        detail: '',
        avatarKey: '',
        kind: c.kind,
        isActiveService: status === 'CONFIRMED' || status === 'IN_PROGRESS',
        isLive: status === 'IN_PROGRESS',
        hasPendingEstimate: pendingIds.has(c.id),
        workshopId: c.workshopId,
        bookingId: c.bookingId,
      };
    });

    result.sort(
      (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime(),
    );
    return result;
  }

  // Pemilik bengkel membuka (atau membuat) percakapan dengan seorang pelanggan
  async openForWorkshop(ownerId: number, customerId: number) {
    const workshop = await this.prisma.workshop.findUnique({ where: { ownerId } });
    if (!workshop) throw new ForbiddenException('Akun ini bukan pemilik bengkel');

    const customer = await this.prisma.user.findUnique({
      where: { id: customerId },
      select: { id: true },
    });
    if (!customer) throw new NotFoundException('Pelanggan tidak ditemukan');

    const existing = await this.prisma.conversation.findUnique({
      where: { userId_workshopId: { userId: customerId, workshopId: workshop.id } },
    });
    if (existing) return { id: existing.id };

    const created = await this.prisma.conversation.create({
      data: {
        userId: customerId,
        workshopId: workshop.id,
        kind: 'WORKSHOP',
        contactName: workshop.name,
        subtitle: 'Konsultasi Bengkel',
        messages: {
          create: {
            sender: 'SYSTEM',
            type: 'INFO',
            text: 'Percakapan dengan bengkel dimulai',
          },
        },
      },
    });
    return { id: created.id };
  }

  private preview(m: any): string {
    if (m.type === 'ESTIMATE') return `Estimasi: ${m.title ?? ''}`;
    if (m.type === 'FINDINGS') return m.title ?? 'Temuan inspeksi';
    return m.text;
  }

  async getOrCreate(
    userId: number,
    dto: { workshopId?: number; workshopName?: string; kind?: 'WORKSHOP' | 'TOWING' },
  ) {
    const workshop = dto.workshopId
      ? await this.prisma.workshop.findUnique({ where: { id: dto.workshopId } })
      : dto.workshopName
        ? await this.prisma.workshop.findFirst({
            where: { name: { equals: dto.workshopName.trim(), mode: 'insensitive' } },
          })
        : null;
    if (!workshop) throw new NotFoundException('Bengkel belum terdaftar di server');

    const existing = await this.prisma.conversation.findUnique({
      where: { userId_workshopId: { userId, workshopId: workshop.id } },
    });
    if (existing) return { id: existing.id };

    const towing = dto.kind === 'TOWING';
    const created = await this.prisma.conversation.create({
      data: {
        userId,
        workshopId: workshop.id,
        kind: towing ? 'TOWING' : 'WORKSHOP',
        contactName: workshop.name,
        subtitle: towing ? 'Layanan Derek' : 'Konsultasi Bengkel',
        messages: {
          create: {
            sender: 'SYSTEM',
            type: 'INFO',
            text: towing ? 'Percakapan layanan derek dimulai' : 'Percakapan dengan bengkel dimulai',
          },
        },
      },
    });
    return { id: created.id };
  }

  async messages(userId: number, conversationId: number, afterId?: number) {
    const [{ conversation, isCustomer }, rows] = await Promise.all([
      this.access(userId, conversationId),
      this.prisma.message.findMany({
        where: {
          conversationId,
          ...(afterId && !Number.isNaN(afterId) ? { id: { gt: afterId } } : {}),
        },
        orderBy: { id: 'asc' },
      }),
    ]);
    const inProgress = await this.prisma.booking.findFirst({
      where: {
        userId: conversation.userId,
        workshopId: conversation.workshopId,
        status: 'IN_PROGRESS',
      },
      select: { id: true },
    });
    return {
      conversation: {
        id: conversation.id,
        name: isCustomer
          ? (conversation.contactName ?? conversation.workshop.name)
          : conversation.user.name,
        subtitle: isCustomer
          ? (conversation.subtitle ?? conversation.workshop.name)
          : conversation.workshop.name,
        avatarKey: isCustomer ? (conversation.avatarKey ?? '') : '',
        kind: conversation.kind,
        badge: conversation.badge,
        isLive: !!inProgress,
        bookingId: conversation.bookingId,
      },
      messages: rows.map((m) => this.mapMessage(m, isCustomer)),
    };
  }

  async send(userId: number, conversationId: number, text: string) {
    const { isCustomer } = await this.access(userId, conversationId);
    const message = await this.prisma.message.create({
      data: {
        conversationId,
        sender: isCustomer ? 'CUSTOMER' : 'WORKSHOP',
        type: 'TEXT',
        text: text.trim(),
      },
    });
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });
    return this.mapMessage(message, isCustomer);
  }

  async markRead(userId: number, conversationId: number) {
    const { isCustomer } = await this.access(userId, conversationId);
    const result = await this.prisma.message.updateMany({
      where: {
        conversationId,
        readAt: null,
        sender: isCustomer ? 'WORKSHOP' : 'CUSTOMER',
      },
      data: { readAt: new Date() },
    });
    return { updated: result.count };
  }

  async markAllRead(userId: number) {
    const own = await this.prisma.workshop.findUnique({
      where: { ownerId: userId },
      select: { id: true },
    });
    if (own) {
      // Pemilik bengkel: tandai pesan pelanggan di semua percakapan bengkelnya
      const done = await this.prisma.message.updateMany({
        where: { readAt: null, sender: 'CUSTOMER', conversation: { workshopId: own.id } },
        data: { readAt: new Date() },
      });
      return { updated: done.count };
    }
    const result = await this.prisma.message.updateMany({
      where: { readAt: null, sender: 'WORKSHOP', conversation: { userId } },
      data: { readAt: new Date() },
    });
    return { updated: result.count };
  }

  async createEstimate(
    userId: number,
    conversationId: number,
    dto: { title: string; description?: string; note?: string; price: number },
  ) {
    const { isCustomer } = await this.access(userId, conversationId);
    if (isCustomer) {
      throw new ForbiddenException('Hanya bengkel yang boleh mengirim estimasi');
    }
    const message = await this.prisma.message.create({
      data: {
        conversationId,
        sender: 'WORKSHOP',
        type: 'ESTIMATE',
        title: dto.title,
        description: dto.description,
        note: dto.note,
        price: dto.price,
        estimateStatus: 'WAITING',
      },
    });
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });
    return this.mapMessage(message, false);
  }

  async answerEstimate(userId: number, messageId: number, approved: boolean) {
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message || message.type !== 'ESTIMATE') {
      throw new NotFoundException('Estimasi tidak ditemukan');
    }
    const { isCustomer, conversation } = await this.access(userId, message.conversationId);
    if (!isCustomer) {
      throw new ForbiddenException('Hanya pelanggan yang boleh menjawab estimasi');
    }
    if (message.estimateStatus !== 'WAITING') {
      throw new BadRequestException('Estimasi ini sudah dijawab');
    }

    // Estimasi yang disetujui menambah total biaya reservasi yang sedang berjalan
    const booking = approved
      ? ((await this.prisma.booking.findFirst({
          where: { userId: conversation.userId, workshopId: conversation.workshopId, status: 'IN_PROGRESS' },
          orderBy: { id: 'desc' },
          select: { id: true },
        })) ??
        (await this.prisma.booking.findFirst({
          where: { userId: conversation.userId, workshopId: conversation.workshopId, status: 'CONFIRMED' },
          orderBy: { id: 'desc' },
          select: { id: true },
        })))
      : null;

    const [updated] = await this.prisma.$transaction([
      this.prisma.message.update({
        where: { id: messageId },
        data: { estimateStatus: approved ? 'APPROVED' : 'REJECTED' },
      }),
      // Dikirim atas nama pelanggan supaya bengkel mendapat penanda "belum dibaca"
      this.prisma.message.create({
        data: {
          conversationId: message.conversationId,
          sender: 'CUSTOMER',
          type: 'INFO',
          text: `Pelanggan ${approved ? 'menyetujui' : 'menunda'} ${message.title ?? 'estimasi'}`,
        },
      }),
      this.prisma.conversation.update({
        where: { id: message.conversationId },
        data: { updatedAt: new Date() },
      }),
      ...(booking
        ? [
            this.prisma.booking.update({
              where: { id: booking.id },
              data: { totalPrice: { increment: message.price ?? 0 } },
            }),
          ]
        : []),
    ]);
    return this.mapMessage(updated, true);
  }
}
