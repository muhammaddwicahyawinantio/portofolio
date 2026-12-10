import { Providers } from './app/Providers.jsx';
import { AppRouter } from './app/Router.jsx';

export default function App() {
  return (
    <Providers>
      <AppRouter />
    </Providers>
  );
}
