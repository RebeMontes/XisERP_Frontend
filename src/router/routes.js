const routes = [
  // Rutas privadas del ERP: requieren autenticación activa
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', component: () => import('@/pages/IndexPage.vue') },
      { path: 'clientes', name: 'clientes', component: () => import('@/pages/CustomersPage.vue') },
      { path: 'empresas', name: 'empresas', component: () => import('@/pages/CompaniesPage.vue') },
      { path: 'conceptos', name: 'conceptos', component: () => import('@/pages/ConceptsPage.vue') },
      { path: 'productos', name: 'productos', component: () => import('@/pages/ProductsPage.vue') },
      { path: 'ordenes', name: 'ordenes', component: () => import('@/pages/OrdersPage.vue') },
      { path: 'activos-cliente', name: 'activos-cliente', component: () => import('@/pages/CustomerAssetsPage.vue') },
      { path: 'licencias', name: 'licencias', component: () => import('@/pages/LicensesPage.vue') },
      { path: 'proveedores', name: 'proveedores', component: () => import('@/pages/SuppliersPage.vue') },
      {
        path: 'usuarios',
        name: 'usuarios',
        component: () => import('@/pages/UsersPage.vue'),
        meta: { requiresAdmin: true },
      },
    ],
  },
  // Pantalla de login: solo accesible para invitados (sin sesión activa)
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/LoginPage.vue'),
    meta: { guestOnly: true },
  },

  // Ruta comodín para capturar páginas no encontradas (404)
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue'),
  },
]

export default routes
