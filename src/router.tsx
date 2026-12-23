import { createBrowserRouter } from 'react-router';
import SiteLayout from './components/site/SiteLayout';
import RouteError from './components/site/RouteError';

const lazyPage = <Name extends string>(
  load: () => Promise<Record<Name, React.ComponentType>>,
  name: Name
) => async () => ({ Component: (await load())[name] });

export const router = createBrowserRouter([
  {
    Component: SiteLayout,
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        lazy: lazyPage(() => import('./pages/LandingPage'), 'default'),
      },
      {
        path: 'tools',
        lazy: lazyPage(() => import('./pages/ToolsPage'), 'default'),
      },
      {
        path: 'tools/:category/:tool',
        lazy: lazyPage(() => import('./pages/ToolPage'), 'default'),
      },
      {
        path: 'privacy',
        lazy: lazyPage(() => import('./pages/PrivacyPage'), 'default'),
      },
      {
        path: '*',
        lazy: lazyPage(() => import('./pages/NotFoundPage'), 'default'),
      },
    ],
  },
  {
    path: 'tasks',
    errorElement: <RouteError />,
    lazy: lazyPage(() => import('./App'), 'default'),
  },
]);
