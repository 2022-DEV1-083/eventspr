import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { UserPlus, Mail, Lock, User, Phone, AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';

const Register = () => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    roles: ['ROLE_CLIENT']
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await register(formData);
      setIsSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data || t('auth.registerError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-8">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-md w-full text-center"
        >
          <div className="bg-green-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8">
            <CheckCircle2 className="text-green-600" size={48} />
          </div>
          <h2 className="text-4xl font-black text-gray-900 mb-4">{t('auth.successTitle')}</h2>
          <p className="text-gray-500 font-medium mb-8">
            {t('auth.successSubtitle')}
          </p>
          <Link to="/login" className="text-indigo-600 font-black hover:underline uppercase tracking-widest text-sm">
            {t('auth.loginLink')}
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row relative overflow-hidden pt-20 md:pt-0">
      {/* Left side: Decoration (Desktop only) */}
      <div className="hidden md:flex md:w-1/3 lg:w-1/2 bg-indigo-600 relative items-center justify-center p-12 overflow-hidden">
        <div className="relative z-10 max-w-lg">
          <motion.h2 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-6xl font-black text-white mb-6 leading-tight"
          >
            Commencez votre <span className="text-indigo-200">aventure</span> ici.
          </motion.h2>
          <p className="text-xl text-indigo-100 font-medium leading-relaxed">
            Créez votre compte en quelques secondes et accédez à tous nos services.
          </p>
        </div>
        
        {/* Animated background elements */}
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-20 -left-20 w-80 h-80 border-4 border-indigo-500/30 rounded-full"
        />
        <motion.div 
          animate={{ rotate: -360 }}
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-40 -right-20 w-96 h-96 border-4 border-indigo-400/20 rounded-full"
        />
      </div>

      {/* Right side: Register Form */}
      <div className="w-full md:w-2/3 lg:w-1/2 flex items-center justify-center p-8 md:p-12 lg:p-20 bg-white">
        <div className="max-w-md w-full">
          <div className="text-center mb-10">
            <motion.div 
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              className="bg-indigo-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-100"
            >
              <UserPlus className="text-white" size={32} />
            </motion.div>
            <h2 className="text-3xl font-black text-gray-900 tracking-tight mb-2">{t('auth.registerTitle')}</h2>
            <p className="text-gray-500 font-medium">{t('auth.registerSubtitle')}</p>
          </div>

          {error && (
            <motion.div 
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="bg-red-50 border border-red-100 text-red-600 px-6 py-4 rounded-2xl flex items-center gap-3 mb-8"
            >
              <AlertCircle size={22} className="shrink-0" />
              <span className="text-sm font-bold">{error}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3 ml-1">{t('auth.fullNameLabel')}</label>
                <div className="relative group">
                  <User className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-indigo-600 transition" size={20} />
                  <input 
                    type="text" 
                    name="fullName"
                    value={formData.fullName} 
                    onChange={handleChange} 
                    required 
                    className="w-full pl-12 pr-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-600 transition-all font-semibold text-gray-900"
                    placeholder="John Doe"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3 ml-1">{t('auth.phoneLabel')}</label>
                <div className="relative group">
                  <Phone className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-indigo-600 transition" size={20} />
                  <input 
                    type="tel" 
                    name="phone"
                    value={formData.phone} 
                    onChange={handleChange} 
                    className="w-full pl-12 pr-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-600 transition-all font-semibold text-gray-900"
                    placeholder="+33 6 ..."
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3 ml-1">{t('auth.emailLabel')}</label>
              <div className="relative group">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-indigo-600 transition" size={20} />
                <input 
                  type="email" 
                  name="email"
                  value={formData.email} 
                  onChange={handleChange} 
                  required 
                  className="w-full pl-12 pr-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-600 transition-all font-semibold text-gray-900"
                  placeholder="votre@email.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3 ml-1">{t('auth.passwordLabel')}</label>
              <div className="relative group">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-indigo-600 transition" size={20} />
                <input 
                  type="password" 
                  name="password"
                  value={formData.password} 
                  onChange={handleChange} 
                  required 
                  className="w-full pl-12 pr-6 py-4 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-600 transition-all font-semibold text-gray-900"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="pt-4">
              <button 
                type="submit" 
                disabled={isSubmitting}
                className="w-full bg-gray-900 text-white py-5 rounded-2xl font-black text-lg hover:bg-indigo-600 transition-all shadow-xl shadow-gray-200 hover:shadow-indigo-100 active:scale-[0.98] flex items-center justify-center gap-4"
              >
                {isSubmitting ? t('auth.creating') : (
                  <>{t('auth.registerBtn')} <ArrowRight size={22} /></>
                )}
              </button>
            </div>
          </form>

          <div className="mt-10 pt-8 border-t border-gray-100 text-center">
            <p className="text-gray-500 text-sm font-medium">
              {t('auth.alreadyHaveAccount')} <Link to="/login" className="text-indigo-600 font-black hover:underline">{t('auth.loginNow')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
