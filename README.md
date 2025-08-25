# AI Career Coach 🚀

Una plataforma integral de preparación laboral impulsada por IA que analiza CVs, encuentra vacantes compatibles, genera cartas de presentación personalizadas y entrena con entrevistas simuladas.

## ✨ Características Principales

- **📄 Análisis de CV**: Parsing inteligente y optimización con IA
- **🎯 Matching de Vacantes**: Búsqueda en tiempo real con scoring de compatibilidad
- **✍️ Generación de Cover Letters**: Cartas personalizadas por vacante
- **🎤 Simulador de Entrevistas**: Práctica con feedback inmediato (texto/voz)
- **📈 Plan de Carrera**: Roadmap personalizado con gaps de skills
- **🏆 Gamificación**: Sistema de logros y progreso visual
- **💰 Benchmark Salarial**: Comparativas por industria y región

## 🏗️ Arquitectura

```
ai-career-coach/
├── backend/          # API REST con Node.js + Express
├── frontend/         # React + CSS puro (no Tailwind)
├── shared/           # Tipos y utilidades compartidas
└── docs/            # Documentación técnica
```

## 🚀 Quick Start

### Prerrequisitos

- Node.js 18+
- PostgreSQL 14+
- Redis (opcional, para colas)

### Instalación

1. **Clonar el repositorio**
```bash
git clone <repo-url>
cd ai-career-coach
```

2. **Instalar dependencias**
```bash
npm run install:all
```

3. **Configurar variables de entorno**
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

4. **Configurar base de datos**
```bash
npm run db:migrate
npm run db:seed
```

5. **Ejecutar en desarrollo**
```bash
npm run dev
```

El frontend estará disponible en `http://localhost:3000` y el backend en `http://localhost:8000`.

## 📋 Roadmap

### MVP (Semanas 0-8)
- [x] Estructura del proyecto
- [ ] Autenticación (OAuth + JWT)
- [ ] Upload y parsing de CV
- [ ] Matching básico de vacantes
- [ ] Generación de cover letters
- [ ] Simulador de entrevistas (texto)
- [ ] Dashboard básico

### v2 (Meses 3-5)
- [ ] Entrevistas por voz (STT/TTS)
- [ ] Skill Gap Analyzer
- [ ] Roadmap de carrera
- [ ] Gamificación
- [ ] Benchmark salarial

### v3 (Meses 6-9)
- [ ] AI Networking Mentor
- [ ] Panel Enterprise
- [ ] App móvil
- [ ] Análisis de video

## 🛠️ Stack Tecnológico

### Backend
- **Runtime**: Node.js + Express
- **Base de datos**: PostgreSQL + pgvector
- **IA**: OpenAI GPT-4, Embeddings
- **Autenticación**: JWT + OAuth
- **Pagos**: Stripe
- **Colas**: BullMQ

### Frontend
- **Framework**: React 18 + Vite
- **Estilos**: CSS puro (módulos)
- **Estado**: Zustand
- **Rutas**: React Router
- **HTTP**: Axios

## 📊 Modelo de Datos

### Entidades Principales
- **Users**: Usuarios y autenticación
- **Profiles**: Perfiles profesionales
- **Resumes**: CVs y análisis
- **Jobs**: Vacantes indexadas
- **Matches**: Compatibilidad usuario-vacante
- **Interviews**: Sesiones de simulación
- **Roadmaps**: Planes de carrera

## 🔧 Scripts Disponibles

```bash
# Desarrollo
npm run dev              # Ejecutar frontend + backend
npm run dev:frontend     # Solo frontend
npm run dev:backend      # Solo backend

# Build
npm run build           # Build completo
npm run build:frontend  # Build frontend
npm run build:backend   # Build backend

# Base de datos
npm run db:migrate      # Ejecutar migraciones
npm run db:seed         # Poblar datos de prueba

# Testing
npm test               # Tests completos
npm run test:frontend  # Tests frontend
npm run test:backend   # Tests backend
```

## 🌐 Variables de Entorno

### Backend (.env)
```env
# Base de datos
DATABASE_URL=postgresql://user:pass@localhost:5432/career_coach
REDIS_URL=redis://localhost:6379

# OpenAI
OPENAI_API_KEY=sk-...

# Autenticación
JWT_SECRET=your-secret-key
GOOGLE_CLIENT_ID=your-google-client-id
LINKEDIN_CLIENT_ID=your-linkedin-client-id

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# APIs de empleo
LINKEDIN_API_KEY=your-linkedin-api-key
INDEED_API_KEY=your-indeed-api-key
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:8000
VITE_GOOGLE_CLIENT_ID=your-google-client-id
VITE_LINKEDIN_CLIENT_ID=your-linkedin-client-id
```

## 📝 Contribución

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🤝 Contacto

Daniel - [@tu-twitter](https://twitter.com/tu-twitter)

Link del proyecto: [https://github.com/tu-usuario/ai-career-coach](https://github.com/tu-usuario/ai-career-coach)
