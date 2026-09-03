import type { RequestHandler } from 'express';
import { passportListQuerySchema } from '../validators/query.js';
import {
  passportCreateSchema,
  passportUpdateSchema,
} from '../validators/passport.js';
import * as service from '../services/passport.service.js';
import { notFound } from '../utils/http.js';
import { uuidParam } from '../utils/ids.js';

const paramString = (
  value: string | string[] | undefined
): string =>
  Array.isArray(value)
    ? value[0] ?? ''
    : value ?? '';

export const list: RequestHandler = async (
  req,
  res
) => {
  const query =
    passportListQuerySchema.parse(req.query);

  res.json(
    await service.listPassports(query)
  );
};

export const search: RequestHandler = async (
  req,
  res
) => {
  const query =
    passportListQuerySchema.parse(req.query);

  const rawQ = req.query.q;

  const q =
    typeof rawQ === 'string'
      ? rawQ
      : Array.isArray(rawQ)
        ? String(rawQ[0] ?? '')
        : '';

  res.json(
    await service.listPassports({
      ...query,
      q: q.trim(),
    })
  );
};

export const get: RequestHandler = async (
  req,
  res
) => {
  const p = await service.getPassport(
    uuidParam(
      paramString(req.params.id),
      'passport id'
    )
  );

  if (!p) {
    throw notFound('Passport not found');
  }

  res.json(p);
};

export const create: RequestHandler = async (
  req,
  res
) => {
  res.status(201).json(
    await service.createPassport(
      req.user!.id,
      passportCreateSchema.parse(req.body)
    )
  );
};

export const update: RequestHandler = async (
  req,
  res
) => {
  res.json(
    await service.updatePassport(
      req.user!.id,
      uuidParam(
        paramString(req.params.id),
        'passport id'
      ),
      passportUpdateSchema.parse(req.body)
    )
  );
};

export const remove: RequestHandler = async (
  req,
  res
) => {
  await service.deletePassport(
    req.user!.id,
    uuidParam(
      paramString(req.params.id),
      'passport id'
    )
  );

  res.status(204).send();
};