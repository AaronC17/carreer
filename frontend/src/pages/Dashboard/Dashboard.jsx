import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { 
  FiTrendingUp, 
  FiBriefcase, 
  FiFileText, 
  FiTarget, 
  FiUpload,
  FiSearch,
  FiMessageSquare,
  FiMap,
  FiBarChart2,
  FiArrowUp,
  FiArrowDown,
  FiEye,
  FiDownload,
  FiClock,
  FiMapPin,
  FiDollarSign
} from 'react-icons/fi';
import { api } from '../../utils/api-simple';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState({});
  const [recentJobs, setRecentJobs] = useState([]);
  const [recentMatches, setRecentMatches] = useState([]);
  const [userResumes, setUserResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshingJobs, setRefreshingJobs] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch all dashboard data in parallel
      const [statsResponse, jobsResponse, matchesResponse, resumesResponse] = await Promise.all([
        api.dashboard.getStats(),
        api.jobs.recommended({ limit: 6 }),
        api.matches.getRecent({ limit: 4 }),
        api.resumes.getAll()
      ]);

      setStats(statsResponse.stats || {});
      setRecentJobs(jobsResponse.jobs || []);
      setRecentMatches(matchesResponse.matches || []);
      setUserResumes(resumesResponse.resumes || []);
      
    } catch (error) {
      console.error('Dashboard error:', error);
      toast.error('Error al cargar el dashboard');
    } finally {
      setLoading(false);
    }
  };

  const refreshJobs = async () => {
    try {
      setRefreshingJobs(true);
      toast.loading('🔍 Buscando trabajos frescos en LinkedIn...', { duration: 5000 });
      
      const jobsResponse = await api.jobs.recommended({ limit: 6, forceRefresh: true });
      setRecentJobs(jobsResponse.jobs || []);
      
      toast.success(`✅ Se encontraron ${jobsResponse.jobs?.length || 0} trabajos frescos`);
    } catch (error) {
      console.error('Error refreshing jobs:', error);
      toast.error('Error al refrescar trabajos');
    } finally {
      setRefreshingJobs(false);
    }
  };

  // Stat Card Component
  const StatCard = ({ icon: Icon, title, value, change, changeType, color, subtitle }) => (
    <div className="stat-card">
      <div className="stat-header">
        <div className="stat-icon" style={{ backgroundColor: color }}>
          <Icon />
        </div>
        <div className="stat-change">
          {change && (
            <span className={`change-indicator ${changeType}`}>
              {changeType === 'positive' ? <FiArrowUp /> : <FiArrowDown />}
              {Math.abs(change)}%
            </span>
          )}
        </div>
      </div>
      <div className="stat-content">
        <h3 className="stat-value">{value}</h3>
        <p className="stat-title">{title}</p>
        {subtitle && <p className="stat-subtitle">{subtitle}</p>}
      </div>
    </div>
  );

  // Quick Action Component
  const QuickAction = ({ icon: Icon, title, description, action, color, badge }) => (
    <div className="quick-action" onClick={action}>
      <div className="action-icon" style={{ backgroundColor: color }}>
        <Icon />
      </div>
      <div className="action-content">
        <h4>{title}</h4>
        <p>{description}</p>
      </div>
      {badge && <span className="action-badge">{badge}</span>}
    </div>
  );

  // Job Card Component
  const JobCard = ({ job }) => (
    <div className="job-card">
      <div className="job-header">
        <div className="job-title-section">
          <h4 className="job-title">{job.title}</h4>
          <p className="job-company">{job.company?.name}</p>
        </div>
        <div className="job-match-score">
          <span className="match-percentage">{job.matchScore}%</span>
          <span className="match-label">Match</span>
        </div>
      </div>
      
      <div className="job-details">
        <div className="job-location">
          <FiMapPin />
          <span>{job.location?.city}, {job.location?.country}</span>
        </div>
        <div className="job-salary">
          <FiDollarSign />
          <span>${job.compensation?.min?.toLocaleString()} - ${job.compensation?.max?.toLocaleString()}</span>
        </div>
        <div className="job-type">
          <FiClock />
          <span>{job.jobType}</span>
        </div>
      </div>
      
      <div className="job-skills">
        {job.requirements?.skills?.slice(0, 3).map((skill, index) => (
          <span key={index} className="skill-tag">{skill}</span>
        ))}
        {job.requirements?.skills?.length > 3 && (
          <span className="skill-tag more">+{job.requirements.skills.length - 3}</span>
        )}
      </div>
      
      <div className="job-actions">
        <button className="btn btn-outline">Ver Detalles</button>
        <button className="btn btn-primary">Aplicar</button>
      </div>
    </div>
  );

  // Match Card Component
  const MatchCard = ({ match }) => (
    <div className="match-card">
      <div className="match-header">
        <div className="match-info">
          <h4>{match.job?.title}</h4>
          <p className="match-company">{match.job?.company?.name}</p>
        </div>
        <div className="match-score">
          <div className="score-circle">
            <span>{match.matchScore?.overall}%</span>
          </div>
        </div>
      </div>
      
      <div className="match-details">
        <div className="match-location">
          <FiMapPin />
          <span>Madrid, España</span>
        </div>
        <div className="match-salary">
          <FiDollarSign />
          <span>$45,000 - $65,000</span>
        </div>
      </div>
      
      <div className="match-actions">
        <button className="btn btn-sm btn-outline">
          <FiEye />
          Ver
        </button>
        <button className="btn btn-sm btn-primary">
          <FiDownload />
          Aplicar
        </button>
      </div>
    </div>
  );

  // Resume Card Component
  const ResumeCard = ({ resume }) => (
    <div className="resume-card">
      <div className="resume-header">
        <div className="resume-icon">
          <FiFileText />
        </div>
        <div className="resume-info">
          <h4>{resume.filename}</h4>
          <p className="resume-date">
            Subido el {new Date(resume.uploadedAt).toLocaleDateString()}
          </p>
        </div>
        <div className="resume-score">
          <span className="score-badge">{resume.analysis?.score}%</span>
        </div>
      </div>
      
      {resume.analysis?.recommendations && (
        <div className="resume-recommendations">
          <p className="recommendations-title">Recomendaciones:</p>
          <ul>
            {resume.analysis.recommendations.slice(0, 2).map((rec, index) => (
              <li key={index}>{rec}</li>
            ))}
          </ul>
        </div>
      )}
      
      <div className="resume-actions">
        <button className="btn btn-sm btn-outline">Optimizar</button>
        <button className="btn btn-sm btn-primary">Descargar</button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-loading">
          <div className="loading-spinner"></div>
          <p>Cargando tu dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      {/* Dashboard Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>Dashboard</h1>
            <p>Bienvenido de vuelta. Aquí tienes un resumen de tu progreso profesional.</p>
          </div>
          <div className="header-actions">
            <button className="btn btn-primary" onClick={() => window.location.href = '/resumes'}>
              <FiUpload />
              Subir CV
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Overview */}
      <div className="stats-section">
        <div className="stats-grid">
          <StatCard
            icon={FiTrendingUp}
            title="Puntuación Promedio"
            value={`${stats.averageMatchScore || 85}%`}
            change={stats.scoreChange || 5}
            changeType="positive"
            color="#3498db"
            subtitle="vs mes anterior"
          />
          <StatCard
            icon={FiBriefcase}
            title="Empleos Aplicados"
            value={stats.totalApplied || 12}
            change={stats.appliedChange || 2}
            changeType="positive"
            color="#2ecc71"
            subtitle="este mes"
          />
          <StatCard
            icon={FiFileText}
            title="CVs Analizados"
            value={stats.totalResumes || 3}
            change={stats.resumesChange || 1}
            changeType="positive"
            color="#f39c12"
            subtitle="total"
          />
          <StatCard
            icon={FiTarget}
            title="Matches Generados"
            value={stats.totalMatches || 25}
            change={stats.matchesChange || 8}
            changeType="positive"
            color="#e74c3c"
            subtitle="este mes"
          />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions-section">
        <h2>Acciones Rápidas</h2>
        <div className="quick-actions-grid">
          <QuickAction
            icon={FiUpload}
            title="Subir CV"
            description="Analiza y optimiza tu CV con IA"
            action={() => window.location.href = '/resumes'}
            color="#3498db"
            badge="Nuevo"
          />
          <QuickAction
            icon={FiSearch}
            title="Buscar Empleos"
            description="Encuentra oportunidades laborales"
            action={() => window.location.href = '/jobs'}
            color="#2ecc71"
          />
          <QuickAction
            icon={FiTarget}
            title="Ver Matches"
            description="Empleos que coinciden con tu perfil"
            action={() => window.location.href = '/matches'}
            color="#f39c12"
            badge={recentMatches.length}
          />
          <QuickAction
            icon={FiMessageSquare}
            title="Entrevista IA"
            description="Practica con entrevistas simuladas"
            action={() => window.location.href = '/interviews'}
            color="#e74c3c"
          />
          <QuickAction
            icon={FiMap}
            title="Roadmap"
            description="Planifica tu carrera profesional"
            action={() => window.location.href = '/roadmaps'}
            color="#9b59b6"
          />
          <QuickAction
            icon={FiBarChart2}
            title="Analytics"
            description="Métricas y estadísticas"
            action={() => window.location.href = '/analytics'}
            color="#34495e"
          />
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="dashboard-content">
        <div className="content-grid">
          {/* Recommended Jobs */}
          <div className="content-section">
            <div className="section-header">
              <h2>Empleos Recomendados</h2>
              <div className="section-actions">
                <button 
                  className="btn btn-secondary btn-sm" 
                  onClick={refreshJobs}
                  disabled={refreshingJobs}
                >
                  {refreshingJobs ? '🔄 Buscando...' : '🔄 Refrescar'}
                </button>
                <Link to="/jobs" className="view-all-link">
                  Ver todos <FiArrowUp style={{ transform: 'rotate(45deg)' }} />
                </Link>
              </div>
            </div>
            <div className="jobs-grid">
              {recentJobs.length === 0 ? (
                <div className="empty-state">
                  <FiBriefcase />
                  <h3>No hay empleos recomendados</h3>
                  <p>Sube tu CV para recibir recomendaciones personalizadas</p>
                  <button className="btn btn-primary" onClick={() => window.location.href = '/resumes'}>
                    Subir CV
                  </button>
                </div>
              ) : (
                recentJobs.map((job) => (
                  <JobCard key={job._id} job={job} />
                ))
              )}
            </div>
          </div>

          {/* Recent Matches */}
          <div className="content-section">
            <div className="section-header">
              <h2>Matches Recientes</h2>
              <Link to="/matches" className="view-all-link">
                Ver todos <FiArrowUp style={{ transform: 'rotate(45deg)' }} />
              </Link>
            </div>
            <div className="matches-grid">
              {recentMatches.length === 0 ? (
                <div className="empty-state">
                  <FiTarget />
                  <h3>No hay matches aún</h3>
                  <p>Completa tu perfil para generar matches</p>
                </div>
              ) : (
                recentMatches.map((match) => (
                  <MatchCard key={match._id} match={match} />
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Progress Section */}
      <div className="progress-section">
        <h2>Tu Progreso</h2>
        <div className="progress-grid">
          <div className="progress-card">
            <div className="progress-header">
              <h4>Perfil Completo</h4>
              <span className="progress-percentage">85%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: '85%' }}></div>
            </div>
            <p className="progress-tip">Completa tu información personal para mejorar las recomendaciones</p>
            <button className="btn btn-sm btn-outline">Completar</button>
          </div>

          <div className="progress-card">
            <div className="progress-header">
              <h4>CV Optimizado</h4>
              <span className="progress-percentage">92%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: '92%' }}></div>
            </div>
            <p className="progress-tip">Tu CV está bien optimizado. ¡Excelente trabajo!</p>
            <button className="btn btn-sm btn-outline">Optimizar</button>
          </div>

          <div className="progress-card">
            <div className="progress-header">
              <h4>Habilidades Evaluadas</h4>
              <span className="progress-percentage">78%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: '78%' }}></div>
            </div>
            <p className="progress-tip">Completa las evaluaciones de habilidades para mejores matches</p>
            <button className="btn btn-sm btn-outline">Evaluar</button>
          </div>
        </div>
      </div>

      {/* Recent Resumes */}
      {userResumes.length > 0 && (
        <div className="resumes-section">
          <div className="section-header">
            <h2>Mis CVs</h2>
            <Link to="/resumes" className="view-all-link">
              Ver todos <FiArrowUp style={{ transform: 'rotate(45deg)' }} />
            </Link>
          </div>
          <div className="resumes-grid">
            {userResumes.map((resume) => (
              <ResumeCard key={resume._id} resume={resume} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

