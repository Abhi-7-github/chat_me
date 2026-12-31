import { Outlet } from 'react-router-dom';
import CallOverlay from '../components/common/CallOverlay';
import ToastContainer from '../components/common/ToastContainer';
import SidebarNav from '../components/navigation/SidebarNav';

export default function AppLayout() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)]">
      <SidebarNav />
      <main className="flex-1 min-w-0 h-full overflow-hidden pb-16 md:pb-0 flex flex-col">
        <Outlet />
      </main>
      <CallOverlay />
      <ToastContainer />
    </div>
  );
}
