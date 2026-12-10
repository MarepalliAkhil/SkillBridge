const router = require('express').Router();
const ctrl = require('../controllers/category.controller');
const validate = require('../middleware/validate');
const v = require('../validators/category.validators');
const { protect, optionalAuth, restrictTo } = require('../middleware/auth');

router.get('/', optionalAuth, validate(v.list), ctrl.list);
router.post('/', protect, restrictTo('admin'), validate(v.create), ctrl.create);
router.patch('/:id', protect, restrictTo('admin'), validate(v.update), ctrl.update);
router.delete('/:id', protect, restrictTo('admin'), validate(v.idOnly), ctrl.remove);

module.exports = router;
