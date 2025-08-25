# Sistema de Generación de Matches Mejorado

## Descripción

Este sistema implementa una generación de matches avanzada que utiliza web scraping de LinkedIn para encontrar oportunidades laborales relevantes basadas en el análisis del CV del usuario.

## Características Principales

### 🔍 Búsqueda Inteligente
- **Análisis de CV**: Extrae habilidades, experiencia y educación del CV analizado
- **Generación de Keywords**: Crea términos de búsqueda basados en las habilidades del usuario
- **Búsqueda en LinkedIn**: Utiliza Selenium WebDriver para buscar trabajos en LinkedIn Jobs

### 🎯 Algoritmo de Matching Avanzado
- **Score de Coincidencia**: Calcula un score del 0-100% basado en múltiples factores
- **Análisis de Habilidades**: Compara habilidades del CV con requisitos del trabajo
- **Coincidencia de Experiencia**: Evalúa si el nivel de experiencia es apropiado
- **Ubicación**: Prioriza trabajos en Costa Rica y áreas cercanas
- **Filtros de Calidad**: Evita trabajos no relacionados con TI

### 📊 Factores de Puntuación

#### Habilidades (60% del score)
- **Título del trabajo**: +30 puntos si contiene habilidades del CV
- **Descripción del trabajo**: +20 puntos por cada habilidad encontrada
- **Skills extraídos**: +25 puntos por coincidencias

#### Experiencia (20% del score)
- **Nivel junior**: +15 puntos para usuarios sin experiencia
- **Nivel senior**: +15 puntos para usuarios con experiencia
- **Penalizaciones**: -10 a -20 puntos por desajustes

#### Ubicación (20% del score)
- **Costa Rica**: +20 puntos
- **San José**: +20 puntos
- **Áreas cercanas**: +15 puntos

## Flujo de Trabajo

### 1. Preparación
```javascript
// El usuario debe tener un CV analizado
const analyzedResumes = await Resume.find({
  userId: userObjectId,
  'analysis.status': 'completed'
});
```

### 2. Generación de Keywords
```javascript
// Basado en habilidades del CV
const userSkills = latestResume.analysis.skills?.map(s => s.name) || [];
const keywords = userSkills.map(skill => {
  if (skill.includes('redes')) return 'network engineer';
  if (skill.includes('programación')) return 'software developer';
  return `${skill} developer`;
});
```

### 3. Búsqueda en LinkedIn
```javascript
// Para cada keyword, busca en LinkedIn Jobs
const searchUrl = `https://www.linkedin.com/jobs/search/?keywords=${keyword}&location=San José, Costa Rica&f_E=2&f_JT=F&start=0`;
```

### 4. Análisis de Trabajos
```javascript
// Analiza hasta 25 trabajos por keyword
for (let i = 0; i < jobsToProcess.length; i++) {
  // Extrae información del trabajo
  // Calcula score de coincidencia
  // Crea match si score >= 70%
}
```

## Configuración

### Variables de Entorno
```env
MONGODB_URI=mongodb://localhost:27017/carrer_db
CHROME_BINARY_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe
```

### Dependencias
```json
{
  "selenium-webdriver": "^4.15.0",
  "mongoose": "^7.5.0"
}
```

## Uso

### Desde el Frontend
```javascript
// En la página de Matches
const generateMatches = async () => {
  const response = await api.matches.generate({
    resumeId: selectedResumeId
  });
  
  if (response.data?.status === 'success') {
    const matchesCount = response.data?.stats?.matchesCreated;
    const jobsAnalyzed = response.data?.stats?.jobsAnalyzed;
    const avgScore = response.data?.stats?.averageScore;
  }
};
```

### Desde el Backend
```javascript
const { generateMatchesForUser } = require('./src/services/matchesService');

const result = await generateMatchesForUser(userId, resumeId);
console.log(`Matches creados: ${result.matchesCreated}`);
console.log(`Trabajos analizados: ${result.jobsAnalyzed}`);
console.log(`Score promedio: ${result.averageScore}%`);
```

## Pruebas

### Script de Prueba
```bash
node test-matches-integration.js
```

### Verificación Manual
1. Sube un CV y analízalo
2. Ve a la página de Matches
3. Selecciona el CV analizado
4. Presiona "Generar Nuevos Matches"
5. Espera 2-5 minutos para la búsqueda
6. Revisa los matches generados

## Logs y Debugging

### Logs del Servicio
```
🧪 Starting improved matches generation flow...
👤 Found user: user@example.com
📄 Found 2 analyzed resumes
📋 Using resume: CV_Aaron_2024.pdf
🔍 Using keywords: network engineer, software developer
🌐 Setting up Chrome driver...
✅ Chrome driver ready
🔍 Searching for: network engineer
📋 Found 15 job cards
🎯 Match score: 85% (threshold: 70%)
✅ Created match for: Network Engineer
```

### Errores Comunes
- **Chrome no encontrado**: Verificar ruta del binario de Chrome
- **Timeout**: Aumentar timeout en axios (actualmente 5 minutos)
- **Sin matches**: Revisar habilidades del CV y criterios de búsqueda

## Optimizaciones

### Rendimiento
- **Headless mode**: Chrome se ejecuta sin interfaz gráfica
- **Límite de trabajos**: Máximo 25 trabajos por keyword
- **Timeout**: 5 minutos máximo por búsqueda

### Calidad
- **Threshold alto**: Solo matches con 70%+ de coincidencia
- **Filtros de ubicación**: Prioriza Costa Rica
- **Validación de contenido**: Evita trabajos genéricos

## Mantenimiento

### Actualizaciones de LinkedIn
- Monitorear cambios en selectores CSS
- Actualizar selectores si LinkedIn cambia su estructura
- Mantener múltiples selectores de respaldo

### Monitoreo
- Revisar logs de generación de matches
- Monitorear tasa de éxito de búsquedas
- Verificar calidad de matches generados

## Troubleshooting

### Problema: No se generan matches
**Solución**: 
1. Verificar que el CV esté analizado
2. Revisar habilidades extraídas del CV
3. Verificar conexión a internet
4. Comprobar que Chrome esté instalado

### Problema: Timeout en búsqueda
**Solución**:
1. Aumentar timeout en configuración
2. Verificar velocidad de internet
3. Reducir número de keywords
4. Verificar que LinkedIn no esté bloqueando

### Problema: Matches de baja calidad
**Solución**:
1. Ajustar threshold de score (actualmente 70%)
2. Mejorar análisis de CV
3. Refinar algoritmo de matching
4. Actualizar keywords de búsqueda

