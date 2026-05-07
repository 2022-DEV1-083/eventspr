import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { Search, MapPin, Star, ArrowRight, Filter, SlidersHorizontal, LayoutGrid, List } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';

const GuestDashboard = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [priceRange, setPriceRange] = useState(5000);
  const [viewMode, setViewMode] = useState('grid');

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

  const categories = ['All', 'Photographe', 'Troupe Musicale', 'Salle de Fête', 'Pâtissier', 'Décoration'];

  const filteredVendors = vendors.filter(v => 
    (v.businessName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
     v.category?.toLowerCase().includes(searchTerm.toLowerCase())) &&
    (selectedCategory === 'All' || v.category === selectedCategory) &&
    (v.basePrice || 0) <= priceRange
  );

  return (
    <div className="bg-gray-50 min-h-screen pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <header className="mb-12 text-left">
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">
            {t('roles.guest')} <span className="text-indigo-600">Explore</span>
          </h1>
          <p className="text-gray-500 font-medium mt-2">{t('hero.featuredSubtitle')}</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-1 space-y-8 text-left">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-8 text-gray-900">
                <Filter size={20} className="text-indigo-600" />
                <h2 className="font-black uppercase tracking-widest text-sm">Filtres</h2>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Catégorie</label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map(cat => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          selectedCategory === cat 
                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                            : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Budget Max ({priceRange}€)</label>
                  <input 
                    type="range" 
                    min="0" 
                    max="10000" 
                    step="500"
                    value={priceRange}
                    onChange={(e) => setPriceRange(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <div className="flex justify-between mt-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                    <span>0€</span>
                    <span>10k€</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-3 space-y-8 text-left">
            <div className="bg-white p-4 rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center">
              <div className="flex-1 relative w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input 
                  type="text" 
                  placeholder={t('hero.searchPlaceholder')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-6 py-4 bg-gray-50 border-transparent rounded-2xl outline-none focus:bg-white focus:border-indigo-100 transition-all font-medium"
                />
              </div>
              <div className="flex gap-2 p-1 bg-gray-50 rounded-2xl shrink-0">
                <button 
                  onClick={() => setViewMode('grid')}
                  className={`p-3 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-400'}`}
                >
                  <LayoutGrid size={20} />
                </button>
                <button 
                  onClick={() => setViewMode('list')}
                  className={`p-3 rounded-xl transition-all ${viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-400'}`}
                >
                  <List size={20} />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-20">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full" />
              </div>
            ) : (
              <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 gap-6" : "space-y-4"}>
                <AnimatePresence>
                  {filteredVendors.map((vendor) => (
                    <motion.div
                      key={vendor.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`bg-white border border-gray-100 overflow-hidden hover:shadow-xl transition-all group ${
                        viewMode === 'grid' ? 'rounded-[2rem]' : 'rounded-3xl flex items-center p-4'
                      }`}
                    >
                      <div className={viewMode === 'grid' ? "h-52 relative overflow-hidden" : "w-32 h-32 rounded-2xl overflow-hidden shrink-0"}>
                        <img 
                          src={vendor.services?.[0]?.images?.[0] || 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1000'} 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        {viewMode === 'grid' && (
                          <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 shadow-sm">
                            <Star size={12} className="text-yellow-500 fill-yellow-500" /> {vendor.rating || '4.5'}
                          </div>
                        )}
                      </div>

                      <div className={viewMode === 'grid' ? "p-6 text-left" : "px-6 flex-1 flex justify-between items-center text-left"}>
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                              {vendor.category}
                            </span>
                          </div>
                          <h3 className="text-xl font-black text-gray-900 group-hover:text-indigo-600 transition">
                            {vendor.businessName}
                          </h3>
                          {viewMode === 'grid' && (
                            <p className="text-gray-500 text-xs mt-2 line-clamp-2">{vendor.description}</p>
                          )}
                        </div>
                        
                        <div className={viewMode === 'grid' ? "mt-6 pt-6 border-t border-gray-50 flex justify-between items-center" : "text-right"}>
                          <div className="text-left">
                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{t('common.startingAt')}</p>
                            <p className="text-xl font-black text-gray-900">{vendor.basePrice || '250'}€</p>
                          </div>
                          <button 
                            onClick={() => navigate(`/vendor/${vendor.id}`)}
                            className={`bg-gray-900 text-white font-black hover:bg-indigo-600 transition-all flex items-center gap-2 group/btn ${viewMode === 'grid' ? 'px-6 py-3 rounded-xl text-xs' : 'p-3 rounded-2xl'}`}
                          >
                            {viewMode === 'grid' && t('common.details')} <ArrowRight size={16} className="group-hover/btn:translate-x-1 transition-transform" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
            
            {filteredVendors.length === 0 && !loading && (
              <div className="bg-white rounded-[2rem] border-2 border-dashed border-gray-100 py-20 text-center">
                <Search size={48} className="mx-auto text-gray-200 mb-4" />
                <h3 className="text-xl font-bold text-gray-900">{t('hero.noVendors')}</h3>
                <p className="text-gray-500">{t('hero.noVendorsSubtitle')}</p>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default GuestDashboard;
