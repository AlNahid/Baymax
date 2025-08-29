import React, { useEffect, useState } from 'react';
import { medicineAPI } from '../services/api';
import '../styles/MedicineForm.css';

const MedicineLog = () => {
	const [logs, setLogs] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');

	useEffect(() => {
		const fetchLogs = async () => {
			try {
				const res = await medicineAPI.getMedicineLogs();
				setLogs(res.data.logs);
			} catch (err) {
				setError('Failed to fetch medicine logs');
			} finally {
				setLoading(false);
			}
		};
		fetchLogs();
	}, []);

	return (
		<div className="medicine-log-page">
			<h1>Medicine Log</h1>
			{loading ? (
				<p>Loading...</p>
			) : error ? (
				<p className="error">{error}</p>
			) : logs.length === 0 ? (
				<p>No medicine log entries found.</p>
			) : (
				<table className="medicine-log-table">
					<thead>
						<tr>
							<th>Medicine</th>
							<th>Time of Day</th>
							<th>Date</th>
						</tr>
					</thead>
					<tbody>
						{logs.map(log => (
							<tr key={log._id}>
								<td>{log.medicine?.name || 'Unknown'}</td>
								<td>{log.timeOfDay}</td>
								<td>{new Date(log.takenAt).toLocaleString()}</td>
							</tr>
						))}
					</tbody>
				</table>
			)}
		</div>
	);
};

export default MedicineLog;
