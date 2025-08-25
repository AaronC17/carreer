import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { 
  FiTarget, 
  FiMapPin, 
  FiDollarSign, 
  FiClock, 
  FiEye, 
  FiDownload,
  FiFilter,
  FiSearch,
  FiStar,
  FiBriefcase,
  FiTrendingUp,
  FiCheck,
  FiArrowRight,
  FiFileText,
  FiUser,
  FiX
} from 'react-icons/fi';
import { api } from '../../utils/api-simple';
import MatchDetailModal from '../../components/MatchModals/MatchDetailModal';
import './Matches.css';

const Matches = () => {
  console.log('🔍 [MATCHES] Component rendering...');
  
  const [matches, setMatches] = useState([]);
  const [filteredMatches, setFilteredMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [filters, setFilters] = useState({
    minScore: 0,
    location: '',
    jobType: '',
    salary: ''
  });
  const [viewMode, setViewMode] = useState('grid'); // grid or list
  const [sortBy, setSortBy] = useState('score'); // score, salary, date
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);

  useEffect(() => {
    console.log('🔍 [MATCHES] useEffect triggered');
    fetchResumes();
    fetchMatches(); // Fetch all matches on mount
  }, []);

  useEffect(() => {
    // Only apply filters when dependencies change, don't fetch matches again
    applyFilters();
  }, [matches, filters, sortBy, selectedResumeId]);

  const fetchMatches = async () => {
    try {
      console.log('🔍 [MATCHES] fetchMatches called');
      setLoading(true);
      const response = await api.matches.getAll();
      console.log('🔍 [MATCHES] Matches response:', response);
      
      const matchesData = response.data?.matches || response.matches || [];
      console.log('🔍 [MATCHES] Matches data:', matchesData);
      
      setMatches(matchesData);
    } catch (error) {
      console.error('🔍 [MATCHES] Error fetching matches:', error);
      console.error('🔍 [MATCHES] Error details:', {
        code: error.code,
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      
      // Don't show error toast for 404 (no matches found)
      if (error.response?.status !== 404) {
        toast.error('❌ Error al cargar los matches. Intenta de nuevo.');
      }
      setMatches([]);
    } finally {
      setLoading(false);
    }
  };

  // Function to get a clean, user-friendly name for the CV
  const getCleanFileName = (resume) => {
    // If we have the original name, use it (remove extension)
    if (resume.originalName) {
      const cleanName = resume.originalName
        .replace(/\.(pdf|docx|doc)$/i, '') // Remove file extension
        .replace(/[_-]/g, ' ') // Replace underscores and hyphens with spaces
        .replace(/\s+/g, ' ') // Replace multiple spaces with single space
        .trim();
      
      if (cleanName) {
        // Capitalize first letter of each word
        return cleanName.split(' ').map(word => 
          word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
        ).join(' ');
      }
    }
    
    // If we have parsed data with a name, use it
    if (resume.parsedData?.personalInfo?.name) {
      return `CV de ${resume.parsedData.personalInfo.name}`;
    }
    
    // If no original name or it's empty, try to clean the fileName
    if (resume.fileName && typeof resume.fileName === 'string') {
      // If it's just a timestamp or ID, return a friendly name with date
      if (/^\d+-\d+$/.test(resume.fileName) || /^\d+$/.test(resume.fileName)) {
        if (resume.lastAnalyzed) {
          const date = new Date(resume.lastAnalyzed);
          const month = date.toLocaleDateString('es-ES', { month: 'long' });
          const year = date.getFullYear();
          return `Mi CV - ${month} ${year}`;
        }
        return 'Mi CV';
      }
      
      // Remove common patterns from fileName
      let cleanName = resume.fileName
        .replace(/^resume-[a-f0-9]+-/, '') // Remove resume-ID- prefix
        .replace(/^[a-f0-9]+-/, '') // Remove any ID prefix
        .replace(/-\d+-\d+\.pdf$/, '') // Remove timestamp and .pdf
        .replace(/-\d+\.pdf$/, '') // Remove single timestamp and .pdf
        .replace(/\.pdf$/, '') // Remove .pdf if still present
        .replace(/^\d+-\d+$/, '') // Remove timestamp-only names
        .trim();
      
      // If the name is empty or just numbers, return a default name with date
      if (!cleanName || /^\d+$/.test(cleanName)) {
        if (resume.lastAnalyzed) {
          const date = new Date(resume.lastAnalyzed);
          const month = date.toLocaleDateString('es-ES', { month: 'long' });
          const year = date.getFullYear();
          return `Mi CV - ${month} ${year}`;
        }
        return 'Mi CV';
      }
      
      // Capitalize first letter and make it look nice
      return cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
    }
    
    // Fallback
    return 'Mi CV';
  };

  const fetchResumes = async () => {
    try {
      console.log('🔍 [MATCHES] fetchResumes called');
      setLoading(true);
      const response = await api.resumes.getAll();
      console.log('🔍 [MATCHES] Resumes response:', response);
      const resumesList = response.data?.resumes || response.resumes || [];
      console.log('🔍 [MATCHES] Resumes list:', resumesList);
      
      // Filter only analyzed resumes
      const analyzedResumes = resumesList.filter(resume => 
        resume.analysis && resume.analysis.score > 0
      );
      console.log('🔍 [MATCHES] Analyzed resumes:', analyzedResumes);
      
      setResumes(analyzedResumes);
    } catch (error) {
      console.error('🔍 [MATCHES] Error fetching resumes:', error);
      console.error('🔍 [MATCHES] Error details:', {
        code: error.code,
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
      
      // Show error toast for debugging
      if (error.response?.status === 401) {
        toast.error('❌ Error de autenticación. Por favor inicia sesión nuevamente.');
      } else if (error.response?.status === 500) {
        toast.error('❌ Error del servidor. Intenta de nuevo.');
      } else {
        toast.error('❌ Error al cargar los CVs. Intenta de nuevo.');
      }
      
      setResumes([]);
    } finally {
      setLoading(false);
    }
  };

  const generateMatches = async () => {
    try {
      console.log('🔍 [MATCHES] generateMatches called');
      console.log('🔍 [MATCHES] selectedResumeId:', selectedResumeId);
      console.log('🔍 [MATCHES] selectedResumeId type:', typeof selectedResumeId);
      
      if (!selectedResumeId) {
        console.log('❌ [MATCHES] No resume selected');
        toast.error('❌ Por favor selecciona un CV analizado para generar matches específicos');
        return;
      }

      // Get the selected resume details for debugging
      const selectedResume = resumes.find(r => r._id === selectedResumeId);
      console.log('🔍 [MATCHES] Selected resume details:', selectedResume);
      console.log('🔍 [MATCHES] Selected resume skills:', selectedResume?.analysis?.skills?.map(s => s.name));

      console.log('🔍 [MATCHES] Starting match generation...');
      setGenerating(true);
      const loadingToast = toast.loading('🔍 Iniciando búsqueda de matches...', { duration: Infinity });
      
      const requestData = { resumeId: selectedResumeId };
      console.log('🔍 [MATCHES] Calling API with data:', requestData);
      console.log('🔍 [MATCHES] Request data type:', typeof requestData.resumeId);
      console.log('🔍 [MATCHES] SelectedResumeId value:', selectedResumeId);
      console.log('🔍 [MATCHES] SelectedResumeId type:', typeof selectedResumeId);
      console.log('🔍 [MATCHES] SelectedResumeId string:', selectedResumeId?.toString());
      console.log('🔍 [MATCHES] Final request data:', requestData);
      console.log('🔍 [MATCHES] Request data JSON:', JSON.stringify(requestData));
      
      const response = await api.matches.generate(requestData);
      console.log('🔍 [MATCHES] Generate matches response:', response);
      
      toast.dismiss(loadingToast);
      
      if (response.data?.status === 'success') {
        const matchesCount = response.data?.total || response.data?.stats?.matchesCreated || 0;
        const jobsAnalyzed = response.data?.stats?.jobsAnalyzed || 0;
        const avgScore = response.data?.stats?.averageScore || 0;
        
        if (matchesCount > 0) {
          toast.success(
            `✅ ¡Se generaron ${matchesCount} nuevos matches! 
            📊 Trabajos analizados: ${jobsAnalyzed} 
            🎯 Score promedio: ${avgScore}%`, 
            { duration: 8000 }
          );
        } else {
          toast.success(
            `✅ Búsqueda completada. Se analizaron ${jobsAnalyzed} trabajos pero no se encontraron matches con los criterios de calidad.`, 
            { duration: 6000 }
          );
        }
        
        // Refresh matches to show new ones
        await fetchMatches();
      } else if (response.data?.status === 'no_matches') {
        toast.success('✅ Búsqueda completada. No se encontraron matches con los criterios actuales. Intenta con diferentes keywords o revisa tu CV.');
        await fetchMatches();
      } else {
        toast.success('✅ Búsqueda completada. Revisa los filtros si no hay resultados.');
        await fetchMatches();
      }
    } catch (error) {
      console.error('🔍 [MATCHES] Error generating matches:', error);
      console.error('🔍 [MATCHES] Error details:', {
        code: error.code,
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        config: error.config
      });
      
      // Handle specific error types
      if (error.code === 'ECONNABORTED') {
        console.log('🔍 [MATCHES] Connection aborted error');
        toast.error('⏰ La búsqueda tomó demasiado tiempo (10 minutos). El proceso está funcionando pero es lento. Intenta de nuevo.');
      } else if (error.response?.status === 404 && error.response?.data?.status === 'no_matches') {
        console.log('🔍 [MATCHES] No matches found');
        toast.success('✅ Búsqueda completada. No se encontraron matches con los criterios actuales. Intenta con diferentes keywords o revisa tu CV.');
        await fetchMatches();
      } else if (error.response?.data?.message) {
        console.log('🔍 [MATCHES] Server error with message:', error.response.data.message);
        toast.error(`❌ ${error.response.data.message}`);
      } else if (error.message.includes('timeout')) {
        console.log('🔍 [MATCHES] Timeout error');
        toast.error('⏰ Timeout: La búsqueda tomó demasiado tiempo. El proceso está funcionando pero es lento. Intenta de nuevo.');
      } else {
        console.log('🔍 [MATCHES] Generic error');
        toast.error('❌ Error al generar matches. Intenta de nuevo.');
      }
    } finally {
      console.log('🔍 [MATCHES] generateMatches finally block - setting generating to false');
      setGenerating(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...matches];

    // Filter by selected resume (only if a CV is selected)
    if (selectedResumeId) {
      filtered = filtered.filter(match => match.resumeId === selectedResumeId);
    }
    // If no CV is selected, show all matches

    // Filter by minimum score
    if (filters.minScore > 0) {
      filtered = filtered.filter(match => match.matchScore?.overall >= filters.minScore);
    }

    // Filter by location
    if (filters.location) {
      filtered = filtered.filter(match => 
        match.job?.location?.city?.toLowerCase().includes(filters.location.toLowerCase()) ||
        match.job?.location?.country?.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    // Filter by job type
    if (filters.jobType) {
      filtered = filtered.filter(match => match.job?.jobType === filters.jobType);
    }

    // Filter by salary
    if (filters.salary) {
      const [minSalary] = filters.salary.split('-').map(s => parseInt(s.replace(/[^0-9]/g, '')));
      filtered = filtered.filter(match => match.job?.compensation?.min >= minSalary);
    }

    // Sort matches
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'score':
          return (b.matchScore?.overall || 0) - (a.matchScore?.overall || 0);
        case 'salary':
          return (b.job?.compensation?.max || 0) - (a.job?.compensation?.max || 0);
        case 'date':
          return new Date(b.createdAt) - new Date(a.createdAt);
        default:
          return 0;
      }
    });

    setFilteredMatches(filtered);
  };

  const handleApply = async (matchId) => {
    try {
      await api.matches.apply(matchId);
      toast.success('¡Aplicación enviada exitosamente!');
      fetchMatches(); // Refresh matches
    } catch (error) {
      console.error('Error applying to job:', error);
      toast.error('Error al aplicar al empleo');
    }
  };

  const handleSave = async (matchId) => {
    try {
      await api.matches.save(matchId);
      toast.success('Match guardado en favoritos');
      fetchMatches(); // Refresh matches
    } catch (error) {
      console.error('Error saving match:', error);
      toast.error('Error al guardar el match');
    }
  };

  const handleViewDetails = (match) => {
    setSelectedMatch(match);
    setDetailModalOpen(true);
  };

  const handleResumeChange = (resumeId) => {
    setSelectedResumeId(resumeId);
    // Reset filters when changing CV to show all matches for the new CV
    setFilters({
      minScore: 0,
      location: '',
      jobType: '',
      salary: ''
    });
  };



  const MatchCard = ({ match }) => (
    <div className="match-card">
      <div className="match-header">
        <div className="match-score">
          <div className="score-circle">
            <span className="score-number">{match.matchScore?.overall || 85}%</span>
            <span className="score-label">Match</span>
          </div>
        </div>
        <div className="match-actions">
          <button 
            className="action-btn save-btn"
            onClick={() => handleSave(match._id)}
            title="Guardar en favoritos"
          >
            <FiStar />
          </button>
        </div>
      </div>

      <div className="match-content">
        <div className="job-info">
          <h3 className="job-title">{match.job?.title || 'Desarrollador Full Stack'}</h3>
          <p className="company-name">{match.job?.company?.name || 'TechCorp Solutions'}</p>
        </div>

        <div className="job-details">
          <div className="detail-item">
            <FiMapPin />
            <span>
              {match.job?.location?.city || 'Madrid'}
              {match.job?.location?.city && match.job?.location?.country && ', '}
              {match.job?.location?.country || 'España'}
            </span>
          </div>
          <div className="detail-item">
            <FiDollarSign />
            <span>
              {match.job?.compensation?.min ? 
                `$${(match.job.compensation.min).toLocaleString()}` : 
                'Salario no especificado'
              }
              {match.job?.compensation?.min && match.job?.compensation?.max && ' - '}
              {match.job?.compensation?.max ? 
                `$${(match.job.compensation.max).toLocaleString()}` : 
                ''
              }
            </span>
          </div>
          <div className="detail-item">
            <FiClock />
            <span>{match.job?.jobType || 'Tiempo completo'}</span>
          </div>
        </div>

        <div className="match-breakdown">
          <div className="breakdown-item">
            <span className="breakdown-label">Experiencia</span>
            <div className="breakdown-bar">
              <div className="breakdown-fill" style={{ width: `${match.matchScore?.experience || 80}%` }}></div>
            </div>
            <span className="breakdown-score">{match.matchScore?.experience || 80}%</span>
          </div>
          <div className="breakdown-item">
            <span className="breakdown-label">Habilidades</span>
            <div className="breakdown-bar">
              <div className="breakdown-fill" style={{ width: `${match.matchScore?.skills || 90}%` }}></div>
            </div>
            <span className="breakdown-score">{match.matchScore?.skills || 90}%</span>
          </div>
          <div className="breakdown-item">
            <span className="breakdown-label">Cultura</span>
            <div className="breakdown-bar">
              <div className="breakdown-fill" style={{ width: `${match.matchScore?.culture || 75}%` }}></div>
            </div>
            <span className="breakdown-score">{match.matchScore?.culture || 75}%</span>
          </div>
        </div>

        <div className="match-skills">
          <h4>Habilidades Clave</h4>
          <div className="skills-tags">
            {(match.job?.requirements?.skills && match.job.requirements.skills.length > 0) ? 
              match.job.requirements.skills.slice(0, 4).map((skill, index) => (
                <span key={index} className="skill-tag">{skill}</span>
              )) : 
              ['React', 'Node.js', 'MongoDB'].map((skill, index) => (
                <span key={index} className="skill-tag">{skill}</span>
              ))
            }
          </div>
        </div>
      </div>

      <div className="match-footer">
        <button 
          className="btn btn-outline"
          onClick={() => handleViewDetails(match)}
        >
          <FiEye />
          Ver Detalles
        </button>
        <button 
          className="btn btn-primary"
          onClick={() => handleApply(match._id)}
        >
          <FiDownload />
          Aplicar Ahora
        </button>
      </div>
    </div>
  );

  const MatchListItem = ({ match }) => (
    <div className="match-list-item">
      <div className="list-item-header">
        <div className="list-score">
          <div className="list-score-circle">
            <span>{match.matchScore?.overall || 85}%</span>
          </div>
        </div>
        <div className="list-job-info">
          <h3>{match.job?.title || 'Desarrollador Full Stack'}</h3>
          <p className="list-company">{match.job?.company?.name || 'TechCorp Solutions'}</p>
        </div>
        <div className="list-location">
          <FiMapPin />
          <span>
            {match.job?.location?.city || 'Madrid'}
            {match.job?.location?.city && match.job?.location?.country && ', '}
            {match.job?.location?.country || 'España'}
          </span>
        </div>
        <div className="list-salary">
          <FiDollarSign />
          <span>
            {match.job?.compensation?.min ? 
              `$${(match.job.compensation.min).toLocaleString()}` : 
              'Salario no especificado'
            }
            {match.job?.compensation?.min && match.job?.compensation?.max && ' - '}
            {match.job?.compensation?.max ? 
              `$${(match.job.compensation.max).toLocaleString()}` : 
              ''
            }
          </span>
        </div>
        <div className="list-actions">
          <button className="btn btn-sm btn-outline">
            <FiEye />
            Ver
          </button>
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => handleApply(match._id)}
          >
            Aplicar
          </button>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="matches-container">
        <div className="matches-loading">
          <div className="loading-spinner"></div>
          <p>Buscando matches perfectos para ti...</p>
        </div>
      </div>
    );
  }

  console.log('🔍 [MATCHES] Rendering component with:', { matches: matches.length, loading, generating });
  
  console.log('🔍 [MATCHES] Component rendering with:', { matches: matches.length, filteredMatches: filteredMatches.length, loading, generating });
  
  return (
    <div className="matches-container">
      {/* Header */}
      <div className="matches-header">
        <div className="header-content">
          <div className="header-left">
            <h1>Matches</h1>
            <p>Encuentra las mejores oportunidades que coinciden con tu perfil</p>
          </div>
          <div className="header-stats">
            <div className="stat-item">
              <FiTarget />
              <div>
                <span className="stat-number">{filteredMatches.length}</span>
                <span className="stat-label">
                  {selectedResumeId ? 'Matches del CV' : 'Matches Totales'}
                </span>
              </div>
            </div>
            <div className="stat-item">
              <FiTrendingUp />
              <div>
                <span className="stat-number">
                  {selectedResumeId 
                    ? filteredMatches.filter(m => m.matchScore?.overall >= 90).length
                    : matches.filter(m => m.matchScore?.overall >= 90).length
                  }
                </span>
                <span className="stat-label">Excelentes</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Resume Selection */}
      <div className="resume-selection-section">
        <div className="resume-selector">
          <label htmlFor="resume-select">
            <FiFileText />
            Selecciona el CV para generar matches:
          </label>
          <div className="select-wrapper">
            <select 
              id="resume-select"
              value={selectedResumeId} 
              onChange={(e) => handleResumeChange(e.target.value)}
              className="resume-select"
            >
              {resumes.length === 0 ? (
                <option value="" disabled>No hay CVs analizados disponibles</option>
              ) : (
                <>
                  <option value="">Selecciona un CV</option>
                  {resumes.map((resume) => (
                    <option key={resume._id} value={resume._id}>
                      {getCleanFileName(resume)} (Score: {resume.analysis?.score || 'N/A'}%)
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>
          {selectedResumeId && (
            <div className="selected-resume-info">
              {(() => {
                const selectedResume = resumes.find(r => r._id === selectedResumeId);
                return selectedResume ? (
                  <div className="resume-details">
                    <div className="resume-header">
                      <div className="resume-name">
                        <FiFileText />
                        <span>{getCleanFileName(selectedResume)}</span>
                      </div>
                      <button 
                        className="clear-resume-btn"
                        onClick={() => handleResumeChange('')}
                        title="Mostrar todos los matches"
                      >
                        <FiX />
                      </button>
                    </div>
                    <div className="resume-stats">
                      <span className="resume-score">
                        <FiTrendingUp />
                        Score: {selectedResume.analysis?.score}%
                      </span>
                      <span className="resume-skills">
                        <FiTarget />
                        {selectedResume.analysis?.skills?.slice(0, 3).map(s => s.name).join(', ')}
                        {selectedResume.analysis?.skills?.length > 3 && '...'}
                      </span>
                      {selectedResume.parsedData?.personalInfo?.name && (
                        <span className="resume-person">
                          <FiUser />
                          {selectedResume.parsedData.personalInfo.name}
                        </span>
                      )}
                    </div>
                  </div>
                ) : null;
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="matches-controls">
        <div className="filters-section">
          <div className="filter-group">
            <label>Puntuación mínima</label>
            <select 
              value={filters.minScore} 
              onChange={(e) => setFilters({...filters, minScore: parseInt(e.target.value)})}
            >
              <option value={0}>Cualquier puntuación</option>
              <option value={70}>70%+</option>
              <option value={80}>80%+</option>
              <option value={90}>90%+</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Ubicación</label>
            <input
              type="text"
              placeholder="Ciudad o país"
              value={filters.location}
              onChange={(e) => setFilters({...filters, location: e.target.value})}
            />
          </div>

          <div className="filter-group">
            <label>Tipo de empleo</label>
            <select 
              value={filters.jobType} 
              onChange={(e) => setFilters({...filters, jobType: e.target.value})}
            >
              <option value="">Todos los tipos</option>
              <option value="full-time">Tiempo completo</option>
              <option value="part-time">Tiempo parcial</option>
              <option value="contract">Contrato</option>
              <option value="remote">Remoto</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Salario mínimo</label>
            <select 
              value={filters.salary} 
              onChange={(e) => setFilters({...filters, salary: e.target.value})}
            >
              <option value="">Cualquier salario</option>
              <option value="30000-40000">$30k - $40k</option>
              <option value="40000-50000">$40k - $50k</option>
              <option value="50000-60000">$50k - $60k</option>
              <option value="60000+">$60k+</option>
            </select>
          </div>
        </div>

        <div className="view-controls">
          {generating ? (
            <button 
              className="btn btn-primary generate-btn"
              disabled={true}
            >
              <FiSearch />
              🔍 Buscando...
            </button>
          ) : (
            <button 
              className="btn btn-primary generate-btn"
              onClick={generateMatches}
              disabled={resumes.length === 0}
            >
              <FiSearch />
              {resumes.length === 0 ? 'Sube un CV primero' : !selectedResumeId ? 'Selecciona un CV para generar' : 'Generar Nuevos Matches'}
            </button>
          )}
          
          <div className="sort-control">
            <label>Ordenar por:</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="score">Puntuación</option>
              <option value="salary">Salario</option>
              <option value="date">Fecha</option>
            </select>
          </div>

          <div className="view-toggle">
            <button 
              className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              <FiTarget />
            </button>
            <button 
              className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <FiBriefcase />
            </button>
          </div>
        </div>
      </div>

      {/* Matches Content */}
      <div className="matches-content">
        {loading ? (
          <div className="loading-matches">
            <div className="loading-spinner"></div>
            <h3>Buscando matches perfectos para ti...</h3>
            <p>Cargando tus CVs y matches disponibles</p>
          </div>
        ) : generating ? (
          <div className="generating-matches">
            <div className="loading-spinner"></div>
            <h3>🔍 Buscando oportunidades...</h3>
            <p>Estamos analizando tu CV y buscando trabajos relevantes en LinkedIn</p>
            <div className="progress-steps">
              <div className="step active">
                <span className="step-number">1</span>
                <span className="step-text">Analizando CV</span>
              </div>
              <div className="step">
                <span className="step-number">2</span>
                <span className="step-text">Buscando en LinkedIn</span>
              </div>
              <div className="step">
                <span className="step-number">3</span>
                <span className="step-text">Generando matches</span>
              </div>
            </div>
          </div>
        ) : filteredMatches.length === 0 ? (
          <div className="empty-matches">
            <FiTarget />
            <h3>No se encontraron matches</h3>
            <p>
              {resumes.length === 0 
                ? 'Primero necesitas subir y analizar un CV para poder generar matches'
                : !selectedResumeId
                  ? 'Mostrando todos los matches. Selecciona un CV específico para filtrar o generar nuevos matches.'
                  : matches.length === 0 
                    ? 'Presiona "Generar Nuevos Matches" para buscar oportunidades personalizadas basadas en tu CV'
                    : selectedResumeId 
                      ? `No hay matches para el CV seleccionado. Intenta generar nuevos matches o selecciona otro CV.`
                      : 'No hay matches que coincidan con los filtros aplicados. Intenta ajustar los filtros o generar nuevos matches.'
              }
            </p>
            <div className="empty-actions">
              {matches.length === 0 && (
                <button className="btn btn-primary" onClick={() => window.location.href = '/resumes'}>
                  Subir CV
                </button>
              )}
              <button 
                className="btn btn-outline" 
                onClick={generateMatches}
                disabled={generating}
              >
                {generating ? '🔍 Buscando...' : 'Generar Nuevos Matches'}
              </button>
            </div>
          </div>
        ) : (
          <div className={`matches-grid ${viewMode === 'list' ? 'list-view' : ''}`}>
            {filteredMatches.map((match) => (
              viewMode === 'grid' ? (
                <MatchCard key={match._id} match={match} />
              ) : (
                <MatchListItem key={match._id} match={match} />
              )
            ))}
          </div>
        )}
      </div>

      {/* Load More */}
      {filteredMatches.length > 0 && (
        <div className="load-more-section">
          <button className="btn btn-outline load-more-btn">
            Cargar más matches
            <FiArrowRight />
          </button>
        </div>
      )}

      {/* Match Detail Modal */}
      <MatchDetailModal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        match={selectedMatch}
        onApply={handleApply}
        onSave={handleSave}
      />
    </div>
  );
};

export default Matches;
