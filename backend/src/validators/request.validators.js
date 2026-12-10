const { z } = require('zod');
const { objectId, idParam, pagination } = require('./common');
const { STATUSES } = require('../utils/requestStatus');

const startOfTodayUtc = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

// Accepts "YYYY-MM-DD" (or ISO) not in the past; an empty string means "no preferred date".
const preferredDate = z
  .union([
    z.literal('').transform(() => undefined),
    z
      .string()
      .refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date')
      .transform((s) => new Date(s))
      .refine((d) => d >= startOfTodayUtc(), 'Preferred date cannot be in the past'),
  ])
  .optional();

exports.create = {
  body: z.object({
    service: objectId,
    message: z.string().trim().min(10, 'Please describe what you need (at least 10 characters)').max(1000),
    preferredDate,
  }),
};

exports.list = {
  query: z.object({ status: z.enum(STATUSES).optional(), ...pagination }),
};

exports.idOnly = { params: idParam };

exports.updateStatus = {
  params: idParam,
  body: z.object({
    status: z.enum(STATUSES, { message: 'Invalid status' }),
    note: z.string().trim().max(300).optional(),
  }),
};
