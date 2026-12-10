const { z } = require('zod');
const { idParam } = require('./common');

const base = {
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50),
  description: z.string().trim().max(300).optional(),
};

exports.create = { body: z.object(base) };
exports.update = {
  params: idParam,
  body: z.object({ ...base, name: base.name.optional(), isActive: z.boolean().optional() }),
};
exports.idOnly = { params: idParam };
exports.list = { query: z.object({ includeInactive: z.enum(['true', 'false']).optional() }) };
