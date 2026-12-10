// The request lifecycle as data, so the rules live in ONE place and are easy to test and explain.
//
//   pending -> accepted | rejected          (provider)
//   accepted -> in_progress                 (provider)
//   in_progress -> completed                (provider)
//   pending | accepted -> cancelled         (customer)
const STATUSES = ['pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled'];

const TRANSITIONS = {
  provider: {
    pending: ['accepted', 'rejected'],
    accepted: ['in_progress'],
    in_progress: ['completed'],
  },
  customer: {
    pending: ['cancelled'],
    accepted: ['cancelled'],
  },
};

// A customer may not have two open requests for the same service.
const OPEN_STATUSES = ['pending', 'accepted', 'in_progress'];

const allowedTransitions = (role, from) => (TRANSITIONS[role] && TRANSITIONS[role][from]) || [];
const canTransition = (role, from, to) => allowedTransitions(role, from).includes(to);

module.exports = { STATUSES, OPEN_STATUSES, allowedTransitions, canTransition };
