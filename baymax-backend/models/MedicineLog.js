const mongoose = require('mongoose');

const medicineLogSchema = new mongoose.Schema({
	user: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'User',
		required: true
	},
	medicine: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'Medicine',
		required: true
	},
	timeOfDay: {
		type: String,
		enum: ['morning', 'noon', 'night'],
		required: true
	},
	takenAt: {
		type: Date,
		default: Date.now
	}
});

module.exports = mongoose.model('MedicineLog', medicineLogSchema);
