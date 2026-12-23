import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async createOrg(userId: string, data: { name: string; kind: string }) {
    return this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: { name: data.name, kind: data.kind as never },
      });
      await tx.orgMember.create({
        data: { orgId: org.id, userId, orgRole: 'OWNER' },
      });
      return org;
    });
  }

  async getOrg(id: string) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');
    return { id: org.id, name: org.name, kind: org.kind, verifiedAt: org.verifiedAt };
  }

  async updateOrg(userId: string, orgId: string, data: { name?: string }) {
    await this.assertOrgAdmin(userId, orgId);
    return this.prisma.organization.update({ where: { id: orgId }, data });
  }

  async getMembers(userId: string, orgId: string) {
    await this.assertOrgMember(userId, orgId);
    return this.prisma.orgMember.findMany({ where: { orgId } });
  }

  async addMember(userId: string, orgId: string, targetUserId: string, orgRole: string) {
    await this.assertOrgAdmin(userId, orgId);
    return this.prisma.orgMember.upsert({
      where: { orgId_userId: { orgId, userId: targetUserId } },
      create: { orgId, userId: targetUserId, orgRole: orgRole as never },
      update: { orgRole: orgRole as never },
    });
  }

  async removeMember(userId: string, orgId: string, targetUserId: string) {
    await this.assertOrgOwner(userId, orgId);
    await this.prisma.orgMember.delete({
      where: { orgId_userId: { orgId, userId: targetUserId } },
    });
  }

  private async assertOrgMember(userId: string, orgId: string) {
    const member = await this.prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId } },
    });
    if (!member) throw new ForbiddenException('Not an org member');
  }

  private async assertOrgAdmin(userId: string, orgId: string) {
    const member = await this.prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId } },
    });
    if (!member || !['OWNER', 'ADMIN'].includes(member.orgRole)) {
      throw new ForbiddenException('Insufficient org role');
    }
  }

  private async assertOrgOwner(userId: string, orgId: string) {
    const member = await this.prisma.orgMember.findUnique({
      where: { orgId_userId: { orgId, userId } },
    });
    if (!member || member.orgRole !== 'OWNER') {
      throw new ForbiddenException('Must be org owner');
    }
  }
}
