import { BrowserRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { useContext, useState, useEffect } from 'react';
import { AuthContext } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { BudgetProvider } from './context/BudgetContext';
import { FavoritesProvider } from './context/FavoritesContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/sections/AdminUsers';
import AdminTransactions from './pages/admin/sections/AdminTransactions';
import AdminVendors from './pages/admin/sections/AdminVendors';
import AdminPackages from './pages/admin/sections/AdminPackages';
import ClientDashboard from './pages/client/ClientDashboard';
import ClientProfile from './pages/client/ClientProfile';
import PaymentMethods from './pages/client/PaymentMethods';
import VendorDashboard from './pages/vendor/VendorDashboard';
import GuestDashboard from './pages/guest/GuestDashboard';
import VendorDetails from './pages/guest/VendorDetails';
import Checkout from './pages/guest/Checkout';
import BudgetPlanner from './pages/BudgetPlanner';
import { User, LogOut, LayoutDashboard, Menu, X, Bell, Calendar, Home as HomeIcon, LogIn, Globe, ShoppingBag, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from './context/LanguageContext';
import { useCart } from './context/CartContext';

const ProtectedRoute = ({ children, role }) => {
  const { user } = useContext(AuthContext);
  if (!user) return <Navigate to="/login" />;
  if (role && !user.roles.includes(role) && !user.roles.includes('ROLE_' + role)) return <Navigate to="/" />;
  return children;
};

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { language, setLanguage, t } = useLanguage();
  const { cart } = useCart();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const getDashboardLink = () => {
    if (!user) return "/guest";
    if (user.roles.includes('ROLE_ADMIN')) return "/admin";
    if (user.roles.includes('VENDOR') || user.roles.includes('ROLE_VENDOR')) return "/vendor";
    if (user.roles.includes('CLIENT') || user.roles.includes('ROLE_CLIENT')) return "/client";
    return "/guest";
  };

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isHomePage = location.pathname === '/';

  return (
    <>
    {/* Desktop Navbar */}
    <nav className={`fixed top-0 w-full z-50 transition-all duration-500 hidden md:block ${
      isScrolled || !isHomePage 
        ? 'bg-white/95 backdrop-blur-xl shadow-lg py-2' 
        : isAuthPage ? 'bg-transparent py-4' : 'bg-transparent py-4 md:py-6'
    }`}>
      <div className="w-full px-4 md:px-12 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 md:gap-3 group">
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 5 }}
            className="w-10 h-10 md:w-12 md:h-12 bg-indigo-600 rounded-xl md:rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-200"
          >
            <Calendar className="text-white" size={24} md={28} />
          </motion.div>
          <span className={`text-2xl md:text-3xl font-black tracking-tighter ${isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-900' : 'text-white'}`}>
            Eventora
          </span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-10">
          <Link to="/" className={`text-sm font-black uppercase tracking-widest transition-all hover:scale-105 ${
            isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-600 hover:text-indigo-600' : 'text-gray-100 hover:text-white'
          }`}>
            {t('nav.home')}
          </Link>
          
          <Link 
            to="/budget"
            className={`text-sm font-black uppercase tracking-widest transition-all hover:scale-105 flex items-center gap-2 ${
              isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-600 hover:text-indigo-600' : 'text-gray-100 hover:text-white'
            }`}
          >
            <Sparkles size={18} className="text-indigo-500" />
            {t('budget.title')}
          </Link>
          
          <Link to="/checkout" className={`relative flex items-center gap-2 text-sm font-black uppercase tracking-widest transition-all hover:scale-105 ${
            isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-600 hover:text-indigo-600' : 'text-gray-100 hover:text-white'
          }`}>
            <ShoppingBag size={20} />
            {cart.length > 0 && (
              <span className="absolute -top-2 -right-2 w-5 h-5 bg-pink-500 text-white text-[10px] rounded-full flex items-center justify-center shadow-lg border-2 border-white">
                {cart.length}
              </span>
            )}
            {t('cart.title')}
          </Link>

          <div className="relative">
            <button 
              onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
              className={`flex items-center gap-2 text-sm font-black uppercase tracking-widest transition-all hover:scale-105 ${
                isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-600 hover:text-indigo-600' : 'text-gray-100 hover:text-white'
              }`}
            >
              <Globe size={18} /> {language.toUpperCase()}
            </button>
            <AnimatePresence>
              {isLangMenuOpen && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute top-full mt-2 right-0 bg-white shadow-xl rounded-xl border border-gray-100 p-2 min-w-[120px] z-50"
                >
                  {['fr', 'en', 'ar'].map(lang => (
                    <button
                      key={lang}
                      onClick={() => { setLanguage(lang); setIsLangMenuOpen(false); }}
                      className={`w-full text-left px-4 py-2 text-xs font-black uppercase tracking-widest rounded-lg transition-colors ${
                        language === lang ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {lang === 'fr' ? 'Français' : lang === 'en' ? 'English' : 'العربية'}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {user ? (
            <div className="flex items-center gap-8">
              <Link to={getDashboardLink()} className={`flex items-center gap-2 text-sm font-black uppercase tracking-widest transition-all hover:scale-105 ${
                isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-600 hover:text-indigo-600' : 'text-gray-100 hover:text-white'
              }`}>
                <LayoutDashboard size={18} /> {t('nav.dashboard')}
              </Link>
              
              <div className="h-10 w-px bg-gray-200/30" />
              
              <div className="flex items-center gap-4">
                <div className={`text-right hidden lg:block ${isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-900' : 'text-white'}`}>
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-40">{t('nav.account')}</p>
                  <p className="text-sm font-black">{user.fullName}</p>
                </div>
                <button 
                  onClick={logout}
                  className="w-11 h-11 bg-white shadow-xl border border-gray-100 rounded-2xl flex items-center justify-center text-gray-400 hover:text-red-500 hover:border-red-100 transition-all group"
                  title={t('nav.logout')}
                >
                  <LogOut size={22} className="group-hover:-translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          ) : !isAuthPage && (
            <div className="flex items-center gap-4">
              <Link to="/guest" className={`text-sm font-black uppercase tracking-widest transition-all hover:scale-105 ${
                isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-600 hover:text-indigo-600' : 'text-gray-100 hover:text-white'
              }`}>
                {t('roles.guest')}
              </Link>
              <Link 
                to="/login" 
                className={`px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all shadow-2xl active:scale-95 ${
                  isScrolled || !isHomePage || (isAuthPage && !isHomePage)
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200' 
                    : 'bg-white text-indigo-600 hover:bg-indigo-50 shadow-white/10'
                }`}
              >
                {t('nav.login')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>

    {/* Mobile/Tablet Header (Simple Logo + Lang) */}
    <nav className={`fixed top-0 w-full z-50 transition-all duration-500 md:hidden ${
      isScrolled || !isHomePage 
        ? 'bg-white/95 backdrop-blur-xl shadow-md py-3' 
        : isAuthPage ? 'bg-transparent py-4' : 'bg-transparent py-4'
    }`}>
      <div className="px-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
            <Calendar className="text-white" size={20} />
          </div>
          <span className={`text-xl font-black tracking-tighter ${isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-900' : 'text-white'}`}>
            Eventora
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="relative">
            <button 
              onClick={() => setIsLangMenuOpen(!isLangMenuOpen)}
              className={`p-2 rounded-xl transition-all active:scale-90 flex items-center gap-1.5 ${isScrolled || !isHomePage || (isAuthPage && !isHomePage) ? 'text-gray-900 bg-gray-50' : 'text-white bg-white/10 backdrop-blur-md border border-white/20'}`}
            >
              <Globe size={18} />
              <span className="text-[10px] font-black uppercase tracking-wider">{language}</span>
            </button>
            <AnimatePresence>
              {isLangMenuOpen && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute top-full mt-2 right-0 bg-white shadow-2xl rounded-2xl border border-gray-100 p-2 min-w-[140px] z-[100] overflow-hidden"
                >
                  {['fr', 'en', 'ar'].map(lang => (
                    <button
                      key={lang}
                      onClick={() => { setLanguage(lang); setIsLangMenuOpen(false); }}
                      className={`w-full text-left px-4 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-between group ${
                        language === lang ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <span>{lang === 'fr' ? 'Français' : lang === 'en' ? 'English' : 'العربية'}</span>
                      {language === lang && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 shadow-sm shadow-indigo-200" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {user ? (
            <button 
              onClick={logout}
              className={`p-2 rounded-xl transition-all active:scale-90 ${isScrolled || !isHomePage ? 'text-red-600 bg-red-50' : 'text-white bg-red-500/20 backdrop-blur-md border border-red-500/30'}`}
            >
              <LogOut size={20} />
            </button>
          ) : !isAuthPage && (
            <Link 
              to="/login" 
              className={`px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${
                isScrolled || !isHomePage 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                  : 'bg-white text-indigo-600 shadow-xl'
              }`}
            >
              {t('nav.login')}
            </Link>
          )}
        </div>
      </div>
    </nav>

    {/* Bottom Navigation for Mobile/Tablet */}
    <nav className="fixed bottom-0 w-full z-50 md:hidden bg-white/80 backdrop-blur-2xl border-t border-gray-100 pb-safe-area">
      <div className="grid grid-cols-4 h-16 sm:h-20">
        <Link to="/" className={`flex flex-col items-center justify-center gap-1 transition-all ${location.pathname === '/' ? 'text-indigo-600' : 'text-gray-400'}`}>
          <HomeIcon size={24} className={location.pathname === '/' ? 'scale-110' : ''} />
          <span className="text-[10px] font-black uppercase tracking-widest">{t('nav.home')}</span>
        </Link>

        <Link to="/budget" className={`flex flex-col items-center justify-center gap-1 transition-all ${location.pathname === '/budget' ? 'text-indigo-600' : 'text-gray-400'}`}>
          <Sparkles size={24} className={location.pathname === '/budget' ? 'scale-110' : ''} />
          <span className="text-[10px] font-black uppercase tracking-widest">{t('budget.title')}</span>
        </Link>

        <Link to="/checkout" className={`flex flex-col items-center justify-center gap-1 transition-all relative ${location.pathname === '/checkout' ? 'text-indigo-600' : 'text-gray-400'}`}>
          <ShoppingBag size={24} className={location.pathname === '/checkout' ? 'scale-110' : ''} />
          {cart.length > 0 && (
            <span className="absolute top-2 right-1/4 min-w-[16px] h-4 bg-pink-500 text-white text-[9px] font-black rounded-full flex items-center justify-center border-2 border-white">
              {cart.length}
            </span>
          )}
          <span className="text-[10px] font-black uppercase tracking-widest">{t('cart.title')}</span>
        </Link>

        <Link to={getDashboardLink()} className={`flex flex-col items-center justify-center gap-1 transition-all ${location.pathname.includes('dashboard') || location.pathname === '/guest' || location.pathname === '/client' || location.pathname === '/vendor' || location.pathname === '/admin' ? 'text-indigo-600' : 'text-gray-400'}`}>
          <User size={24} className={location.pathname.includes('dashboard') || location.pathname === '/guest' || location.pathname === '/client' || location.pathname === '/vendor' || location.pathname === '/admin' ? 'scale-110' : ''} />
          <span className="text-[10px] font-black uppercase tracking-widest">{user ? t('nav.dashboard') : t('roles.guest')}</span>
        </Link>
      </div>
    </nav>
    </>
  );
};

function App() {
  return (
    <Router>
      <CartProvider>
        <BudgetProvider>
          <FavoritesProvider>
            <Navbar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/guest" element={<GuestDashboard />} />
              <Route path="/vendor/:id" element={<VendorDetails />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/budget" element={<BudgetPlanner />} />
              
              <Route path="/admin" element={
                <ProtectedRoute role="ROLE_ADMIN">
                  <AdminDashboard />
                </ProtectedRoute>
              } />
              <Route path="/admin/users" element={
                <ProtectedRoute role="ROLE_ADMIN">
                  <AdminUsers />
                </ProtectedRoute>
              } />
              <Route path="/admin/transactions" element={
                <ProtectedRoute role="ROLE_ADMIN">
                  <AdminTransactions />
                </ProtectedRoute>
              } />
              <Route path="/admin/vendors" element={
                <ProtectedRoute role="ROLE_ADMIN">
                  <AdminVendors />
                </ProtectedRoute>
              } />
              <Route path="/admin/packages" element={
                <ProtectedRoute role="ROLE_ADMIN">
                  <AdminPackages />
                </ProtectedRoute>
              } />
              
              <Route path="/client" element={
                <ProtectedRoute role="ROLE_CLIENT">
                  <ClientDashboard />
                </ProtectedRoute>
              } />
              <Route path="/client/profile" element={
                <ProtectedRoute role="ROLE_CLIENT">
                  <ClientProfile />
                </ProtectedRoute>
              } />
              <Route path="/client/payments" element={
                <ProtectedRoute role="ROLE_CLIENT">
                  <PaymentMethods />
                </ProtectedRoute>
              } />
              
              <Route path="/vendor" element={
                <ProtectedRoute role="ROLE_VENDOR">
                  <VendorDashboard />
                </ProtectedRoute>
              } />
              <Route path="/vendor-admin/:vendorId" element={
                <ProtectedRoute role="ROLE_ADMIN">
                  <VendorDashboard isAdminView={true} />
                </ProtectedRoute>
              } />
              <Route path="/client-admin/:clientId" element={
                <ProtectedRoute role="ROLE_ADMIN">
                  <ClientDashboard isAdminView={true} />
                </ProtectedRoute>
              } />
            </Routes>
          </FavoritesProvider>
        </BudgetProvider>
      </CartProvider>
    </Router>
  );
}

export default App;
