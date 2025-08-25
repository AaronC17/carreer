import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { FiSearch, FiMapPin, FiBriefcase, FiDollarSign, FiFilter, FiHeart, FiShare2 } from 'react-icons/fi';
import { api } from '../../utils/api-simple';
import './JobSearch.css';

const JobSearch = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    q: '',
    location: '',
    industry: '',
    experience: '',
    salary: '',
    page: 1,
    limit: 20
  });
  const [pagination, setPagination] = useState({});
  const [showFilters, setShowFilters] = useState(false);

  // Mock data for demonstration
  const mockJobs = [
    {
      _id: '1',
      title: 'Desarrollador Full Stack Senior',
      company: { name: 'TechCorp Solutions' },
      location: { city: 'Madrid', country: 'España' },
      jobType: 'Tiempo completo',
      compensation: { min: 45000, max: 65000 },
      description: 'Buscamos un desarrollador Full Stack Senior con experiencia en React, Node.js y MongoDB. Deberás trabajar en proyectos innovadores y liderar equipos de desarrollo.',
      requirements: {
        skills: ['React', 'Node.js', 'MongoDB', 'TypeScript', 'AWS']
      },
      matchScore: 85,
      saved: false
    },
    {
      _id: '2',
      title: 'Data Scientist',
      company: { name: 'DataFlow Analytics' },
      location: { city: 'Barcelona', country: 'España' },
      jobType: 'Tiempo completo',
      compensation: { min: 55000, max: 75000 },
      description: 'Únete a nuestro equipo de ciencia de datos para desarrollar modelos de machine learning y análisis predictivo para clientes internacionales.',
      requirements: {
        skills: ['Python', 'Machine Learning', 'SQL', 'TensorFlow', 'Statistics']
      },
      matchScore: 72,
      saved: false
    },
    {
      _id: '3',
      title: 'Product Manager',
      company: { name: 'InnovateLab' },
      location: { city: 'Valencia', country: 'España' },
      jobType: 'Tiempo completo',
      compensation: { min: 40000, max: 60000 },
      description: 'Gestiona el desarrollo de productos digitales desde la concepción hasta el lanzamiento. Trabaja con equipos cross-funcionales y define la estrategia de producto.',
      requirements: {
        skills: ['Product Strategy', 'Agile', 'User Research', 'Analytics', 'UX']
      },
      matchScore: 68,
      saved: false
    },
    {
      _id: '4',
      title: 'DevOps Engineer',
      company: { name: 'CloudTech Systems' },
      location: { city: 'Sevilla', country: 'España' },
      jobType: 'Tiempo completo',
      compensation: { min: 50000, max: 70000 },
      description: 'Implementa y mantén infraestructuras cloud, automatiza procesos de CI/CD y asegura la escalabilidad de nuestros sistemas.',
      requirements: {
        skills: ['Docker', 'Kubernetes', 'AWS', 'Terraform', 'Jenkins']
      },
      matchScore: 91,
      saved: false
    },
    {
      _id: '5',
      title: 'UX/UI Designer',
      company: { name: 'DesignStudio Pro' },
      location: { city: 'Bilbao', country: 'España' },
      jobType: 'Tiempo completo',
      compensation: { min: 35000, max: 55000 },
      description: 'Crea experiencias de usuario excepcionales diseñando interfaces intuitivas y atractivas para aplicaciones web y móviles.',
      requirements: {
        skills: ['Figma', 'Adobe Creative Suite', 'User Research', 'Prototyping', 'Design Systems']
      },
      matchScore: 45,
      saved: false
    }
  ];

  useEffect(() => {
    // Load mock data on component mount
    setJobs(mockJobs);
    setPagination({
      page: 1,
      pages: 1,
      total: mockJobs.length
    });
  }, []);

  const searchJobs = async (newFilters = null) => {
    setLoading(true);
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Filter mock data based on search criteria
      const searchParams = newFilters || filters;
      let filteredJobs = [...mockJobs];
      
      if (searchParams.q) {
        filteredJobs = filteredJobs.filter(job => 
          job.title.toLowerCase().includes(searchParams.q.toLowerCase()) ||
          job.company.name.toLowerCase().includes(searchParams.q.toLowerCase()) ||
          job.description.toLowerCase().includes(searchParams.q.toLowerCase())
        );
      }
      
      if (searchParams.location) {
        filteredJobs = filteredJobs.filter(job => 
          job.location.city.toLowerCase().includes(searchParams.location.toLowerCase()) ||
          job.location.country.toLowerCase().includes(searchParams.location.toLowerCase())
        );
      }
      
      setJobs(filteredJobs);
      setPagination({
        page: 1,
        pages: 1,
        total: filteredJobs.length
      });
    } catch (error) {
      toast.error('Error al buscar empleos');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const newFilters = { ...filters, page: 1 };
    setFilters(newFilters);
    searchJobs(newFilters);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleSaveJob = async (jobId) => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      toast.success('Empleo guardado');
      // Update the job in the list to show it's saved
      setJobs(prev => prev.map(job => 
        job._id === jobId ? { ...job, saved: true } : job
      ));
    } catch (error) {
      toast.error('Error al guardar el empleo');
    }
  };

  const handleApplyJob = async (jobId) => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success('Postulación enviada');
    } catch (error) {
      toast.error('Error al postular');
    }
  };

  const loadMore = () => {
    if (pagination.page < pagination.pages) {
      setFilters(prev => ({ ...prev, page: prev.page + 1 }));
    }
  };

  return (
    <div className="job-search-container">
      <div className="job-search-header">
        <h1>Buscar Empleos</h1>
        <p>Encuentra las mejores oportunidades laborales que se adapten a tu perfil</p>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="search-form">
        <div className="search-inputs">
          <div className="search-field">
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Título del empleo, empresa o palabras clave"
              value={filters.q}
              onChange={(e) => handleFilterChange('q', e.target.value)}
            />
          </div>
          
          <div className="search-field">
            <FiMapPin className="search-icon" />
            <input
              type="text"
              placeholder="Ubicación"
              value={filters.location}
              onChange={(e) => handleFilterChange('location', e.target.value)}
            />
          </div>
          
          <button type="submit" className="search-btn" disabled={loading}>
            {loading ? 'Buscando...' : 'Buscar'}
          </button>
        </div>

        <button
          type="button"
          className="filter-toggle"
          onClick={() => setShowFilters(!showFilters)}
        >
          <FiFilter />
          Filtros Avanzados
        </button>
      </form>

      {/* Advanced Filters */}
      {showFilters && (
        <div className="advanced-filters">
          <div className="filter-row">
            <div className="filter-group">
              <label>Industria</label>
              <select
                value={filters.industry}
                onChange={(e) => handleFilterChange('industry', e.target.value)}
              >
                <option value="">Todas las industrias</option>
                <option value="technology">Tecnología</option>
                <option value="healthcare">Salud</option>
                <option value="finance">Finanzas</option>
                <option value="education">Educación</option>
                <option value="marketing">Marketing</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Experiencia</label>
              <select
                value={filters.experience}
                onChange={(e) => handleFilterChange('experience', e.target.value)}
              >
                <option value="">Todos los niveles</option>
                <option value="entry">Principiante</option>
                <option value="mid">Intermedio</option>
                <option value="senior">Senior</option>
                <option value="executive">Ejecutivo</option>
              </select>
            </div>

            <div className="filter-group">
              <label>Salario</label>
              <select
                value={filters.salary}
                onChange={(e) => handleFilterChange('salary', e.target.value)}
              >
                <option value="">Cualquier salario</option>
                <option value="0-30000">$0 - $30,000</option>
                <option value="30000-60000">$30,000 - $60,000</option>
                <option value="60000-100000">$60,000 - $100,000</option>
                <option value="100000-">$100,000+</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      <div className="job-results">
        {loading && jobs.length === 0 ? (
          <div className="loading">Buscando empleos...</div>
        ) : jobs.length === 0 ? (
          <div className="empty-state">
            <p>No se encontraron empleos</p>
            <p>Intenta ajustar tus filtros de búsqueda</p>
          </div>
        ) : (
          <>
            <div className="results-header">
              <p>{pagination.total} empleos encontrados</p>
            </div>

            <div className="jobs-grid">
              {jobs.map((job) => (
                <div key={job._id} className="job-card">
                  <div className="job-header">
                    <div className="job-title-section">
                      <h3>{job.title}</h3>
                      <p className="company-name">{job.company?.name}</p>
                    </div>
                    {job.matchScore && (
                      <div className="match-score">
                        <span className={`score ${job.matchScore >= 80 ? 'excellent' : job.matchScore >= 60 ? 'good' : 'needs-improvement'}`}>
                          {job.matchScore}%
                        </span>
                        <span>Match</span>
                      </div>
                    )}
                  </div>

                  <div className="job-details">
                    <div className="job-meta">
                      <span className="location">
                        <FiMapPin />
                        {job.location?.city}, {job.location?.country}
                      </span>
                      <span className="type">
                        <FiBriefcase />
                        {job.jobType}
                      </span>
                      {job.compensation && (
                        <span className="salary">
                          <FiDollarSign />
                          ${job.compensation.min?.toLocaleString()} - ${job.compensation.max?.toLocaleString()}
                        </span>
                      )}
                    </div>

                    <p className="job-description">
                      {job.description?.substring(0, 150)}...
                    </p>

                    <div className="job-skills">
                      {job.requirements?.skills?.slice(0, 3).map((skill, index) => (
                        <span key={index} className="skill-tag">{skill}</span>
                      ))}
                      {job.requirements?.skills?.length > 3 && (
                        <span className="skill-tag more">+{job.requirements.skills.length - 3} más</span>
                      )}
                    </div>
                  </div>

                  <div className="job-actions">
                    <button
                      className={`btn ${job.saved ? 'btn-saved' : 'btn-secondary'}`}
                      onClick={() => handleSaveJob(job._id)}
                    >
                      <FiHeart />
                      {job.saved ? 'Guardado' : 'Guardar'}
                    </button>
                    
                    <button
                      className="btn btn-primary"
                      onClick={() => handleApplyJob(job._id)}
                    >
                      Postular
                    </button>
                    
                    <button className="btn btn-outline">
                      <FiShare2 />
                      Compartir
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-outline"
                  disabled={pagination.page === 1}
                  onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                >
                  Anterior
                </button>
                
                <span className="page-info">
                  Página {pagination.page} de {pagination.pages}
                </span>
                
                <button
                  className="btn btn-outline"
                  disabled={pagination.page === pagination.pages}
                  onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                >
                  Siguiente
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default JobSearch;
