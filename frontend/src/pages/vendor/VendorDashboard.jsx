import { useState, useEffect, useContext, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { Package, Calendar as CalendarIcon, Settings, Plus, Trash2, Edit, MapPin, Star, TrendingUp, Users, DollarSign, ChevronLeft, ChevronRight, Check, X as XIcon, LayoutDashboard, FileText, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import 'dayjs/locale/ar';

dayjs.locale('fr');

const VendorDashboard = ({ isAdminView = false }) => {
  const { t, language } = useLanguage();
  const { user } = useContext(AuthContext);
  const { vendorId: adminVendorId } = useParams();

  useEffect(() => {
    dayjs.locale(language);
  }, [language]);
  const [vendorProfile, setVendorProfile] = useState(null);
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [availabilities, setAvailabilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [currentDate, setCurrentDate] = useState(dayjs());
  const [error, setError] = useState(null);
  const [selectedDateDetails, setSelectedDateDetails] = useState(null);
  const [blockingReason, setBlockingReason] = useState('');
  
  const [isAddingService, setIsAddingService] = useState(false);
  const [isEditingBooking, setIsEditingBooking] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [newService, setNewService] = useState({
    name: '',
    description: '',
    price: '',
    priceType: 'fixed',
    category: ''
  });

  useEffect(() => {
    if (selectedDateDetails) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedDateDetails]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let vendor;
        if (isAdminView && adminVendorId) {
          // Optimization: If it looks like a UUID, try fetching directly first
          const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(adminVendorId);
          
          if (isUuid) {
             try {
                const directRes = await api.get(`/vendors/${adminVendorId}`);
                vendor = directRes.data;
             } catch (e) {
                console.warn("Could not fetch vendor by ID directly, falling back to list scan", e);
             }
          }

          if (!vendor) {
            const res = await api.get(`/admin/vendors`);
            const allVendors = res.data;
            vendor = allVendors.find(v => v.id === adminVendorId || v.userId === adminVendorId);
          }
          
          if (!vendor) {
             throw new Error("Vendor not found");
          }
        } else {
          const profileRes = await api.get('/vendors/me');
          vendor = profileRes.data;
        }
        
        setVendorProfile(vendor);
        
        if (vendor && vendor.id) {
          const servicesRes = await api.get(`/vendors/${vendor.id}/services`);
          setServices(servicesRes.data);

          // Fetch bookings and availabilities - USE VENDORS ENDPOINT INSTEAD OF ADMIN
          const calendarRes = await api.get(`/vendors/${vendor.id}/calendar`);
          setBookings(calendarRes.data.bookings || []);
          setAvailabilities(calendarRes.data.availabilities || []);
        } else if (vendor && !vendor.id) {
          // If vendor found but has no profile ID (should not happen with DTO, but for safety)
          setError("Profil de prestataire incomplet (ID manquant).");
        }
      } catch (error) {
        console.error('Error fetching vendor data', error);
        if (error.response?.status === 400) {
           setError("Erreur de requête (400). Il est possible que votre profil de prestataire soit incomplet ou que l'ID soit invalide.");
        } else {
           setError("Impossible de charger les données. Vérifiez votre connexion ou que votre profil est complet.");
        }
      } finally {
        setLoading(false);
      }
    };
    if (user?.id || isAdminView) fetchData();
  }, [user, isAdminView, adminVendorId]);

  const daysInMonth = useMemo(() => {
    const startOfMonth = currentDate.startOf('month');
    const endOfMonth = currentDate.endOf('month');
    const days = [];
    
    // Fill previous month days
    for (let i = 0; i < startOfMonth.day(); i++) {
      days.push({ date: startOfMonth.subtract(startOfMonth.day() - i, 'day'), currentMonth: false });
    }
    
    // Fill current month days
    for (let i = 1; i <= currentDate.daysInMonth(); i++) {
      days.push({ date: currentDate.date(i), currentMonth: true });
    }
    
    return days;
  }, [currentDate]);

  const getDayStatus = (date) => {
    const dateStr = date.format('YYYY-MM-DD');
    const booking = bookings.find(b => dayjs(b.eventDate).format('YYYY-MM-DD') === dateStr);
    if (booking) return { type: 'booking', data: booking };
    
    const availability = availabilities.find(a => dayjs(a.date).format('YYYY-MM-DD') === dateStr);
    if (availability && availability.status !== 'available') return { type: 'blocked', data: availability };
    
    return null;
  };

  const deleteService = async (id) => {
    if (window.confirm('Voulez-vous supprimer ce service ?')) {
      try {
        await api.delete(`/vendors/services/${id}`);
        setServices(services.filter(s => s.id !== id));
      } catch (error) {
        alert('Échec de la suppression');
      }
    }
  };

  const handleBookingStatus = async (bookingId, newStatus) => {
    try {
      await api.patch(`/vendors/bookings/${bookingId}/status?status=${newStatus}`);
      setBookings(bookings.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
      if (selectedDateDetails?.data?.id === bookingId) {
        setSelectedDateDetails(prev => ({
          ...prev,
          data: { ...prev.data, status: newStatus }
        }));
      }
    } catch (error) {
      console.error('Error updating booking status', error);
      alert('Échec de la mise à jour du statut');
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm("Voulez-vous vraiment supprimer définitivement cette réservation ?")) return;
    try {
      await api.delete(`/vendors/bookings/${bookingId}`);
      setBookings(bookings.filter(b => b.id !== bookingId));
      if (selectedDateDetails?.data?.id === bookingId) {
        setSelectedDateDetails(null);
      }
      alert('Réservation supprimée');
    } catch (error) {
      console.error('Error deleting booking', error);
      alert('Échec de la suppression');
    }
  };

  const handleUpdateBooking = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/vendors/bookings/${editingBooking.id}`, editingBooking);
      const updated = res.data;
      setBookings(bookings.map(b => b.id === updated.id ? updated : b));
      if (selectedDateDetails?.data?.id === updated.id) {
        setSelectedDateDetails(prev => ({ ...prev, data: updated }));
      }
      setIsEditingBooking(false);
      alert('Réservation mise à jour');
    } catch (error) {
      console.error('Error updating booking', error);
      alert('Échec de la modification');
    }
  };

  const handleToggleAvailability = async (date, currentStatus, reason = '') => {
    if (!vendorProfile?.id) return;
    const dateStr = dayjs(date).format('YYYY-MM-DD');
    const booking = bookings.find(b => dayjs(b.eventDate).format('YYYY-MM-DD') === dateStr);
    
    // Cannot toggle if there's a booking
    if (booking) return;

    const newStatus = currentStatus === 'available' ? 'unavailable' : 'available';
    
    try {
      const res = await api.post(`/vendors/${vendorProfile.id}/availabilities?date=${dateStr}&status=${newStatus}&reason=${encodeURIComponent(reason)}`);
      const updatedAvailability = res.data;
      
      setAvailabilities(prev => {
        const idx = prev.findIndex(a => dayjs(a.date).format('YYYY-MM-DD') === dateStr);
        if (idx >= 0) {
          const newAvail = [...prev];
          newAvail[idx] = updatedAvailability;
          return newAvail;
        }
        return [...prev, updatedAvailability];
      });

      if (selectedDateDetails?.date && dayjs(selectedDateDetails.date).format('YYYY-MM-DD') === dateStr) {
        setSelectedDateDetails(prev => ({
          ...prev,
          type: updatedAvailability.status === 'available' ? 'empty' : 'blocked',
          data: updatedAvailability
        }));
      }
      setBlockingReason('');
    } catch (error) {
      console.error('Error toggling availability', error);
    }
  };

  const addService = async (e) => {
    e.preventDefault();
    if (!vendorProfile?.id) return;
    try {
      const vendorId = vendorProfile.id;
      const res = await api.post(`/vendors/${vendorId}/services`, {
        ...newService,
        price: parseFloat(newService.price)
      });
      setServices([...services, res.data]);
      setIsAddingService(false);
      setNewService({ name: '', description: '', price: '', priceType: 'fixed', category: '' });
    } catch (error) {
      console.error('Error adding service', error);
      alert('Échec de l\'ajout du service');
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/vendors/profile', vendorProfile);
      alert('Profil mis à jour avec succès');
    } catch (error) {
      console.error('Error updating profile', error);
      alert('Échec de la mise à jour du profil');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const stats = [
    { label: t('budget.expenses'), value: `${bookings.reduce((acc, b) => acc + (b.totalAmount || 0), 0)}€`, icon: <DollarSign size={24} />, color: 'bg-emerald-500' },
    { label: t('budget.bookings'), value: bookings.length, icon: <CalendarIcon size={24} />, color: 'bg-indigo-500' },
    { label: 'Services', value: services.length, icon: <Package size={24} />, color: 'bg-blue-500' },
  ];

  const chartData = [
    { month: 'Jan', revenue: 450, bookings: 3 },
    { month: 'Fév', revenue: 850, bookings: 5 },
    { month: 'Mar', revenue: 1200, bookings: 8 },
    { month: 'Avr', revenue: 900, bookings: 6 },
    { month: 'Mai', revenue: 1500, bookings: 10 },
    { month: 'Juin', revenue: 2100, bookings: 14 }
  ];

  if (error) return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
        <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertCircle size={40} />
        </div>
        <h2 className="text-2xl font-black text-gray-900 mb-4">Erreur de chargement</h2>
        <p className="text-gray-500 font-medium mb-8">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
        >
          Réessayer
        </button>
      </div>
    </div>
  );

  return (
    <div className={`bg-gray-50/50 min-h-screen pt-24 pb-20 w-full overflow-x-hidden font-sans ${language === 'ar' ? 'text-right' : 'text-left'} ${language === 'ar' ? 'rtl' : 'ltr'}`}>
      <div className="w-full px-4 md:px-12">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8">
          <div className={`flex flex-col sm:flex-row items-start sm:items-center gap-8 ${language === 'ar' ? 'sm:flex-row-reverse' : 'sm:flex-row'}`}>
            <div className="w-24 h-24 md:w-32 md:h-32 bg-indigo-600 rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-indigo-200 shrink-0 relative group">
               <Star size={48} className="fill-current group-hover:scale-110 transition-transform duration-500" />
               <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-white p-2 rounded-xl border-4 border-white">
                  <Check size={16} />
               </div>
            </div>
            <div className={language === 'ar' ? 'text-right' : 'text-left'}>
              <span className="inline-block px-4 py-1.5 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-[0.2em] rounded-full mb-4">
                 {t('roles.vendor')} Dashboard
              </span>
              <h1 className="text-4xl md:text-6xl font-black text-gray-900 tracking-tighter leading-none mb-4">{vendorProfile?.businessName || 'Mon Entreprise'}</h1>
              <div className={`flex flex-wrap items-center gap-6 text-gray-500 font-medium ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                <span className="bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                  <Package size={14} className="text-indigo-600" /> {vendorProfile?.category}
                </span>
                <span className="flex items-center gap-2 text-sm font-bold">
                  <MapPin size={18} className="text-indigo-400" /> {vendorProfile?.location || 'Algérie'}
                </span>
              </div>
            </div>
          </div>
        <div className="flex gap-4 w-full md:w-auto">
            <button 
              onClick={() => setActiveTab('overview')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-black shadow-sm transition-all text-sm uppercase tracking-widest ${activeTab === 'overview' ? 'bg-indigo-600 text-white shadow-indigo-100' : 'bg-white border border-gray-100 text-gray-500 hover:text-gray-900'}`}
            >
              <LayoutDashboard size={20} /> Vue d'ensemble
            </button>
            <button 
              onClick={() => setActiveTab('performance')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-black shadow-sm transition-all text-sm uppercase tracking-widest ${activeTab === 'performance' ? 'bg-indigo-600 text-white shadow-indigo-100' : 'bg-white border border-gray-100 text-gray-500 hover:text-gray-900'}`}
            >
              <TrendingUp size={20} /> Performance
            </button>
            <button 
              onClick={() => setActiveTab('billing')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-black shadow-sm transition-all text-sm uppercase tracking-widest ${activeTab === 'billing' ? 'bg-indigo-600 text-white shadow-indigo-100' : 'bg-white border border-gray-100 text-gray-500 hover:text-gray-900'}`}
            >
              <FileText size={20} /> Facturation
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              className={`flex-1 md:flex-none flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-black shadow-sm transition-all text-sm uppercase tracking-widest ${activeTab === 'settings' ? 'bg-indigo-600 text-white shadow-indigo-100' : 'bg-white border border-gray-100 text-gray-500 hover:text-gray-900'}`}
            >
              <Settings size={20} /> Paramètres
            </button>
        </div>
        </header>

        <AnimatePresence>
          {isAddingService && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[999] flex items-center justify-center p-6 sm:p-12 overflow-y-auto">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 40 }}
                className="bg-white w-full max-w-2xl rounded-[3rem] p-10 md:p-16 relative overflow-hidden"
              >
                <button 
                  onClick={() => setIsAddingService(false)}
                  className="absolute top-10 right-10 w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 hover:bg-gray-900 hover:text-white transition-all active:scale-90"
                >
                  <Plus size={24} className="rotate-45" />
                </button>
                
                <h2 className="text-4xl font-black text-gray-900 tracking-tighter mb-4 italic">Ajouter un Service</h2>
                <p className="text-gray-500 font-medium mb-12">Proposez un nouveau service à vos clients pour augmenter vos réservations.</p>
                
                <form onSubmit={addService} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Nom du Service</label>
                      <input 
                        required
                        value={newService.name}
                        onChange={(e) => setNewService({...newService, name: e.target.value})}
                        className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                        placeholder="Ex: Photographie Premium"
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Catégorie</label>
                      <select 
                        required
                        value={newService.category}
                        onChange={(e) => setNewService({...newService, category: e.target.value})}
                        className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all appearance-none"
                      >
                        <option value="">Sélectionnez une catégorie</option>
                        <option value="Lieu">Lieu / Salle</option>
                        <option value="Traiteur">Traiteur</option>
                        <option value="Photographe">Photographe / Vidéaste</option>
                        <option value="Musique">Musique / DJ</option>
                        <option value="Décoration">Décoration</option>
                        <option value="Animation">Animation</option>
                        <option value="Transport">Transport</option>
                        <option value="Autre">Autre</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Description</label>
                    <textarea 
                      required
                      value={newService.description}
                      onChange={(e) => setNewService({...newService, description: e.target.value})}
                      rows={4}
                      className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all resize-none"
                      placeholder="Décrivez votre service..."
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Prix (€)</label>
                      <input 
                        required
                        type="number"
                        value={newService.price}
                        onChange={(e) => setNewService({...newService, price: e.target.value})}
                        className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                        placeholder="0.00"
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Type de Prix</label>
                      <select 
                        value={newService.priceType}
                        onChange={(e) => setNewService({...newService, priceType: e.target.value})}
                        className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all appearance-none"
                      >
                        <option value="fixed">Forfait Fixe</option>
                        <option value="per_hour">Par Heure</option>
                        <option value="per_person">Par Personne</option>
                        <option value="per_event">Par Événement</option>
                      </select>
                    </div>
                  </div>
                  
                  <button 
                    type="submit"
                    className="w-full py-6 bg-gray-900 text-white rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-xl shadow-gray-200 hover:bg-indigo-600 transition-all active:scale-95 pt-6"
                  >
                    Confirmer l'Ajout
                  </button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {stats.map((stat, idx) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              whileHover={{ y: -5 }}
              className="bg-white p-8 rounded-[2rem] shadow-sm border border-gray-100 flex items-center justify-between group hover:shadow-2xl transition-all duration-500"
            >
              <div className={language === 'ar' ? 'text-right' : 'text-left'}>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2">{stat.label}</p>
                <p className="text-4xl font-black text-gray-900 tracking-tighter">{stat.value}</p>
              </div>
              <div className={`${stat.color} p-5 rounded-[1.5rem] text-white shadow-xl group-hover:scale-110 transition-transform shrink-0`}>
                {stat.icon}
              </div>
            </motion.div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' ? (
            <motion.div 
              key="overview"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-10"
            >
              <div className="lg:col-span-2 space-y-8 md:space-y-12">
                {/* Calendar View */}
                <section className="bg-white rounded-[1.5rem] md:rounded-[2.5rem] border border-gray-100 shadow-sm p-4 md:p-10">
                  <div className={`flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-10 gap-4 md:gap-6 ${language === 'ar' ? 'md:flex-row-reverse' : 'md:flex-row'}`}>
                    <h2 className="text-xl md:text-3xl font-black text-gray-900 flex items-center gap-3 md:gap-4">
                      <CalendarIcon className="text-indigo-600" size={24} /> {t('budget.bookings')}
                    </h2>
                    <div className={`flex items-center gap-2 md:gap-4 bg-gray-50 p-1.5 md:p-2 rounded-xl md:rounded-2xl border border-gray-100 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <button onClick={() => setCurrentDate(currentDate.subtract(1, 'month'))} className="p-2 md:p-3 hover:bg-white hover:shadow-sm rounded-lg md:rounded-xl transition-all"><ChevronLeft size={18} /></button>
                      <span className="text-[10px] md:text-sm font-black uppercase tracking-widest text-gray-900 min-w-[120px] md:min-w-[140px] text-center">{currentDate.format('MMMM YYYY')}</span>
                      <button onClick={() => setCurrentDate(currentDate.add(1, 'month'))} className="p-2 md:p-3 hover:bg-white hover:shadow-sm rounded-lg md:rounded-xl transition-all"><ChevronRight size={18} /></button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 md:gap-3 mb-2 md:mb-4">
                    {(language === 'ar' ? ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'] : ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']).map(d => (
                      <div key={d} className="text-center text-[9px] md:text-[10px] font-black uppercase tracking-widest text-gray-400 py-1 md:py-2">{d}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1 md:gap-3" dir="ltr">
                    {daysInMonth.map((day, idx) => {
                      const status = getDayStatus(day.date);
                      const isToday = day.date.isSame(dayjs(), 'day');
                      return (
                        <motion.button 
                          key={idx}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            if (!day.currentMonth) return;
                            if (status?.type === 'booking') {
                              setSelectedDateDetails(status);
                            } else {
                              setSelectedDateDetails({
                                date: day.date,
                                type: status?.type === 'blocked' ? 'blocked' : 'empty',
                                data: status?.data
                              });
                            }
                          }}
                          className={`h-12 sm:h-20 md:h-24 rounded-lg md:rounded-2xl p-1 md:p-3 flex flex-col items-start justify-between transition-all border relative overflow-hidden ${
                            !day.currentMonth ? 'opacity-20 cursor-default' : 'cursor-pointer'
                          } ${
                            status?.type === 'booking' ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100' :
                            status?.type === 'blocked' ? 'bg-red-50 border-red-100 text-red-600' :
                            isToday ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-100 hover:border-indigo-200'
                          }`}
                        >
                          <span className="text-[10px] md:text-sm font-black">{day.date.date()}</span>
                          {status?.type === 'booking' && (
                            <div className="flex items-center gap-0.5 md:gap-1 w-full overflow-hidden">
                              <div className="w-1 h-1 md:w-2 md:h-2 bg-white rounded-full animate-pulse shrink-0" />
                              <span className="text-[6px] md:text-[8px] font-black uppercase tracking-tighter truncate hidden sm:block">{status.data.event?.eventType}</span>
                            </div>
                          )}
                          {status?.type === 'blocked' && <XIcon size={10} className="md:size-12 opacity-50" />}
                        </motion.button>
                      );
                    })}
                  </div>
                </section>

                {/* Services Section */}
                <section className={language === 'ar' ? 'text-right' : 'text-left'}>
                  <div className={`flex justify-between items-center mb-8 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <h2 className="text-3xl font-black text-gray-900 flex items-center gap-4">
                      <Package className="text-indigo-600" size={32} /> {t('cart.services')}
                    </h2>
                    <button 
                      onClick={() => setIsAddingService(true)}
                      className="bg-gray-900 text-white px-8 py-4 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-indigo-600 transition-all shadow-xl shadow-gray-200"
                    >
                      <Plus size={24} /> {t('budget.createEvent')}
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {services.length === 0 && (
                      <div className="col-span-full py-20 bg-white rounded-[2.5rem] border-2 border-dashed border-gray-100 text-center">
                        <Package size={64} className="mx-auto text-gray-200 mb-6" />
                        <p className="text-gray-400 font-black uppercase tracking-widest text-sm">Aucun service actif</p>
                      </div>
                    )}
                    {services.map((service, idx) => (
                      <motion.div 
                        key={service.id}
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileHover={{ y: -5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden"
                      >
                        <div className={`flex justify-between items-start mb-8 gap-4 ${language === 'ar' ? 'flex-row-reverse text-right' : 'flex-row text-left'}`}>
                          <h3 className="text-2xl font-black text-gray-900 leading-tight">{service.serviceName}</h3>
                          <div className="flex gap-2 shrink-0">
                            <button className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm"><Edit size={20} /></button>
                            <button onClick={() => deleteService(service.id)} className="p-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all shadow-sm"><Trash2 size={20} /></button>
                          </div>
                        </div>
                        <p className={`text-gray-500 font-medium text-base line-clamp-2 mb-10 leading-relaxed ${language === 'ar' ? 'text-right' : 'text-left'}`}>{service.description}</p>
                        <div className={`flex justify-between items-center pt-8 border-t border-gray-50 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                          <span className="text-3xl font-black text-indigo-600">{service.basePrice} €</span>
                          {service.promoLabel && (
                            <span className="text-xs font-black uppercase tracking-widest bg-red-100 text-red-600 px-5 py-2 rounded-full shadow-lg shadow-red-100">
                              {service.promoLabel}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Bookings Sidebar */}
              <div className="space-y-12">
                <h2 className={`text-3xl font-black text-gray-900 flex items-center gap-4 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <TrendingUp className="text-indigo-600" size={32} /> {t('budget.pending')}
                </h2>
                <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 p-10 space-y-8">
                  {bookings.length === 0 && (
                    <div className="text-center py-20">
                       <CalendarIcon size={64} className="mx-auto text-gray-100 mb-6" />
                       <p className="text-gray-400 font-black uppercase tracking-widest text-xs">{t('budget.noBookings')}</p>
                    </div>
                  )}
                  {bookings.map((booking, idx) => (
                    <motion.div 
                      key={booking.id} 
                      whileHover={{ x: language === 'ar' ? -5 : 5 }}
                      className={`p-8 bg-gray-50 rounded-3xl border border-transparent hover:border-indigo-100 transition-all cursor-pointer group ${language === 'ar' ? 'text-right' : 'text-left'}`}
                    >
                      <div className={`flex justify-between items-start mb-6 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                        <div className="bg-white px-4 py-2 rounded-2xl text-xs font-black text-indigo-600 shadow-sm uppercase tracking-widest">
                          {dayjs(booking.event?.eventDate).format('DD MMM')}
                        </div>
                        <span className={`text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest ${
                          booking.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'
                        }`}>
                          {booking.status}
                        </span>
                      </div>
                      <h4 className="text-xl font-black text-gray-900 group-hover:text-indigo-600 transition-colors mb-2">{booking.event?.eventType}</h4>
                      <div className={`flex items-center gap-3 text-sm text-gray-500 font-medium mb-6 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                        <Users size={16} className="text-gray-400" /> {t('roles.client')}: {booking.client?.fullName}
                      </div>
                      <div className={`pt-6 border-t border-gray-200/50 flex justify-between items-center ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                        <span className="text-xl font-black text-gray-900">{booking.totalAmount} €</span>
                        <div className="flex gap-2">
                          {booking.status === 'PENDING' && (
                            <>
                              <button 
                                onClick={(e) => { e.stopPropagation(); handleBookingStatus(booking.id, 'CONFIRMED'); }}
                                className="px-3 py-1 bg-emerald-100 text-emerald-600 rounded-lg text-[10px] font-black uppercase hover:bg-emerald-200 transition-colors"
                              >
                                Accepter
                              </button>
                              <button 
                                onClick={(e) => { e.stopPropagation(); handleBookingStatus(booking.id, 'CANCELLED'); }}
                                className="px-3 py-1 bg-red-100 text-red-600 rounded-lg text-[10px] font-black uppercase hover:bg-red-200 transition-colors"
                              >
                                Refuser
                              </button>
                            </>
                          )}
                          <button className={`text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                            {t('budget.manage')} <ChevronRight size={14} className={language === 'ar' ? 'rotate-180' : ''} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  
                  <button className="w-full py-5 border-2 border-dashed border-gray-200 rounded-3xl font-black text-xs text-gray-400 uppercase tracking-widest hover:border-indigo-600 hover:text-indigo-600 hover:bg-indigo-50/30 transition-all">
                     {t('hero.viewAll')}
                  </button>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'billing' ? (
            <motion.div 
              key="billing"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10"
            >
              <div className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm">
                <h2 className="text-2xl font-black text-gray-900 mb-10 flex items-center gap-3">
                  <FileText className="text-indigo-600" /> Factures et Paiements
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="pb-6 text-[10px] font-black uppercase tracking-widest text-gray-400">Client</th>
                        <th className="pb-6 text-[10px] font-black uppercase tracking-widest text-gray-400">Date</th>
                        <th className="pb-6 text-[10px] font-black uppercase tracking-widest text-gray-400">Montant</th>
                        <th className="pb-6 text-[10px] font-black uppercase tracking-widest text-gray-400">Statut</th>
                        <th className="pb-6 text-[10px] font-black uppercase tracking-widest text-gray-400">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {bookings.filter(b => b.status === 'CONFIRMED').map((booking) => (
                        <tr key={booking.id} className="group hover:bg-gray-50/50 transition-colors">
                          <td className="py-6">
                            <p className="font-black text-gray-900">{booking.client?.fullName}</p>
                            <p className="text-xs text-gray-400">{booking.event?.eventType}</p>
                          </td>
                          <td className="py-6 text-sm font-bold text-gray-500">
                            {dayjs(booking.event?.eventDate).format('DD/MM/YYYY')}
                          </td>
                          <td className="py-6 font-black text-gray-900">{booking.totalAmount} €</td>
                          <td className="py-6">
                            <span className="text-[10px] px-3 py-1 bg-emerald-100 text-emerald-600 rounded-full font-black uppercase tracking-widest">
                              Payé
                            </span>
                          </td>
                          <td className="py-6">
                            <button 
                              onClick={() => {
                                if (window.confirm("Voulez-vous générer la facture pour cette réservation ?")) {
                                  alert("Génération de la facture en cours...");
                                }
                              }}
                              className="p-2 bg-gray-100 text-gray-400 rounded-lg hover:bg-gray-900 hover:text-white transition-all"
                            >
                              <FileText size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {bookings.filter(b => b.status === 'CONFIRMED').length === 0 && (
                    <div className="text-center py-20 text-gray-400 font-bold">
                      Aucune facture disponible.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'settings' ? (
            <motion.div 
              key="settings"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl space-y-10"
            >
              <div className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm">
                <h2 className="text-2xl font-black text-gray-900 mb-10 flex items-center gap-3 italic">
                  <Settings className="text-indigo-600" /> Configuration du Profil
                </h2>
                
                <form onSubmit={handleUpdateProfile} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Début de journée (Heure)</label>
                      <input 
                        type="number" min="0" max="23"
                        value={vendorProfile?.workingHourStart || 9}
                        onChange={(e) => setVendorProfile({...vendorProfile, workingHourStart: parseInt(e.target.value)})}
                        className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Fin de journée (Heure)</label>
                      <input 
                        type="number" min="0" max="23"
                        value={vendorProfile?.workingHourEnd || 23}
                        onChange={(e) => setVendorProfile({...vendorProfile, workingHourEnd: parseInt(e.target.value)})}
                        className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Nom de l'entreprise</label>
                    <input 
                      value={vendorProfile?.businessName || ''}
                      onChange={(e) => setVendorProfile({...vendorProfile, businessName: e.target.value})}
                      className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all"
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Description</label>
                    <textarea 
                      value={vendorProfile?.description || ''}
                      onChange={(e) => setVendorProfile({...vendorProfile, description: e.target.value})}
                      rows={5}
                      className="w-full px-8 py-5 bg-gray-50 border-2 border-transparent focus:border-indigo-100 focus:bg-white rounded-2xl outline-none font-bold transition-all resize-none"
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-6 bg-gray-900 text-white rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-xl shadow-gray-200 hover:bg-indigo-600 transition-all active:scale-95"
                  >
                    Enregistrer les modifications
                  </button>
                </form>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="performance"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10"
            >
              {/* Analytics Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm">
                  <h2 className="text-2xl font-black text-gray-900 mb-10 flex items-center gap-3">
                    <DollarSign className="text-emerald-500" /> Revenus Mensuels
                  </h2>
                  <div className="h-64 flex items-end justify-between gap-4 pt-4">
                    {chartData.map((data, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-3 group h-full justify-end">
                        <div className="relative w-full h-full flex items-end">
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: `${(data.revenue / 2500) * 100}%` }}
                            transition={{ delay: idx * 0.1, duration: 1 }}
                            className="w-full bg-emerald-500 rounded-t-xl group-hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-100"
                          />
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] font-black px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                            {data.revenue}€
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{data.month}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm">
                  <h2 className="text-2xl font-black text-gray-900 mb-10 flex items-center gap-3">
                    <CalendarIcon className="text-indigo-600" /> Réservations
                  </h2>
                  <div className="h-64 flex items-end justify-between gap-4 pt-4">
                    {chartData.map((data, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-3 group h-full justify-end">
                        <div className="relative w-full h-full flex items-end">
                          <motion.div 
                            initial={{ height: 0 }}
                            animate={{ height: `${(data.bookings / 20) * 100}%` }}
                            transition={{ delay: idx * 0.1, duration: 1 }}
                            className="w-full bg-indigo-600 rounded-t-xl group-hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                          />
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] font-black px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                            {data.bookings}
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{data.month}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-indigo-600 p-12 rounded-[3rem] text-white flex flex-col md:flex-row items-center justify-between gap-10">
                <div className="max-w-xl text-center md:text-left">
                  <h2 className="text-4xl font-black mb-4 tracking-tighter leading-tight">Augmentez votre visibilité !</h2>
                  <p className="text-indigo-100 text-lg font-medium opacity-80">Complétez votre profil avec de nouvelles photos pour attirer 3x plus de clients.</p>
                </div>
                <button className="bg-white text-indigo-600 px-12 py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-gray-900 hover:text-white transition-all shadow-2xl active:scale-95 whitespace-nowrap">
                  Optimiser mon profil
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Date Details Modal */}
      <AnimatePresence>
        {selectedDateDetails && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-10">
                <div className={`flex justify-between items-center mb-10 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <h3 className="text-2xl font-black text-gray-900">
                    {selectedDateDetails.type === 'empty' 
                      ? selectedDateDetails.date.format('DD MMMM YYYY') 
                      : dayjs(selectedDateDetails.data.event?.eventDate || selectedDateDetails.data.date).format('DD MMMM YYYY')}
                  </h3>
                  <button onClick={() => setSelectedDateDetails(null)} className="p-3 bg-gray-100 rounded-2xl text-gray-400 hover:text-gray-900 transition-all"><XIcon size={24} /></button>
                </div>

                {selectedDateDetails.type === 'booking' ? (
                  <div className="space-y-8">
                    <div className="bg-indigo-50 p-8 rounded-3xl border border-indigo-100">
                      <div className={`flex items-center gap-4 mb-6 ${language === 'ar' ? 'flex-row-reverse text-right' : 'flex-row text-left'}`}>
                        <div className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100">
                          <Star size={28} className="fill-current" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-indigo-400 uppercase tracking-widest">{t('common.verified')}</p>
                          <h4 className="text-xl font-black text-gray-900">{selectedDateDetails.data.event?.eventType}</h4>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className={`flex justify-between text-sm ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                          <span className="text-gray-500 font-bold">{t('roles.client')}</span>
                          <span className="text-gray-900 font-black">{selectedDateDetails.data.client?.fullName || selectedDateDetails.data.clientName}</span>
                        </div>
                        <div className={`flex justify-between text-sm ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                          <span className="text-gray-500 font-bold">{t('common.location')}</span>
                          <span className="text-gray-900 font-black">{selectedDateDetails.data.event?.location}</span>
                        </div>
                        <div className="pt-4 border-t border-indigo-100/50">
                          <div className={`flex justify-between text-sm mb-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                            <span className="text-gray-500 font-bold">Total</span>
                            <span className="text-gray-900 font-black">{selectedDateDetails.data.totalAmount} €</span>
                          </div>
                          {selectedDateDetails.data.discountAmount > 0 && (
                            <div className={`flex justify-between text-sm mb-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                              <span className="text-orange-500 font-bold">Réduction</span>
                              <span className="text-orange-500 font-black">-{selectedDateDetails.data.discountAmount} €</span>
                            </div>
                          )}
                          <div className={`flex justify-between text-sm mb-2 ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                            <span className="text-emerald-600 font-bold">Payé</span>
                            <span className="text-emerald-600 font-black">{selectedDateDetails.data.paidAmount || 0} €</span>
                          </div>
                          <div className={`flex justify-between text-sm ${language === 'ar' ? 'flex-row-reverse' : 'flex-row'}`}>
                            <span className="text-red-600 font-bold">Reste à payer</span>
                            <span className="text-red-600 font-black">
                              {Math.max(0, (selectedDateDetails.data.totalAmount || 0) - (selectedDateDetails.data.paidAmount || 0) - (selectedDateDetails.data.discountAmount || 0)).toFixed(2)} €
                            </span>
                          </div>
                        </div>
                        <div className="pt-4 border-t border-indigo-100/50 flex gap-2">
                           <button 
                             onClick={() => {
                               setEditingBooking({...selectedDateDetails.data});
                               setIsEditingBooking(true);
                             }}
                             className="flex-1 py-2 bg-indigo-100 text-indigo-700 rounded-xl font-bold text-xs hover:bg-indigo-200 transition-all flex items-center justify-center gap-2"
                           >
                             <Edit size={14} /> Modifier
                           </button>
                           <button 
                             onClick={() => handleDeleteBooking(selectedDateDetails.data.id)}
                             className="flex-1 py-2 bg-red-100 text-red-700 rounded-xl font-bold text-xs hover:bg-red-200 transition-all flex items-center justify-center gap-2"
                           >
                             <Trash2 size={14} /> Supprimer
                           </button>
                        </div>

                        {selectedDateDetails.data.status === 'PENDING' ? (
                          <div className="flex gap-4 mt-8">
                            <button 
                              onClick={() => {
                                if (window.confirm("Voulez-vous confirmer cette réservation ?")) {
                                  handleBookingStatus(selectedDateDetails.data.id, 'CONFIRMED');
                                }
                              }}
                              className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                            >
                              Accepter
                            </button>
                            <button 
                              onClick={() => {
                                if (window.confirm("Voulez-vous refuser cette réservation ?")) {
                                  handleBookingStatus(selectedDateDetails.data.id, 'CANCELLED');
                                }
                              }}
                              className="flex-1 py-4 bg-white border-2 border-red-600 text-red-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-50 transition-all"
                            >
                              Refuser
                            </button>
                          </div>
                        ) : selectedDateDetails.data.status === 'CONFIRMED' && (
                          <div className="mt-8">
                             <button 
                              onClick={() => {
                                if (window.confirm("Attention: Cette réservation est confirmée. Voulez-vous vraiment l'annuler ? Une confirmation de l'admin ou du client pourrait être requise selon les conditions.")) {
                                  handleBookingStatus(selectedDateDetails.data.id, 'CANCELLED');
                                }
                              }}
                              className="w-full py-4 bg-red-50 text-red-600 border-2 border-red-100 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-600 hover:text-white hover:border-red-600 transition-all"
                            >
                              Annuler la réservation
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <button className="w-full py-5 bg-gray-900 text-white rounded-2xl font-black text-lg hover:bg-indigo-600 transition-all shadow-xl shadow-gray-100">
                      {t('common.contactUs')}
                    </button>
                  </div>
                ) : selectedDateDetails.type === 'blocked' ? (
                  <div className="space-y-8 text-center">
                    <div className="py-12 bg-red-50 rounded-3xl border border-red-100 inline-block w-full">
                       <XIcon size={48} className="mx-auto text-red-400 mb-4" />
                       <p className="text-red-600 font-black uppercase tracking-widest">Date Bloquée</p>
                       {selectedDateDetails.data?.reason && (
                         <p className="mt-4 text-sm font-bold text-red-500 bg-white inline-block px-4 py-2 rounded-xl shadow-sm italic">
                           "{selectedDateDetails.data.reason}"
                         </p>
                       )}
                    </div>
                    <button 
                      onClick={() => handleToggleAvailability(selectedDateDetails.date, 'unavailable')}
                      className="w-full py-5 bg-white border-2 border-gray-100 text-gray-900 rounded-2xl font-black text-lg hover:border-emerald-500 hover:text-emerald-600 transition-all"
                    >
                      Rendre disponible
                    </button>
                  </div>
                ) : (
                  <div className="space-y-8 text-center">
                    <div className="py-12 bg-emerald-50 rounded-3xl border border-emerald-100 inline-block w-full">
                       <Check size={48} className="mx-auto text-emerald-400 mb-4" />
                       <p className="text-emerald-600 font-black uppercase tracking-widest">Date Disponible</p>
                    </div>
                    <div className="space-y-4">
                      <div className="relative">
                        <textarea
                          placeholder="Cause (Réservation externe, Congé, etc.)"
                          className="w-full p-6 bg-gray-50 border-2 border-transparent focus:border-red-500 rounded-[2rem] outline-none font-bold transition-all text-sm min-h-[120px] resize-none"
                          value={blockingReason}
                          onChange={(e) => setBlockingReason(e.target.value)}
                        />
                      </div>
                      <button 
                        onClick={() => handleToggleAvailability(selectedDateDetails.date, 'available', blockingReason)}
                        className="w-full py-5 bg-gray-900 text-white rounded-2xl font-black text-lg hover:bg-red-600 transition-all shadow-xl shadow-gray-100"
                      >
                        Marquer comme indisponible
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isEditingBooking && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[40px] w-full max-w-lg overflow-hidden shadow-2xl"
            >
              <div className="p-10">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-black text-gray-900">Modifier Réservation</h3>
                  <button onClick={() => setIsEditingBooking(false)} className="p-3 bg-gray-100 rounded-2xl text-gray-400 hover:text-gray-900 transition-all"><XIcon size={24} /></button>
                </div>
                
                <form onSubmit={handleUpdateBooking} className="space-y-6">
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Type d'événement</label>
                    <input 
                      type="text" 
                      className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-indigo-600 rounded-2xl outline-none font-bold transition-all"
                      value={editingBooking.event?.eventType || ''}
                      onChange={(e) => setEditingBooking({
                        ...editingBooking, 
                        event: { ...editingBooking.event, eventType: e.target.value }
                      })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Date</label>
                      <input 
                        type="date" 
                        className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-indigo-600 rounded-2xl outline-none font-bold transition-all"
                        value={editingBooking.event?.eventDate || editingBooking.bookingDate}
                        onChange={(e) => setEditingBooking({
                          ...editingBooking, 
                          bookingDate: e.target.value,
                          event: { ...editingBooking.event, eventDate: e.target.value }
                        })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Montant Total (€)</label>
                      <input 
                        type="number" 
                        className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-indigo-600 rounded-2xl outline-none font-bold transition-all"
                        value={editingBooking.totalAmount}
                        onChange={(e) => setEditingBooking({ ...editingBooking, totalAmount: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Montant Payé (€)</label>
                      <input 
                        type="number" 
                        className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-indigo-600 rounded-2xl outline-none font-bold transition-all"
                        value={editingBooking.paidAmount || 0}
                        onChange={(e) => setEditingBooking({ ...editingBooking, paidAmount: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Réduction (€)</label>
                      <input 
                        type="number" 
                        className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-indigo-600 rounded-2xl outline-none font-bold transition-all"
                        value={editingBooking.discountAmount || 0}
                        onChange={(e) => {
                          const discountAmount = parseFloat(e.target.value) || 0;
                          const discountPercent = editingBooking.totalAmount > 0 ? (discountAmount / editingBooking.totalAmount) * 100 : 0;
                          setEditingBooking({ 
                            ...editingBooking, 
                            discountAmount: discountAmount,
                            discountPercent: discountPercent
                          });
                        }}
                      />
                    </div>
                  </div>

                  <div className="p-6 bg-indigo-50 rounded-2xl border border-indigo-100">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-black text-indigo-900 uppercase tracking-widest">Reste à payer</span>
                      <span className="text-2xl font-black text-indigo-600">
                        {Math.max(0, (editingBooking.totalAmount || 0) - (editingBooking.paidAmount || 0) - (editingBooking.discountAmount || 0)).toFixed(2)} €
                      </span>
                    </div>
                    {editingBooking.discountPercent > 0 && (
                      <div className="mt-2 text-xs font-bold text-indigo-400 text-right">
                        Réduction appliquée: {editingBooking.discountPercent.toFixed(1)}%
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Lieu</label>
                    <input 
                      type="text" 
                      className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-indigo-600 rounded-2xl outline-none font-bold transition-all"
                      value={editingBooking.event?.location || ''}
                      onChange={(e) => setEditingBooking({
                        ...editingBooking, 
                        event: { ...editingBooking.event, location: e.target.value }
                      })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Description</label>
                    <textarea 
                      className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-indigo-600 rounded-2xl outline-none font-bold transition-all h-32"
                      value={editingBooking.event?.description || ''}
                      onChange={(e) => setEditingBooking({
                        ...editingBooking, 
                        event: { ...editingBooking.event, description: e.target.value }
                      })}
                    ></textarea>
                  </div>
                  
                  <button type="submit" className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 mt-4">
                    Enregistrer les modifications
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VendorDashboard;
