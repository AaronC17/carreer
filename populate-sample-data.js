const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Job = require('./backend/src/models/Job');
const Match = require('./backend/src/models/Match');
const Resume = require('./backend/src/models/Resume');
const User = require('./backend/src/models/User');

async function populateSampleData() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-career-coach');
    console.log('🔌 Connected to MongoDB...');

    // Get test user
    const testUser = await User.findOne({ email: 'test1@example.com' });
    if (!testUser) {
      console.log('❌ Test user not found. Please run create-test-users.js first');
      return;
    }
    
    console.log('✅ Found test user:', testUser.name);

    // Create sample jobs
    const sampleJobs = [
      {
        title: 'Frontend Developer',
        description: 'Desarrollar interfaces de usuario modernas con React y TypeScript. Trabajar en equipo ágil para crear experiencias web excepcionales.',
        company: {
          name: 'TechCorp Solutions',
          logo: 'https://via.placeholder.com/100',
          industry: 'Technology',
          size: 'medium',
          website: 'https://techcorp.com'
        },
        location: {
          city: 'Madrid',
          country: 'España',
          remote: 'hybrid'
        },
        salary: {
          min: 45000,
          max: 65000,
          currency: 'EUR',
          period: 'yearly'
        },
        type: {
          employment: 'full_time'
        },
        requirements: {
          experience: {
            min: 2,
            max: 5,
            unit: 'years'
          },
          education: {
            level: 'bachelor'
          },
          skills: [
            { name: 'React', required: true, level: 'intermediate' },
            { name: 'TypeScript', required: true, level: 'intermediate' },
            { name: 'JavaScript', required: true, level: 'advanced' },
            { name: 'CSS', required: true, level: 'intermediate' },
            { name: 'HTML', required: true, level: 'intermediate' },
            { name: 'Git', required: true, level: 'intermediate' }
          ]
        },
        analysis: {
          industry: {
            primary: 'Technology',
            confidence: 0.95
          },
          seniority: {
            level: 'mid',
            confidence: 0.9
          },
          market: {
            demand_level: 'high',
            competition_level: 'medium',
            salary_percentile: 75
          }
        },
        source: {
          platform: 'company_website'
        },
        postedAt: new Date(),
        status: 'active'
      },
      {
        title: 'Full Stack Developer',
        description: 'Desarrollar aplicaciones web completas usando Node.js, React y MongoDB. Experiencia en APIs REST y microservicios.',
        company: {
          name: 'InnovateLab',
          logo: 'https://via.placeholder.com/100',
          industry: 'Startups',
          size: 'small',
          website: 'https://innovatelab.com'
        },
        location: {
          city: 'Barcelona',
          country: 'España',
          remote: 'remote'
        },
        salary: {
          min: 50000,
          max: 70000,
          currency: 'EUR',
          period: 'yearly'
        },
        type: {
          employment: 'full_time'
        },
        requirements: {
          experience: {
            min: 3,
            max: 6,
            unit: 'years'
          },
          education: {
            level: 'bachelor'
          },
          skills: [
            { name: 'Node.js', required: true, level: 'advanced' },
            { name: 'React', required: true, level: 'intermediate' },
            { name: 'MongoDB', required: true, level: 'intermediate' },
            { name: 'Express', required: true, level: 'intermediate' },
            { name: 'JavaScript', required: true, level: 'advanced' },
            { name: 'TypeScript', required: false, level: 'intermediate' }
          ]
        },
        analysis: {
          industry: {
            primary: 'Technology',
            confidence: 0.92
          },
          seniority: {
            level: 'mid',
            confidence: 0.88
          },
          market: {
            demand_level: 'very_high',
            competition_level: 'high',
            salary_percentile: 80
          }
        },
        source: {
          platform: 'linkedin'
        },
        postedAt: new Date(Date.now() - 86400000), // 1 day ago
        status: 'active'
      },
      {
        title: 'Senior JavaScript Developer',
        description: 'Liderar el desarrollo de aplicaciones web escalables. Mentorear desarrolladores junior y establecer mejores prácticas.',
        company: {
          name: 'GlobalTech Inc',
          logo: 'https://via.placeholder.com/100',
          industry: 'Technology',
          size: 'large',
          website: 'https://globaltech.com'
        },
        location: {
          city: 'Valencia',
          country: 'España',
          remote: 'hybrid'
        },
        salary: {
          min: 60000,
          max: 85000,
          currency: 'EUR',
          period: 'yearly'
        },
        type: {
          employment: 'full_time'
        },
        requirements: {
          experience: {
            min: 5,
            max: 8,
            unit: 'years'
          },
          education: {
            level: 'bachelor'
          },
          skills: [
            { name: 'JavaScript', required: true, level: 'expert' },
            { name: 'React', required: true, level: 'advanced' },
            { name: 'Node.js', required: true, level: 'advanced' },
            { name: 'Vue.js', required: false, level: 'intermediate' },
            { name: 'GraphQL', required: false, level: 'intermediate' },
            { name: 'AWS', required: false, level: 'intermediate' },
            { name: 'Leadership', required: true, level: 'intermediate' }
          ]
        },
        analysis: {
          industry: {
            primary: 'Technology',
            confidence: 0.98
          },
          seniority: {
            level: 'senior',
            confidence: 0.95
          },
          market: {
            demand_level: 'very_high',
            competition_level: 'very_high',
            salary_percentile: 85
          }
        },
        source: {
          platform: 'indeed'
        },
        postedAt: new Date(Date.now() - 172800000), // 2 days ago
        status: 'active'
      },
      {
        title: 'React Developer',
        description: 'Especialista en React para desarrollar componentes reutilizables y mantener aplicaciones web de alta calidad.',
        company: {
          name: 'WebCrafters',
          logo: 'https://via.placeholder.com/100',
          industry: 'Digital Agency',
          size: 'small',
          website: 'https://webcrafters.com'
        },
        location: {
          city: 'Sevilla',
          country: 'España',
          remote: 'hybrid'
        },
        salary: {
          min: 40000,
          max: 55000,
          currency: 'EUR',
          period: 'yearly'
        },
        type: {
          employment: 'full_time'
        },
        requirements: {
          experience: {
            min: 2,
            max: 4,
            unit: 'years'
          },
          education: {
            level: 'bachelor'
          },
          skills: [
            { name: 'React', required: true, level: 'advanced' },
            { name: 'Redux', required: true, level: 'intermediate' },
            { name: 'JavaScript', required: true, level: 'advanced' },
            { name: 'CSS', required: true, level: 'intermediate' },
            { name: 'Jest', required: false, level: 'intermediate' },
            { name: 'Webpack', required: false, level: 'beginner' }
          ]
        },
        analysis: {
          industry: {
            primary: 'Technology',
            confidence: 0.90
          },
          seniority: {
            level: 'mid',
            confidence: 0.85
          },
          market: {
            demand_level: 'high',
            competition_level: 'medium',
            salary_percentile: 65
          }
        },
        source: {
          platform: 'glassdoor'
        },
        postedAt: new Date(Date.now() - 259200000), // 3 days ago
        status: 'active'
      },
      {
        title: 'Backend Developer Python',
        description: 'Desarrollar APIs robustas y escalables usando Python y Django. Experiencia con bases de datos y cloud computing.',
        company: {
          name: 'DataFlow Systems',
          logo: 'https://via.placeholder.com/100',
          industry: 'Data Analytics',
          size: 'medium',
          website: 'https://dataflow.com'
        },
        location: {
          city: 'Bilbao',
          country: 'España',
          remote: 'hybrid'
        },
        salary: {
          min: 48000,
          max: 68000,
          currency: 'EUR',
          period: 'yearly'
        },
        type: {
          employment: 'full_time'
        },
        requirements: {
          experience: {
            min: 3,
            max: 5,
            unit: 'years'
          },
          education: {
            level: 'bachelor'
          },
          skills: [
            { name: 'Python', required: true, level: 'advanced' },
            { name: 'Django', required: true, level: 'intermediate' },
            { name: 'PostgreSQL', required: true, level: 'intermediate' },
            { name: 'Redis', required: false, level: 'beginner' },
            { name: 'AWS', required: false, level: 'intermediate' },
            { name: 'Docker', required: false, level: 'intermediate' }
          ]
        },
        analysis: {
          industry: {
            primary: 'Technology',
            confidence: 0.88
          },
          seniority: {
            level: 'mid',
            confidence: 0.87
          },
          market: {
            demand_level: 'high',
            competition_level: 'medium',
            salary_percentile: 70
          }
        },
        source: {
          platform: 'linkedin'
        },
        postedAt: new Date(Date.now() - 345600000), // 4 days ago
        status: 'active'
      },
      {
        title: 'DevOps Engineer',
        description: 'Gestionar infraestructura cloud, implementar CI/CD y asegurar la escalabilidad de las aplicaciones.',
        company: {
          name: 'CloudFirst Ltd',
          logo: 'https://via.placeholder.com/100',
          industry: 'Cloud Services',
          size: 'small',
          website: 'https://cloudfirst.com'
        },
        location: {
          city: 'Madrid',
          country: 'España',
          remote: 'remote'
        },
        salary: {
          min: 55000,
          max: 75000,
          currency: 'EUR',
          period: 'yearly'
        },
        type: {
          employment: 'full_time'
        },
        requirements: {
          experience: {
            min: 4,
            max: 7,
            unit: 'years'
          },
          education: {
            level: 'bachelor'
          },
          skills: [
            { name: 'AWS', required: true, level: 'advanced' },
            { name: 'Docker', required: true, level: 'advanced' },
            { name: 'Kubernetes', required: true, level: 'intermediate' },
            { name: 'Jenkins', required: false, level: 'intermediate' },
            { name: 'Terraform', required: false, level: 'intermediate' },
            { name: 'Linux', required: true, level: 'advanced' },
            { name: 'Python', required: false, level: 'intermediate' }
          ]
        },
        analysis: {
          industry: {
            primary: 'Technology',
            confidence: 0.93
          },
          seniority: {
            level: 'senior',
            confidence: 0.90
          },
          market: {
            demand_level: 'very_high',
            competition_level: 'high',
            salary_percentile: 82
          }
        },
        source: {
          platform: 'company_website'
        },
        postedAt: new Date(Date.now() - 432000000), // 5 days ago
        status: 'active'
      }
    ];

    // Clear existing jobs
    await Job.deleteMany({});
    console.log('🗑️ Cleared existing jobs');

    // Insert sample jobs
    const createdJobs = await Job.insertMany(sampleJobs);
    console.log(`✅ Created ${createdJobs.length} sample jobs`);

    // Create some matches for the test user
    const sampleMatches = [];
    for (let i = 0; i < 4; i++) {
      const job = createdJobs[i];
      const matchScore = {
        overall: Math.floor(Math.random() * 30) + 70, // 70-100
        skills: Math.floor(Math.random() * 25) + 75,   // 75-100
        experience: Math.floor(Math.random() * 20) + 80, // 80-100
        location: Math.floor(Math.random() * 15) + 85,   // 85-100
        culture: Math.floor(Math.random() * 20) + 80      // 80-100
      };

      sampleMatches.push({
        userId: testUser._id,
        jobId: job._id,
        matchScore,
        skills: {
          matched: [
            { name: 'JavaScript', level: 'advanced', relevance: 0.9, yearsOfExperience: 3 },
            { name: 'React', level: 'intermediate', relevance: 0.95, yearsOfExperience: 2 },
            { name: 'CSS', level: 'intermediate', relevance: 0.8, yearsOfExperience: 3 }
          ],
          missing: [
            { 
              name: 'TypeScript', 
              importance: 'preferred',
              suggestion: 'Considera aprender TypeScript para mejorar tu puntuación'
            },
            { 
              name: 'Testing', 
              importance: 'nice_to_have',
              suggestion: 'Practica testing automatizado'
            }
          ],
          score: matchScore.skills
        },
        recommendations: {
          overall: 'recommend',
          reasoning: [
            'Tu perfil encaja muy bien con este puesto',
            'Considera destacar tu experiencia en React en tu CV'
          ]
        },
        status: 'active',
        createdAt: new Date(Date.now() - Math.floor(Math.random() * 7) * 86400000) // Random date within last 7 days
      });
    }

    // Clear existing matches for test user
    await Match.deleteMany({ userId: testUser._id });
    console.log('🗑️ Cleared existing matches for test user');

    // Insert sample matches
    const createdMatches = await Match.insertMany(sampleMatches);
    console.log(`✅ Created ${createdMatches.length} sample matches`);

    // Create a sample resume for the test user if not exists
    const existingResume = await Resume.findOne({ userId: testUser._id });
    if (!existingResume) {
      const sampleResume = {
        userId: testUser._id,
        filename: 'mi-cv-profesional.pdf',
        originalName: 'Mi CV Profesional.pdf',
        path: '/uploads/sample-resume.pdf',
        size: 245760, // ~240KB
        mimeType: 'application/pdf',
        extractedText: 'Juan Pérez\nDesarrollador Frontend\n\nExperiencia:\n- 3 años desarrollando con React\n- Conocimiento en JavaScript, CSS, HTML\n- Experiencia en trabajo en equipo ágil\n\nHabilidades:\n- React, Vue.js, JavaScript\n- CSS, Sass, Bootstrap\n- Git, GitHub\n- Metodologías ágiles',
        analysis: {
          score: 85,
          strengths: ['Experiencia sólida en React', 'Conocimientos actualizados en tecnologías frontend'],
          weaknesses: ['Falta experiencia en testing', 'No menciona proyectos específicos'],
          recommendations: [
            'Añade ejemplos de proyectos específicos',
            'Incluye experiencia en testing automatizado',
            'Menciona certificaciones o cursos relevantes'
          ],
          skills: {
            technical: ['React', 'JavaScript', 'CSS', 'HTML', 'Git'],
            soft: ['Trabajo en equipo', 'Metodologías ágiles'],
            missing: ['TypeScript', 'Testing', 'Node.js']
          },
          experience: {
            years: 3,
            level: 'mid',
            industries: ['Technology']
          }
        },
        uploadedAt: new Date(Date.now() - 604800000) // 1 week ago
      };

      await Resume.create(sampleResume);
      console.log('✅ Created sample resume for test user');
    } else {
      console.log('✅ Test user already has a resume');
    }

    console.log('\n🎉 Sample data populated successfully!');
    console.log('📊 Dashboard should now show real data');
    console.log('🔄 Refresh your dashboard to see the changes');

  } catch (error) {
    console.error('❌ Error populating sample data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

populateSampleData();