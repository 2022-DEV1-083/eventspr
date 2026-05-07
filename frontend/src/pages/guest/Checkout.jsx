import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { ShoppingBag, Trash2, ArrowLeft, CreditCard, ShieldCheck, Calendar, MapPin, AlertCircle, Loader2, CheckCircle2, ChevronRight, Package, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Checkout = () => {
  const { cart, removeFromCart, getTotal, clearCart } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState(1);

  const handlePayment = async () => {
    setIsProcessing(true);
    // Simulation d'appel API
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsProcessing(false);
    setStep(3);
    clearCart();
  };

  if (step === 3) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-24 px-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-12 rounded-[3rem] shadow-2xl shadow-indigo-100 border border-gray-100 text-center max-w-lg w-full"
        >
          <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8">
            <CheckCircle2 size={48} />
          </div>
          <h2 className="text-4xl font-black text-gray-900 mb-4 tracking-tighter">{t('cart.successTitle')}</h2>
          <p className="text-gray-500 font-medium mb-12">{t('cart.successSubtitle')}</p>
          <button 
            onClick={() => navigate('/')}
            className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200"
          >
            {t('cart.backHome')}
          </button>
        </motion.div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center pt-24 px-6 text-center">
        <div className="w-24 h-24 bg-indigo-50 text-indigo-200 rounded-full flex items-center justify-center mb-8">
          <ShoppingBag size={48} />
        </div>
        <h2 className="text-4xl font-black text-gray-900 mb-4 tracking-tight">{t('cart.empty')}</h2>
        <p className="text-gray-500 mb-10 font-medium max-w-md">{t('cart.emptySubtitle')}</p>
        <button 
          onClick={() => navigate('/guest')}
          className="bg-indigo-600 text-white px-12 py-5 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-200 active:scale-95"
        >
          {t('cart.exploreBtn')}
        </button>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-6 md:px-12 text-left">
        {/* Progress Bar UI */}
        <div className="mb-12 flex items-center justify-center">
          <div className="flex items-center gap-4 w-full max-w-2xl">
            <div className={`flex items-center gap-3 ${step >= 1 ? 'text-indigo-600' : 'text-gray-400'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black ${step >= 1 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-gray-200 text-gray-500'}`}>1</div>
              <span className="font-black text-xs uppercase tracking-widest hidden sm:inline">{t('cart.summary')}</span>
            </div>
            <div className={`flex-1 h-1 rounded-full ${step >= 2 ? 'bg-indigo-600' : 'bg-gray-200'}`} />
            <div className={`flex items-center gap-3 ${step >= 2 ? 'text-indigo-600' : 'text-gray-400'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black ${step >= 2 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-gray-200 text-gray-500'}`}>2</div>
              <span className="font-black text-xs uppercase tracking-widest hidden sm:inline">{t('common.payment')}</span>
            </div>
            <div className={`flex-1 h-1 rounded-full ${step >= 3 ? 'bg-indigo-600' : 'bg-gray-200'}`} />
            <div className={`flex items-center gap-3 ${step >= 3 ? 'text-indigo-600' : 'text-gray-400'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black ${step >= 3 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-gray-200 text-gray-500'}`}>3</div>
              <span className="font-black text-xs uppercase tracking-widest hidden sm:inline">{t('common.success')}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-12 gap-6">
          <div>
            <h1 className="text-3xl md:text-5xl font-black text-gray-900 tracking-tight leading-tight mb-3">
              {t('cart.title').split(' ')[0]} <span className="text-indigo-600">{t('cart.title').split(' ').slice(1).join(' ')}</span>
            </h1>
            <div className="flex items-center gap-2 text-gray-500 font-bold text-sm bg-white border border-gray-100 px-4 py-2 rounded-full w-fit shadow-sm">
              <Package size={16} className="text-indigo-400" />
              {cart.length} {t('common.items')}
            </div>
          </div>
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center gap-3 text-gray-400 font-black uppercase tracking-widest text-[10px] hover:text-indigo-600 transition-all hover:-translate-x-1"
          >
            <ArrowLeft size={18} /> {t('cart.continueSelection')}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main List */}
          <div className="lg:col-span-2 space-y-8">
            <AnimatePresence mode="popLayout">
              {cart.map((item) => (
                <motion.div 
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white p-6 md:p-8 rounded-[2rem] md:rounded-[2.5rem] shadow-xl shadow-indigo-50/50 border border-gray-50 flex flex-col md:flex-row gap-6 md:gap-8 items-start md:items-center group hover:border-indigo-100 transition-all"
                >
                  <div className="w-20 h-20 md:w-24 md:h-24 bg-indigo-50 rounded-2xl md:rounded-3xl flex items-center justify-center text-indigo-600 shrink-0 group-hover:scale-110 transition-transform">
                    <Package size={32} className="md:size-40" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="inline-block px-3 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-[0.2em] rounded-md mb-2">
                      {item.vendorName}
                    </span>
                    <h3 className="text-xl md:text-2xl font-black text-gray-900 mb-2 truncate">{item.name}</h3>
                    <p className="text-gray-500 text-xs md:text-sm font-medium leading-relaxed line-clamp-2 md:line-clamp-none">{item.description}</p>
                  </div>
                  <div className="flex items-center gap-6 md:gap-8 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 mt-2 md:mt-0">
                    <p className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight">{item.price} DA</p>
                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className="w-12 h-12 md:w-14 md:h-14 bg-red-50 text-red-500 rounded-xl md:rounded-2xl flex items-center justify-center hover:bg-red-500 hover:text-white transition-all shadow-sm active:scale-90"
                    >
                      <Trash2 size={20} className="md:size-24" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-indigo-900 text-white p-10 rounded-[3rem] shadow-2xl relative overflow-hidden"
            >
               <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-800 rounded-full -mr-32 -mt-32 blur-3xl opacity-50" />
               <div className="relative z-10 flex gap-6">
                  <div className="w-16 h-16 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl flex items-center justify-center shrink-0">
                    <AlertCircle size={32} className="text-indigo-300" />
                  </div>
                  <div>
                    <h4 className="text-xl font-black mb-2 tracking-tight">Information importante</h4>
                    <p className="text-indigo-100 font-medium leading-relaxed opacity-80">
                      {t('cart.disclaimer')} Vous recevrez un accès complet à votre tableau de bord après validation pour communiquer directement avec vos prestataires.
                    </p>
                  </div>
               </div>
            </motion.div>
          </div>

          {/* Checkout Card */}
          <div className="lg:col-span-1">
             <div className="bg-white p-10 rounded-[3rem] shadow-2xl shadow-indigo-100 border border-indigo-50 sticky top-32">
                <div className="flex items-center gap-4 mb-10">
                  <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
                    <CreditCard size={24} />
                  </div>
                  <h2 className="text-3xl font-black tracking-tight">{t('cart.summary')}</h2>
                </div>
                
                <div className="space-y-6 mb-10">
                   <div className="flex justify-between text-gray-500 font-bold text-sm md:text-base">
                      <span>{t('cart.services')} ({cart.length})</span>
                      <span className="text-gray-900">{getTotal()} DA</span>
                   </div>
                   <div className="flex justify-between text-gray-500 font-bold text-sm md:text-base">
                      <span>{t('cart.serviceFees')}</span>
                      <span className="text-emerald-500">Gratuit</span>
                   </div>
                   <div className="h-px bg-gray-100 my-6" />
                   <div className="flex justify-between items-end">
                      <span className="text-xs font-black uppercase tracking-[0.2em] text-gray-400">Total</span>
                      <span className="text-3xl md:text-5xl font-black text-indigo-600 tracking-tighter">{getTotal()} DA</span>
                   </div>
                </div>

                <AnimatePresence mode="wait">
                  {step === 1 ? (
                    <motion.button 
                      key="summary-btn"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      onClick={() => setStep(2)}
                      className="w-full bg-gray-900 text-white py-7 rounded-[2rem] font-black uppercase tracking-[0.2em] text-sm hover:bg-indigo-600 transition-all active:scale-95 shadow-2xl shadow-gray-200 flex items-center justify-center gap-4"
                    >
                      {t('cart.payBtn')} <ChevronRight size={20} />
                    </motion.button>
                  ) : (
                    <motion.div 
                      key="payment-form"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-8"
                    >
                       <div className="space-y-5">
                          <div className="bg-gray-50 p-5 rounded-2xl border-2 border-transparent focus-within:border-indigo-600 transition-all">
                             <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">{t('common.payment')}</label>
                             <div className="flex items-center gap-4 text-gray-900">
                                <Lock size={18} className="text-gray-300" />
                                <input type="text" placeholder="**** **** **** ****" className="bg-transparent border-none outline-none w-full font-black text-lg" />
                             </div>
                          </div>
                          <div className="grid grid-cols-2 gap-5">
                             <div className="bg-gray-50 p-5 rounded-2xl border-2 border-transparent focus-within:border-indigo-600 transition-all">
                                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">Expire</label>
                                <input type="text" placeholder="MM/YY" className="bg-transparent border-none outline-none w-full font-black text-lg" />
                             </div>
                             <div className="bg-gray-50 p-5 rounded-2xl border-2 border-transparent focus-within:border-indigo-600 transition-all">
                                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 block">CVC</label>
                                <input type="text" placeholder="***" className="bg-transparent border-none outline-none w-full font-black text-lg" />
                             </div>
                          </div>
                       </div>
                       
                       <div className="space-y-4">
                         <button 
                            disabled={isProcessing}
                            onClick={handlePayment}
                            className="w-full bg-indigo-600 text-white py-7 rounded-[2rem] font-black uppercase tracking-[0.2em] text-sm flex items-center justify-center gap-4 hover:bg-indigo-700 transition-all disabled:opacity-50 shadow-2xl shadow-indigo-100"
                          >
                            {isProcessing ? <Loader2 className="animate-spin" size={24} /> : <><ShieldCheck size={24} /> {t('cart.confirmPay')}</>}
                          </button>
                          <button 
                            onClick={() => setStep(1)} 
                            className="w-full text-center text-xs font-black uppercase tracking-widest text-gray-400 hover:text-indigo-600 transition-colors py-2"
                          >
                            {t('common.back')}
                          </button>
                       </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-10 flex items-center justify-center gap-3 text-emerald-500 bg-emerald-50 py-4 rounded-2xl border border-emerald-100">
                   <ShieldCheck size={20} />
                   <span className="text-[10px] font-black uppercase tracking-widest">{t('cart.paymentSecure')}</span>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
