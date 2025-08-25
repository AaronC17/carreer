import React from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiCheck, FiStar, FiUsers, FiTrendingUp, FiTarget, FiLogIn } from 'react-icons/fi';
import './Home.css';

const Home = () => {
  return (
    <div className="home-container">
      {/* Header */}
      <header className="home-header">
        <div className="header-content">
          <div className="logo">
            <Link to="/">
              <h2>AI Career Coach</h2>
            </Link>
          </div>
          <nav className="header-nav">
            <Link to="/pricing" className="nav-link">Precios</Link>
            <Link to="/demo" className="nav-link">Demo</Link>
            <Link to="/login" className="btn btn-outline">
              <FiLogIn />
              Iniciar Sesión
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-text">
            <h1 className="hero-title">
              Transforma tu carrera con
              <span className="highlight"> AI Career Coach</span>
            </h1>
            <p className="hero-description">
              La plataforma integral que analiza tu CV, encuentra empleos perfectos, 
              genera cartas de presentación personalizadas y te prepara para entrevistas 
              con inteligencia artificial.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn-primary-purple btn-large">
                Comenzar Gratis
                <FiArrowRight />
              </Link>
              <Link to="/demo" className="btn-secondary-purple btn-large">
                Ver Demo
              </Link>
            </div>
            <div className="hero-stats">
              <div className="stat">
                <span className="stat-number">10,000+</span>
                <span className="stat-label">Usuarios activos</span>
              </div>
              <div className="stat">
                <span className="stat-number">85%</span>
                <span className="stat-label">Tasa de éxito</span>
              </div>
              <div className="stat">
                <span className="stat-number">50,000+</span>
                <span className="stat-label">Empleos encontrados</span>
              </div>
            </div>
          </div>
          <div className="hero-image">
            <div className="hero-visual">
              <div className="floating-card card-1">
                <FiTarget />
                <span>Match Perfecto</span>
              </div>
              <div className="floating-card card-2">
                <FiTrendingUp />
                <span>CV Optimizado</span>
              </div>
              <div className="floating-card card-3">
                <FiStar />
                <span>Entrevista Exitosa</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <h2>Todo lo que necesitas para tu carrera profesional</h2>
            <p>Herramientas inteligentes diseñadas para maximizar tus oportunidades laborales</p>
          </div>
          
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <FiTarget />
              </div>
              <h3>Análisis Inteligente de CV</h3>
              <p>Nuestro AI analiza tu CV y te da recomendaciones específicas para mejorarlo y aumentar tu puntuación.</p>
              <ul className="feature-list">
                <li><FiCheck /> Análisis de contenido y estructura</li>
                <li><FiCheck /> Recomendaciones personalizadas</li>
                <li><FiCheck /> Puntuación ATS optimizada</li>
              </ul>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <FiTrendingUp />
              </div>
              <h3>Búsqueda de Empleos Avanzada</h3>
              <p>Encuentra empleos que coincidan perfectamente con tu perfil usando nuestro algoritmo de matching.</p>
              <ul className="feature-list">
                <li><FiCheck /> Búsqueda por habilidades y experiencia</li>
                <li><FiCheck /> Filtros inteligentes</li>
                <li><FiCheck /> Recomendaciones personalizadas</li>
              </ul>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <FiStar />
              </div>
              <h3>Cartas de Presentación IA</h3>
              <p>Genera cartas de presentación únicas y persuasivas adaptadas a cada empleo específico.</p>
              <ul className="feature-list">
                <li><FiCheck /> Generación automática</li>
                <li><FiCheck /> Personalización por empresa</li>
                <li><FiCheck /> Múltiples estilos disponibles</li>
              </ul>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <FiUsers />
              </div>
              <h3>Entrevistas Simuladas</h3>
              <p>Practica con entrevistas simuladas y recibe feedback detallado para mejorar tus respuestas.</p>
              <ul className="feature-list">
                <li><FiCheck /> Preguntas personalizadas</li>
                <li><FiCheck /> Feedback en tiempo real</li>
                <li><FiCheck /> Análisis de respuestas</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works-section">
        <div className="container">
          <div className="section-header">
            <h2>¿Cómo funciona?</h2>
            <p>En solo 3 pasos simples, transforma tu búsqueda de empleo</p>
          </div>
          
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <h3>Sube tu CV</h3>
              <p>Sube tu CV actual y nuestro AI lo analizará para identificar áreas de mejora y optimización.</p>
            </div>
            
            <div className="step-card">
              <div className="step-number">2</div>
              <h3>Encuentra Empleos</h3>
              <p>Descubre empleos que coincidan perfectamente con tu perfil usando nuestro algoritmo inteligente.</p>
            </div>
            
            <div className="step-card">
              <div className="step-number">3</div>
              <h3>Postúlate con Confianza</h3>
              <p>Genera cartas de presentación personalizadas y practica entrevistas para maximizar tus oportunidades.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-content">
            <h2>¿Listo para transformar tu carrera?</h2>
            <p>Únete a miles de profesionales que ya han encontrado su empleo ideal con AI Career Coach</p>
            <div className="cta-actions">
              <Link to="/register" className="btn-primary-purple btn-large">
                Comenzar Gratis
                <FiArrowRight />
              </Link>
              <Link to="/pricing" className="btn-secondary-purple btn-large">
                Ver Planes
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-section">
              <h3>AI Career Coach</h3>
              <p>Transformando carreras profesionales con inteligencia artificial</p>
            </div>
            <div className="footer-section">
              <h4>Producto</h4>
              <ul>
                <li><Link to="/features">Características</Link></li>
                <li><Link to="/pricing">Precios</Link></li>
                <li><Link to="/demo">Demo</Link></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Soporte</h4>
              <ul>
                <li><Link to="/help">Centro de Ayuda</Link></li>
                <li><Link to="/contact">Contacto</Link></li>
                <li><Link to="/docs">Documentación</Link></li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Legal</h4>
              <ul>
                <li><Link to="/privacy">Privacidad</Link></li>
                <li><Link to="/terms">Términos</Link></li>
                <li><Link to="/cookies">Cookies</Link></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2024 AI Career Coach. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
