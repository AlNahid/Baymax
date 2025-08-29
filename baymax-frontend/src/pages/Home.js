import React, { useState, useEffect, useRef } from 'react';
import Navigation from '../components/Navigation/Navigation';
import { medicineAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import '../styles/Home.css';

const Home = ({ currentPage, setCurrentPage }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const prevDateRef = useRef(currentDate.toDateString());
  const { user } = useAuth();
  const [medications, setMedications] = useState({
    morning: [],
    noon: [],
    night: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const pollRef = useRef();
  const midnightRef = useRef();

  // Fetch medicines from backend
  // Notification logic
  const getNotificationMessages = (medications) => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const notifSet = new Set();
    const notifArr = [];
    ['morning', 'noon', 'night'].forEach(slot => {
      medications[slot].forEach(med => {
        if (med.isCompleted) return;
        // Missed dose: not taken, scheduled time passed
        let slotHour = slot === 'morning' ? 8 : slot === 'noon' ? 13 : 20;
        let slotDate = new Date(now);
        slotDate.setHours(slotHour, 0, 0, 0);
        if (!med.taken && now > slotDate) {
          const msg = `Missed dose: ${med.name} (${slot})`;
          if (!notifSet.has(msg)) {
            notifSet.add(msg);
            notifArr.push({ type: 'missed', message: msg, time: slotDate });
          }
        }
        // Upcoming dose: not taken, scheduled time in future, nearest only
        if (!med.taken && now <= slotDate) {
          const msg = `Upcoming dose: ${med.name} (${slot}) at ${slotDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
          if (!notifSet.has(msg)) {
            notifSet.add(msg);
            notifArr.push({ type: 'upcoming', message: msg, time: slotDate });
          }
        }
      });
    });
    // Sort: missed first, then upcoming by time
    notifArr.sort((a, b) => a.time - b.time);
  return notifArr;
  };

  useEffect(() => {
    const fetchMedicines = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await medicineAPI.getAllMedicines();
      const medicines = response.data?.medicines || [];
      
      const groupedMeds = {
        morning: [],
        noon: [],
        night: []
      };
      
      medicines.forEach(med => {
        const today = new Date().toISOString().split('T')[0];
        const todayIntake = med.intakeHistory?.find(intake => 
          new Date(intake.date).toISOString().split('T')[0] === today
        ) || { morning: { taken: false }, noon: { taken: false }, night: { taken: false } };
        
        // Calculate if program is completed
        const dailyPills = (med.dailyDosage?.morning || 0) + (med.dailyDosage?.noon || 0) + (med.dailyDosage?.night || 0);
        const totalPillsNeeded = dailyPills * med.program;
        
        let actualPillsConsumed = 0;
        if (med.intakeHistory && med.intakeHistory.length > 0) {
          med.intakeHistory.forEach(intake => {
            if (intake.morning?.taken) actualPillsConsumed += (med.dailyDosage?.morning || 0);
            if (intake.noon?.taken) actualPillsConsumed += (med.dailyDosage?.noon || 0);
            if (intake.night?.taken) actualPillsConsumed += (med.dailyDosage?.night || 0);
          });
        }
        
        const progressPercentage = totalPillsNeeded > 0 ? 
          Math.max(0, Math.min(100, (actualPillsConsumed / totalPillsNeeded) * 100)) : 0;
        const isCompleted = progressPercentage >= 100;
        
        const medicineData = {
          id: med._id,
          name: med.name,
          dose: `${med.dose}mg`,
          foodRelation: med.foodRelation,
          remaining: med.quantity,
          isCompleted
        };
        
        if (med.dailyDosage.morning > 0) {
          groupedMeds.morning.push({
            ...medicineData,
            count: med.dailyDosage.morning,
            taken: todayIntake.morning?.taken || false
          });
        }
        if (med.dailyDosage.noon > 0) {
          groupedMeds.noon.push({
            ...medicineData,
            count: med.dailyDosage.noon,
            taken: todayIntake.noon?.taken || false
          });
        }
        if (med.dailyDosage.night > 0) {
          groupedMeds.night.push({
            ...medicineData,
            count: med.dailyDosage.night,
            taken: todayIntake.night?.taken || false
          });
        }
      });
      
  setMedications(groupedMeds);
  setNotifications(getNotificationMessages(groupedMeds));
    } catch (error) {
      setError(`Failed to load medicines: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

    if (user) {
      fetchMedicines();
      // Poll every 1 minute
      if (!pollRef.current) {
  pollRef.current = setInterval(fetchMedicines, 60000);
      }
      // Set up midnight timer
      if (!midnightRef.current) {
        const now = new Date();
        const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
        const msUntilMidnight = nextMidnight - now;
        midnightRef.current = setTimeout(() => {
          setCurrentDate(new Date());
          prevDateRef.current = new Date().toDateString();
          fetchMedicines();
          // Set up next midnight timer
          midnightRef.current = null;
        }, msUntilMidnight);
      }
    } else {
      setLoading(false);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (midnightRef.current) clearTimeout(midnightRef.current);
    };
  }, [user]);

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleTakeMedicine = async (timeOfDay, medicineId) => {
    try {
      const currentMed = medications[timeOfDay].find(med => med.id === medicineId);
      if (!currentMed) return;

      const newTakenStatus = !currentMed.taken;
      const count = currentMed.count;

      // Check if medicine is out of stock when trying to take it
      if (newTakenStatus && currentMed.remaining < count) {
        setError(`Cannot take ${currentMed.name}: Not enough pills remaining (${currentMed.remaining} available, ${count} needed)`);
        return;
      }

      // Calculate new remaining count
      const newRemainingCount = newTakenStatus 
        ? currentMed.remaining - count 
        : currentMed.remaining + count;

      // Update UI immediately - update remaining count for ALL instances of this medicine
      setMedications(prev => {
        const updated = { ...prev };
        // Update all time slots for this medicine
        ['morning', 'noon', 'night'].forEach(slot => {
          updated[slot] = prev[slot].map(med => {
            if (med.id === medicineId) {
              return {
                ...med,
                taken: slot === timeOfDay ? newTakenStatus : med.taken,
                remaining: newRemainingCount
              };
            }
            return med;
          });
        });
        return updated;
      });

      // Record the intake in backend
      await medicineAPI.recordIntake(medicineId, timeOfDay, newTakenStatus, count);

      // Update medicine log
      if (newTakenStatus) {
        await medicineAPI.addMedicineLog(medicineId, timeOfDay);
      } else {
        await medicineAPI.removeMedicineLog(medicineId, timeOfDay);
      }

    } catch (error) {
      setError(`Failed to record medicine intake: ${error.message}`);
    }
  };

  const renderMedicineSection = (timeOfDay, title, icon) => {
    const meds = medications[timeOfDay];
    
    return (
      <div className="medicine-section">
        <div className="section-header">
          <span className="section-icon">{icon}</span>
          <h3>{title}</h3>
        </div>
        
        {meds.length === 0 ? (
          <div className="no-medicines">
            <p>No medicines scheduled for {title.toLowerCase()}</p>
          </div>
        ) : (
          <div className="medicine-list">
            {meds.map(med => {
              const isOutOfStock = !med.taken && med.remaining < med.count;
              const isCompleted = med.isCompleted;
              
              return (
                <div key={med.id} className={`medicine-card ${med.taken ? 'taken' : ''} ${isOutOfStock ? 'out-of-stock' : ''} ${isCompleted ? 'completed' : ''}`}>
                  <div className="medicine-info">
                    <h4 className={med.taken ? 'strikethrough' : ''}>{med.name}</h4>
                    <p className="medicine-dose">{med.dose}</p>
                    {isCompleted ? (
                      <p className="medicine-details completed-text">
                        ✅ Program completed
                      </p>
                    ) : (
                      <p className="medicine-details">
                        Take {med.count} pill{med.count > 1 ? 's' : ''} • {med.foodRelation}
                      </p>
                    )}
                    <p className="medicine-remaining">
                      {med.remaining} pills remaining
                      {med.remaining <= 5 && med.remaining > 0 && !isCompleted && <span className="low-stock"> ⚠️ Low stock</span>}
                      {isOutOfStock && !isCompleted && <span className="out-of-stock-warning"> ❌ Out of stock</span>}
                    </p>
                  </div>
                  {isCompleted ? (
                    <div className="completed-indicator">
                      <span style={{ color: '#4caf50', fontWeight: 'bold' }}>Completed</span>
                    </div>
                  ) : (
                    <button 
                      className={`take-button ${med.taken ? 'undo' : 'take'} ${isOutOfStock ? 'disabled' : ''}`}
                      onClick={() => handleTakeMedicine(timeOfDay, med.id)}
                      disabled={isOutOfStock}
                    >
                      {isOutOfStock ? 'Out of Stock' : (med.taken ? 'Undo' : 'Take')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="home-container">
  <Navigation currentPage={currentPage} setCurrentPage={setCurrentPage} notifications={notifications} />
      
      <div className="home-content">
        <div className="date-header">
          <h1>Today's Medications</h1>
          <p className="current-date">{formatDate(currentDate)}</p>
        </div>

        <div className="week-view">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => {
            const dayDate = new Date();
            dayDate.setDate(currentDate.getDate() - currentDate.getDay() + index);
            const isToday = dayDate.toDateString() === currentDate.toDateString();
            
            return (
              <div key={day} className={`day-pill ${isToday ? 'today' : ''}`}>
                <span className="day-name">{day}</span>
                <span className="day-number">{dayDate.getDate()}</span>
              </div>
            );
          })}
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
            Loading your medicines...
          </div>
        )}

        {error && (
          <div style={{ textAlign: 'center', padding: '20px', color: '#d32f2f', background: '#ffebee', borderRadius: '8px', margin: '20px 0' }}>
            {error}
          </div>
        )}

        {!loading && !error && (
          <div className="medicine-sections">
            {renderMedicineSection('morning', 'Morning', '🌅')}
            {renderMedicineSection('noon', 'Noon', '☀️')}
            {renderMedicineSection('night', 'Night', '🌙')}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
