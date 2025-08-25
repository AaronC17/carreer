import React from 'react';
import { 
  FiX, 
  FiMapPin, 
  FiDollarSign, 
  FiClock, 
  FiDownload,
  FiStar,
  FiBriefcase,
  FiUsers,
  FiCalendar,
  FiExternalLink
} from 'react-icons/fi';
import './MatchDetailModal.css';

const MatchDetailModal = ({ isOpen, onClose, match, onApply, onSave }) => {
  if (!isOpen || !match) return null;

  const overallScore = match.matchScore?.overall || 85;
  
  const getScoreColor = (score) => {
    if (score >= 90) return '#10B981';
    if (score >= 80) return '#3B82F6';
    if (score >= 70) return '#F59E0B';
    if (score >= 60) return '#EF4444';
    return '#6B7280';
  };

  const getScoreLabel = (score) => {
    if (score >= 90) return 'Excelente';
    if (score >= 80) return 'Muy Bueno';
    if (score >= 70) return 'Bueno';
    if (score >= 60) return 'Regular';
    return 'Bajo';
  };

  return (
    <div className="match-detail-modal-overlay" onClick={onClose}>
      <div className="match-detail-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="modal-title">
            <h2>Detalles del Match</h2>
            <div className="score-badge" style={{ backgroundColor: getScoreColor(overallScore) }}>
              <span className="score-value">{overallScore}%</span>
              <span className="score-label">{getScoreLabel(overallScore)}</span>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>
            <FiX />
          </button>
        </div>

        {/* Content */}
        <div className="modal-content">
          {/* Job Information */}
          <div className="job-section">
            <h3 className="job-title">{match.job?.title || 'Desarrollador Full Stack'}</h3>
            <p className="company-name">
              <FiBriefcase />
              {match.job?.company?.name || 'TechCorp Solutions'}
            </p>
          </div>

          {/* Job Details Grid */}
          <div className="details-grid">
            <div className="detail-item">
              <FiMapPin />
              <div>
                <span className="detail-label">Ubicación</span>
                <span className="detail-value">
                  {match.job?.location?.city || 'Madrid'}
                  {match.job?.location?.city && match.job?.location?.country && ', '}
                  {match.job?.location?.country || 'España'}
                </span>
              </div>
            </div>

            <div className="detail-item">
              <FiDollarSign />
              <div>
                <span className="detail-label">Salario</span>
                <span className="detail-value">
                  {match.job?.compensation?.min ? 
                    `$${(match.job.compensation.min).toLocaleString()}` : 
                    'No especificado'
                  }
                  {match.job?.compensation?.min && match.job?.compensation?.max && ' - '}
                  {match.job?.compensation?.max ? 
                    `$${(match.job.compensation.max).toLocaleString()}` : 
                    ''
                  }
                </span>
              </div>
            </div>

            <div className="detail-item">
              <FiClock />
              <div>
                <span className="detail-label">Tipo de Empleo</span>
                <span className="detail-value">{match.job?.jobType || 'Tiempo completo'}</span>
              </div>
            </div>

            <div className="detail-item">
              <FiUsers />
              <div>
                <span className="detail-label">Experiencia</span>
                <span className="detail-value">{match.job?.experienceLevel || 'No especificada'}</span>
              </div>
            </div>

            <div className="detail-item">
              <FiCalendar />
              <div>
                <span className="detail-label">Fecha de Publicación</span>
                <span className="detail-value">
                  {match.job?.postedDate ? 
                    new Date(match.job.postedDate).toLocaleDateString('es-ES') : 
                    'No especificada'
                  }
                </span>
              </div>
            </div>

            <div className="detail-item">
              <FiExternalLink />
              <div>
                <span className="detail-label">Fuente</span>
                <span className="detail-value">LinkedIn</span>
              </div>
            </div>
          </div>

          {/* Match Analysis */}
          <div className="analysis-section">
            <h4>Análisis de Match</h4>
            <div className="analysis-grid">
              <div className="analysis-item">
                <div className="analysis-header">
                  <span>Experiencia</span>
                  <span>{match.matchScore?.experience || 80}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ 
                      width: `${match.matchScore?.experience || 80}%`,
                      backgroundColor: getScoreColor(match.matchScore?.experience || 80)
                    }}
                  ></div>
                </div>
              </div>

              <div className="analysis-item">
                <div className="analysis-header">
                  <span>Habilidades</span>
                  <span>{match.matchScore?.skills || 90}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ 
                      width: `${match.matchScore?.skills || 90}%`,
                      backgroundColor: getScoreColor(match.matchScore?.skills || 90)
                    }}
                  ></div>
                </div>
              </div>

              <div className="analysis-item">
                <div className="analysis-header">
                  <span>Educación</span>
                  <span>{match.matchScore?.education || 75}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ 
                      width: `${match.matchScore?.education || 75}%`,
                      backgroundColor: getScoreColor(match.matchScore?.education || 75)
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* Job Description */}
          {match.job?.description && (
            <div className="description-section">
              <h4>Descripción del Puesto</h4>
              <div className="description-content">
                {match.job.description.split('\n').map((paragraph, index) => (
                  <p key={index}>
                    {paragraph.trim()}
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* Requirements */}
          {match.job?.requirements && (
            <div className="requirements-section">
              <h4>Requisitos</h4>
              <div className="requirements-content">
                {match.job.requirements.skills && (
                  <div className="skills-section">
                    <h5>Habilidades Requeridas</h5>
                    <div className="skills-grid">
                      {match.job.requirements.skills.map((skill, index) => (
                        <span key={index} className="skill-tag">{skill}</span>
                      ))}
                    </div>
                  </div>
                )}
                
                {match.job.requirements.experience && (
                  <div className="experience-section">
                    <h5>Experiencia</h5>
                    <p>{match.job.requirements.experience}</p>
                  </div>
                )}

                {match.job.requirements.education && (
                  <div className="education-section">
                    <h5>Educación</h5>
                    <p>{match.job.requirements.education}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Benefits */}
          {match.job?.benefits && match.job.benefits.length > 0 && (
            <div className="benefits-section">
              <h4>Beneficios</h4>
              <ul className="benefits-list">
                {match.job.benefits.map((benefit, index) => (
                  <li key={index}>{benefit}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            Cerrar
          </button>
          <button 
            className="btn-primary"
            onClick={() => onApply(match._id)}
          >
            <FiDownload />
            Aplicar Ahora
          </button>
        </div>
      </div>
    </div>
  );
};

export default MatchDetailModal;
