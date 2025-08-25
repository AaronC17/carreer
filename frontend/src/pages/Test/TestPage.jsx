import React from 'react';
import './TestPage.css';

const TestPage = () => {
  return (
    <div className="test-page">
      <h1>¡Página de Prueba Funcionando! 🎉</h1>
      <p>El frontend está funcionando correctamente.</p>
      
      <div className="test-links">
        <h3>Enlaces de Prueba:</h3>
        <ul>
          <li><a href="/dashboard">Dashboard</a></li>
          <li><a href="/resumes">CVs</a></li>
          <li><a href="/jobs">Empleos</a></li>
          <li><a href="/matches">Matches</a></li>
        </ul>
      </div>

      <div className="test-info">
        <h3>Información del Sistema:</h3>
        <p><strong>URL Base:</strong> {import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}</p>
        <p><strong>Modo:</strong> {import.meta.env.MODE}</p>
        <p><strong>Versión:</strong> {import.meta.env.VITE_APP_VERSION || '1.0.0'}</p>
      </div>
    </div>
  );
};

export default TestPage;
