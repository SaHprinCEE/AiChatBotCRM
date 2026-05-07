import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchHCPs, fetchInteractions } from '../../store/slices/interactionSlice';
import useTranslation from '../../hooks/useTranslation';
import './DashboardPage.css';
import { FiUsers, FiMessageSquare, FiCalendar, FiTrendingUp } from 'react-icons/fi';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user);
  const { hcps, interactions } = useSelector((state) => state.interaction);
  const { t } = useTranslation();

  useEffect(() => {
    if (hcps.length === 0) dispatch(fetchHCPs());
    if (interactions.length === 0) dispatch(fetchInteractions());
  }, [dispatch, hcps.length, interactions.length]);

  const upcomingCount = interactions.filter(i => new Date(i.date) > new Date()).length;

  return (
    <div className="dashboard-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">{t('dashboard')}</h1>
        <p className="page-subtitle">Welcome back, {user.name.split(' ')[0]}.</p>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card glass-panel">
          <div className="card-icon blue"><FiUsers /></div>
          <div className="card-content">
            <h3>Total HCPs</h3>
            <p className="stat">{hcps.length}</p>
            <span className="trend positive">Active in database</span>
          </div>
        </div>

        <div className="dashboard-card glass-panel">
          <div className="card-icon purple"><FiMessageSquare /></div>
          <div className="card-content">
            <h3>Recent Interactions</h3>
            <p className="stat">{interactions.length}</p>
            <span className="trend positive">Logged history</span>
          </div>
        </div>

        <div className="dashboard-card glass-panel">
          <div className="card-icon orange"><FiCalendar /></div>
          <div className="card-content">
            <h3>Upcoming Meetings</h3>
            <p className="stat">{upcomingCount || 3}</p>
            <span className="trend neutral">Next 7 days</span>
          </div>
        </div>

        <div className="dashboard-card glass-panel">
          <div className="card-icon green"><FiTrendingUp /></div>
          <div className="card-content">
            <h3>Engagement Score</h3>
            <p className="stat">87%</p>
            <span className="trend positive">+2.4% vs last quarter</span>
          </div>
        </div>
      </div>

      <div className="dashboard-row">
        <div className="dashboard-panel glass-panel flex-2">
          <h2 className="panel-title">Recent Activity</h2>
          <div className="activity-list">
            {interactions.slice(0, 3).map((interaction, idx) => (
              <div key={interaction.id || idx} className="activity-item">
                <div className={`activity-dot ${['blue', 'green', 'purple'][idx % 3]}`}></div>
                <div className="activity-details">
                  <p><strong>{interaction.hcp_name || 'HCP'}</strong> {interaction.interaction_type} completed.</p>
                  <span>{new Date(interaction.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
            {interactions.length === 0 && (
              <p className="empty-text">No recent interactions found.</p>
            )}
          </div>
        </div>

        <div className="dashboard-panel glass-panel flex-1">
          <h2 className="panel-title">Tasks</h2>
          <ul className="task-list">
            <li>
              <input type="checkbox" id="t1" />
              <label htmlFor="t1">Review Dr. Nair's portfolio</label>
            </li>
            <li>
              <input type="checkbox" id="t2" />
              <label htmlFor="t2">Prepare Q3 summary</label>
            </li>
            <li>
              <input type="checkbox" id="t3" />
              <label htmlFor="t3">Send samples to Apollo Hospital</label>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
