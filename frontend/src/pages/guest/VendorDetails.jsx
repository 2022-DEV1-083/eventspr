import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/api';
import { Star, MapPin, Phone, Mail, Image as ImageIcon, CheckCircle2, ShoppingBag, ArrowLeft, ArrowRight, Loader2, Heart, Calendar, Clock, ChevronLeft, ChevronRight, X as XIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoritesContext';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import 'dayjs/locale/ar';

const VendorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { addToCart, cart } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();
  const [vendor, setVendor] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [reviews, setReviews] = useState([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [canReview, setCanReview] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [currentDate, setCurrentDate] = useState(dayjs());
  const [availabilities, setAvailabilities] = useState([]);
  const [bookedDates, setBookedDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [showReasonDate, setShowReasonDate] = useState(null);
  const user = JSON.parse(localStorage.getItem('user'));

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!newReview.comment.trim() || !user) return;
    setSubmittingReview(true);
    try {
      const response = await api.post(`/reviews/vendor/${id}?clientId=${user.id}`, {
        rating: newReview.rating,
        comment: newReview.comment
      });
      setReviews([response.data, ...reviews]);
      setNewReview({ rating: 5, comment: '' });
      setShowReviewForm(false);
      setCanReview(false); // Already reviewed
    } catch (err) {
      console.error('Error adding review', err);
      alert(err.response?.data || 'Failed to add review');
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vendorRes, servicesRes, reviewsRes, availRes, calRes] = await Promise.all([
          api.get(`/vendors/${id}`),
          api.get(`/vendors/${id}/services`),
          api.get(`/reviews/vendor/${id}`),
          api.get(`/vendors/${id}/availabilities`),
          api.get(`/vendors/${id}/calendar`)
        ]);
        setVendor(vendorRes.data);
        setServices(servicesRes.data);
        setReviews(reviewsRes.data);
        setAvailabilities(availRes.data);
        const booked = (calRes.data?.bookings || []).map(b => dayjs(b.bookingDate).format('YYYY-MM-DD'));
        setBookedDates(booked);

        if (user && user.roles?.some(r => (typeof r === 'string' ? r : r.name).includes('CLIENT'))) {
          const canReviewRes = await api.get(`/reviews/can-review?clientId=${user.id}&vendorId=${id}`);
          setCanReview(canReviewRes.data);
        }
      } catch (err) {
        console.error('Error fetching vendor details', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const daysInMonth = useMemo(() => {
    const startOfMonth = currentDate.startOf('month');
    const endOfMonth = currentDate.endOf('month');
    const days = [];
    for (let i = 0; i < startOfMonth.day(); i++) {
      days.push({ date: startOfMonth.subtract(startOfMonth.day() - i, 'day'), currentMonth: false });
    }
    for (let i = 1; i <= currentDate.daysInMonth(); i++) {
      days.push({ date: currentDate.date(i), currentMonth: true });
    }
    return days;
  }, [currentDate]);

  const isDateAvailable = (date) => {
    const dateStr = date.format('YYYY-MM-DD');
    const avail = availabilities.find(a => dayjs(a.date).format('YYYY-MM-DD') === dateStr);
    if (bookedDates.includes(dateStr)) return { available: false, reason: t('budget.booked') };
    if (avail && avail.status !== 'available') return { available: false, reason: avail.reason };
    return { available: true };
  };

  const getTimeSlots = (date) => {
    if (!vendor) return [];
    const start = vendor.workingHourStart || 9;
    const end = vendor.workingHourEnd || 23;
    const slots = [];
    for (let h = start; h < end; h++) {
      slots.push(`${h}:00`);
    }
    return slots;
  };

  const handleSlotToggle = (slot) => {
    setSelectedSlots(prev => {
      if (prev.includes(slot)) {
        return prev.filter(s => s !== slot);
      }
      return [...prev, slot].sort((a, b) => parseInt(a) - parseInt(b));
    });
  };

  const handleBookNow = () => {
    if (!selectedDate || selectedSlots.length === 0) {
      alert("Veuillez sélectionner une date et au moins un créneau horaire.");
      return;
    }
    
    const reservationInfo = {
      date: selectedDate.format('YYYY-MM-DD'),
      slots: selectedSlots,
      vendorId: vendor.id,
      vendorName: vendor.businessName,
      price: vendor.basePrice || 0 // Use basePrice from VendorProfile
    };

    // Add a virtual service representing the booking
    const bookingService = {
      id: `booking-${vendor.id}-${Date.now()}`,
      name: `Réservation - ${vendor.businessName}`,
      description: `Date: ${reservationInfo.date}, Créneaux: ${reservationInfo.slots.join(', ')}`,
      price: reservationInfo.price,
      isBooking: true,
      bookingDetails: reservationInfo
    };

    addToCart(bookingService, vendor);
    navigate('/checkout');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 pt-24">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 pt-24 px-6 text-center">
        <h2 className="text-3xl font-black text-gray-900 mb-4">{t('common.noVendors')}</h2>
        <button onClick={() => navigate('/guest')} className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black">{t('common.back')}</button>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-6 md:px-12 text-left">
        {/* Navigation / Actions */}
        <div className="flex justify-between items-center mb-8">
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-500 font-black uppercase tracking-widest text-[10px] hover:text-indigo-600 transition-colors"
          >
            <ArrowLeft size={16} /> {t('common.back')}
          </button>
          <div className="flex gap-4">
             <motion.button 
               whileHover={{ scale: 1.05 }}
               whileActive={{ scale: 0.95 }}
               onClick={() => toggleFavorite(vendor.id)}
               className={`relative p-4 rounded-2xl group transition-all border shadow-xl ${
                 isFavorite(vendor.id) 
                   ? 'bg-pink-500 text-white border-pink-400' 
                   : 'bg-white text-gray-400 hover:text-pink-500 border-gray-100'
               }`}
             >
               <Heart size={24} fill={isFavorite(vendor.id) ? "currentColor" : "none"} />
             </motion.button>
             <Link to="/checkout" className="relative bg-white shadow-xl shadow-indigo-100/50 p-4 rounded-2xl group transition-all hover:scale-105 active:scale-95 border border-gray-100">
               <ShoppingBag className="text-gray-900 group-hover:text-indigo-600 transition-colors" size={24} />
               {cart.length > 0 && (
                 <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-black w-6 h-6 rounded-full flex items-center justify-center shadow-lg">
                   {cart.length}
                 </span>
               )}
             </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Info & Portfolio */}
          <div className="lg:col-span-2 space-y-8">
            <header className="bg-white p-8 md:p-12 rounded-[2.5rem] shadow-xl shadow-indigo-100/20 border border-gray-50 overflow-hidden relative">
               <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/2" />
               
               <div className="relative z-10">
                 <div className="flex flex-wrap items-center gap-4 mb-6">
                    <span className="bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full">
                      {vendor.category}
                    </span>
                    <div className="flex items-center gap-1.5 bg-yellow-50 text-yellow-600 text-[10px] font-black px-4 py-1.5 rounded-full">
                      <Star size={12} className="fill-yellow-600" /> {vendor.rating || '4.5'} ({vendor.reviewCount || 0} {t('common.reviews')})
                    </div>
                 </div>
                 
                 <h1 className="text-5xl md:text-6xl font-black text-gray-900 tracking-tighter mb-6 leading-tight">
                   {vendor.businessName}
                 </h1>
                 
                 <div className="flex flex-wrap gap-8">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400">
                        <MapPin size={20} />
                      </div>
                      <span className="text-sm font-bold text-gray-600">{vendor.location || 'Paris, France'}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400">
                        <Phone size={20} />
                      </div>
                      <span className="text-sm font-bold text-gray-600">{vendor.phoneNumber || '+33 6 12 34 56 78'}</span>
                    </div>
                 </div>
               </div>
            </header>

            {/* Calendrier de Disponibilité */}
            <div className="bg-white p-8 md:p-10 rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
               <div className="flex justify-between items-center mb-10">
                  <div>
                    <h3 className="text-2xl font-black text-gray-900 tracking-tight">Disponibilités</h3>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-1">Consultez le calendrier</p>
                  </div>
                  <div className="flex items-center gap-4 bg-gray-50 p-2 rounded-2xl">
                    <button 
                      onClick={() => setCurrentDate(currentDate.subtract(1, 'month'))}
                      className="p-3 hover:bg-white rounded-xl transition-all hover:shadow-sm text-gray-400 hover:text-indigo-600"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <span className="text-xs font-black uppercase tracking-widest text-gray-900 min-w-[120px] text-center italic">
                      {currentDate.format('MMMM YYYY')}
                    </span>
                    <button 
                      onClick={() => setCurrentDate(currentDate.add(1, 'month'))}
                      className="p-3 hover:bg-white rounded-xl transition-all hover:shadow-sm text-gray-400 hover:text-indigo-600"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
               </div>

               <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map(d => (
                    <div key={d} className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 py-2">{d}</div>
                  ))}
               </div>

               <div className="grid grid-cols-7 gap-2">
                  {daysInMonth.map((day, idx) => {
                    const availInfo = isDateAvailable(day.date);
                    const isAvail = availInfo.available;
                    const isSelected = selectedDate && day.date.isSame(selectedDate, 'day');
                    const isPast = day.date.isBefore(dayjs(), 'day');
                    
                    return (
                      <div className="relative group/date">
                        <button
                          key={idx}
                          onClick={() => {
                            if (!day.currentMonth || isPast) return;
                            if (isAvail) {
                              setSelectedDate(day.date);
                              setSelectedSlots([]); 
                              setShowReasonDate(null);
                            } else {
                              setShowReasonDate(day.date);
                              setSelectedDate(null);
                            }
                          }}
                          className={`
                            aspect-square rounded-2xl flex flex-col items-center justify-center gap-1 transition-all relative w-full
                            ${!day.currentMonth ? 'opacity-0 pointer-events-none' : ''}
                            ${isPast ? 'bg-gray-50 text-gray-300 cursor-not-allowed opacity-50' : ''}
                            ${!isAvail && day.currentMonth && !isPast ? 'bg-red-50 text-red-300 hover:bg-red-100' : ''}
                            ${isAvail && day.currentMonth && !isPast ? 'bg-white border border-gray-100 hover:border-emerald-500 hover:shadow-lg' : ''}
                            ${isSelected ? 'bg-emerald-500 !border-emerald-500 !text-white shadow-xl shadow-emerald-100' : ''}
                          `}
                        >
                          <span className="text-sm font-black">{day.date.date()}</span>
                          {isAvail && day.currentMonth && !isPast && !isSelected && (
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                          )}
                          {!isAvail && day.currentMonth && !isPast && (
                            <div className="flex flex-col items-center">
                              <XIcon size={12} className="text-red-300" />
                            </div>
                          )}
                        </button>
                        
                        {/* Custom Tooltip on Hover */}
                        {day.currentMonth && !isPast && availInfo.reason && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-[10px] font-bold rounded-xl opacity-0 group-hover/date:opacity-100 transition-opacity pointer-events-none z-50 whitespace-nowrap shadow-xl">
                            {availInfo.reason}
                            <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-gray-900" />
                          </div>
                        )}
                      </div>
                    );
                  })}
               </div>

               <AnimatePresence>
                  {showReasonDate && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="mt-6 p-6 bg-red-50 border border-red-100 rounded-[2rem] flex flex-col items-center text-center gap-4 shadow-sm"
                    >
                      <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-red-500 shadow-sm">
                        <XIcon size={24} />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-red-600 uppercase tracking-widest mb-1">Date Indisponible</h4>
                        <p className="text-xs text-red-400 font-bold mb-3">{showReasonDate.format('DD MMMM YYYY')}</p>
                        {isDateAvailable(showReasonDate).reason ? (
                          <p className="bg-white px-6 py-3 rounded-xl text-sm font-black text-gray-700 italic shadow-sm">
                            "{isDateAvailable(showReasonDate).reason}"
                          </p>
                        ) : (
                          <p className="text-sm font-bold text-red-400">Le prestataire n'est pas disponible à cette date.</p>
                        )}
                      </div>
                      <button 
                        onClick={() => setShowReasonDate(null)}
                        className="text-[10px] font-black uppercase tracking-[0.2em] text-red-400 hover:text-red-600 transition-colors mt-2"
                      >
                        Fermer
                      </button>
                    </motion.div>
                  )}

                  {selectedDate && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-10 pt-10 border-t border-gray-100 overflow-hidden"
                    >
                      <div className="flex items-center gap-4 mb-8">
                         <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                           <Clock size={24} />
                         </div>
                         <div>
                            <h4 className="text-lg font-black text-gray-900 tracking-tight">Slots disponibles</h4>
                            <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">{selectedDate.format('DD MMMM YYYY')}</p>
                         </div>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4">
                        {getTimeSlots(selectedDate).map(slot => (
                          <button 
                            key={slot}
                            onClick={() => handleSlotToggle(slot)}
                            className={`py-4 rounded-2xl text-xs font-black transition-all hover:shadow-lg active:scale-95 ${
                              selectedSlots.includes(slot)
                                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-100'
                                : 'bg-gray-50 hover:bg-emerald-50 text-gray-600 hover:text-emerald-600'
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>

                      {selectedSlots.length > 0 && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-8 flex justify-end"
                        >
                          <button
                            onClick={handleBookNow}
                            className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center gap-3"
                          >
                            Confirm Reservation <ChevronRight size={18} />
                          </button>
                        </motion.div>
                      )}
                    </motion.div>
                  )}
               </AnimatePresence>
            </div>

            {/* Tabs */}
            <div className="space-y-6">
               <div className="flex gap-4 p-1 bg-white rounded-2xl shadow-sm border border-gray-100 w-fit">
                  {[
                    { id: 'overview', label: t('common.about') },
                    { id: 'portfolio', label: t('common.portfolio') },
                    { id: 'reviews', label: t('common.reviews') }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                        activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
               </div>

               <AnimatePresence mode="wait">
                  {activeTab === 'overview' && (
                    <motion.div 
                      key="overview"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="bg-white p-8 md:p-10 rounded-[2rem] shadow-sm border border-gray-100"
                    >
                      <h2 className="text-2xl font-black text-gray-900 mb-6">{t('common.about')}</h2>
                      <p className="text-gray-600 leading-relaxed font-medium">
                        {vendor.description || "Ce prestataire d'exception met à votre disposition tout son savoir-faire pour faire de votre événement une réussite totale. Avec des années d'expérience et une passion inégalée, chaque détail est soigné pour surpasser vos attentes."}
                      </p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
                         <div className="bg-indigo-50/50 p-6 rounded-3xl">
                            <h3 className="text-sm font-black text-indigo-900 uppercase tracking-widest mb-4">Points forts</h3>
                            <ul className="space-y-3">
                               {['Ponctualité garantie', 'Matériel haute qualité', 'Service personnalisé', 'Plus de 10 ans d\'expérience'].map((point, i) => (
                                 <li key={i} className="flex items-center gap-3 text-sm font-bold text-indigo-800">
                                   <CheckCircle2 size={18} className="text-indigo-600" /> {point}
                                 </li>
                               ))}
                            </ul>
                         </div>
                         <div className="bg-emerald-50/50 p-6 rounded-3xl">
                            <h3 className="text-sm font-black text-emerald-900 uppercase tracking-widest mb-4">Inclus par défaut</h3>
                            <ul className="space-y-3">
                               {['Consultation initiale', 'Déplacement offert', 'Support 24/7'].map((point, i) => (
                                 <li key={i} className="flex items-center gap-3 text-sm font-bold text-emerald-800">
                                   <CheckCircle2 size={18} className="text-emerald-600" /> {point}
                                 </li>
                               ))}
                            </ul>
                         </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'portfolio' && (
                    <motion.div 
                      key="portfolio"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="grid grid-cols-1 md:grid-cols-2 gap-6"
                    >
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="group relative h-72 rounded-[2rem] overflow-hidden shadow-lg border border-gray-100">
                          <img 
                            src={`https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1000&auto=format&fit=crop&q=80&sig=${i}`} 
                            alt="Work" 
                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-8">
                             <p className="text-white font-black text-xl tracking-tight">Réalisation #{i}</p>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {activeTab === 'reviews' && (
                    <motion.div
                      key="reviews"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="space-y-8"
                    >
                      <div className="flex justify-between items-center mb-8">
                        <h3 className="text-2xl font-black text-gray-900">{t('common.reviews')} ({reviews.length})</h3>
                        {canReview && (
                          <button 
                            onClick={() => setShowReviewForm(!showReviewForm)}
                            className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95"
                          >
                            {showReviewForm ? t('common.cancel') : "Laisser un avis"}
                          </button>
                        )}
                      </div>

                      <AnimatePresence>
                        {showReviewForm && (
                          <motion.form 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            onSubmit={handleAddReview}
                            className="bg-gray-50 p-8 rounded-3xl border border-gray-100 mb-10 space-y-6 overflow-hidden"
                          >
                            <div>
                              <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Note</label>
                              <div className="flex gap-2">
                                {[1,2,3,4,5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setNewReview({...newReview, rating: star})}
                                    className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-all ${
                                      newReview.rating >= star ? 'bg-yellow-50 border-yellow-200 text-yellow-500' : 'bg-white border-gray-100 text-gray-300'
                                    }`}
                                  >
                                    <Star size={24} fill={newReview.rating >= star ? 'currentColor' : 'none'} />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div>
                              <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Commentaire</label>
                              <textarea
                                value={newReview.comment}
                                onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                                placeholder="Partagez votre expérience..."
                                className="w-full bg-white border border-gray-100 rounded-2xl p-4 min-h-[120px] font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                              />
                            </div>
                            <button type="submit" disabled={submittingReview} className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed">
                               {submittingReview ? <Loader2 size={18} className="animate-spin mx-auto" /> : "Envoyer l'avis"}
                            </button>
                          </motion.form>
                        )}
                      </AnimatePresence>

                      <div className="space-y-6 text-left">
                        {reviews.length === 0 ? (
                           <div className="p-12 text-center bg-white rounded-[2rem] border border-gray-100">
                             <p className="text-gray-400 font-medium tracking-tight">Aucun avis pour le moment.</p>
                           </div>
                        ) : reviews.map((review) => (
                          <div key={review.id} className="p-8 bg-white rounded-3xl border border-gray-50 shadow-sm flex flex-col md:flex-row gap-6">
                            <div className="flex-1">
                              <div className="flex justify-between items-start mb-4">
                                <div>
                                  <h4 className="font-black text-gray-900 text-lg mb-1">{review.client?.fullName || review.user || "Utilisateur"}</h4>
                                  <div className="flex items-center gap-1.5 text-yellow-500">
                                    {[1,2,3,4,5].map((s) => (
                                      <Star key={s} size={14} fill={review.rating >= s ? 'currentColor' : 'none'} />
                                    ))}
                                  </div>
                                </div>
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                  {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : review.date}
                                </span>
                              </div>
                              <p className="text-gray-500 font-medium leading-relaxed">{review.comment}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
               </AnimatePresence>
            </div>
          </div>

          {/* Right Column: Services & Selection */}
          <div className="lg:col-span-1 space-y-6">
            <div className="sticky top-32">
              <div className="bg-gray-900 text-white p-8 rounded-[2.5rem] shadow-2xl shadow-indigo-200/50 text-left">
                <div className="flex items-center gap-4 mb-8">
                   <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center">
                     <ShoppingBag size={24} />
                   </div>
                   <h2 className="text-2xl font-black tracking-tight">{t('cart.services')}</h2>
                </div>

                <div className="space-y-4">
                  {services.length === 0 ? (
                    <div className="py-8 text-center bg-white/5 rounded-3xl border border-white/10">
                      <p className="text-gray-400 text-sm font-bold">Aucun service spécifique listé</p>
                      <button className="mt-4 text-xs font-black uppercase text-indigo-400 hover:text-indigo-300">{t('common.contactUs')}</button>
                    </div>
                  ) : (
                    services.map((service) => (
                      <div key={service.id} className="bg-white/5 border border-white/10 p-6 rounded-3xl hover:bg-white/10 transition-colors group">
                        <div className="flex justify-between items-start mb-4">
                           <div>
                             <h4 className="font-black text-lg group-hover:text-indigo-400 transition-colors">{service.name}</h4>
                             <p className="text-gray-400 text-xs mt-1">{service.description}</p>
                           </div>
                           <p className="text-xl font-black text-white">{service.price}€</p>
                        </div>
                        <button 
                          onClick={() => addToCart(service, vendor)}
                          className={`w-full py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all ${
                            cart.find(item => item.id === service.id)
                            ? 'bg-emerald-500 text-white cursor-default'
                            : 'bg-white text-gray-900 hover:bg-indigo-600 hover:text-white active:scale-95'
                          }`}
                        >
                          {cart.find(item => item.id === service.id) ? t('common.inCart') : t('common.addToCart')}
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="mt-12 pt-8 border-t border-white/10">
                     <div className="flex justify-between items-end mb-8">
                       <p className="text-gray-400 font-black uppercase tracking-widest text-[10px]">{t('common.total')}</p>
                       <p className="text-4xl font-black text-indigo-400">{cart.reduce((sum, item) => sum + (item.price || 0), 0)}€</p>
                     </div>
                     <Link to="/checkout" className="w-full bg-indigo-600 py-6 rounded-3xl font-black uppercase tracking-widest text-sm flex items-center justify-center gap-3 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/40 active:scale-95">
                       {t('common.checkout')} <ArrowRight size={20} />
                     </Link>
                  </div>
                )}
              </div>
              
              <div className="mt-6 bg-white p-6 rounded-3xl border border-gray-100 flex items-center gap-4 text-left">
                 <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                   <CheckCircle2 size={24} />
                 </div>
                 <div>
                   <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{t('common.securePayment')}</p>
                   <p className="text-sm font-black text-gray-900 tracking-tight">{t('common.guarantee')}</p>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorDetails;
