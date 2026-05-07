import { useState, useEffect, useContext } from 'react';
import { useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '../../api/api';
import { AuthContext } from '../../context/AuthContext';
import { Link } from 'react-router-dom';
import { Calendar, CreditCard, Clock, CheckCircle, Plus, MapPin, ArrowRight, Star, Sparkles, ShoppingBag, X, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { useFavorites } from '../../context/FavoritesContext';

const ClientDashboard = ({ isAdminView = false }) => {
  const { t } = useLanguage();
  const { user } = useContext(AuthContext);
  const { clientId: adminClientId } = useParams();
  const { favorites, toggleFavorite } = useFavorites();
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isEditingBooking, setIsEditingBooking] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [contractLoadingId, setContractLoadingId] = useState(null);
  const [contractPaths, setContractPaths] = useState({}); // bookingId -> filePath

  // Budget states
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [budgetForm, setBudgetForm] = useState({
    eventType: 'Mariage',
    budget: '',
    eventDate: '',
    guestCount: 50,
    location: ''
  });

  const handleCreateEvent = async () => {
    if (!budgetForm.eventDate || !budgetForm.budget) {
      alert("Veuillez remplir la date et le budget");
      return;
    }
    
    setGenerating(true);
    try {
      // 1. Create the event
      const eventPayload = {
        ...budgetForm,
        client: { id: user.id }
      };
      const eventRes = await api.post('/events', eventPayload);
      const newEvent = eventRes.data;
      
      // 2. Generate packages for this event
      const packagesRes = await api.post(`/events/${newEvent.id}/generate-packages`);
      
      // 3. Update local state
      const eventWithPackages = { ...newEvent, packages: packagesRes.data };
      setEvents(prev => [eventWithPackages, ...prev]);
      setSelectedEvent(eventWithPackages);
      setShowBudgetModal(false);
      
      // Reset form
      setBudgetForm({
        eventType: 'Mariage',
        budget: '',
        eventDate: '',
        guestCount: 50,
        location: ''
      });
    } catch (error) {
      console.error('Error generating event', error);
      alert("Une erreur est survenue lors de la génération de l'événement.");
    } finally {
      setGenerating(false);
    }
  };

  const [checkingAvailability, setCheckingAvailability] = useState(null); // { vendorId, date }
  const [availabilityResult, setAvailabilityResult] = useState(null);

  const checkAvailability = async (vendorId, date) => {
    try {
      setCheckingAvailability({ vendorId, date });
      // Use the vendors endpoint which is accessible to clients too
      const res = await api.get(`/vendors/${vendorId}/calendar`);
      const calendarData = res.data;
      const bookings = calendarData.bookings || [];
      const availabilities = calendarData.availabilities || [];
      
      const isBooked = bookings.some(b => dayjs(b.eventDate || b.event?.eventDate).format('YYYY-MM-DD') === date);
      const isBlocked = availabilities.some(a => dayjs(a.date).format('YYYY-MM-DD') === date && a.status !== 'available');
      
      setAvailabilityResult(isBooked || isBlocked ? 'unavailable' : 'available');
    } catch (error) {
      console.error('Error checking availability', error);
      setAvailabilityResult('error');
    }
  };

  useEffect(() => {
    if (selectedEvent) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedEvent]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const userId = (isAdminView && adminClientId) ? adminClientId : user?.id;
        if (!userId || userId === 'undefined') {
          console.warn('User ID is not defined yet');
          return;
        }

        const [eventsRes, bookingsRes, vendorsRes] = await Promise.all([
          api.get(`/events/my?clientId=${userId}`),
          api.get(`/events/clients/${userId}/calendar`),
          api.get('/vendors')
        ]);
        setEvents(eventsRes.data);
        setBookings(bookingsRes.data);
        setVendors(vendorsRes.data);
      } catch (error) {
        console.error('Error fetching client data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, isAdminView, adminClientId]);

  const favoriteVendors = vendors.filter(v => favorites.includes(v.id));

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm("Voulez-vous vraiment supprimer définitivement votre réservation ?")) return;
    try {
      await api.delete(`/vendors/bookings/${bookingId}`);
      setBookings(bookings.filter(b => b.id !== bookingId));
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
      setIsEditingBooking(false);
      alert('Réservation mise à jour');
    } catch (error) {
      console.error('Error updating booking', error);
      alert('Échec de la modification');
    }
  };

  const handleGenerateContract = async (bookingId) => {
    try {
      setContractLoadingId(bookingId);
      const res = await api.post(`/clients/bookings/${bookingId}/contract`);
      const { filePath } = res.data || {};
      setContractPaths(prev => ({ ...prev, [bookingId]: filePath }));
      alert(`Contrat généré dans: ${filePath}`);
    } catch (e) {
      console.error('Error generating contract', e);
      alert("Impossible de générer le contrat");
    } finally {
      setContractLoadingId(null);
    }
  };

  const handleOpenContract = async (bookingId) => {
    try {
      setContractLoadingId(bookingId);
      const res = await api.get(`/clients/bookings/${bookingId}/contract`);
      const { filePath } = res.data || {};
      if (filePath) {
        setContractPaths(prev => ({ ...prev, [bookingId]: filePath }));
        // We can't open a local OS path in browser; show it to the user
        alert(`Chemin du contrat: ${filePath}`);
      } else {
        alert('Aucun contrat trouvé. Générez-le d\'abord.');
      }
    } catch (e) {
      console.error('Error getting contract', e);
      alert('Erreur lors de la récupération du contrat');
    } finally {
      setContractLoadingId(null);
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

  return (
    <div className="bg-gray-50/50 min-h-screen pt-24 pb-20 w-full overflow-x-hidden text-gray-900">
      <div className="w-full px-6 md:px-12 text-left">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8">
          <div>
            <span className="inline-block px-4 py-1.5 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-[0.2em] rounded-full mb-4">
               {t('roles.client')} Panel
            </span>
            <h1 className="text-4xl md:text-6xl font-black text-gray-900 tracking-tighter leading-none">{t('nav.dashboard')}</h1>
            <p className="text-gray-500 font-medium mt-4 max-w-xl text-lg">Gérez vos événements et suivez vos réservations en temps réel avec Eventora.</p>
          </div>
          <button 
            onClick={() => setShowBudgetModal(true)}
            className="w-full md:w-auto bg-gray-900 text-white px-10 py-5 rounded-[1.5rem] font-black flex items-center justify-center gap-3 shadow-2xl shadow-gray-200 hover:bg-indigo-600 transition-all hover:scale-105 active:scale-95"
          >
            <Plus size={24} /> {t('budget.createEvent')}
          </button>
        </header>

        {/* Quick links for profile and payments */}
        <div className="flex flex-wrap gap-3 mb-10">
          <Link to="/client/profile" className="px-5 py-3 rounded-xl bg-white border border-gray-100 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 font-black text-xs uppercase tracking-widest shadow-sm">Profil</Link>
          <Link to="/client/payments" className="px-5 py-3 rounded-xl bg-white border border-gray-100 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 font-black text-xs uppercase tracking-widest shadow-sm">Paiements</Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6 group hover:shadow-2xl transition-all duration-500"
           >
              <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                <Calendar size={32} />
              </div>
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('hero.eventsCount')}</p>
                <p className="text-3xl font-black text-gray-900 tracking-tighter">{events.length}</p>
              </div>
           </motion.div>
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: 0.1 }}
             className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6 group hover:shadow-2xl transition-all duration-500"
           >
              <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                <CheckCircle size={32} />
              </div>
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('budget.bookings')}</p>
                <p className="text-3xl font-black text-gray-900 tracking-tighter">{bookings.length}</p>
              </div>
           </motion.div>
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: 0.2 }}
             className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6 group hover:shadow-2xl transition-all duration-500"
           >
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                <ShoppingBag size={32} />
              </div>
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('budget.expenses')}</p>
                <p className="text-3xl font-black text-gray-900 tracking-tighter">{bookings.reduce((acc, b) => acc + (b.totalAmount || 0), 0)}€</p>
              </div>
           </motion.div>
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: 0.3 }}
             className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6 group hover:shadow-2xl transition-all duration-500"
           >
              <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-600 group-hover:scale-110 transition-transform">
                <Clock size={32} />
              </div>
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('budget.pending')}</p>
                <p className="text-3xl font-black text-gray-900 tracking-tighter">{bookings.filter(b => b.status === 'PENDING').length}</p>
              </div>
           </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Events Section */}
          <div className="lg:col-span-2 space-y-8">
            <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3">
              <Calendar className="text-indigo-600" size={28} /> {t('budget.myEvents')}
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {events.length === 0 && (
                <div className="col-span-full py-16 md:py-20 bg-white rounded-3xl border-2 border-dashed border-gray-100 text-center">
                  <Calendar size={48} className="mx-auto text-gray-200 mb-4" />
                  <p className="text-gray-400 font-bold uppercase tracking-widest text-sm px-4">{t('budget.noEvents')}</p>
                </div>
              )}
              {events.map((event, idx) => (
                <motion.div 
                  key={event.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-gray-100 hover:shadow-xl transition-all group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-bl-full -mr-8 -mt-8 group-hover:bg-indigo-600 transition-colors" />
                  
                  <div className="relative z-10 text-left">
                    <div className="flex justify-between items-start mb-6">
                      <div className="bg-indigo-50 text-indigo-600 p-3 rounded-2xl group-hover:bg-white transition-colors">
                        <Star size={24} className="fill-current" />
                      </div>
                      <span className="text-xs font-black text-gray-400 uppercase tracking-widest">
                        {new Date(event.eventDate).toLocaleDateString(t('nav.lang') === 'ar' ? 'ar-SA' : 'fr-FR', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                    
                    <h3 className="text-2xl font-black text-gray-900 mb-2">{event.eventType}</h3>
                    <div className="flex items-center text-gray-500 font-medium text-sm gap-2 mb-8">
                      <MapPin size={16} className="text-indigo-400" /> {event.location}
                    </div>
                    
                    <div className="flex gap-4">
                      <button 
                        onClick={() => setSelectedEvent(event)}
                        className="text-sm font-black text-indigo-600 hover:underline flex items-center gap-1"
                      >
                        {t('budget.viewPackages')} <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Bookings Sidebar */}
          <div className="space-y-8 text-left">
            <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3">
              <Heart className="text-pink-500" size={28} /> {t('common.favorites')}
            </h2>
            
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 space-y-6">
              {favoriteVendors.length === 0 && (
                <div className="py-10 text-center space-y-4">
                  <Heart size={40} className="mx-auto text-gray-200" />
                  <p className="text-gray-400 font-bold text-sm uppercase tracking-widest">{t('common.noFavorites')}</p>
                </div>
              )}
              {favoriteVendors.map((vendor) => (
                <div key={vendor.id} className="group relative flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-transparent hover:border-pink-100 transition-all">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-200 flex-shrink-0">
                    <img 
                      src={vendor.services?.[0]?.images?.[0] || 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=400&auto=format&fit=crop'} 
                      alt={vendor.businessName}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-black text-gray-900 text-sm truncate">{vendor.businessName}</h4>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{vendor.category}</p>
                    <div className="flex items-center gap-1 mt-1 text-yellow-500">
                      <Star size={10} fill="currentColor" />
                      <span className="text-[10px] font-black">{vendor.rating || '4.8'}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Link 
                      to={`/vendor/${vendor.id}`}
                      className="p-2 bg-white rounded-lg text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all shadow-sm border border-gray-100"
                    >
                      <ArrowRight size={16} />
                    </Link>
                    <button 
                      onClick={() => toggleFavorite(vendor.id)}
                      className="p-2 bg-white rounded-lg text-pink-500 hover:bg-pink-500 hover:text-white transition-all shadow-sm border border-gray-100"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <h2 className="text-2xl font-black text-gray-900 flex items-center gap-3">
              <Clock className="text-indigo-600" size={28} /> {t('budget.bookings')}
            </h2>
            
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 space-y-6">
              {bookings.length === 0 && <p className="text-gray-400 text-center font-bold text-sm py-10 uppercase tracking-widest">{t('budget.noBookings')}</p>}
              {bookings.map((booking, idx) => (
                <div key={booking.id} className="flex flex-col gap-4 p-5 bg-gray-50 rounded-2xl border border-transparent hover:border-indigo-100 transition-all">
                  <div className="flex justify-between items-center">
                    <span className="font-black text-gray-900 text-sm">{booking.vendor?.businessName || 'Prestataire'}</span>
                    <span className={`text-[10px] px-2 py-1 rounded-md font-black uppercase tracking-widest ${
                      booking.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'
                    }`}>
                      {booking.status}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-end">
                    <div className="space-y-1">
                       <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                          <CreditCard size={14} /> {t('common.total')}: <span className="text-gray-900">{booking.totalAmount}€</span>
                       </div>
                       <div className="flex items-center gap-2 text-xs font-bold text-emerald-500">
                          <CheckCircle size={14} /> {t('common.payment')}: <span>{booking.paidAmount}€</span>
                       </div>
                    </div>
                    <div className="flex gap-2 flex-wrap justify-end">
                      <button 
                        onClick={() => {
                          setEditingBooking({...booking});
                          setIsEditingBooking(true);
                        }}
                        className="text-[10px] font-black uppercase tracking-widest bg-indigo-50 text-indigo-600 px-3 py-2 rounded-xl border border-transparent hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                      >
                        {t('budget.manage')}
                      </button>
                      <button
                        onClick={() => handleGenerateContract(booking.id)}
                        disabled={contractLoadingId === booking.id}
                        className="text-[10px] font-black uppercase tracking-widest bg-green-50 text-green-600 px-3 py-2 rounded-xl border border-transparent hover:bg-green-600 hover:text-white transition-all shadow-sm disabled:opacity-60"
                      >
                        {contractLoadingId === booking.id ? 'Génération...' : 'Générer Contrat'}
                      </button>
                      <button
                        onClick={() => handleOpenContract(booking.id)}
                        disabled={contractLoadingId === booking.id}
                        className="text-[10px] font-black uppercase tracking-widest bg-gray-50 text-gray-700 px-3 py-2 rounded-xl border border-transparent hover:bg-gray-900 hover:text-white transition-all shadow-sm disabled:opacity-60"
                      >
                        Ouvrir Contrat
                      </button>
                      <button 
                        onClick={() => handleDeleteBooking(booking.id)}
                        className="text-[10px] font-black uppercase tracking-widest bg-red-50 text-red-600 px-3 py-2 rounded-xl border border-transparent hover:bg-red-600 hover:text-white transition-all shadow-sm"
                      >
                        {t('common.delete')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              
              <button className="w-full py-4 bg-gray-900 text-white rounded-2xl font-black text-sm hover:bg-indigo-600 transition-all mt-4">
                 {t('cart.exploreBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Mode Modal */}
      <AnimatePresence mode="wait">
        {showBudgetModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-xl my-auto overflow-hidden relative border border-white/20"
            >
              <div className="p-8 md:p-12 max-h-[90vh] overflow-y-auto custom-scrollbar text-left">
                <button 
                  onClick={() => setShowBudgetModal(false)} 
                  className="absolute top-8 right-8 p-3 bg-gray-50 hover:bg-gray-100 rounded-2xl text-gray-400 hover:text-gray-900 transition-all z-10 group"
                >
                  <X size={20} className="group-hover:rotate-90 transition-all duration-300" />
                </button>
                
                <div className="flex items-center gap-6 mb-10">
                  <div className="p-4 bg-indigo-50 rounded-[1.5rem] text-indigo-600 shadow-sm shadow-indigo-100">
                    <Sparkles size={32} />
                  </div>
                  <div>
                    <h2 className="text-4xl font-black text-gray-900 leading-tight tracking-tight">{t('budget.title').split(' ')[0]} <span className="text-indigo-600">{t('budget.title').split(' ')[1]}</span></h2>
                    <p className="text-gray-500 font-medium mt-1">{t('budget.subtitle')}</p>
                  </div>
                </div>
                
                <p className="text-gray-500 font-medium mb-10 leading-relaxed text-lg">
                  Laissez notre assistant générer votre événement complet en fonction de votre budget. 
                  Nous sélectionnerons les meilleurs prestataires disponibles.
                </p>

                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{t('budget.eventType')}</label>
                      <select 
                        value={budgetForm.eventType}
                        onChange={(e) => setBudgetForm({...budgetForm, eventType: e.target.value})}
                        className="w-full bg-gray-50 border-2 border-transparent focus:bg-white focus:border-indigo-600 rounded-[1.25rem] p-5 outline-none font-bold text-gray-700 transition-all appearance-none cursor-pointer"
                      >
                        <option>Mariage</option>
                        <option>Anniversaire</option>
                        <option>Conférence</option>
                        <option>Soutenance</option>
                        <option>Événement d'entreprise</option>
                        <option>Autre</option>
                      </select>
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{t('common.budget')} (€)</label>
                      <input 
                        type="number" 
                        value={budgetForm.budget}
                        onChange={(e) => setBudgetForm({...budgetForm, budget: e.target.value})}
                        className="w-full bg-gray-50 border-2 border-transparent focus:bg-white focus:border-indigo-600 rounded-[1.25rem] p-5 outline-none font-bold text-gray-700 transition-all"
                        placeholder="Ex: 5000"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{t('common.date')}</label>
                      <input 
                        type="date" 
                        value={budgetForm.eventDate}
                        onChange={(e) => setBudgetForm({...budgetForm, eventDate: e.target.value})}
                        className="w-full bg-gray-50 border-2 border-transparent focus:bg-white focus:border-indigo-600 rounded-[1.25rem] p-5 outline-none font-bold text-gray-700 transition-all cursor-pointer"
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">Lieu</label>
                      <input 
                        type="text" 
                        value={budgetForm.location}
                        onChange={(e) => setBudgetForm({...budgetForm, location: e.target.value})}
                        className="w-full bg-gray-50 border-2 border-transparent focus:bg-white focus:border-indigo-600 rounded-[1.25rem] p-5 outline-none font-bold text-gray-700 transition-all"
                        placeholder="Ex: Paris, Salle des fêtes..."
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">{t('common.guests')}</label>
                    <input 
                      type="number" 
                      value={budgetForm.guestCount}
                      onChange={(e) => setBudgetForm({...budgetForm, guestCount: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-transparent focus:bg-white focus:border-indigo-600 rounded-[1.25rem] p-5 outline-none font-bold text-gray-700 transition-all"
                      placeholder="Nombre d'invités"
                    />
                  </div>

                  <button 
                    onClick={handleCreateEvent}
                    disabled={generating}
                    className="w-full py-6 bg-indigo-600 text-white rounded-[1.5rem] font-black text-xl hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-100 flex items-center justify-center gap-4 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                  >
                    {generating ? (
                      <>
                        <motion.div 
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                          className="w-6 h-6 border-3 border-white border-t-transparent rounded-full"
                        />
                        {t('budget.generating')}
                      </>
                    ) : (
                      <>{t('budget.createEvent')} <ArrowRight size={24} /></>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Event Packages Modal */}
      <AnimatePresence mode="wait">
        {selectedEvent && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[3rem] shadow-2xl w-full max-w-6xl my-auto overflow-hidden relative border border-white/20"
            >
              <div className="p-8 md:p-12 max-h-[90vh] overflow-y-auto custom-scrollbar text-left">
                <div className="flex justify-between items-center mb-12 sticky top-0 bg-white/80 backdrop-blur-md z-10 pb-6 border-b border-gray-100">
                  <div>
                    <h2 className="text-4xl font-black text-gray-900 tracking-tight leading-tight">{selectedEvent.eventType} <span className="text-indigo-600">{t('budget.availablePackages').split(' ')[1]}</span></h2>
                    <p className="text-gray-500 font-bold mt-2 uppercase tracking-[0.2em] text-[10px] bg-gray-50 px-3 py-1 rounded-full inline-block">{selectedEvent.location} • {new Date(selectedEvent.eventDate).toLocaleDateString(t('nav.lang') === 'ar' ? 'ar-SA' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedEvent(null)} 
                    className="p-4 bg-gray-50 hover:bg-gray-100 rounded-[1.25rem] text-gray-400 hover:text-gray-900 transition-all group"
                  >
                    <X size={24} className="group-hover:rotate-90 transition-all duration-300" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                  {selectedEvent.packages?.map((pkg, pIdx) => (
                    <motion.div 
                      key={pkg.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: pIdx * 0.1 }}
                      className={`relative p-10 rounded-[2.5rem] border-2 transition-all flex flex-col h-full group ${
                        pkg.tier?.toLowerCase() === 'premium' 
                          ? 'border-indigo-600 shadow-2xl shadow-indigo-100 bg-indigo-50/20 scale-[1.02] z-10' 
                          : 'border-gray-100 hover:border-indigo-100 bg-white hover:shadow-xl hover:shadow-gray-100'
                      }`}
                    >
                      {pkg.tier?.toLowerCase() === 'premium' && (
                        <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-indigo-600 text-white px-8 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-2 shadow-xl shadow-indigo-200">
                          <Sparkles size={14} /> {t('budget.recommended')}
                        </div>
                      )}
                      
                      <div className="mb-10 text-left">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 mb-2 block">{pkg.tier}</span>
                        <h3 className="text-3xl font-black text-gray-900 mb-4 tracking-tight leading-none group-hover:text-indigo-600 transition-colors">{pkg.name}</h3>
                        <div className="flex items-baseline gap-3">
                          <span className="text-5xl font-black text-gray-900 tracking-tighter">{pkg.finalPrice}€</span>
                          <span className="text-gray-400 font-bold line-through text-lg opacity-50">{pkg.totalPrice}€</span>
                        </div>
                        <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-widest mt-4">
                          <CheckCircle size={14} /> -{pkg.discountPercent}% {t('budget.discount')}
                        </div>
                      </div>

                      <div className="space-y-6 flex-1 mb-12">
                        {pkg.items?.map((item, iIdx) => (
                          <div key={iIdx} className="flex items-center gap-5 group/item">
                            <div className="w-12 h-12 rounded-[1rem] bg-indigo-50 flex items-center justify-center shrink-0 group-hover/item:scale-110 transition-transform">
                               <CheckCircle size={22} className="text-indigo-600" />
                            </div>
                            <div className="text-left flex-1">
                               <p className="text-base font-black text-gray-900 leading-tight">{item.service?.name}</p>
                               <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.1em] mt-0.5">{item.vendor?.businessName}</p>
                            </div>
                            <button 
                              onClick={() => checkAvailability(item.vendor?.id, selectedEvent.eventDate)}
                              className="px-4 py-2 bg-gray-50 hover:bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                            >
                              Vérifier Dispo
                            </button>
                          </div>
                        ))}
                      </div>

                      {checkingAvailability && availabilityResult && (
                         <div className={`mb-6 p-4 rounded-2xl text-xs font-black uppercase tracking-widest text-center animate-in fade-in slide-in-from-top-2 duration-300 ${
                           availabilityResult === 'available' ? 'bg-emerald-50 text-emerald-600' : 
                           availabilityResult === 'unavailable' ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-600'
                         }`}>
                           {availabilityResult === 'available' ? '✓ Disponible pour cette date' : 
                            availabilityResult === 'unavailable' ? '✗ Indisponible ou déjà réservé' : 'Erreur de vérification'}
                           <button onClick={() => setAvailabilityResult(null)} className="ml-2 underline">OK</button>
                         </div>
                      )}

                      <button 
                        onClick={async () => {
                          if (window.confirm(t('common.confirm'))) {
                            try {
                              await api.post(`/events/packages/${pkg.id}/book`);
                              alert(t('budget.bookSuccess'));
                              setSelectedEvent(null);
                              const userId = (isAdminView && adminClientId) ? adminClientId : user?.id;
                              const [eventsRes, bookingsRes] = await Promise.all([
                                api.get(`/events/my?clientId=${userId}`),
                                api.get(`/events/clients/${userId}/calendar`)
                              ]);
                              setEvents(eventsRes.data);
                              setBookings(bookingsRes.data);
                            } catch (error) {
                              alert(t('budget.bookError'));
                            }
                          }
                        }}
                        className={`w-full py-5 rounded-[1.25rem] font-black text-lg transition-all flex items-center justify-center gap-4 active:scale-[0.98] ${
                          pkg.tier?.toLowerCase() === 'premium' 
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl shadow-indigo-100' 
                            : 'bg-gray-900 text-white hover:bg-gray-800 shadow-xl shadow-gray-100'
                        }`}
                      >
                        {t('budget.bookNow')} <ArrowRight size={22} />
                      </button>
                    </motion.div>
                  ))}
                </div>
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
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[40px] w-full max-w-lg overflow-hidden shadow-2xl relative"
            >
              <div className="p-10">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-black text-gray-900">Modifier Ma Réservation</h3>
                  <button onClick={() => setIsEditingBooking(false)} className="p-3 bg-gray-100 rounded-2xl text-gray-400 hover:text-gray-900 transition-all"><X size={24} /></button>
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
                  
                  <button type="submit" className="w-full py-5 bg-gray-900 text-white rounded-2xl font-black text-lg hover:bg-indigo-600 transition-all shadow-xl shadow-indigo-100 mt-4">
                    Mettre à jour ma réservation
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

export default ClientDashboard;
