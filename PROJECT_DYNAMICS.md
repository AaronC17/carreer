# AI Career Coach - Project Dynamics & Features

## 🎯 **Apartados Principales (Versión Solo IA)**

### 1. **Landing Page (Página Principal)**
- **Qué es la app y cómo ayuda**
- **Beneficios del uso de IA para el desarrollo profesional**
- **Planes de suscripción (gratis limitado / premium)**
- **Registro e inicio de sesión**

### 2. **Auth (Registro/Login)**
- **Email, Google o LinkedIn**
- **Recuperación de contraseña**
- **Manejo de sesiones seguras (JWT)**

### 3. **Dashboard del Usuario**
- **Vista general con su progreso y "Career Score"**
- **Acceso a sus documentos, entrevistas y planes de carrera**

### 4. **Gestión de CV con IA**
- **Subir CV en PDF/Word**
- **Análisis automático de fortalezas, debilidades y compatibilidad con empleos**
- **Generación de versiones nuevas adaptadas a distintas vacantes**

### 5. **Cartas de Presentación con IA**
- **Generación automática según cada oferta**
- **Diferentes tonos: formal, técnico, creativo, etc.**

### 6. **Explorador de Vacantes + Matching IA**
- **Integración con APIs de empleos (Indeed, Glassdoor, etc.)**
- **Ranking de compatibilidad (%) entre perfil y oferta**
- **Sugerencias de cómo mejorar el CV para aumentar compatibilidad**

### 7. **Simulador de Entrevistas con IA**
- **Preguntas dinámicas generadas por IA basadas en la vacante**
- **Usuario responde (texto o voz)**
- **Feedback automático: claridad, confianza, contenido, lenguaje corporal**

### 8. **Plan de Carrera Personalizado**
- **IA sugiere certificaciones, cursos, y roles a seguir**
- **Roadmap interactivo de progreso**

### 9. **Gamificación**
- **Career Level (niveles de progreso)**
- **Logros por completar acciones**
- **Sistema de puntos/recompensas**

### 10. **Perfil del Usuario**
- **Información básica + historial laboral cargado**
- **Evolución del perfil con las mejoras sugeridas por IA**
- **Comparación con perfiles exitosos de la industria**

### 11. **Opciones Premium (IA Pro)**
- **Análisis más profundos del CV**
- **Generación ilimitada de CVs/cartas**
- **Entrevistas simuladas sin límite**
- **Insights avanzados (comparativa global, predicciones de éxito)**

### 12. **Admin Panel**
- **Gestión de usuarios y suscripciones**
- **Métricas de uso**
- **Control de planes de pago**

---

## ⚙️ **Funcionalidades Clave (Solo IA)**

- 📝 **Subida y análisis inteligente de CV**
- 🤖 **Generación automática de CVs y cartas personalizadas**
- 🔍 **Matching de vacantes con ranking IA**
- 🎤 **Simulador de entrevistas con feedback**
- 📈 **Roadmap de carrera con IA**
- 🏆 **Gamificación de logros y progreso**
- 💳 **SaaS con pagos recurrentes (Stripe/PayPal)**

---

## 🏗️ **Arquitectura del Proyecto**

### **Frontend (React + Vite)**
```
frontend/
├── src/
│   ├── components/
│   │   ├── Layout/
│   │   ├── ProtectedRoute/
│   │   └── UI/
│   ├── pages/
│   │   ├── Auth/
│   │   ├── Dashboard/
│   │   ├── Home/
│   │   ├── Jobs/
│   │   ├── Matches/
│   │   ├── Resumes/
│   │   └── Test/
│   ├── store/
│   ├── utils/
│   └── styles/
```

### **Backend (Node.js + Express)**
```
backend/
├── src/
│   ├── ai/
│   │   ├── coverLetterGenerator.js
│   │   └── resumeAnalyzer.js
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   └── utils/
```

---

## 🔐 **Sistema de Autenticación**

### **Flujo de Login:**
1. Usuario ingresa credenciales
2. Frontend envía datos al backend
3. Backend valida credenciales
4. Genera JWT token
5. Retorna token al frontend
6. Frontend almacena token en localStorage
7. Redirige al Dashboard

### **Protección de Rutas:**
- Rutas protegidas verifican JWT
- Middleware de autenticación
- Redirección automática si no autenticado

---

## 💾 **Base de Datos**

### **Modelos Principales:**
- **User**: Información del usuario, suscripción, career score
- **Resume**: CVs del usuario, análisis, versiones
- **CoverLetter**: Cartas generadas, templates
- **Job**: Vacantes, matching scores
- **Interview**: Entrevistas simuladas, feedback
- **Roadmap**: Planes de carrera, progreso
- **Subscription**: Planes de pago, límites

---

## 🎨 **Diseño y UX**

### **Paleta de Colores:**
- **Primario**: Púrpura (#9333ea)
- **Secundario**: Grises (#111827, #374151)
- **Acentos**: Blanco, grises claros

### **Tipografías:**
- **Títulos**: Plus Jakarta Sans
- **Texto**: Inter

### **Estilo:**
- Minimalista y profesional
- Contraste alto (blanco y negro)
- Botones oscuros
- Layout compacto

---

## 🚀 **Estado Actual del Desarrollo**

### ✅ **Completado:**
- Landing page con diseño moderno
- Estructura básica del proyecto
- Sistema de rutas
- Componentes base

### 🔄 **En Progreso:**
- Sistema de autenticación (login con problemas)
- Diseño de páginas de auth

### 📋 **Pendiente:**
- Dashboard del usuario
- Gestión de CV con IA
- Generación de cartas de presentación
- Explorador de vacantes
- Simulador de entrevistas
- Sistema de gamificación
- Integración de pagos
- Panel de administración

---

## 🐛 **Problemas Conocidos**

1. **Login no funciona**: La página se refresca en lugar de iniciar sesión
2. **Diseño de auth**: Necesita mejoras visuales
3. **Manejo de errores**: Falta implementar
4. **Validaciones**: Pendientes en formularios

---

## 📝 **Próximos Pasos**

1. **Arreglar sistema de login**
2. **Mejorar diseño de páginas de auth**
3. **Implementar dashboard básico**
4. **Crear sistema de gestión de CV**
5. **Integrar APIs de IA**

---

*Última actualización: [Fecha actual]*

