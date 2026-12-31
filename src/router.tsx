import { lazy } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { Layout } from './components/Layout.tsx';
import { RouteError } from './components/RouteError.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { YearPage } from './pages/YearPage.tsx';

// 首屏为时间轴（懒加载）与搜索页、年份页；详情、浏览、关于等低频页按路由懒加载
const EraPage = lazy(() => import('./pages/EraPage.tsx').then((m) => ({ default: m.EraPage })));
const BrowsePage = lazy(() =>
  import('./pages/BrowsePage.tsx').then((m) => ({ default: m.BrowsePage })),
);
const DynastyPage = lazy(() =>
  import('./pages/DynastyPage.tsx').then((m) => ({ default: m.DynastyPage })),
);
const RegimePage = lazy(() =>
  import('./pages/RegimePage.tsx').then((m) => ({ default: m.RegimePage })),
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage })),
);
const TimelinePage = lazy(() =>
  import('./pages/TimelinePage.tsx').then((m) => ({ default: m.TimelinePage })),
);
const GanzhiPage = lazy(() =>
  import('./pages/GanzhiPage.tsx').then((m) => ({ default: m.GanzhiPage })),
);

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <TimelinePage /> },
      { path: 'search', element: <HomePage /> },
      { path: 'year/:year', element: <YearPage /> },
      { path: 'era/:eraId', element: <EraPage /> },
      { path: 'browse', element: <BrowsePage /> },
      { path: 'ganzhi', element: <GanzhiPage /> },
      { path: 'timeline', element: <TimelinePage /> },
      { path: 'dynasty/:dynastyId', element: <DynastyPage /> },
      { path: 'regime/:regimeId', element: <RegimePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export const router = createBrowserRouter(routes, { basename });
