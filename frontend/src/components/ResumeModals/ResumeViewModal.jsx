import React from 'react';
import { FiFileText, FiCalendar, FiHardDrive, FiStar, FiCheckCircle } from 'react-icons/fi';
import Modal from '../Modal/Modal';
import './ResumeModals.css';

const ResumeViewModal = ({ isOpen, onClose, resume }) => {
  if (!resume) return null;

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'var(--success-color)';
      case 'pending':
        return 'var(--warning-color)';
      case 'failed':
        return 'var(--error-color)';
      default:
        return 'var(--gray-500)';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Completado';
      case 'pending':
        return 'En proceso';
      case 'failed':
        return 'Fallido';
      default:
        return 'Pendiente';
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detalles del CV"
      size="medium"
    >
      <div className="resume-view-modal">
        {/* Basic Info */}
        <div className="resume-info-section">
          <div className="resume-header-info">
            <div className="resume-icon-large">
              <FiFileText />
            </div>
            <div className="resume-details">
              <h4>{resume.originalName}</h4>
              <div className="resume-meta">
                <span className="meta-item">
                  <FiCalendar />
                  {resume.uploadedAt ? new Date(resume.uploadedAt).toLocaleDateString() : 'Fecha no disponible'}
                </span>
                <span className="meta-item">
                  <FiHardDrive />
                  {formatFileSize(resume.fileSize)}
                </span>
                <span className="meta-item">
                  <FiFileText />
                  {resume.mimeType}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Analysis Status */}
        <div className="resume-analysis-section">
          <h5>Estado del Análisis</h5>
          <div className="analysis-status">
            <div 
              className="status-indicator"
              style={{ backgroundColor: getStatusColor(resume.analysis?.status) }}
            >
              <FiCheckCircle />
            </div>
            <div className="status-info">
              <span className="status-text">{getStatusText(resume.analysis?.status)}</span>
              {resume.analysis?.status === 'completed' && resume.analysis?.score && (
                <span className="score-display">{resume.analysis.score}%</span>
              )}
            </div>
          </div>
        </div>

        {/* Analysis Results */}
        {resume.analysis?.status === 'completed' && (
          <div className="analysis-results">
            <h5>Resultados del Análisis</h5>
            
            {/* Skills */}
            {resume.analysis.skills && resume.analysis.skills.length > 0 && (
              <div className="analysis-item">
                <h6>Habilidades Detectadas</h6>
                <div className="skills-grid">
                  {resume.analysis.skills.map((skill, index) => (
                    <div key={index} className="skill-item">
                      <span className="skill-name">{skill.name}</span>
                      <span className="skill-level">{skill.level}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Experience */}
            {resume.analysis.experience && resume.analysis.experience.length > 0 && (
              <div className="analysis-item">
                <h6>Experiencia Laboral</h6>
                <div className="experience-list">
                  {resume.analysis.experience.map((exp, index) => (
                    <div key={index} className="experience-item">
                      <div className="exp-header">
                        <span className="exp-role">{exp.role}</span>
                        <span className="exp-company">{exp.company}</span>
                      </div>
                      <span className="exp-duration">{exp.duration}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Education */}
            {resume.analysis.education && resume.analysis.education.length > 0 && (
              <div className="analysis-item">
                <h6>Educación</h6>
                <div className="education-list">
                  {resume.analysis.education.map((edu, index) => (
                    <div key={index} className="education-item">
                      <div className="edu-header">
                        <span className="edu-degree">{edu.degree}</span>
                        <span className="edu-institution">{edu.institution}</span>
                      </div>
                      <span className="edu-year">{edu.year}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Languages */}
            {resume.analysis.languages && resume.analysis.languages.length > 0 && (
              <div className="analysis-item">
                <h6>Idiomas</h6>
                <div className="languages-grid">
                  {resume.analysis.languages.map((lang, index) => (
                    <div key={index} className="language-item">
                      <span className="language-name">{lang.name}</span>
                      <span className="language-level">{lang.level}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

                               {/* Recommendations */}
                   {resume.analysis.recommendations && resume.analysis.recommendations.length > 0 && (
                     <div className="analysis-item">
                       <h6>Recomendaciones para Mejorar</h6>
                       <div className="recommendations-grid">
                         {resume.analysis.recommendations.map((rec, index) => (
                           <div key={index} className="recommendation-item">
                             <div className="recommendation-icon">
                               <FiCheckCircle />
                             </div>
                             <span className="recommendation-text">{rec}</span>
                           </div>
                         ))}
                       </div>
                     </div>
                   )}

                   {/* Strengths and Weaknesses */}
                   {(resume.analysis.strengths?.length > 0 || resume.analysis.weaknesses?.length > 0) && (
                     <div className="analysis-item">
                       <h6>Análisis Detallado</h6>
                       <div className="analysis-details">
                         {resume.analysis.strengths?.length > 0 && (
                           <div className="strengths-section">
                             <h6>Fortalezas</h6>
                             <ul className="strengths-list">
                               {resume.analysis.strengths.map((strength, index) => (
                                 <li key={index}>{strength}</li>
                               ))}
                             </ul>
                           </div>
                         )}
                         {resume.analysis.weaknesses?.length > 0 && (
                           <div className="weaknesses-section">
                             <h6>Áreas de Mejora</h6>
                             <ul className="weaknesses-list">
                               {resume.analysis.weaknesses.map((weakness, index) => (
                                 <li key={index}>{weakness}</li>
                               ))}
                             </ul>
                           </div>
                         )}
                       </div>
                     </div>
                   )}
          </div>
        )}

        {/* Actions */}
        <div className="modal-actions">
          <button className="btn btn-outline" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ResumeViewModal;
