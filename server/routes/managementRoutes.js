const express = require('express');
const {
  getDashboardStats,
  getAllComplaints,
  acknowledgeComplaint,
  assignComplaint,
  updateComplaintStatus,
  addRemark,
  getComplaintAuditHistory,
  downloadAuditPDF,
  getWhatsAppShareData,
  getStudents,
  createStudent,
  updateStudent,
  toggleStudentStatus,
} = require('../controllers/managementController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorizeRoles('management', 'admin'));

// Analytics & Dashboard
router.get('/dashboard', getDashboardStats);

// Complaints Management
router.get('/complaints', getAllComplaints);
router.patch('/complaints/:id/acknowledge', acknowledgeComplaint);
router.patch('/complaints/:id/assign', assignComplaint);
router.patch('/complaints/:id/status', updateComplaintStatus);
router.post('/complaints/:id/remarks', addRemark);

// Audit History, PDF & WhatsApp
router.get('/complaints/:id/audit', getComplaintAuditHistory);
router.get('/complaints/:id/pdf', downloadAuditPDF);
router.get('/complaints/:id/whatsapp', getWhatsAppShareData);

// Student Management
router.get('/students', getStudents);
router.post('/students', createStudent);
router.put('/students/:id', updateStudent);
router.patch('/students/:id/toggle-status', toggleStudentStatus);

module.exports = router;
