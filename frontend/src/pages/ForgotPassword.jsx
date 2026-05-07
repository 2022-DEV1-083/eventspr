import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, Send, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/api';

const ForgotPassword = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      await api.post(`/auth/forgot-password?email=${email}`);
      setIsSent(true);
    } catch (err) {
      setError(err.response?.data || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl shadow-gray-200/50 p-10 md:p-12"
      >
        <div className="text-center mb-10">
          <div className="bg-indigo-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-100">
            <Mail className="text-white" size={32} />
          </div>
          <h2 className="text-3xl font-black text-gray-900 mb-3">{t('auth.forgotPasswordTitle')}</h2>
          <p className="text-gray-500 font-medium">{t('auth.forgotPasswordSubtitle')}</p>
        </div>

        {isSent ? (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center"
          >
            <div className="bg-green-50 text-green-600 p-8 rounded-3xl mb-8 flex flex-col items-center gap-4 border border-green-100">
              <CheckCircle size={48} />
              <p className="font-bold leading-relaxed">{t('auth.resetEmailSent')}</p>
            </div>
            <Link 
              to="/login" 
              className="inline-flex items-center gap-2 text-indigo-600 font-black hover:gap-3 transition-all uppercase text-xs tracking-widest"
            >
              <ArrowLeft size={18} /> {t('auth.backToLogin')}
            </Link>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm font-bold border border-red-100">
                {error}
              </div>
            )}
            
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3 ml-1">
                {t('auth.emailLabel')}
              </label>
              <div className="relative group">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-indigo-600 transition" size={20} />
                <input 
                  type="email" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                  className="w-full pl-14 pr-6 py-5 bg-gray-50 border-2 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-600 transition-all font-semibold text-gray-900"
                  placeholder="votre@email.com"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full bg-gray-900 text-white py-5 rounded-2xl font-black text-lg hover:bg-indigo-600 transition-all shadow-xl shadow-gray-200 active:scale-[0.98] flex items-center justify-center gap-3"
            >
              {isSubmitting ? t('common.loading') : (
                <>{t('auth.sendResetLink')} <Send size={20} /></>
              )}
            </button>

            <div className="text-center pt-4">
              <Link 
                to="/login" 
                className="inline-flex items-center gap-2 text-gray-500 font-bold hover:text-indigo-600 transition-colors text-sm"
              >
                <ArrowLeft size={16} /> {t('auth.backToLogin')}
              </Link>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
