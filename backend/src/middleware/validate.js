const AppError = require('../utils/AppError');

// validate({ body, query, params }) with Zod schemas.
// Parsed (trimmed/coerced/unknown-keys-stripped) data is placed on req.validated.
// Unknown body fields are dropped, which also prevents mass-assignment (e.g. sending role: "admin").
module.exports = (schemas) => (req, res, next) => {
  const validated = {};
  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.') || key,
        message: i.message,
      }));
      return next(new AppError('Validation failed', 400, details));
    }
    validated[key] = result.data;
  }
  req.validated = validated;
  next();
};
