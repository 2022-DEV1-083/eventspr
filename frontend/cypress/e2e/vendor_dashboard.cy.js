describe('Vendor Dashboard E2E Tests', () => {
  beforeEach(() => {
    // On suppose qu'un utilisateur de test existe déjà ou on intercepte les appels
    cy.intercept('POST', '**/api/v1/auth/login').as('loginRequest');
    cy.intercept('GET', '**/api/v1/vendors/me').as('getVendorMe');
    cy.intercept('GET', '**/api/v1/vendors/**/services').as('getServices');
    cy.intercept('GET', '**/api/v1/admin/**/calendar').as('getCalendar');
  });

  it('should login as vendor and see the dashboard', () => {
    cy.visit('/login');
    cy.get('input[type="email"]').type('vendor@test.com');
    cy.get('input[type="password"]').type('password123');
    cy.get('button[type="submit"]').click();

    // Attendre la redirection ou vérifier l'URL
    cy.url().should('include', '/vendor-dashboard');
    
    cy.contains('Tableau de Bord').should('be.visible');
    cy.contains('Services').should('be.visible');
  });

  it('should add a new service', () => {
    // Mock login pour simplifier
    localStorage.setItem('user', JSON.stringify({ id: '1', email: 'vendor@test.com', roles: ['ROLE_VENDOR'], token: 'fake-jwt' }));
    cy.visit('/vendor-dashboard');

    cy.contains('Ajouter un Service').click();
    
    cy.get('input[placeholder="Ex: Photographie Premium"]').type('Cypress Service');
    cy.get('select').first().select('Photographe'); // Catégorie
    cy.get('textarea').type('Description de test Cypress');
    cy.get('input[placeholder="0.00"]').type('150');
    cy.get('select').last().select('per_hour'); // Type de prix

    cy.intercept('POST', '**/api/v1/vendors/*/services', {
      statusCode: 200,
      body: { id: '123', name: 'Cypress Service', category: 'Photographe', price: 150, priceType: 'per_hour' }
    }).as('addService');

    cy.get('button').contains('Enregistrer le Service').click();
    
    cy.wait('@addService');
    cy.contains('Cypress Service').should('be.visible');
  });

  it('should toggle availability in calendar', () => {
    localStorage.setItem('user', JSON.stringify({ id: '1', email: 'vendor@test.com', roles: ['ROLE_VENDOR'], token: 'fake-jwt' }));
    cy.visit('/vendor-dashboard');

    // On clique sur un jour du calendrier (ex: le 20)
    cy.contains('20').click();
    
    cy.contains('Gérer la date').should('be.visible');
    cy.get('textarea').type('Indisponible pour test');
    
    cy.intercept('POST', '**/api/v1/vendors/*/availabilities*', {
      statusCode: 200,
      body: { date: '2026-04-20', status: 'unavailable', reason: 'Indisponible pour test' }
    }).as('toggleAvailability');

    cy.get('button').contains('Marquer comme Indisponible').click();
    
    cy.wait('@toggleAvailability');
    cy.get('.bg-red-50').should('exist'); // Vérifie le marquage visuel
  });
});
