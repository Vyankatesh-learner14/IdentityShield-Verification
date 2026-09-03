import type { RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import argon2 from 'argon2';
import { prisma } from '../config/prisma.js';
import { userCreateSchema, userUpdateSchema } from '../validators/auth.js';
import { audit } from '../services/audit.service.js';
import { safeUser } from '../services/auth.service.js';
import { adminListQuerySchema } from '../validators/query.js';
import { uuidParam } from '../utils/ids.js';

export const users: RequestHandler = async (req, res) => {
  const { page, pageSize, q = '' } =
    adminListQuerySchema.parse(req.query);

  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          {
            name: {
              contains: q,
              mode: 'insensitive',
            },
          },
          {
            email: {
              contains: q,
              mode: 'insensitive',
            },
          },
        ],
      }
    : {};

  const [rows, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),

    prisma.user.count({
      where,
    }),
  ]);

  res.json({
    items: rows.map(safeUser),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
};

export const createUser: RequestHandler = async (req, res) => {
  const d = userCreateSchema.parse(req.body);

  const user = await prisma.user.create({
    data: {
      name: d.name,
      email: d.email.toLowerCase(),
      passwordHash: await argon2.hash(d.password),
      role: d.role,
    },
  });

  await audit(
    req.user!.id,
    'USER_CREATED',
    'User',
    user.id,
    {
      role: user.role,
    }
  );

  res.status(201).json(safeUser(user));
};

export const updateUser: RequestHandler = async (req, res) => {
  const d = userUpdateSchema.parse(req.body);
  const { password, ...rest } = d;

  const user = await prisma.user.update({
    where: {
      id: uuidParam(
        Array.isArray(req.params.id)
          ? req.params.id[0]
          : req.params.id,
        'user id'
      ),
    },

    data: {
      ...rest,
      ...(password
        ? {
            passwordHash: await argon2.hash(password),
          }
        : {}),
    },
  });

  await audit(
    req.user!.id,
    d.role ? 'ROLE_CHANGED' : 'USER_UPDATED',
    'User',
    user.id,
    {
      fields: Object.keys(d),
    }
  );

  if (d.status === 'DISABLED') {
    await audit(
      req.user!.id,
      'ACCOUNT_DISABLED',
      'User',
      user.id
    );
  }

  res.json(safeUser(user));
};

export const passports: RequestHandler = async (req, res) => {
  const { page, pageSize, q = '' } =
    adminListQuerySchema.parse(req.query);

  const where: Prisma.PassportWhereInput = q
    ? {
        OR: [
          {
            passportNumber: {
              contains: q,
              mode: 'insensitive',
            },
          },
          {
            fullName: {
              contains: q,
              mode: 'insensitive',
            },
          },
          {
            nationality: {
              contains: q,
              mode: 'insensitive',
            },
          },
        ],
      }
    : {};

  const [items, total] = await prisma.$transaction([
    prisma.passport.findMany({
      where,

      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },

      orderBy: {
        createdAt: 'desc',
      },

      skip: (page - 1) * pageSize,
      take: pageSize,
    }),

    prisma.passport.count({
      where,
    }),
  ]);

  res.json({
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
};

export const auditLogs: RequestHandler = async (req, res) => {
  const { page, pageSize, q = '' } =
    adminListQuerySchema.parse(req.query);

  const where: Prisma.AuditLogWhereInput = q
    ? {
        OR: [
          {
            action: {
              contains: q,
              mode: 'insensitive',
            },
          },
          {
            resourceType: {
              contains: q,
              mode: 'insensitive',
            },
          },
          {
            resourceId: {
              equals: q,
            },
          },
        ],
      }
    : {};

  const [items, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,

      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },

      orderBy: {
        createdAt: 'desc',
      },

      skip: (page - 1) * pageSize,
      take: pageSize,
    }),

    prisma.auditLog.count({
      where,
    }),
  ]);

  res.json({
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
};