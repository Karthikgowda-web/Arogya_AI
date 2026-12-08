export const APP_ROUTES = [
  { path: '/home', tab: 'home', label: 'Home' },
  { path: '/chat', tab: 'ask-arogya', label: 'AI Chat' },
  { path: '/scan', tab: 'scan', label: 'Scan' },
  { path: '/blood-report', tab: 'blood-report', label: 'Blood Report' },
  { path: '/reminders', tab: 'meds', label: 'Reminders' },
  { path: '/interactions', tab: 'interactions', label: 'Interactions' },
  { path: '/abha', tab: 'abha', label: 'ABHA Locker' },
  { path: '/profile', tab: 'profile', label: 'Profile' },
  { path: '/history', tab: 'history', label: 'History' },
  { path: '/gallery', tab: 'gallery', label: 'Component Gallery' }
];

export function pathToTab(pathname) {
  const clean = (pathname || '/home').toLowerCase().replace(/\/+$/, '') || '/home';
  const found = APP_ROUTES.find(r => r.path === clean);
  return found ? found.tab : 'home';
}

export function tabToPath(tab) {
  const normalized = tab === 'chat' ? 'ask-arogya' : tab;
  const found = APP_ROUTES.find(r => r.tab === normalized);
  return found ? found.path : '/home';
}
