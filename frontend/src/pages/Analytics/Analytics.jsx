import React, { useState, useEffect } from 'react';
import { 
  FiTrendingUp, 
  FiUsers, 
  FiFileText, 
  FiBriefcase,
  FiTarget,
  FiBarChart2,
  FiPieChart,
  FiActivity,
  FiCalendar,
  FiAward
} from 'react-icons/fi';
import { api } from '../../utils/api-simple';
import './Analytics.css';

const Analytics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      // Simular datos de analytics por ahora
      const mockStats = {
        overview: {
          totalResumes: 5,
          totalApplications: 23,
          interviewsScheduled: 8,
          offersReceived: 2,
          successRate: 87
        },
        trends: {
          applicationsThisMonth: 12,
          applicationsLastMonth: 8,
          growthRate: 50,
          avgResponseTime: 3.2
        },
        topSkills: [
          { skill: 'JavaScript', count: 15, growth: 20 },
          { skill: 'React', count: 12, growth: 15 },
          { skill: 'Node.js', count: 10, growth: 25 },
          { skill: 'Python', count: 8, growth: 30 },
          { skill: 'MongoDB', count: 6, growth: 10 }
        ],
        recentActivity: [
          { type: 'application', company: 'Google', position: 'Frontend Developer', date: '2024-01-15', status: 'pending' },
          { type: 'interview', company: 'Microsoft', position: 'Full Stack Developer', date: '2024-01-14', status: 'scheduled' },
          { type: 'offer', company: 'Amazon', position: 'Software Engineer', date: '2024-01-13', status: 'received' },
          { type: 'application', company: 'Meta', position: 'React Developer', date: '2024-01-12', status: 'rejected' }
        ]
      };
      
      setStats(mockStats);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="analytics-container">
        <div className="analytics-loading">
          <div className="loading-spinner"></div>
          <p>Cargando analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-container">
      {/* Header */}
      <div className="analytics-header">
        <div className="header-content">
          <div className="header-left">
            <h1>Analytics</h1>
            <p>Métricas y estadísticas de tu progreso profesional</p>
          </div>
          <div className="header-actions">
            <select 
              value={timeRange} 
              onChange={(e) => setTimeRange(e.target.value)}
              className="time-range-select"
            >
              <option value="7d">Últimos 7 días</option>
              <option value="30d">Últimos 30 días</option>
              <option value="90d">Últimos 90 días</option>
              <option value="1y">Último año</option>
            </select>
          </div>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="overview-section">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">
              <FiFileText />
            </div>
            <div className="stat-content">
              <h3>{stats.overview.totalResumes}</h3>
              <p>CVs Subidos</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <FiBriefcase />
            </div>
            <div className="stat-content">
              <h3>{stats.overview.totalApplications}</h3>
              <p>Aplicaciones</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <FiUsers />
            </div>
            <div className="stat-content">
              <h3>{stats.overview.interviewsScheduled}</h3>
              <p>Entrevistas</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <FiAward />
            </div>
            <div className="stat-content">
              <h3>{stats.overview.offersReceived}</h3>
              <p>Ofertas</p>
            </div>
          </div>
        </div>
      </div>

      {/* Success Rate */}
      <div className="success-rate-section">
        <div className="success-card">
          <div className="success-header">
            <h2>Tasa de Éxito</h2>
            <FiTarget className="success-icon" />
          </div>
          <div className="success-content">
            <div className="success-percentage">
              <span className="percentage">{stats.overview.successRate}%</span>
              <p>de aplicaciones exitosas</p>
            </div>
            <div className="success-metrics">
              <div className="metric">
                <span className="label">Aplicaciones este mes:</span>
                <span className="value">{stats.trends.applicationsThisMonth}</span>
              </div>
              <div className="metric">
                <span className="label">Tiempo promedio de respuesta:</span>
                <span className="value">{stats.trends.avgResponseTime} días</span>
              </div>
              <div className="metric">
                <span className="label">Crecimiento vs mes anterior:</span>
                <span className="value positive">+{stats.trends.growthRate}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Skills */}
      <div className="skills-section">
        <h2>Habilidades Más Demandadas</h2>
        <div className="skills-grid">
          {stats.topSkills.map((skill, index) => (
            <div key={index} className="skill-card">
              <div className="skill-header">
                <h3>{skill.skill}</h3>
                <span className="skill-count">{skill.count} menciones</span>
              </div>
              <div className="skill-growth">
                <span className={`growth ${skill.growth > 0 ? 'positive' : 'negative'}`}>
                  {skill.growth > 0 ? '+' : ''}{skill.growth}%
                </span>
                <span className="growth-label">vs mes anterior</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="activity-section">
        <h2>Actividad Reciente</h2>
        <div className="activity-list">
          {stats.recentActivity.map((activity, index) => (
            <div key={index} className="activity-item">
              <div className="activity-icon">
                {activity.type === 'application' && <FiBriefcase />}
                {activity.type === 'interview' && <FiUsers />}
                {activity.type === 'offer' && <FiAward />}
              </div>
              <div className="activity-content">
                <h4>{activity.position}</h4>
                <p>{activity.company}</p>
                <span className="activity-date">{new Date(activity.date).toLocaleDateString()}</span>
              </div>
              <div className="activity-status">
                <span className={`status-badge ${activity.status}`}>
                  {activity.status === 'pending' && 'Pendiente'}
                  {activity.status === 'scheduled' && 'Programada'}
                  {activity.status === 'received' && 'Recibida'}
                  {activity.status === 'rejected' && 'Rechazada'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
