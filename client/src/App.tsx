import { Providers } from './app/Providers.jsx';
import { AppRouter } from './app/Router.jsx';
import { AppErrorBoundary } from './app/AppErrorBoundary.jsx';

export default function App() {
  return (
    <AppErrorBoundary>
      <Providers>
        <AppRouter />
      </Providers>
    </AppErrorBoundary>
  );
}
