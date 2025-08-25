import React, { useState, useEffect } from 'react';
import { 
  FiMap, 
  FiTarget, 
  FiTrendingUp, 
  FiBookOpen, 
  FiAward,
  FiPlus,
  FiEdit3,
  FiTrash2,
  FiEye,
  FiDownload,
  FiCheckCircle,
  FiClock,
  FiStar
} from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import './Roadmaps.css';

const Roadmaps = () => {
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoadmap, setSelectedRoadmap] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Mock data for demonstration
  useEffect(() => {
    const mockRoadmaps = [
      {
        id: 1,
        title: 'Desarrollador Full Stack',
        description: 'Roadmap completo para convertirte en desarrollador full stack',
        category: 'Desarrollo Web',
        difficulty: 'Intermedio',
        duration: '6-12 meses',
        progress: 65,
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
        steps: [
          { id: 1, title: 'Fundamentos de HTML/CSS', completed: true, duration: '2 semanas' },
          { id: 2, title: 'JavaScript Avanzado', completed: true, duration: '4 semanas' },
          { id: 3, title: 'React y Frontend', completed: true, duration: '6 semanas' },
          { id: 4, title: 'Node.js y Backend', completed: false, duration: '8 semanas' },
          { id: 5, title: 'Bases de Datos', completed: false, duration: '4 semanas' },
          { id: 6, title: 'DevOps y Despliegue', completed: false, duration: '4 semanas' }
        ],
        createdAt: '2024-01-15',
        isActive: true
      },
      {
        id: 2,
        title: 'Data Scientist',
        description: 'Camino hacia la ciencia de datos y análisis',
        category: 'Ciencia de Datos',
        difficulty: 'Avanzado',
        duration: '8-15 meses',
        progress: 30,
        skills: ['Python', 'SQL', 'Machine Learning', 'Statistics'],
        steps: [
          { id: 1, title: 'Python para Data Science', completed: true, duration: '4 semanas' },
          { id: 2, title: 'SQL y Bases de Datos', completed: true, duration: '3 semanas' },
          { id: 3, title: 'Análisis Exploratorio', completed: false, duration: '6 semanas' },
          { id: 4, title: 'Machine Learning', completed: false, duration: '10 semanas' },
          { id: 5, title: 'Deep Learning', completed: false, duration: '12 semanas' }
        ],
        createdAt: '2024-01-10',
        isActive: true
      },
      {
        id: 3,
        title: 'Product Manager',
        description: 'Desarrollo de habilidades para gestión de productos',
        category: 'Gestión',
        difficulty: 'Intermedio',
        duration: '4-8 meses',
        progress: 0,
        skills: ['Product Strategy', 'User Research', 'Agile', 'Analytics'],
        steps: [
          { id: 1, title: 'Fundamentos de Product Management', completed: false, duration: '3 semanas' },
          { id: 2, title: 'User Research y UX', completed: false, duration: '4 semanas' },
          { id: 3, title: 'Product Strategy', completed: false, duration: '5 semanas' },
          { id: 4, title: 'Agile y Scrum', completed: false, duration: '3 semanas' },
          { id: 5, title: 'Analytics y Métricas', completed: false, duration: '4 semanas' }
        ],
        createdAt: '2024-01-20',
        isActive: false
      }
    ];

    setTimeout(() => {
      setRoadmaps(mockRoadmaps);
      setLoading(false);
    }, 1000);
  }, []);

  const handleCreateRoadmap = () => {
    setShowCreateModal(true);
  };

  const handleEditRoadmap = (roadmap) => {
    setSelectedRoadmap(roadmap);
    setShowCreateModal(true);
  };

  const handleDeleteRoadmap = (roadmapId) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este roadmap?')) {
      setRoadmaps(prev => prev.filter(r => r.id !== roadmapId));
      toast.success('Roadmap eliminado exitosamente');
    }
  };

  const handleToggleStep = (roadmapId, stepId) => {
    setRoadmaps(prev => prev.map(roadmap => {
      if (roadmap.id === roadmapId) {
        const updatedSteps = roadmap.steps.map(step => 
          step.id === stepId ? { ...step, completed: !step.completed } : step
        );
        const completedSteps = updatedSteps.filter(step => step.completed).length;
        const progress = Math.round((completedSteps / updatedSteps.length) * 100);
        return { ...roadmap, steps: updatedSteps, progress };
      }
      return roadmap;
    }));
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'Principiante': return '#10b981';
      case 'Intermedio': return '#f59e0b';
      case 'Avanzado': return '#ef4444';
      default: return '#6b7280';
    }
  };

  if (loading) {
    return (
      <div className="roadmaps-container">
        <div className="roadmaps-loading">
          <div className="loading-spinner"></div>
          <p>Cargando roadmaps...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="roadmaps-container">
      {/* Header */}
      <div className="roadmaps-header">
        <div className="header-content">
          <div className="header-left">
            <h1>Roadmaps de Carrera</h1>
            <p>Planifica tu desarrollo profesional con rutas personalizadas</p>
          </div>
          <div className="header-actions">
            <button className="btn btn-primary" onClick={handleCreateRoadmap}>
              <FiPlus />
              Crear Roadmap
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-section">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">
              <FiMap />
            </div>
            <div className="stat-content">
              <h3>{roadmaps.length}</h3>
              <p>Total de Roadmaps</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <FiTarget />
            </div>
            <div className="stat-content">
              <h3>{roadmaps.filter(r => r.isActive).length}</h3>
              <p>En Progreso</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <FiCheckCircle />
            </div>
            <div className="stat-content">
              <h3>{roadmaps.filter(r => r.progress === 100).length}</h3>
              <p>Completados</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <FiTrendingUp />
            </div>
            <div className="stat-content">
              <h3>{Math.round(roadmaps.reduce((sum, r) => sum + r.progress, 0) / roadmaps.length)}%</h3>
              <p>Progreso Promedio</p>
            </div>
          </div>
        </div>
      </div>

      {/* Roadmaps Grid */}
      <div className="roadmaps-section">
        {roadmaps.length === 0 ? (
          <div className="empty-state">
            <FiMap />
            <h3>No hay roadmaps</h3>
            <p>Crea tu primer roadmap para comenzar tu desarrollo profesional</p>
            <button className="btn btn-primary" onClick={handleCreateRoadmap}>
              <FiPlus />
              Crear Roadmap
            </button>
          </div>
        ) : (
          <div className="roadmaps-grid">
            {roadmaps.map((roadmap) => (
              <div key={roadmap.id} className="roadmap-card">
                <div className="roadmap-header">
                  <div className="roadmap-icon">
                    <FiMap />
                  </div>
                  <div className="roadmap-info">
                    <h4>{roadmap.title}</h4>
                    <p className="roadmap-description">{roadmap.description}</p>
                    <div className="roadmap-meta">
                      <span className="category">{roadmap.category}</span>
                      <span 
                        className="difficulty" 
                        style={{ color: getDifficultyColor(roadmap.difficulty) }}
                      >
                        {roadmap.difficulty}
                      </span>
                      <span className="duration">
                        <FiClock />
                        {roadmap.duration}
                      </span>
                    </div>
                  </div>
                  <div className="roadmap-actions">
                    <button 
                      className="btn btn-sm btn-outline"
                      onClick={() => handleEditRoadmap(roadmap)}
                    >
                      <FiEdit3 />
                      Editar
                    </button>
                    <button 
                      className="btn btn-sm btn-outline delete-btn"
                      onClick={() => handleDeleteRoadmap(roadmap.id)}
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>

                <div className="roadmap-progress">
                  <div className="progress-header">
                    <span>Progreso</span>
                    <span>{roadmap.progress}%</span>
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${roadmap.progress}%` }}
                    ></div>
                  </div>
                </div>

                <div className="roadmap-skills">
                  <h5>Habilidades Clave</h5>
                  <div className="skills-tags">
                    {roadmap.skills.map((skill, index) => (
                      <span key={index} className="skill-tag">{skill}</span>
                    ))}
                  </div>
                </div>

                <div className="roadmap-steps">
                  <h5>Pasos del Roadmap</h5>
                  <div className="steps-list">
                    {roadmap.steps.slice(0, 3).map((step) => (
                      <div key={step.id} className="step-item">
                        <button
                          className={`step-checkbox ${step.completed ? 'completed' : ''}`}
                          onClick={() => handleToggleStep(roadmap.id, step.id)}
                        >
                          {step.completed && <FiCheckCircle />}
                        </button>
                        <div className="step-content">
                          <span className="step-title">{step.title}</span>
                          <span className="step-duration">{step.duration}</span>
                        </div>
                      </div>
                    ))}
                    {roadmap.steps.length > 3 && (
                      <div className="more-steps">
                        <span>+{roadmap.steps.length - 3} pasos más</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="roadmap-footer">
                  <button className="btn btn-primary">
                    <FiEye />
                    Ver Detalles
                  </button>
                  <button className="btn btn-outline">
                    <FiDownload />
                    Exportar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>{selectedRoadmap ? 'Editar Roadmap' : 'Crear Nuevo Roadmap'}</h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  setSelectedRoadmap(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <p>Funcionalidad de creación/edición de roadmaps en desarrollo...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Roadmaps;


