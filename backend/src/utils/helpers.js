// Escape user input before putting it in a RegExp (prevents regex injection / ReDoS-style input).
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Works for both an ObjectId and a populated document.
const idOf = (ref) => String(ref && ref._id ? ref._id : ref);

const paginate = ({ page, limit }) => ({ skip: (page - 1) * limit, limit });
const pageMeta = (page, limit, total) => ({ page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });

module.exports = { escapeRegex, idOf, paginate, pageMeta };
