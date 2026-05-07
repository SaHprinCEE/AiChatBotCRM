import React, { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchInteractions } from '../../store/slices/interactionSlice';
import './AnalyticsPage.css';

export default function AnalyticsPage() {
  const dispatch = useDispatch();
  const interactions = useSelector((state) => state.interaction.interactions);
  const loadStatus = useSelector((state) => state.interaction.loadStatus);

  useEffect(() => {
    if (loadStatus === 'idle') {
      dispatch(fetchInteractions());
    }
  }, [loadStatus, dispatch]);

  const { barData, maxBarValue, sentimentData } = useMemo(() => {
    const types = { 'Meeting': 0, 'Call': 0, 'Email': 0, 'Event': 0 };
    const sentiments = { 'Positive': 0, 'Neutral': 0, 'Negative': 0 };
    
    interactions.forEach(interaction => {
      const t = interaction.interaction_type;
      if (types[t] !== undefined) types[t]++;
      else types['Event'] = (types['Event'] || 0) + 1; // Fallback

      const s = interaction.sentiment;
      if (sentiments[s] !== undefined) sentiments[s]++;
      else sentiments['Neutral'] = (sentiments['Neutral'] || 0) + 1; // Fallback
    });

    const maxBarValue = Math.max(...Object.values(types), 1);
    const totalSentiments = Object.values(sentiments).reduce((a, b) => a + b, 0) || 1;

    return {
      barData: types,
      maxBarValue,
      sentimentData: {
        positive: Math.round((sentiments['Positive'] / totalSentiments) * 100),
        neutral: Math.round((sentiments['Neutral'] / totalSentiments) * 100),
        negative: Math.round((sentiments['Negative'] / totalSentiments) * 100),
      }
    };
  }, [interactions]);

  const pieGradient = `conic-gradient(
    #10b981 0% ${sentimentData.positive}%,
    var(--color-border) ${sentimentData.positive}% ${sentimentData.positive + sentimentData.neutral}%,
    #ef4444 ${sentimentData.positive + sentimentData.neutral}% 100%
  )`;

  return (
    <div className="analytics-page animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Analytics</h1>
        <p className="page-subtitle">Insights and performance metrics.</p>
      </div>

      <div className="charts-container">
        <div className="chart-panel glass-panel">
          <h3 className="chart-title">Interactions by Type</h3>
          <div className="mock-chart bar-chart">
            <div className="bar" style={{ height: `${(barData['Meeting'] / maxBarValue) * 100}%` }}><span className="bar-label">Meetings</span></div>
            <div className="bar" style={{ height: `${(barData['Call'] / maxBarValue) * 100}%` }}><span className="bar-label">Calls</span></div>
            <div className="bar" style={{ height: `${(barData['Email'] / maxBarValue) * 100}%` }}><span className="bar-label">Emails</span></div>
            <div className="bar" style={{ height: `${(barData['Event'] / maxBarValue) * 100}%` }}><span className="bar-label">Events</span></div>
          </div>
        </div>

        <div className="chart-panel glass-panel">
          <h3 className="chart-title">Sentiment Analysis</h3>
          <div className="mock-chart pie-chart-container">
            <div className="pie-chart" style={{ background: pieGradient }}></div>
            <div className="pie-legend">
              <div className="legend-item"><span className="dot positive"></span> Positive ({sentimentData.positive}%)</div>
              <div className="legend-item"><span className="dot neutral"></span> Neutral ({sentimentData.neutral}%)</div>
              <div className="legend-item"><span className="dot negative"></span> Negative ({sentimentData.negative}%)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
