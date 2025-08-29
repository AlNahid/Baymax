const express = require('express');
const MedicineLog = require('../models/MedicineLog');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all log entries for user
router.get('/', auth, async (req, res) => {
	const logs = await MedicineLog.find({ user: req.user._id }).populate('medicine').sort({ takenAt: -1 });
	res.json({ status: 'success', data: { logs } });
});

// Add log entry
router.post('/add', auth, async (req, res) => {
	const { medicineId, timeOfDay } = req.body;
	const log = new MedicineLog({
		user: req.user._id,
		medicine: medicineId,
		timeOfDay
	});
	await log.save();
	res.status(201).json({ status: 'success', data: { log } });
});

// Remove log entry
router.delete('/remove', auth, async (req, res) => {
	const { medicineId, timeOfDay } = req.body;
	const log = await MedicineLog.findOneAndDelete({
		user: req.user._id,
		medicine: medicineId,
		timeOfDay
	});
	if (!log) return res.status(404).json({ status: 'error', message: 'Log not found' });
	res.json({ status: 'success' });
});

module.exports = router;
