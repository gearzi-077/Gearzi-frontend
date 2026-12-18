import Header from '../components/Header';
import Footer from '../components/Footer';

const MainLayout = ({ children }) => {
  return (
    <div className="min-h-screen min-h-[100dvh] bg-[#000000] text-[#ffffff] flex flex-col font-sans relative">
      <Header />
      
      {/* main-offset clears the fixed header plus the iPhone notch / Dynamic Island */}
      <main className="flex-grow flex flex-col main-offset">
        {children}
      </main>
      
      <Footer />
    </div>
  );
};

export default MainLayout;