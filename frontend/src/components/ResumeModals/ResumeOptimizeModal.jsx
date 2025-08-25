import React, { useState } from 'react';
import { FiEdit3, FiTarget, FiBriefcase } from 'react-icons/fi';
import Modal from '../Modal/Modal';
import './ResumeModals.css';

const ResumeOptimizeModal = ({ isOpen, onClose, onOptimize, resume }) => {
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);

           const handleSubmit = async (e) => {
           e.preventDefault();

           if (!jobTitle.trim()) {
             return;
           }

           setIsOptimizing(true);
           try {
             const result = await onOptimize(resume._id, {
               jobTitle: jobTitle.trim(),
               jobDescription: jobDescription.trim() || 'Sin descripción específica'
             });
             
             // Show success message with optimization details
             if (result && result.optimization) {
               console.log('Optimization completed:', result.optimization);
             }
             
             onClose();
           } catch (error) {
             console.error('Error optimizing resume:', error);
             // You could show an error message here
           } finally {
             setIsOptimizing(false);
           }
         };

  const handleClose = () => {
    setJobTitle('');
    setJobDescription('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Optimizar CV"
      size="medium"
    >
      <div className="resume-optimize-modal">
        <div className="optimize-info">
          <div className="optimize-icon">
            <FiEdit3 />
          </div>
          <div className="optimize-text">
            <h4>Optimizar CV para un puesto específico</h4>
            <p>
              Proporciona información sobre el puesto al que quieres aplicar para 
              que la IA pueda optimizar tu CV de manera personalizada.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="optimize-form">
          <div className="form-group">
            <label htmlFor="jobTitle">
              <FiTarget />
              Título del puesto *
            </label>
            <input
              type="text"
              id="jobTitle"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Ej: Desarrollador Full Stack, Diseñador UX/UI..."
              required
            />
          </div>

                           <div className="form-group">
                   <label htmlFor="jobDescription">
                     <FiBriefcase />
                     Descripción del puesto o empresa
                   </label>
            <textarea
              id="jobDescription"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Describe brevemente el puesto, la empresa, o los requisitos específicos..."
              rows={4}
            />
            <small>
              Cuanta más información proporciones, mejor será la optimización.
            </small>
          </div>

          <div className="optimize-preview">
            <h5>CV a optimizar:</h5>
            <div className="resume-preview">
              <div className="resume-preview-icon">
                <FiEdit3 />
              </div>
              <div className="resume-preview-info">
                <span className="resume-name">{resume?.originalName}</span>
                <span className="resume-score">
                  Puntuación actual: {resume?.analysis?.score || 0}%
                </span>
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button 
              type="button" 
              className="btn btn-outline" 
              onClick={handleClose}
              disabled={isOptimizing}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={isOptimizing || !jobTitle.trim()}
            >
              {isOptimizing ? 'Optimizando...' : 'Optimizar CV'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default ResumeOptimizeModal;
