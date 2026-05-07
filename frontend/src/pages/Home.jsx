import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import { Search, MapPin, Tag, Star, ArrowRight, Camera, Music, Home as HomeIcon, Cake, Sparkles, X, CheckCircle, Globe, Utensils, Car, Scissors, ShieldCheck, Heart, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';
import { useFavorites } from '../context/FavoritesContext';
import { AuthContext } from '../context/AuthContext';

const CATEGORY_CONFIG = {
  'Photographe': { icon: <Camera size={20} />, translationKey: 'categories.photographer', image: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?q=80&w=1000&auto=format&fit=crop' },
  'Troupe Musicale': { icon: <Music size={20} />, translationKey: 'categories.music', image: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=1000&auto=format&fit=crop' },
  'Salle de Fête': { icon: <HomeIcon size={20} />, translationKey: 'categories.venue', image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?q=80&w=1000&auto=format&fit=crop' },
  'Pâtissier': { icon: <Cake size={20} />, translationKey: 'categories.cake', image: 'https://images.unsplash.com/photo-1578985543417-70f31a19823b?q=80&w=1000&auto=format&fit=crop' },
  'Décoration': { icon: <Sparkles size={20} />, translationKey: 'categories.decoration', image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1000&auto=format&fit=crop' },
  'Traiteur': { icon: <Utensils size={20} />, translationKey: 'categories.catering', image: 'https://images.unsplash.com/photo-1555244162-803834f70033?q=80&w=1000&auto=format&fit=crop' },
  'Location Voiture': { icon: <Car size={20} />, translationKey: 'categories.car', image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?q=80&w=1000&auto=format&fit=crop' },
  'Coiffure & Beauté': { icon: <Scissors size={20} />, translationKey: 'categories.beauty', image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=1000&auto=format&fit=crop' },
};

const Home = () => {
  const { t } = useLanguage();
  const { toggleFavorite, isFavorite } = useFavorites();
  const { user } = useContext(AuthContext);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [sortBy, setSortBy] = useState('recommended');
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const response = await api.get('/vendors');
        setVendors(response.data);
      } catch (err) {
        console.error('Error fetching vendors', err);
      } finally {
        setLoading(false);
      }
    };
    fetchVendors();
  }, []);

  const filteredVendors = Array.isArray(vendors) ? vendors.filter(v => {
    const matchesSearch = (v.businessName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          v.category?.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = !selectedCategory || v.category === selectedCategory;
    const matchesLocation = !locationFilter || v.location?.toLowerCase().includes(locationFilter.toLowerCase());
    
    // Check if any service is below priceMax
    const priceValue = parseFloat(priceMax);
    const matchesPrice = !priceMax || 
      (v.services && v.services.some(s => s.price <= priceValue)) || 
      (v.basePrice && v.basePrice <= priceValue);

    return matchesSearch && matchesCategory && matchesLocation && matchesPrice;
  }).sort((a, b) => {
    if (sortBy === 'price-low') {
      const priceA = a.basePrice || (a.services?.[0]?.price) || 0;
      const priceB = b.basePrice || (b.services?.[0]?.price) || 0;
      return priceA - priceB;
    }
    if (sortBy === 'price-high') {
      const priceA = a.basePrice || (a.services?.[0]?.price) || 0;
      const priceB = b.basePrice || (b.services?.[0]?.price) || 0;
      return priceB - priceA;
    }
    if (sortBy === 'rating') {
      return (b.rating || 0) - (a.rating || 0);
    }
    return 0; // recommended/default
  }) : [];

  const getVendorImage = (vendor) => {
    if (vendor.services && vendor.services.length > 0 && vendor.services[0].images && vendor.services[0].images.length > 0) {
      return vendor.services[0].images[0];
    }
    return CATEGORY_CONFIG[vendor.category]?.image || 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1000&auto=format&fit=crop';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="bg-white min-h-screen pb-20 overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative h-[550px] md:h-[65vh] min-h-[500px] flex items-center justify-center">
        <div className="absolute inset-0 bg-gray-900">
          <motion.img 
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.4 }}
            transition={{ duration: 1.5 }}
            src="https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=2500&auto=format&fit=crop" 
            className="w-full h-full object-cover"
            alt="Hero Background"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-white" />
        </div>

        <div className="relative z-10 text-center px-4 md:px-6 max-w-5xl mx-auto -mt-8 md:-mt-12">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <span className="inline-block px-4 py-1.5 bg-indigo-600/20 backdrop-blur-md border border-indigo-400/30 text-indigo-200 text-[10px] md:text-[12px] font-black uppercase tracking-[0.3em] rounded-full mb-6 md:mb-8">
              {t('hero.tag')}
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-8xl font-black text-white mb-6 md:mb-8 tracking-tighter leading-[0.9] md:leading-none">
              {t('hero.title')}
            </h1>
            <p className="text-sm sm:text-base md:text-2xl text-gray-200 mb-10 md:mb-14 max-w-3xl mx-auto font-medium leading-relaxed opacity-90 px-4">
              {t('hero.subtitle')}
            </p>
          </motion.div>
          
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="w-full max-w-5xl mx-auto bg-white/90 md:bg-white/80 backdrop-blur-xl rounded-[2rem] md:rounded-[3rem] p-2 md:p-3 shadow-2xl shadow-indigo-900/40 border border-white/40"
          >
            <div className="flex flex-col md:flex-row items-center gap-0 md:gap-1">
              {/* Catégories Filter */}
              <div className="relative flex-1 w-full border-b md:border-b-0 md:border-r border-gray-100">
                <button 
                  onClick={() => setIsCategoryMenuOpen(!isCategoryMenuOpen)}
                  className="w-full flex items-center px-4 h-12 md:h-14 bg-transparent text-left group transition-all"
                >
                  <Tag className="text-indigo-600 mr-3 shrink-0" size={18} />
                  <span className={`flex-1 text-sm md:text-base font-bold truncate ${selectedCategory ? 'text-gray-900' : 'text-gray-400'}`}>
                    {selectedCategory ? t(CATEGORY_CONFIG[selectedCategory]?.translationKey) : t('common.filterBy')}
                  </span>
                  <ArrowRight size={14} className={`text-gray-300 transition-transform ${isCategoryMenuOpen ? 'rotate-90' : 'rotate-0'}`} />
                </button>

                <AnimatePresence>
                  {isCategoryMenuOpen && (
                    <motion.div 
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 5 }}
                      className="absolute top-full left-0 mt-2 w-full md:min-w-[280px] bg-white rounded-2xl shadow-2xl border border-gray-100 p-2 z-[100] max-h-[60vh] md:max-h-[400px] overflow-y-auto ring-1 ring-black/5"
                    >
                      <button 
                        onClick={() => { setSelectedCategory(null); setIsCategoryMenuOpen(false); }}
                        className={`w-full text-left px-4 py-3 text-xs md:text-sm font-bold rounded-xl transition-all mb-1 flex items-center justify-between group ${!selectedCategory ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
                      >
                        <div className="flex items-center gap-3">
                          <Globe size={18} className="opacity-70 group-hover:scale-110 transition-transform" />
                          <span>{t('hero.viewAll')}</span>
                        </div>
                        {!selectedCategory && <CheckCircle size={16} className="text-indigo-600" />}
                      </button>
                      
                      <div className="px-3 py-2 text-[10px] font-black uppercase tracking-widest text-gray-400 border-t border-gray-50 mt-1">
                        {t('common.filterBy')}
                      </div>

                      {Object.entries(CATEGORY_CONFIG).map(([name, config]) => (
                        <button
                          key={name}
                          onClick={() => { setSelectedCategory(name); setIsCategoryMenuOpen(false); }}
                          className={`w-full text-left px-4 py-3 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center justify-between group mb-0.5 ${selectedCategory === name ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className="opacity-70 group-hover:scale-110 transition-transform">{config.icon}</span>
                            <span>{t(config.translationKey)}</span>
                          </div>
                          {selectedCategory === name && <CheckCircle size={16} className="text-indigo-600" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex-[1.5] flex items-center px-4 w-full border-b md:border-b-0 md:border-r border-gray-100">
                <Search className="text-indigo-600 mr-3 shrink-0" size={18} />
                <input 
                  type="text" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('hero.searchPlaceholder')}
                  className="w-full h-12 md:h-14 outline-none text-sm md:text-base text-gray-800 font-bold placeholder:text-gray-400 bg-transparent"
                />
              </div>
              <div className="flex-1 flex items-center px-4 w-full border-b md:border-b-0 md:border-r border-gray-100">
                <MapPin className="text-indigo-600 mr-3 shrink-0" size={18} />
                <input 
                  type="text" 
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  placeholder={t('common.searchLocation')}
                  className="w-full h-12 md:h-14 outline-none text-sm md:text-base text-gray-800 font-bold placeholder:text-gray-400 bg-transparent"
                />
              </div>
              <div className="flex-1 flex items-center px-4 w-full border-b md:border-b-0 border-gray-100 md:border-none">
                <Tag className="text-indigo-600 mr-3 shrink-0" size={18} />
                <select 
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full h-12 md:h-14 outline-none text-sm md:text-base text-gray-800 font-bold bg-transparent cursor-pointer appearance-none"
                >
                  <option value="recommended">Recommandé</option>
                  <option value="price-low">Prix : Croissant</option>
                  <option value="price-high">Prix : Décroissant</option>
                  <option value="rating">Mieux notés</option>
                </select>
              </div>
              <button className="w-full md:w-auto bg-indigo-600 text-white px-8 py-3.5 md:py-4 rounded-xl md:rounded-2xl font-black text-sm md:text-base hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 active:scale-95 mt-2 md:mt-0">
                {t('hero.explore')}
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-10 flex items-center justify-center gap-6 text-white/60 scale-90"
          >
            <div className="text-center">
              <p className="text-xl md:text-2xl font-black text-white">500+</p>
              <p className="text-[8px] md:text-[10px] uppercase tracking-widest font-bold">{t('hero.vendorsCount')}</p>
            </div>
            <div className="w-px h-6 bg-white/20" />
            <div className="text-center">
              <p className="text-xl md:text-2xl font-black text-white">12k+</p>
              <p className="text-[8px] md:text-[10px] uppercase tracking-widest font-bold">{t('hero.eventsCount')}</p>
            </div>
            <div className="w-px h-6 bg-white/20" />
            <div className="text-center">
              <p className="text-xl md:text-2xl font-black text-white">4.9/5</p>
              <p className="text-[8px] md:text-[10px] uppercase tracking-widest font-bold">{t('hero.satisfaction')}</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-8 flex flex-col md:flex-row items-center justify-center gap-4"
          >
            {/* Removed Budget Mode button from Hero as requested to be in Navbar */}
          </motion.div>
        </div>
      </section>

      {/* Categories Slider/Grid removed as requested to be integrated into search */}

      {/* Main Content */}
      <main className="w-full px-6 md:px-12 mt-20">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4 text-left">
          <div>
            <h2 className="text-2xl md:text-4xl font-black text-gray-900 tracking-tight">{t('hero.featuredVendors')}</h2>
            <p className="text-gray-500 mt-2 font-medium text-xs md:text-base">{t('hero.featuredSubtitle')}</p>
          </div>
          <div className="text-indigo-600 font-black flex items-center gap-2 cursor-pointer hover:underline group text-[10px] md:text-sm uppercase tracking-widest">
            {t('hero.viewAll')} <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        <motion.div 
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 mb-20"
        >
          <AnimatePresence mode="popLayout">
            {filteredVendors.map((vendor, idx) => (
              <motion.div 
                key={vendor.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3 }}
                whileHover={{ y: -12 }}
                className="bg-white rounded-[2.5rem] overflow-hidden border border-gray-100 shadow-sm hover:shadow-2xl transition-all duration-500 group relative text-left flex flex-col h-full"
              >
                <Link to={`/vendor/${vendor.id}`} className="absolute inset-0 z-10" aria-label={vendor.businessName} />
                <div className="h-72 relative overflow-hidden">
                  <img 
                    src={getVendorImage(vendor)} 
                    alt={vendor.businessName}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  <div className="absolute top-5 left-5 z-20">
                    <span className="bg-white/95 backdrop-blur-md text-gray-900 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-2xl shadow-sm flex items-center gap-2">
                      {CATEGORY_CONFIG[vendor.category]?.icon || <Tag size={12} />}
                      {t(CATEGORY_CONFIG[vendor.category]?.translationKey || 'common.details')}
                    </span>
                  </div>

                  <div className="absolute top-5 right-5 flex flex-col gap-3 z-30">
                    <motion.button 
                      whileHover={{ scale: 1.1 }}
                      whileActive={{ scale: 0.9 }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleFavorite(vendor.id);
                      }}
                      className={`w-12 h-12 rounded-[1.2rem] backdrop-blur-md transition-all shadow-xl flex items-center justify-center ${
                        isFavorite(vendor.id) 
                          ? 'bg-pink-500 text-white border-pink-400' 
                          : 'bg-white/90 text-gray-400 hover:text-pink-500 border border-white'
                      }`}
                    >
                      <Heart size={22} fill={isFavorite(vendor.id) ? "currentColor" : "none"} />
                    </motion.button>
                    <div className="bg-white/95 backdrop-blur-md px-4 py-2 rounded-2xl text-sm font-black flex items-center gap-2 shadow-sm text-gray-900">
                      <Star size={16} className="text-indigo-600 fill-indigo-600" /> 
                      {vendor.rating || '4.8'}
                    </div>
                  </div>
                  
                  <div className="absolute bottom-6 left-6 right-6 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 z-20">
                     <button 
                      className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all uppercase text-xs tracking-[0.2em]"
                     >
                        {t('common.viewServices')}
                     </button>
                  </div>
                </div>

                <div className="p-8 flex flex-col flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    {vendor.isVerified && (
                      <span className="bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-xl flex items-center gap-1.5">
                        <ShieldCheck size={12} /> {t('common.verified')}
                      </span>
                    )}
                    <span className="text-gray-400 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin size={12} className="text-indigo-500" /> {vendor.location || t('common.onQuote')}
                    </span>
                  </div>
                  
                  <h3 className="text-2xl font-black text-gray-900 mb-3 group-hover:text-indigo-600 transition-colors leading-tight tracking-tight">
                    {vendor.businessName}
                  </h3>
                  
                  <p className="text-gray-500 text-sm font-medium line-clamp-2 mb-8 leading-relaxed opacity-80">
                    {vendor.description || t('hero.featuredSubtitle')}
                  </p>
                  
                  <div className="mt-auto flex items-center justify-between pt-6 border-t border-gray-100">
                    <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{t('budget.startingFrom')}</p>
                      <p className="text-2xl font-black text-gray-900 tracking-tighter">{vendor.basePrice || (vendor.services?.[0]?.price) || '0'}€</p>
                    </div>
                    <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-900 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 shadow-sm group-hover:shadow-indigo-100 group-hover:rotate-12">
                      <ArrowRight size={28} />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
        
        {filteredVendors.length === 0 && (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed">
             <Search size={48} className="mx-auto text-gray-300 mb-4" />
             <h3 className="text-xl font-bold text-gray-900">{t('hero.noVendors')}</h3>
             <p className="text-gray-500">{t('hero.noVendorsSubtitle')}</p>
          </div>
        )}
      </main>

      {/* How It Works Section */}
      <section className="bg-gray-50 py-24 px-6 md:px-12">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16"
          >
            <h2 className="text-2xl md:text-4xl font-black text-gray-900 mb-4">{t('howItWorks.title')}</h2>
            <p className="text-lg md:text-xl text-gray-500 font-medium">{t('howItWorks.subtitle')}</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
            {[
              { icon: <Search size={40} />, step: t('howItWorks.step1'), desc: t('howItWorks.desc1'), color: 'bg-blue-500' },
              { icon: <Sparkles size={40} />, step: t('howItWorks.step2'), desc: t('howItWorks.desc2'), color: 'bg-purple-500' },
              { icon: <CheckCircle size={40} />, step: t('howItWorks.step3'), desc: t('howItWorks.desc3'), color: 'bg-green-500' },
            ].map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.2 }}
                className="relative flex flex-col items-center"
              >
                <div className={`w-20 h-20 ${item.color} text-white rounded-3xl flex items-center justify-center shadow-lg mb-8 rotate-3 hover:rotate-0 transition-transform`}>
                  {item.icon}
                </div>
                <h3 className="text-xl md:text-2xl font-black text-gray-900 mb-4 uppercase tracking-tighter italic">{idx + 1}. {item.step}</h3>
                <p className="text-gray-500 font-medium leading-relaxed max-w-xs text-sm md:text-base">{item.desc}</p>
                {idx < 2 && (
                  <div className="hidden md:block absolute top-10 -right-6 text-gray-200">
                    <ArrowRight size={48} />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Us Section */}
      <section className="py-24 px-6 md:px-12 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl md:text-5xl font-black text-gray-900 mb-8 tracking-tighter leading-none">
                {t('features.title')}
              </h2>
              <p className="text-lg md:text-xl text-gray-500 font-medium mb-12">
                {t('features.subtitle')}
              </p>

              <div className="space-y-8">
                {[
                  { icon: <ShieldCheck className="text-green-500" />, title: t('features.f1'), desc: t('features.d1') },
                  { icon: <Heart className="text-red-500" />, title: t('features.f2'), desc: t('features.d2') },
                  { icon: <Clock className="text-indigo-500" />, title: t('features.f3'), desc: t('features.d3') },
                ].map((feat, i) => (
                  <div key={i} className="flex gap-6 items-start">
                    <div className="p-4 bg-gray-50 rounded-2xl">
                      {feat.icon}
                    </div>
                    <div className="text-left">
                      <h4 className="text-lg md:text-xl font-black text-gray-900 mb-1 italic">{feat.title}</h4>
                      <p className="text-gray-500 font-medium text-sm md:text-base">{feat.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative"
            >
              <div className="absolute -inset-4 bg-indigo-100 rounded-[3rem] -rotate-3" />
              <img 
                src="https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1000&auto=format&fit=crop" 
                alt="Event Illustration"
                className="relative rounded-[3rem] shadow-2xl object-cover h-[500px] w-full"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-6 md:px-12 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-indigo-600 rounded-[3rem] p-12 md:p-24 text-center text-white relative overflow-hidden shadow-2xl shadow-indigo-200"
        >
          <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
             <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl" />
             <div className="absolute bottom-10 right-10 w-96 h-96 bg-indigo-400 rounded-full blur-3xl" />
          </div>
          
          <div className="relative z-10">
            <h2 className="text-3xl font-black text-gray-900 mb-8 tracking-tighter">{t('home.ctaTitle')}</h2>
            <p className="text-xl md:text-2xl text-indigo-100 mb-12 max-w-2xl mx-auto font-medium">
              {t('home.ctaSubtitle')}
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              {!user && (
                <Link to="/register" className="bg-white text-indigo-600 px-10 py-5 rounded-2xl font-black text-xl hover:shadow-xl hover:scale-105 transition-all">
                  {t('auth.registerNow')}
                </Link>
              )}
              <Link 
                to="/budget"
                className="bg-indigo-700 text-white px-10 py-5 rounded-2xl font-black text-xl hover:bg-indigo-800 transition-all border border-indigo-500/30"
              >
                {t('budget.title')}
              </Link>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Simple Footer */}
      <footer className="border-t border-gray-100 pt-20 pb-10 px-6 md:px-12 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-10 mb-16">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-2xl">E</div>
              <span className="text-2xl font-black text-gray-900 tracking-tighter italic">EVENTORA</span>
            </div>
            
            <div className="flex flex-wrap justify-center gap-10 text-sm font-bold text-gray-400 uppercase tracking-widest">
              <Link to="/" className="hover:text-indigo-600 transition">{t('nav.home')}</Link>
              {!user && (
                <>
                  <Link to="/login" className="hover:text-indigo-600 transition">{t('nav.login')}</Link>
                  <Link to="/register" className="hover:text-indigo-600 transition">{t('auth.registerNow')}</Link>
                </>
              )}
              {user && (
                <Link to={user.roles?.includes('ROLE_ADMIN') ? "/admin" : user.roles?.some(r => r.includes('VENDOR')) ? "/vendor" : "/client"} className="hover:text-indigo-600 transition">
                  {t('nav.dashboard')}
                </Link>
              )}
            </div>
            
            <div className="flex gap-6 text-gray-400">
              <a href="#" className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center hover:bg-indigo-50 hover:text-indigo-600 transition">
                <Globe size={18} />
              </a>
              <a href="#" className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center hover:bg-pink-50 hover:text-pink-600 transition">
                <Heart size={18} />
              </a>
            </div>
          </div>
          
          <div className="pt-8 border-t border-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-400 text-xs font-medium uppercase tracking-widest">
              © 2026 EVENTORA. All rights reserved.
            </p>
            <div className="flex gap-8 text-[10px] font-black text-gray-300 uppercase tracking-widest">
              <a href="#" className="hover:text-gray-900 transition">Privacy Policy</a>
              <a href="#" className="hover:text-gray-900 transition">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
