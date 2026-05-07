import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LogIn, Mail, Lock, AlertCircle, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';

const Login = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(t('auth.invalidCredentials'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col md:flex-row relative overflow-hidden">
      {/* Left side: Hero Image (Desktop only) */}
      <div className="hidden md:flex md:w-1/2 lg:w-2/3 bg-gray-900 relative items-center justify-center p-12 overflow-hidden">
        <motion.img 
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.4 }}
          transition={{ duration: 1.5 }}
          src="https://images.unsplash.com/photo-1519167758481-83f550bb49b3?q=80&w=2000&auto=format&fit=crop"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-10 max-w-xl">
          <motion.h2 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-6xl font-black text-white mb-6 leading-tight"
          >
            L'excellence pour vos <span className="text-indigo-400">événements.</span>
          </motion.h2>
          <motion.p 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-xl text-gray-300 font-medium leading-relaxed"
          >
            Rejoignez des milliers d'organisateurs et de prestataires sur la plateforme la plus intuitive du marché.
          </motion.p>
        </div>
        
        {/* Floating cards decoration */}
        <motion.div 
          animate={{ y: [0, -20, 0] }}
          transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
          className="absolute top-20 right-20 bg-white/10 backdrop-blur-xl border border-white/20 p-6 rounded-3xl shadow-2xl z-20"
        >
          <div className="w-12 h-12 bg-indigo-600 rounded-xl mb-4" />
          <div className="w-32 h-2 bg-white/40 rounded-full mb-2" />
          <div className="w-20 h-2 bg-white/20 rounded-full" />
        </motion.div>
      </div>

      {/* Right side: Login Form */}
      <div className="w-full md:w-1/2 lg:w-1/3 flex items-center justify-center p-8 md:p-12 lg:p-20 bg-white relative">
        <div className="max-w-md w-full relative z-10">
          <div className="text-center mb-12">
            <motion.div 
              initial={{ scale: 0.5, rotate: -12 }}
              animate={{ scale: 1, rotate: 12 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
              className="bg-indigo-600 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-indigo-200"
            >
              <LogIn className="text-white" size={40} />
            </motion.div>
            <h2 className="text-4xl font-black text-gray-900 tracking-tight mb-4">{t('auth.loginTitle')}</h2>
            <p className="text-gray-500 font-medium">{t('auth.loginSubtitle')}</p>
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

          <form onSubmit={handleSubmit} className="space-y-8">
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3 ml-1">{t('auth.emailLabel')}</label>
              <div className="relative group">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-indigo-600 transition" size={22} />
                <input 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                  className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-50/50 transition-all font-semibold text-gray-900 placeholder:text-gray-300"
                  placeholder="votre@email.com"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3 ml-1">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">{t('auth.passwordLabel')}</label>
                <Link to="/forgot-password" size="sm" className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline">{t('auth.forgotPassword')}</Link>
              </div>
              <div className="relative group">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-indigo-600 transition" size={22} />
                <input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required 
                  className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-50/50 transition-all font-semibold text-gray-900 placeholder:text-gray-300"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full bg-gray-900 text-white py-6 rounded-2xl font-black text-lg hover:bg-indigo-600 transition-all shadow-xl shadow-gray-200 hover:shadow-indigo-200 active:scale-[0.98] flex items-center justify-center gap-4"
            >
              {isSubmitting ? t('auth.authenticating') : (
                <>{t('auth.loginBtn')} <ArrowRight size={22} /></>
              )}
            </button>
          </form>

          <div className="mt-16 pt-8 border-t border-gray-100 text-center">
            <p className="text-gray-500 text-sm font-medium">
              {t('auth.noAccount')} <Link to="/register" className="text-indigo-600 font-black hover:underline">{t('auth.registerNow')}</Link>
            </p>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default Login;
