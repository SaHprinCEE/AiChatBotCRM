import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchHCPs, setFormData, createHCP, deleteHCP } from '../../store/slices/interactionSlice';
import { FiSearch, FiMapPin, FiMail, FiPhone, FiX, FiActivity, FiCalendar, FiFileText, FiPlus, FiUserPlus, FiTrash2 } from 'react-icons/fi';
import './HCPsPage.css';

export default function HCPsPage({ setActivePage }) {
  const dispatch = useDispatch();
  const { hcps } = useSelector((state) => state.interaction);
  const [selectedHCP, setSelectedHCP] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [newHCP, setNewHCP] = useState({
    name: '',
    specialty: '',
    institution: '',
    email: '',
    phone: '',
    territory: 'North India'
  });

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      dispatch(fetchHCPs(searchTerm));
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, dispatch]);

  const handleScheduleMeeting = (hcp) => {
    dispatch(setFormData({
      hcp_id: hcp.id,
      hcp_name: hcp.name,
      interaction_type: 'Meeting'
    }));
    setActivePage('interactions');
  };

  const handleAddHCP = async (e) => {
    e.preventDefault();
    if (!newHCP.name || !newHCP.specialty) {
      alert('Please fill in Name and Specialty');
      return;
    }
    await dispatch(createHCP(newHCP));
    setShowAddModal(false);
    setNewHCP({ name: '', specialty: '', institution: '', email: '', phone: '', territory: 'North India' });
  };

  const handleDeleteHCP = async (e, hcp) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete ${hcp.name}?`)) {
      await dispatch(deleteHCP(hcp.id));
    }
  };

  return (
    <div className="hcps-page animate-fade-in">
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Healthcare Professionals</h1>
          <p className="page-subtitle">Manage your network of HCPs.</p>
        </div>
        <div className="header-actions">
          <button className="btn-primary flex-center" onClick={() => setShowAddModal(true)}>
            <FiPlus style={{ marginRight: '8px' }} /> Add Doctor
          </button>
          <div className="search-bar">
            <FiSearch className="search-icon" />
            <input 
              type="text" 
              placeholder="Search name, specialty..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
        </div>
      </div>

      {hcps.length === 0 ? (
        <div className="no-results glass-panel animate-fade-in">
          <FiSearch size={48} />
          <h3>No results found</h3>
          <p>We couldn't find any HCPs matching "{searchTerm}". Try another name or specialty.</p>
          <button className="btn-secondary" onClick={() => setSearchTerm('')}>Clear Search</button>
        </div>
      ) : (
        <div className="hcp-grid">
          {hcps.map((hcp) => (
            <div key={hcp.id} className="hcp-card glass-panel">
              <div className="hcp-card-header">
                <div className="hcp-avatar">{hcp.name.split(' ').map(n => n[0]).join('').substring(0, 2)}</div>
                <div style={{ flex: 1 }}>
                  <h3 className="hcp-name">{hcp.name}</h3>
                  <span className="hcp-specialty">{hcp.specialty}</span>
                </div>
                <button className="delete-hcp-btn" title="Delete HCP" onClick={(e) => handleDeleteHCP(e, hcp)}>
                  <FiTrash2 />
                </button>
              </div>
              <div className="hcp-card-body">
                <div className="hcp-info-row">
                  <FiMapPin /> <span>{hcp.institution}</span>
                </div>
                <div className="hcp-info-row">
                  <FiMail /> <span>{hcp.email || 'N/A'}</span>
                </div>
                <div className="hcp-info-row">
                  <FiPhone /> <span>{hcp.phone || 'N/A'}</span>
                </div>
              </div>
              <div className="hcp-card-footer">
                <span className="hcp-territory">{hcp.territory}</span>
                <button className="btn-outline-small" onClick={() => setSelectedHCP(hcp)}>View Profile</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add HCP Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="hcp-modal glass-panel slide-in-up" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="hcp-profile-header">
                <div className="hcp-avatar large"><FiUserPlus /></div>
                <div className="hcp-header-info">
                  <h2>Add New Doctor</h2>
                  <p className="page-subtitle">Enter professional details below.</p>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}><FiX /></button>
            </div>
            
            <form onSubmit={handleAddHCP}>
              <div className="modal-content">
                <div className="form-grid-single">
                  <div className="form-item">
                    <label>Full Name *</label>
                    <input type="text" placeholder="Dr. John Doe" required value={newHCP.name} onChange={(e) => setNewHCP({...newHCP, name: e.target.value})} />
                  </div>
                  <div className="form-item">
                    <label>Specialty *</label>
                    <input type="text" placeholder="Oncology, Cardiology..." required value={newHCP.specialty} onChange={(e) => setNewHCP({...newHCP, specialty: e.target.value})} />
                  </div>
                  <div className="form-item">
                    <label>Institution</label>
                    <input type="text" placeholder="Hospital or Clinic Name" value={newHCP.institution} onChange={(e) => setNewHCP({...newHCP, institution: e.target.value})} />
                  </div>
                  <div className="form-item">
                    <label>Email Address</label>
                    <input type="email" placeholder="doctor@example.com" value={newHCP.email} onChange={(e) => setNewHCP({...newHCP, email: e.target.value})} />
                  </div>
                  <div className="form-item">
                    <label>Phone Number</label>
                    <input type="text" placeholder="+91-XXXXXXXXXX" value={newHCP.phone} onChange={(e) => setNewHCP({...newHCP, phone: e.target.value})} />
                  </div>
                  <div className="form-item">
                    <label>Territory</label>
                    <select value={newHCP.territory} onChange={(e) => setNewHCP({...newHCP, territory: e.target.value})}>
                      <option>North India</option>
                      <option>South India</option>
                      <option>East India</option>
                      <option>West India</option>
                      <option>Central India</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Profile</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedHCP && (
        <div className="modal-overlay" onClick={() => setSelectedHCP(null)}>
          <div className="hcp-modal glass-panel slide-in-up" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="hcp-profile-header">
                <div className="hcp-avatar large">{selectedHCP.name.split(' ').map(n => n[0]).join('').substring(0, 2)}</div>
                <div className="hcp-header-info">
                  <h2>{selectedHCP.name}</h2>
                  <span className="specialty-badge">{selectedHCP.specialty}</span>
                </div>
              </div>
              <button className="close-btn" onClick={() => setSelectedHCP(null)}><FiX /></button>
            </div>
            
            <div className="modal-content">
              <div className="info-section">
                <h4>Contact & Location</h4>
                <div className="info-grid">
                  <div className="info-item">
                    <FiMapPin />
                    <div>
                      <label>Institution</label>
                      <p>{selectedHCP.institution}</p>
                    </div>
                  </div>
                  <div className="info-item">
                    <FiMail />
                    <div>
                      <label>Email Address</label>
                      <p>{selectedHCP.email || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="info-item">
                    <FiPhone />
                    <div>
                      <label>Phone Number</label>
                      <p>{selectedHCP.phone || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="stats-section">
                <div className="stat-card">
                  <FiActivity />
                  <div className="stat-info">
                    <label>Prescription Potential</label>
                    <p>High (Tier 1)</p>
                  </div>
                </div>
                <div className="stat-card">
                  <FiCalendar />
                  <div className="stat-info">
                    <label>Last Meeting</label>
                    <p>3 days ago</p>
                  </div>
                </div>
                <div className="stat-card">
                  <FiFileText />
                  <div className="stat-info">
                    <label>Total Interactions</label>
                    <p>12</p>
                  </div>
                </div>
              </div>

              <div className="about-section">
                <h4>About Dr. {selectedHCP.name.split(' ').pop()}</h4>
                <p>Key Opinion Leader (KOL) in {selectedHCP.specialty}. Regularly attends international oncology conferences and has been a primary investigator for several phase III clinical trials. Interested in innovative immunotherapy solutions.</p>
              </div>
            </div>
            
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setSelectedHCP(null)}>Close</button>
              <button className="btn-primary" onClick={() => handleScheduleMeeting(selectedHCP)}>Schedule Meeting</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
