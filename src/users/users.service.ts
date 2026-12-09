import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly select = { id: true, email: true, name: true, role: true } as const;

  async me(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: this.select });
    if (!user) throw new NotFoundException();
    return user;
  }

  updateName(id: string, name: string) {
    return this.prisma.user.update({ where: { id }, data: { name }, select: this.select });
  }
}
