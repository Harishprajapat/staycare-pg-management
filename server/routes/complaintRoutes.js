const express = require('express');
const {
  createComplaint,
  getMyComplaints,
  getComplaintDetails,
} = require('../controllers/complaintController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { uploadComplaintImages } = require('../middleware/upload');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorizeRoles('student'),
  uploadComplaintImages.array('images', 5),
  createComplaint
);
router.get('/my', authorizeRoles('student'), getMyComplaints);
router.get('/:id', getComplaintDetails);

module.exports = router;
