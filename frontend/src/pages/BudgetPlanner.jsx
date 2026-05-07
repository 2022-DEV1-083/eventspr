import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, ArrowLeft, CheckCircle, Calendar, Users, MapPin, Calculator, X, ShoppingBag, Heart, Cake } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useCart } from '../context/CartContext';
import api from '../api/api';
import { Link } from 'react-router-dom';

const BudgetPlanner = () => {
  const { t } = useLanguage();
  const { addToCart } = useCart();
  const [step, setStep] = useState(1);
  const [simulating, setSimulating] = useState(false);
  const [simResults, setSimResults] = useState(null);
  const [simForm, setSimForm] = useState({
    eventType: 'Mariage',
    budget: 5000,
    guestCount: 100,
    location: 'Paris',
    eventDate: new Date().toISOString().split('T')[0]
  });

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      const res = await api.post('/events/simulate', simForm);
      setSimResults(res.data);
      setStep(3);
    } catch (err) {
      console.error('Simulation error', err);
      alert(t('common.error') || 'Une erreur est survenue');
    } finally {
      setSimulating(false);
    }
  };

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  const eventTypes = [
    { id: 'Mariage', icon: <Heart className="text-pink-500" />, label: 'Mariage' },
    { id: 'Anniversaire', icon: <Cake className="text-orange-500" />, label: 'Anniversaire' },
    { id: 'Conférence', icon: <Users className="text-blue-500" />, label: 'Conférence' },
    { id: 'Soutenance', icon: <CheckCircle className="text-green-500" />, label: 'Soutenance' },
    { id: 'Événement d\'entreprise', icon: <Users className="text-indigo-500" />, label: 'Entreprise' }
  ];

  const steps = [
    { title: t('budget.eventType'), icon: <Sparkles size={20} /> },
    { title: t('budget.subtitle'), icon: <Calculator size={20} /> },
    { title: t('budget.availablePackages'), icon: <CheckCircle size={20} /> }
  ];

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Stepper Header */}
        <div className="mb-8 md:mb-12">
          <div className="flex items-center justify-between mb-8 relative">
            {steps.map((s, i) => (
              <div key={i} className="flex flex-col items-center flex-1 relative z-10">
                <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center transition-all duration-500 ${
                  step > i + 1 ? 'bg-green-500 text-white' : 
                  step === i + 1 ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-200' : 
                  'bg-white text-gray-400 border-2 border-gray-100'
                }`}>
                  {step > i + 1 ? <CheckCircle size={20} /> : s.icon}
                </div>
                <p className={`mt-3 text-[9px] md:text-xs font-black uppercase tracking-widest text-center px-1 ${step === i + 1 ? 'text-indigo-600' : 'text-gray-400'}`}>
                  <span className="hidden sm:inline">{s.title}</span>
                  <span className="sm:hidden">{i + 1}</span>
                </p>
                {i < steps.length - 1 && (
                  <div className={`absolute top-5 md:top-6 left-[50%] w-full h-0.5 -z-10 ${step > i + 1 ? 'bg-green-500' : 'bg-gray-100'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white p-6 md:p-12 rounded-[2rem] md:rounded-[2.5rem] shadow-xl border border-gray-100"
            >
            <div className="flex items-center gap-4 mb-8">
              <Link to="/" className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors shrink-0">
                <ArrowLeft size={18} className="text-gray-600" />
              </Link>
              <h2 className="text-xl md:text-3xl font-black text-gray-900 mb-0">{t('budget.eventType')}</h2>
            </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {eventTypes.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => { setSimForm({...simForm, eventType: type.id}); nextStep(); }}
                    className={`p-5 md:p-6 rounded-2xl md:rounded-3xl border-2 transition-all flex flex-row md:flex-col items-center gap-4 group ${
                      simForm.eventType === type.id ? 'border-indigo-600 bg-indigo-50/50' : 'border-gray-50 bg-gray-50 hover:bg-white hover:border-indigo-100'
                    }`}
                  >
                    <div className="w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform shrink-0">
                      {type.icon}
                    </div>
                    <span className="font-black text-gray-900 text-sm md:text-base">{type.label}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white p-6 md:p-12 rounded-[2rem] md:rounded-[2.5rem] shadow-xl border border-gray-100"
            >
              <div className="flex items-center gap-4 mb-8">
                <button onClick={prevStep} className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors shrink-0">
                  <ArrowLeft size={18} className="text-gray-600" />
                </button>
                <h2 className="text-xl md:text-3xl font-black text-gray-900">{t('budget.subtitle')}</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8 mb-8 md:mb-12">
                <div className="space-y-2 md:space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{t('common.budget')} (DA)</label>
                  <div className="relative group">
                    <input 
                      type="number" 
                      className="w-full p-4 md:p-5 bg-gray-50 border-2 border-transparent group-hover:bg-white group-hover:border-indigo-100 focus:bg-white focus:border-indigo-600 rounded-xl md:rounded-[1.25rem] outline-none font-bold transition-all text-sm md:text-base"
                      value={simForm.budget}
                      onChange={(e) => setSimForm({...simForm, budget: e.target.value})}
                    />
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 text-indigo-400 font-black text-xs md:text-sm">DA</div>
                  </div>
                </div>
                <div className="space-y-2 md:space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{t('common.guests')}</label>
                  <div className="relative group">
                    <input 
                      type="number" 
                      className="w-full p-4 md:p-5 bg-gray-50 border-2 border-transparent group-hover:bg-white group-hover:border-indigo-100 focus:bg-white focus:border-indigo-600 rounded-xl md:rounded-[1.25rem] outline-none font-bold transition-all text-sm md:text-base"
                      value={simForm.guestCount}
                      onChange={(e) => setSimForm({...simForm, guestCount: e.target.value})}
                    />
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 text-indigo-400"><Users size={18} /></div>
                  </div>
                </div>
                <div className="space-y-2 md:space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{t('common.date')}</label>
                  <div className="relative group">
                    <input 
                      type="date" 
                      className="w-full p-4 md:p-5 bg-gray-50 border-2 border-transparent group-hover:bg-white group-hover:border-indigo-100 focus:bg-white focus:border-indigo-600 rounded-xl md:rounded-[1.25rem] outline-none font-bold transition-all text-sm md:text-base"
                      value={simForm.eventDate}
                      onChange={(e) => setSimForm({...simForm, eventDate: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-2 md:space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{t('common.location')}</label>
                  <div className="relative group">
                    <input 
                      type="text" 
                      className="w-full p-4 md:p-5 bg-gray-50 border-2 border-transparent group-hover:bg-white group-hover:border-indigo-100 focus:bg-white focus:border-indigo-600 rounded-xl md:rounded-[1.25rem] outline-none font-bold transition-all text-sm md:text-base"
                      value={simForm.location}
                      onChange={(e) => setSimForm({...simForm, location: e.target.value})}
                    />
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 text-indigo-400"><MapPin size={18} /></div>
                  </div>
                </div>
              </div>

              <button 
                onClick={handleSimulate}
                disabled={simulating}
                className="w-full py-5 md:py-6 bg-gray-900 text-white rounded-2xl md:rounded-[1.5rem] font-black text-lg md:text-xl hover:bg-indigo-600 transition-all flex items-center justify-center gap-4 shadow-2xl shadow-indigo-100 active:scale-[0.98] disabled:opacity-70 group"
              >
                {simulating ? (
                  <>
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-5 h-5 md:w-6 md:h-6 border-3 border-white border-t-transparent rounded-full" />
                    {t('budget.generating')}
                  </>
                ) : (
                  <>
                    {t('budget.calculate')}
                    <ArrowRight size={20} className="md:size-24 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </motion.div>
          )}

          {step === 3 && simResults && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white p-8 md:p-12 rounded-[2.5rem] shadow-xl border border-gray-100"
            >
              <div className="flex items-center gap-4 mb-8">
                <button onClick={() => setStep(2)} className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
                  <ArrowLeft size={20} className="text-gray-600" />
                </button>
                <h2 className="text-3xl font-black text-gray-900">{t('budget.availablePackages')}</h2>
              </div>

              <div className="space-y-6">
                {simResults.packages?.map((pkg, idx) => (
                  <div key={idx} className="bg-gray-50 rounded-[2rem] p-8 border border-gray-100 hover:border-indigo-200 transition-all group">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                      <div>
                        <span className="px-4 py-1.5 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full">
                          Package {idx + 1}
                        </span>
                        <h3 className="text-2xl font-black text-gray-900 mt-2">{pkg.name || `Option ${idx + 1}`}</h3>
                      </div>
                      <div className="text-right">
                        <p className="text-4xl font-black text-indigo-600 tracking-tighter">{pkg.totalPrice}€</p>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t('budget.totalEstimated')}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                      {pkg.items?.map((item, i) => (
                        <div key={i} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-100 group-hover:border-indigo-50 transition-all">
                          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                            <Sparkles size={18} />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-black text-gray-900">{item.serviceName}</p>
                            <p className="text-[10px] font-bold text-gray-400 uppercase">{item.vendorName}</p>
                          </div>
                          <p className="text-sm font-black text-indigo-600">{item.price}€</p>
                        </div>
                      ))}
                    </div>

                    <button 
                      onClick={() => {
                        pkg.items.forEach(item => {
                          addToCart({
                            id: item.serviceId,
                            name: item.serviceName,
                            price: item.price,
                            vendorName: item.vendorName
                          });
                        });
                      }}
                      className="w-full py-4 bg-white border-2 border-gray-900 text-gray-900 rounded-2xl font-black hover:bg-gray-900 hover:text-white transition-all flex items-center justify-center gap-3 active:scale-95 shadow-xl shadow-gray-100"
                    >
                      <ShoppingBag size={20} />
                      {t('common.addToCart')}
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-12 p-8 bg-indigo-900 rounded-[2rem] text-white flex flex-col md:flex-row items-center justify-between gap-8">
                <div>
                  <h4 className="text-2xl font-black mb-2">{t('home.ctaTitle')}</h4>
                  <p className="text-indigo-200 font-medium">{t('home.ctaSubtitle')}</p>
                </div>
                <Link to="/guest" className="px-10 py-5 bg-white text-indigo-900 rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-50 transition-all active:scale-95 whitespace-nowrap">
                  {t('common.viewMore')}
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default BudgetPlanner;
