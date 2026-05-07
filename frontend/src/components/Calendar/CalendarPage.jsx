import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { FiChevronLeft, FiChevronRight, FiPlus, FiX, FiClock, FiMapPin, FiUser, FiCalendar } from 'react-icons/fi';
import './CalendarPage.css';

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([
    { id: 1, date: new Date(2026, 4, 5).toDateString(), title: 'Dr. Sharma', type: 'meeting' },
    { id: 2, date: new Date(2026, 4, 12).toDateString(), title: 'Follow up', type: 'call' },
    { id: 3, date: new Date(2026, 4, 18).toDateString(), title: 'Webinar', type: 'meeting' },
  ]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [newEvent, setNewEvent] = useState({ title: '', type: 'meeting', time: '10:00' });
  
  const { hcps } = useSelector((state) => state.interaction);
  const [suggestions, setSuggestions] = useState([]);

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleCellClick = (date) => {
    const clickedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), date);
    setSelectedDate(clickedDate);
    setShowAddModal(true);
  };

  const handleTitleChange = (e) => {
    const value = e.target.value;
    setNewEvent({...newEvent, title: value});
    
    if (value.length > 1) {
      const searchTerm = value.toLowerCase();
      const isMeetingWith = searchTerm.startsWith('meeting with ');
      const namePart = isMeetingWith ? searchTerm.replace('meeting with ', '') : searchTerm;
      
      const filtered = hcps.filter(hcp => 
        hcp.name.toLowerCase().includes(namePart) || 
        hcp.specialty.toLowerCase().includes(namePart)
      ).slice(0, 5); // Limit to 5 suggestions
      
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  };

  const handleSelectHCP = (hcp) => {
    setNewEvent({...newEvent, title: `Meeting with ${hcp.name}`});
    setSuggestions([]);
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newEvent.title) return;

    const eventToAdd = {
      id: Date.now(),
      date: selectedDate.toDateString(),
      ...newEvent
    };

    setEvents([...events, eventToAdd]);
    setShowAddModal(false);
    setNewEvent({ title: '', type: 'meeting', time: '10:00' });
    setSuggestions([]);
  };

  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const totalCells = 42; // 6 rows * 7 days

    const cells = [];
    
    // Previous month padding
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push({ date: prevMonthLastDay - i, current: false });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      cells.push({ date: i, current: true });
    }

    // Next month padding
    const remaining = totalCells - cells.length;
    for (let i = 1; i <= remaining; i++) {
      cells.push({ date: i, current: false });
    }

    return cells.map((cell, idx) => {
      const cellDateObj = new Date(year, cell.current ? month : (cell.date > 20 ? month - 1 : month + 1), cell.date);
      const dateStr = cellDateObj.toDateString();
      const dayEvents = events.filter(e => e.date === dateStr);
      const isToday = new Date().toDateString() === dateStr;

      return (
        <div 
          key={idx} 
          className={`calendar-cell ${!cell.current ? 'inactive' : ''} ${isToday ? 'today' : ''}`}
          onClick={() => cell.current && handleCellClick(cell.date)}
        >
          <span className="cell-date">{cell.date}</span>
          <div className="event-container">
            {dayEvents.map(event => (
              <div key={event.id} className={`event ${event.type}`}>
                {event.title}
              </div>
            ))}
          </div>
        </div>
      );
    });
  };

  return (
    <div className="calendar-page animate-fade-in">
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Calendar</h1>
          <p className="page-subtitle">Schedule and upcoming events.</p>
        </div>
        <div className="calendar-controls">
          <button className="btn-outline-small" onClick={handlePrevMonth}><FiChevronLeft /></button>
          <span className="current-month">{months[currentDate.getMonth()]} {currentDate.getFullYear()}</span>
          <button className="btn-outline-small" onClick={handleNextMonth}><FiChevronRight /></button>
        </div>
      </div>

      <div className="calendar-grid glass-panel">
        {days.map(day => (
          <div key={day} className="calendar-day-header">{day}</div>
        ))}
        {renderCalendar()}
      </div>

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content glass-panel slide-in-up" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Schedule Event</h2>
              <button className="close-btn" onClick={() => setShowAddModal(false)}><FiX /></button>
            </div>
            <form onSubmit={handleAddEvent}>
              <div className="form-body">
                <p className="selected-date-text">
                  <FiCalendar /> {selectedDate?.toDateString()}
                </p>
                <div className="form-item suggestion-wrapper">
                  <label>Event Title</label>
                  <input 
                    type="text" 
                    placeholder="Meeting with..." 
                    value={newEvent.title}
                    onChange={handleTitleChange}
                    autoFocus
                    autoComplete="off"
                  />
                  {suggestions.length > 0 && (
                    <div className="suggestions-dropdown glass-panel shadow-lg">
                      {suggestions.map(hcp => (
                        <div key={hcp.id} className="suggestion-item" onClick={() => handleSelectHCP(hcp)}>
                          <div className="suggestion-icon"><FiUser /></div>
                          <div className="suggestion-info">
                            <span className="suggestion-name">{hcp.name}</span>
                            <span className="suggestion-specialty">{hcp.specialty}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="form-row">
                  <div className="form-item">
                    <label>Type</label>
                    <select value={newEvent.type} onChange={e => setNewEvent({...newEvent, type: e.target.value})}>
                      <option value="meeting">Meeting</option>
                      <option value="call">Call</option>
                      <option value="webinar">Webinar</option>
                    </select>
                  </div>
                  <div className="form-item">
                    <label>Time</label>
                    <input type="time" value={newEvent.time} onChange={e => setNewEvent({...newEvent, time: e.target.value})} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Add Event</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
