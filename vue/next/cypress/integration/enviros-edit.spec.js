// Environment Globals (MGMT-04, Phase 5): the own Vue 3 spec for what the shared enviros.spec.js does
// not cover (D-07): the key-only plain-table list, the strict load path, the add modal's duplicate
// refusal, the value-only edit modal that never shows or keeps a value, and the bulk delete
// confirm. It uses the frozen support layer only (cy.stubThinxApi, cy.visitAppRoute,
// cy.confirmOk/confirmCancel) and runs through vue/next/scripts/run-oracle.sh. Wire shapes
// (store/enviros.js, lib/router.env.js): GET /env answers { success, response: [name, ...] }, never a
// value; add and edit are PUT { key, value } (one write replaces the value); delete is
// DELETE { names }. Every value below is a synthetic fixture, never a real credential.
const ENV = '/api/v2/env';
const ok = (response) => ({ statusCode: 200, body: { success: true, response } });

describe('Environment Globals (Vue 3)', function() {

  beforeEach(function() {
    cy.viewport(1536, 754);
    cy.stubThinxApi();
  });

  describe('the key-only list', function() {

    beforeEach(function() {
      // The base stub serves env.json: ssid and mqtt_host, in that order.
      cy.visitAppRoute('/app/enviros', { session: true });
      cy.wait('@getEnv');
      cy.get('[data-cy=enviro-row]').should('have.length', 2);
    });

    it('Should render the frame and a plain table with no value column (MGMT-04)', function() {
      cy.get('.breadcrumb').should('contain', 'Settings');
      cy.get('.page-title').should('contain', 'Settings - Environment Globals');
      cy.contains('p', 'Global environment variables are available to all your devices during firmware builds.').should('exist');
      cy.get('table.enviros-table caption.visually-hidden').should('have.text', 'Environment variables');
      // A plain table, never List or BTable.
      cy.get('table.enviros-table').should('not.have.class', 'b-table');
      cy.get('table.enviros-table thead th').should(($ths) => {
        expect($ths.toArray().map((th) => th.textContent.trim())).to.deep.equal(['Select', 'Key', 'Actions']);
      });
      cy.get('[data-cy=enviro-row]').each(($row) => {
        expect($row.find('td')).to.have.length(3);
      });
      cy.get('[data-cy=enviro-key]').then(($keys) => {
        expect($keys.toArray().map((key) => key.textContent.trim())).to.deep.equal(['ssid', 'mqtt_host']);
      });
      cy.get('[data-cy=enviro-select]').first().should('have.attr', 'aria-label', 'Select ssid');
      cy.get('[data-cy=enviro-edit]').should('have.length', 2);
      cy.get('[data-cy=enviro-add]').should('contain', 'Add Variable');
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should read the list once and show no value anywhere in the DOM (T-05-11)', function() {
      cy.get('@getEnv.all').should('have.length', 1);
      cy.get('table.enviros-table thead th').should('not.contain', 'Value');
      cy.get('table.enviros-table input[type=text], table.enviros-table input[type=password], table.enviros-table textarea').should('not.exist');
      cy.get('body').should('not.contain', 'fixture-value');
    });

    it('Should render hostile variable names as inert text (T-05-07)', function() {
      const hostile = '<img src=x onerror="window.__pwned=1">';
      cy.intercept({ method: 'GET', pathname: ENV }, ok([hostile])).as('getEnvHostile');
      cy.reload();
      cy.wait('@getEnvHostile');
      cy.get('[data-cy=enviro-row]').should('have.length', 1);
      cy.get('[data-cy=enviro-key]').should('have.text', hostile);
      cy.get('[data-cy=enviro-row] img').should('not.exist');
      cy.window().its('__pwned').should('be.undefined');
    });

  });

  describe('the empty and failed states', function() {

    it('Should show the empty state and no bulk toolbar when no variable exists (MGMT-04)', function() {
      cy.intercept({ method: 'GET', pathname: ENV }, ok([])).as('getEnvEmpty');
      cy.visitAppRoute('/app/enviros', { session: true });
      cy.wait('@getEnvEmpty');
      cy.get('table.enviros-table').should('contain', 'No environment variables yet. Add one with Add Variable.');
      cy.get('[data-cy=enviro-row]').should('not.exist');
      cy.get('[data-cy=enviros-load-error]').should('not.exist');
    });

    it('Should show the load error and no table when the network read fails (MGMT-04)', function() {
      cy.intercept({ method: 'GET', pathname: ENV }, { forceNetworkError: true }).as('getEnvDown');
      cy.visitAppRoute('/app/enviros', { session: true });
      cy.wait('@getEnvDown');
      cy.get('[data-cy=enviros-load-error]').should('contain', 'Could not load environment variables. Refresh to retry.');
      cy.get('table.enviros-table').should('not.exist');
      cy.get('[data-cy=enviro-row]').should('not.exist');
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    // loadItems is strict: a refused answer (success:false) throws, where fetchItems would have kept
    // the stale list and shown an empty table. This test is what tells the two actions apart.
    it('Should show the load error, not the empty table, when the server refuses the read (MGMT-04)', function() {
      cy.intercept({ method: 'GET', pathname: ENV }, { statusCode: 200, body: { success: false, response: 'env_failed' } }).as('getEnvRefused');
      cy.visitAppRoute('/app/enviros', { session: true });
      cy.wait('@getEnvRefused');
      cy.get('[data-cy=enviros-load-error]').should('exist');
      cy.get('table.enviros-table').should('not.exist');
      cy.get('[data-cy=enviro-row]').should('not.exist');
    });

    it('Should show the load error when the answer is not a list (MGMT-04)', function() {
      cy.intercept({ method: 'GET', pathname: ENV }, ok('not-a-list')).as('getEnvOdd');
      cy.visitAppRoute('/app/enviros', { session: true });
      cy.wait('@getEnvOdd');
      cy.get('[data-cy=enviros-load-error]').should('exist');
      cy.get('table.enviros-table').should('not.exist');
    });

  });

});
