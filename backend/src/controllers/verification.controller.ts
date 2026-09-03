import type { RequestHandler } from 'express';
import { verificationSchema } from '../validators/verification.js';
import * as service from '../services/verification.service.js';
import {
  notFound,
  badRequest,
} from '../utils/http.js';
import { unlink } from 'node:fs/promises';
import { uuidParam } from '../utils/ids.js';
import { verificationListQuerySchema } from '../validators/query.js';

export const create: RequestHandler = async (req, res) => {
  const fields =
    (req.files as
      | {
          [fieldname: string]: Express.Multer.File[];
        }
      | undefined) ?? {};

  const uploads = Object.values(fields).flat();

  const files = Object.entries(fields).flatMap(
    ([field, items]) =>
      items.map((f) => ({
        path: f.path,
        filename: f.originalname,
        mimetype: f.mimetype,
        size: f.size,
        documentType:
          field === 'personPhoto'
            ? 'PERSON_PHOTO'
            : 'DOCUMENT',
      }))
  );

  try {
    const body = verificationSchema.parse(req.body);

    if (!files.length) {
      throw badRequest(
        'At least one document or person photo is required'
      );
    }

    res.status(201).json(
      await service.createVerification(
        req.user!.id,
        body.passportId ?? null,
        files
      )
    );
  } finally {
    await Promise.allSettled(
      uploads.map((file) =>
        unlink(file.path).catch(() => undefined)
      )
    );
  }
};

export const list: RequestHandler = async (req, res) => {
  const query =
    verificationListQuerySchema.parse(req.query);

  res.json(
    await service.listVerifications(
      req.user!.id,
      req.user!.role,
      query.page,
      query.pageSize,
      query.status
    )
  );
};

export const get: RequestHandler = async (req, res) => {
  const id = uuidParam(
    Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id,
    'verification id'
  );

  const v = await service.getVerification(
    id,
    req.user!.id,
    req.user!.role
  );

  if (!v) {
    throw notFound('Verification not found');
  }

  res.json(v);
};

export const decision: RequestHandler = async (req, res) => {
  const id = uuidParam(
    Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id,
    'verification id'
  );

  const d = String(
    req.body?.decision ?? ''
  ).toUpperCase();

  if (
    !['CLEAR', 'REVIEW', 'REJECTED'].includes(d)
  ) {
    throw badRequest(
      'Invalid verification decision'
    );
  }

  res.json(
    await service.setDecision(
      id,
      req.user!.id,
      req.user!.role,
      d as 'CLEAR' | 'REVIEW' | 'REJECTED'
    )
  );
};

export const process: RequestHandler = async (
  req,
  res
) => {
  const id = uuidParam(
    Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id,
    'verification id'
  );

  const body = req.body?.analysis;

  if (!body || typeof body !== 'object') {
    throw badRequest(
      'Screening analysis is required'
    );
  }

  res.json(
    await service.processDemoVerification(
      id,
      req.user!.id,
      req.user!.role,
      body
    )
  );
};

export const results: RequestHandler = async (
  req,
  res
) => {
  const id = uuidParam(
    Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id,
    'verification id'
  );

  const r = await service.getResults(
    id,
    req.user!.id,
    req.user!.role
  );

  if (!r) {
    throw notFound('Verification not found');
  }

  res.json(r);
};