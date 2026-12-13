const express = require('express');
const {
  getPublicProperties,
  getProperties,
  createProperty,
  updateProperty,
  getRooms,
  createRoom,
  updateRoom,
} = require('../controllers/propertyController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Public properties endpoint for registration form
router.get('/public', getPublicProperties);

router.use(authenticate, authorizeRoles('management', 'admin'));

router.get('/', getProperties);
router.post('/', createProperty);
router.put('/:id', updateProperty);

router.get('/rooms', getRooms);
router.post('/rooms', createRoom);
router.put('/rooms/:id', updateRoom);

module.exports = router;
