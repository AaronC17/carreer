import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiArrowLeft, FiMapPin } from 'react-icons/fi';
import { useAuthStore } from '../../store/authStore-simple';
import './Auth.css';

const Register = () => {
  const navigate = useNavigate();
  const { register, isLoading, error, clearError } = useAuthStore();
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    country: ''
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (formData.password !== formData.confirmPassword) {
      toast.error('Las contraseñas no coinciden');
      return;
    }
    
    if (formData.password.length < 6) {
      toast.error('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    const userData = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      password: formData.password,
      country: formData.country
    };

    const result = await register(userData);
    
    if (result.success) {
      toast.success('¡Registro exitoso! Bienvenido a AI Career Coach');
      navigate('/dashboard');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <Link to="/" className="back-link">
            <FiArrowLeft />
            Volver al inicio
          </Link>
          <h1>Crear Cuenta</h1>
          <p>Únete a AI Career Coach y transforma tu carrera profesional</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="firstName">Nombre</label>
              <div className="input-group">
                <FiUser className="input-icon" />
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="Tu nombre"
                  required
                />
              </div>
            </div>
            
            <div className="form-group">
              <label htmlFor="lastName">Apellido</label>
              <div className="input-group">
                <FiUser className="input-icon" />
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Tu apellido"
                  required
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">Correo Electrónico</label>
            <div className="input-group">
              <FiMail className="input-icon" />
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="tu@email.com"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="country">País</label>
            <div className="input-group">
              <FiMapPin className="input-icon" />
              <select
                id="country"
                name="country"
                value={formData.country}
                onChange={handleChange}
                required
              >
                <option value="">Selecciona un país</option>
                <option value="Afghanistan">Afganistán</option>
                <option value="Albania">Albania</option>
                <option value="Algeria">Argelia</option>
                <option value="Andorra">Andorra</option>
                <option value="Angola">Angola</option>
                <option value="Antigua and Barbuda">Antigua y Barbuda</option>
                <option value="Argentina">Argentina</option>
                <option value="Armenia">Armenia</option>
                <option value="Australia">Australia</option>
                <option value="Austria">Austria</option>
                <option value="Azerbaijan">Azerbaiyán</option>
                <option value="Bahamas">Bahamas</option>
                <option value="Bahrain">Bahrein</option>
                <option value="Bangladesh">Bangladesh</option>
                <option value="Barbados">Barbados</option>
                <option value="Belarus">Bielorrusia</option>
                <option value="Belgium">Bélgica</option>
                <option value="Belize">Belice</option>
                <option value="Benin">Benín</option>
                <option value="Bhutan">Bután</option>
                <option value="Bolivia">Bolivia</option>
                <option value="Bosnia and Herzegovina">Bosnia y Herzegovina</option>
                <option value="Botswana">Botsuana</option>
                <option value="Brazil">Brasil</option>
                <option value="Brunei">Brunei</option>
                <option value="Bulgaria">Bulgaria</option>
                <option value="Burkina Faso">Burkina Faso</option>
                <option value="Burundi">Burundi</option>
                <option value="Cambodia">Camboya</option>
                <option value="Cameroon">Camerún</option>
                <option value="Canada">Canadá</option>
                <option value="Cape Verde">Cabo Verde</option>
                <option value="Central African Republic">República Centroafricana</option>
                <option value="Chad">Chad</option>
                <option value="Chile">Chile</option>
                <option value="China">China</option>
                <option value="Colombia">Colombia</option>
                <option value="Comoros">Comoras</option>
                <option value="Congo">Congo</option>
                <option value="Costa Rica">Costa Rica</option>
                <option value="Croatia">Croacia</option>
                <option value="Cuba">Cuba</option>
                <option value="Cyprus">Chipre</option>
                <option value="Czech Republic">República Checa</option>
                <option value="Democratic Republic of the Congo">República Democrática del Congo</option>
                <option value="Denmark">Dinamarca</option>
                <option value="Djibouti">Yibuti</option>
                <option value="Dominica">Dominica</option>
                <option value="Dominican Republic">República Dominicana</option>
                <option value="East Timor">Timor Oriental</option>
                <option value="Ecuador">Ecuador</option>
                <option value="Egypt">Egipto</option>
                <option value="El Salvador">El Salvador</option>
                <option value="Equatorial Guinea">Guinea Ecuatorial</option>
                <option value="Eritrea">Eritrea</option>
                <option value="Estonia">Estonia</option>
                <option value="Eswatini">Esuatini</option>
                <option value="Ethiopia">Etiopía</option>
                <option value="Fiji">Fiyi</option>
                <option value="Finland">Finlandia</option>
                <option value="France">Francia</option>
                <option value="Gabon">Gabón</option>
                <option value="Gambia">Gambia</option>
                <option value="Georgia">Georgia</option>
                <option value="Germany">Alemania</option>
                <option value="Ghana">Ghana</option>
                <option value="Greece">Grecia</option>
                <option value="Grenada">Granada</option>
                <option value="Guatemala">Guatemala</option>
                <option value="Guinea">Guinea</option>
                <option value="Guinea-Bissau">Guinea-Bisáu</option>
                <option value="Guyana">Guyana</option>
                <option value="Haiti">Haití</option>
                <option value="Honduras">Honduras</option>
                <option value="Hungary">Hungría</option>
                <option value="Iceland">Islandia</option>
                <option value="India">India</option>
                <option value="Indonesia">Indonesia</option>
                <option value="Iran">Irán</option>
                <option value="Iraq">Irak</option>
                <option value="Ireland">Irlanda</option>
                <option value="Israel">Israel</option>
                <option value="Italy">Italia</option>
                <option value="Ivory Coast">Costa de Marfil</option>
                <option value="Jamaica">Jamaica</option>
                <option value="Japan">Japón</option>
                <option value="Jordan">Jordania</option>
                <option value="Kazakhstan">Kazajistán</option>
                <option value="Kenya">Kenia</option>
                <option value="Kiribati">Kiribati</option>
                <option value="Kuwait">Kuwait</option>
                <option value="Kyrgyzstan">Kirguistán</option>
                <option value="Laos">Laos</option>
                <option value="Latvia">Letonia</option>
                <option value="Lebanon">Líbano</option>
                <option value="Lesotho">Lesoto</option>
                <option value="Liberia">Liberia</option>
                <option value="Libya">Libia</option>
                <option value="Liechtenstein">Liechtenstein</option>
                <option value="Lithuania">Lituania</option>
                <option value="Luxembourg">Luxemburgo</option>
                <option value="Madagascar">Madagascar</option>
                <option value="Malawi">Malawi</option>
                <option value="Malaysia">Malasia</option>
                <option value="Maldives">Maldivas</option>
                <option value="Mali">Malí</option>
                <option value="Malta">Malta</option>
                <option value="Marshall Islands">Islas Marshall</option>
                <option value="Mauritania">Mauritania</option>
                <option value="Mauritius">Mauricio</option>
                <option value="Mexico">México</option>
                <option value="Micronesia">Micronesia</option>
                <option value="Moldova">Moldavia</option>
                <option value="Monaco">Mónaco</option>
                <option value="Mongolia">Mongolia</option>
                <option value="Montenegro">Montenegro</option>
                <option value="Morocco">Marruecos</option>
                <option value="Mozambique">Mozambique</option>
                <option value="Myanmar">Myanmar</option>
                <option value="Namibia">Namibia</option>
                <option value="Nauru">Nauru</option>
                <option value="Nepal">Nepal</option>
                <option value="Netherlands">Países Bajos</option>
                <option value="New Zealand">Nueva Zelanda</option>
                <option value="Nicaragua">Nicaragua</option>
                <option value="Niger">Níger</option>
                <option value="Nigeria">Nigeria</option>
                <option value="North Korea">Corea del Norte</option>
                <option value="North Macedonia">Macedonia del Norte</option>
                <option value="Norway">Noruega</option>
                <option value="Oman">Omán</option>
                <option value="Pakistan">Pakistán</option>
                <option value="Palau">Palaos</option>
                <option value="Panama">Panamá</option>
                <option value="Papua New Guinea">Papúa Nueva Guinea</option>
                <option value="Paraguay">Paraguay</option>
                <option value="Peru">Perú</option>
                <option value="Philippines">Filipinas</option>
                <option value="Poland">Polonia</option>
                <option value="Portugal">Portugal</option>
                <option value="Puerto Rico">Puerto Rico</option>
                <option value="Qatar">Catar</option>
                <option value="Romania">Rumania</option>
                <option value="Russia">Rusia</option>
                <option value="Rwanda">Ruanda</option>
                <option value="Saint Kitts and Nevis">San Cristóbal y Nieves</option>
                <option value="Saint Lucia">Santa Lucía</option>
                <option value="Saint Vincent and the Grenadines">San Vicente y las Granadinas</option>
                <option value="Samoa">Samoa</option>
                <option value="San Marino">San Marino</option>
                <option value="Sao Tome and Principe">Santo Tomé y Príncipe</option>
                <option value="Saudi Arabia">Arabia Saudita</option>
                <option value="Senegal">Senegal</option>
                <option value="Serbia">Serbia</option>
                <option value="Seychelles">Seychelles</option>
                <option value="Sierra Leone">Sierra Leona</option>
                <option value="Singapore">Singapur</option>
                <option value="Slovakia">Eslovaquia</option>
                <option value="Slovenia">Eslovenia</option>
                <option value="Solomon Islands">Islas Salomón</option>
                <option value="Somalia">Somalia</option>
                <option value="South Africa">Sudáfrica</option>
                <option value="South Korea">Corea del Sur</option>
                <option value="South Sudan">Sudán del Sur</option>
                <option value="Spain">España</option>
                <option value="Sri Lanka">Sri Lanka</option>
                <option value="Sudan">Sudán</option>
                <option value="Suriname">Surinam</option>
                <option value="Sweden">Suecia</option>
                <option value="Switzerland">Suiza</option>
                <option value="Syria">Siria</option>
                <option value="Taiwan">Taiwán</option>
                <option value="Tajikistan">Tayikistán</option>
                <option value="Tanzania">Tanzania</option>
                <option value="Thailand">Tailandia</option>
                <option value="Togo">Togo</option>
                <option value="Tonga">Tonga</option>
                <option value="Trinidad and Tobago">Trinidad y Tobago</option>
                <option value="Tunisia">Túnez</option>
                <option value="Turkey">Turquía</option>
                <option value="Turkmenistan">Turkmenistán</option>
                <option value="Tuvalu">Tuvalu</option>
                <option value="Uganda">Uganda</option>
                <option value="Ukraine">Ucrania</option>
                <option value="United Arab Emirates">Emiratos Árabes Unidos</option>
                <option value="United Kingdom">Reino Unido</option>
                <option value="United States">Estados Unidos</option>
                <option value="Uruguay">Uruguay</option>
                <option value="Uzbekistan">Uzbekistán</option>
                <option value="Vanuatu">Vanuatu</option>
                <option value="Vatican City">Ciudad del Vaticano</option>
                <option value="Venezuela">Venezuela</option>
                <option value="Vietnam">Vietnam</option>
                <option value="Yemen">Yemen</option>
                <option value="Zambia">Zambia</option>
                <option value="Zimbabwe">Zimbabue</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <div className="input-group">
              <FiLock className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Mínimo 6 caracteres"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirmar Contraseña</label>
            <div className="input-group">
              <FiLock className="input-icon" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Repite tu contraseña"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-button"
            disabled={isLoading}
          >
            {isLoading ? 'Creando cuenta...' : 'Crear Cuenta'}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            ¿Ya tienes una cuenta?{' '}
            <Link to="/login" className="auth-link">
              Iniciar Sesión
            </Link>
          </p>
        </div>

        <div className="auth-divider">
          <span>o</span>
        </div>

        <div className="social-auth">
                     <button className="social-button google">
             <img src="/google-icon.svg" alt="Google" />
             Continuar con Google
           </button>
           
           <button className="social-button linkedin">
             <img src="/linkedin-icon.svg" alt="LinkedIn" />
             Continuar con LinkedIn
           </button>
        </div>
      </div>
    </div>
  );
};

export default Register;
