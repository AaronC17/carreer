import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { 
  FiUpload, 
  FiFileText, 
  FiDownload, 
  FiEdit3, 
  FiTrash2, 
  FiEye,
  FiPlus,
  FiSearch,
  FiFilter,
  FiStar,
  FiTrendingUp,
  FiCheckCircle
} from 'react-icons/fi';
import { api } from '../../utils/api-simple';
import ResumeViewModal from '../../components/ResumeModals/ResumeViewModal';
import ResumeOptimizeModal from '../../components/ResumeModals/ResumeOptimizeModal';
import './ResumeList.css';

const ResumeList = () => {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [optimizeModalOpen, setOptimizeModalOpen] = useState(false);
  const [selectedResume, setSelectedResume] = useState(null);
  
  // Check authentication status
  const authStorage = JSON.parse(localStorage.getItem('auth-storage') || '{}');

  useEffect(() => {
    fetchResumes();
  }, []);
  
  // Separate effect for polling
  useEffect(() => {
    const interval = setInterval(() => {
      const hasPendingResumes = resumes.some(resume => resume.analysis?.status === 'pending');
      if (hasPendingResumes) {
        fetchResumes();
      }
    }, 5000);
    
    return () => clearInterval(interval);
  }, [resumes]);

  const fetchResumes = async () => {
    try {
      console.log('🔄 Fetching resumes...');
      setLoading(true);
      const response = await api.resumes.getAll();
      console.log('✅ Resumes API response:', response);
      console.log('📦 Resumes data:', response.data);
      const resumesData = response.data.resumes || [];
      console.log('📋 Resumes set to state:', resumesData);
      setResumes(resumesData);
    } catch (error) {
      console.error('❌ Error fetching resumes:', error);
      console.error('❌ Error response:', error.response);
      console.error('❌ Error status:', error.response?.status);
      console.error('❌ Error data:', error.response?.data);
      setResumes([]);
      toast.error('Error al cargar los CVs');
    } finally {
      setLoading(false);
      console.log('🏁 Loading finished');
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    console.log('📁 [FRONTEND] File selected:', file);
    
    if (file) {
      console.log('📊 [FRONTEND] File details:', {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified
      });
      console.log('📊 [FRONTEND] File size in KB:', (file.size / 1024).toFixed(2));
      console.log('📊 [FRONTEND] File size in MB:', (file.size / (1024 * 1024)).toFixed(2));
      
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        console.log('❌ [FRONTEND] File too large');
        toast.error('El archivo es demasiado grande. Máximo 10MB.');
        return;
      }
      
      console.log('✅ [FRONTEND] File accepted, setting selectedFile');
      setSelectedFile(file);
    } else {
      console.log('❌ [FRONTEND] No file selected');
    }
  };

  const handleUpload = async () => {
    console.log('🚀 [FRONTEND] Upload started');
    console.log('📁 [FRONTEND] Selected file:', selectedFile);
    
    if (!selectedFile) {
      console.log('❌ [FRONTEND] No file selected for upload');
      toast.error('Por favor selecciona un archivo');
      return;
    }

    try {
      setUploading(true);
      console.log('📦 [FRONTEND] Creating FormData');
      
      const formData = new FormData();
      formData.append('resume', selectedFile);
      
      console.log('📦 [FRONTEND] FormData created');
      console.log('📦 [FRONTEND] FormData entries:');
      for (let [key, value] of formData.entries()) {
        console.log('📦 [FRONTEND] Key:', key, 'Value:', value);
        if (value instanceof File) {
          console.log('📦 [FRONTEND] File in FormData:', {
            name: value.name,
            size: value.size,
            type: value.type
          });
        }
      }
      
      console.log('🌐 [FRONTEND] Making API call to upload');
      console.log('🌐 [FRONTEND] API URL:', import.meta.env.VITE_API_URL || 'http://localhost:5000/api');
      console.log('🌐 [FRONTEND] Endpoint: /resumes/upload');
      
      const response = await api.resumes.upload(formData);
      
      console.log('✅ [FRONTEND] Upload successful');
      console.log('📤 [FRONTEND] Response:', response);
      
      toast.success('CV subido exitosamente');
      setSelectedFile(null);
      fetchResumes();
    } catch (error) {
      console.error('❌ [FRONTEND] Upload error:', error);
      console.error('❌ [FRONTEND] Error response:', error.response);
      console.error('❌ [FRONTEND] Error status:', error.response?.status);
      console.error('❌ [FRONTEND] Error data:', error.response?.data);
      console.error('❌ [FRONTEND] Error message:', error.message);
      
      toast.error('Error al subir el CV');
    } finally {
      setUploading(false);
      console.log('🏁 [FRONTEND] Upload finished');
    }
  };

     const handleDelete = async (resumeId) => {
     if (window.confirm('¿Estás seguro de que quieres eliminar este CV?')) {
       try {
         await api.resumes.delete(resumeId);
         toast.success('CV eliminado exitosamente');
         fetchResumes();
       } catch (error) {
         console.error('Error deleting resume:', error);
         toast.error('Error al eliminar el CV');
       }
     }
   };

       const handleView = async (resumeId) => {
      try {
        const response = await api.resumes.getById(resumeId);
        const resume = response.data.resume;
        setSelectedResume(resume);
        setViewModalOpen(true);
      } catch (error) {
        console.error('Error viewing resume:', error);
        toast.error('Error al ver el CV');
      }
    };

   const handleDownload = async (resumeId) => {
     try {
       const response = await api.resumes.download(resumeId);
       
       // Create blob and download
       const blob = new Blob([response.data]);
       const url = window.URL.createObjectURL(blob);
       const link = document.createElement('a');
       link.href = url;
       
       // Get resume to get the original name
       const resumeResponse = await api.resumes.getById(resumeId);
       const resume = resumeResponse.data.resume;
       link.download = resume.originalName;
       
       document.body.appendChild(link);
       link.click();
       document.body.removeChild(link);
       window.URL.revokeObjectURL(url);
       
       toast.success('CV descargado exitosamente');
     } catch (error) {
       console.error('Error downloading resume:', error);
       toast.error('Error al descargar el CV');
     }
   };

       const handleOptimize = async (resumeId) => {
      try {
        const resume = resumes.find(r => r._id === resumeId);
        setSelectedResume(resume);
        setOptimizeModalOpen(true);
      } catch (error) {
        console.error('Error opening optimize modal:', error);
        toast.error('Error al abrir la optimización');
      }
    };

    const handleOptimizeSubmit = async (resumeId, optimizationData) => {
      try {
        await api.resumes.optimize(resumeId, optimizationData);
        toast.success('CV optimizado exitosamente');
        fetchResumes(); // Refresh to show updated data
      } catch (error) {
        console.error('Error optimizing resume:', error);
        toast.error('Error al optimizar el CV');
        throw error; // Re-throw to let the modal handle the error
      }
    };

  const filteredResumes = resumes.filter(resume => {
    const matchesSearch = resume.originalName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || 
      (filterStatus === 'optimized' && resume.analysis?.status === 'completed') ||
      (filterStatus === 'recent' && new Date(resume.uploadedAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="resume-list-container">
        <div className="resume-loading">
          <div className="loading-spinner"></div>
          <p>Cargando tus CVs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="resume-list-container">
      {/* Header */}
      <div className="resume-header">
        <div className="header-content">
          <div className="header-left">
            <h1>Mis CVs</h1>
            <p>Gestiona y optimiza tus currículums con IA</p>
          </div>
          <div className="header-actions">

            <label className="upload-btn">
              <FiUpload />
              Subir CV
              <input
                type="file"
                accept=".pdf,.docx,.doc"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Upload Section */}
      {selectedFile && (
        <div className="upload-section">
          <div className="upload-card">
            <div className="upload-info">
              <FiFileText />
              <div>
                <h4>{selectedFile.name}</h4>
                <p>{selectedFile.size < 1024 * 1024 
                  ? `${(selectedFile.size / 1024).toFixed(2)} KB` 
                  : `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`}</p>
              </div>
            </div>
            <div className="upload-actions">
              <button 
                className="btn btn-outline" 
                onClick={() => setSelectedFile(null)}
              >
                Cancelar
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleUpload}
                disabled={uploading}
              >
                {uploading ? 'Subiendo...' : 'Subir CV'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters-section">
        <div className="search-box">
          <FiSearch />
          <input
            type="text"
            placeholder="Buscar CVs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-options">
          <select 
            value={filterStatus} 
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">Todos los CVs</option>
            <option value="optimized">Optimizados</option>
            <option value="recent">Recientes</option>
          </select>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-section">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">
              <FiFileText />
            </div>
            <div className="stat-content">
              <h3>{resumes.length}</h3>
              <p>Total de CVs</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <FiStar />
            </div>
            <div className="stat-content">
              <h3>{resumes.filter(r => r.analysis?.status === 'completed').length}</h3>
              <p>Analizados</p>
            </div>
          </div>
                     <div className="stat-card">
             <div className="stat-icon">
               <FiTrendingUp />
             </div>
             <div className="stat-content">
               <h3>{(() => {
                 const completedResumes = resumes.filter(r => r.analysis?.status === 'completed' && r.analysis?.score);
                 if (completedResumes.length === 0) return 0;
                 const totalScore = completedResumes.reduce((sum, r) => sum + (r.analysis.score || 0), 0);
                 return Math.round(totalScore / completedResumes.length);
               })()}%</h3>
               <p>Puntuación Promedio</p>
             </div>
           </div>
        </div>
      </div>

      {/* Resumes Grid */}
      <div className="resumes-section">
        {filteredResumes.length === 0 ? (
          <div className="empty-state">
            <FiFileText />
            <h3>¡Comienza tu viaje profesional!</h3>
            <p>
              Sube tu primer CV y descubre cómo la IA puede ayudarte a optimizarlo 
              para conseguir mejores oportunidades laborales.
            </p>
            <label className="btn btn-primary">
              <FiUpload />
              Subir mi primer CV
              <input
                type="file"
                accept=".pdf,.docx,.doc"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        ) : (
          <div className="resumes-grid">
            {filteredResumes.map((resume) => (
              <div key={resume._id} className="resume-card">
                <div className="resume-header">
                  <div className="resume-icon">
                    <FiFileText />
                  </div>
                  <div className="resume-info">
                    <h4>{resume.originalName}</h4>
                    <p className="resume-date">
                      Subido el {resume.uploadedAt ? new Date(resume.uploadedAt).toLocaleDateString() : 'Fecha no disponible'}
                    </p>
                    <p className="resume-size">
                      {resume.fileSize < 1024 * 1024 
                        ? `${(resume.fileSize / 1024).toFixed(2)} KB` 
                        : `${(resume.fileSize / 1024 / 1024).toFixed(2)} MB`}
                    </p>
                  </div>
                                     <div className="resume-score">
                     <span className={`score-badge ${resume.analysis?.status === 'pending' ? 'pending' : ''}`}>
                       {resume.analysis?.status === 'pending' ? '...' : 
                         (resume.analysis?.score ? `${resume.analysis.score}%` : '0%')}
                     </span>
                   </div>
                </div>

                {resume.analysis?.status === 'completed' && (
                  <div className="resume-analysis">
                    <div className="analysis-item">
                      <span className="label">Habilidades:</span>
                      <span className="value">{resume.analysis.skills?.length || 0}</span>
                    </div>
                    <div className="analysis-item">
                      <span className="label">Experiencia:</span>
                      <span className="value">{resume.analysis.experience?.length || 0}</span>
                    </div>
                    <div className="analysis-item">
                      <span className="label">Educación:</span>
                      <span className="value">{resume.analysis.education?.length || 0}</span>
                    </div>
                  </div>
                )}

                {resume.analysis?.status === 'pending' && (
                  <div className="resume-analysis">
                    <div className="analysis-status">
                      <div className="loading-spinner small"></div>
                      <span>Analizando CV...</span>
                    </div>
                  </div>
                )}

                                 <div className="resume-actions">
                   <button 
                     className="btn btn-sm btn-outline"
                     onClick={() => handleView(resume._id)}
                   >
                     <FiEye />
                     Ver
                   </button>
                   <button 
                     className="btn btn-sm btn-outline"
                     onClick={() => handleOptimize(resume._id)}
                   >
                     <FiEdit3 />
                     Optimizar
                   </button>
                   <button 
                     className="btn btn-sm btn-outline"
                     onClick={() => handleDownload(resume._id)}
                   >
                     <FiDownload />
                     Descargar
                   </button>
                   <button 
                     className="btn btn-sm btn-outline delete-btn"
                     onClick={() => handleDelete(resume._id)}
                   >
                     <FiTrash2 />
                   </button>
                 </div>

                {resume.analysis?.status === 'completed' && (
                  <div className="optimized-badge">
                    <FiCheckCircle />
                    Analizado
                  </div>
                )}
              </div>
            ))}
          </div>
                 )}
       </div>

       {/* Modals */}
       <ResumeViewModal
         isOpen={viewModalOpen}
         onClose={() => {
           setViewModalOpen(false);
           setSelectedResume(null);
         }}
         resume={selectedResume}
       />

       <ResumeOptimizeModal
         isOpen={optimizeModalOpen}
         onClose={() => {
           setOptimizeModalOpen(false);
           setSelectedResume(null);
         }}
         onOptimize={handleOptimizeSubmit}
         resume={selectedResume}
       />
     </div>
   );
 };

export default ResumeList;
