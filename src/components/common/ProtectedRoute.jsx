import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../store/AuthContext';
import Loading from './Loading';

export default function ProtectedRoute({ children }) {
  const { user, isInitialized } = useAuth();
  const location = useLocation();

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loading />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
