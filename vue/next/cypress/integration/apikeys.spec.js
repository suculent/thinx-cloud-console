// API Keys (MGMT-01, Phase 5). API Keys had no Vue 2 oracle (05-CONTEXT D-07), so this is an own
// Vue 3 spec run through vue/next/scripts/run-oracle.sh. It uses the frozen support layer only
// (cy.stubThinxApi, cy.visitAppRoute); GET/POST/DELETE /api/v2/apikey are bespoke intercepts
// registered after stubThinxApi so they outrank its catch-all.
// Wire shapes (store/apikeys.js, lib/router.apikey.js): GET answers { success, response: [{ name,
// hash, alias }] } (the key itself is never listed); create is POST { alias } and answers
// { success, response: { api_key, hash } }; delete is DELETE { fingerprints }. Every key, hash and
// alias below is a synthetic fixture, never a real credential.
const APIKEY = '/api/v2/apikey';
const ok = (response) => ({ statusCode: 200, body: { success: true, response } });

const TWO = [
  { name: 'fixture-name-aaaaaaaaaa1', hash: 'fixture-hash-1', alias: 'Build Key' },
  { name: 'fixture-name-bbbbbbbbbb2', hash: 'fixture-hash-2', alias: 'Device Key' },
];

describe('API Keys (Vue 3)', function() {

  beforeEach(function() {
    cy.viewport(1536, 754);
    cy.stubThinxApi();
  });

  describe('once loaded', function() {

    beforeEach(function() {
      cy.intercept({ method: 'GET', pathname: APIKEY }, ok(TWO)).as('getKeys');
      cy.intercept({ method: 'POST', pathname: APIKEY }, ok({ api_key: 'unused', hash: 'unused' })).as('createKey');
      cy.intercept({ method: 'DELETE', pathname: APIKEY }, ok('apikey_revoked')).as('deleteKeys');
      cy.visitAppRoute('/app/apikeys', { session: true });
      cy.wait('@getKeys');
    });

    it('Should render the frame and the List table with the masked keys (MGMT-01)', function() {
      cy.get('.breadcrumb').should('contain', 'Management');
      cy.get('.page-title').should('contain', 'Management - API Keys');
      cy.get('table[data-cy=apikeys-table]').should('have.class', 'table-striped');
      cy.get('[data-cy=apikeys-table] thead th').then(($th) => {
        expect($th.map((i, el) => el.textContent.trim()).get()).to.deep.equal(['', 'Alias', 'Key']);
      });
      cy.get('[data-cy=apikeys-table] tbody tr').should('have.length', 2);
      // Alias plus the last 10 characters of the name; the hash is never rendered.
      cy.get('[data-cy=apikeys-table] tbody tr').first().should('contain', 'Build Key').and('contain', '…aaaaaaaaa1');
      cy.get('[data-cy=apikeys-table]').should('not.contain.text', 'fixture-hash-1');
      cy.get('[data-cy=apikey-delete]').should('be.disabled').and('contain', 'Delete (0)');
    });

    it('Should create a key from the trimmed alias and reload the list (MGMT-01)', function() {
      cy.get('[data-cy=apikey-add]').click();
      cy.get('#create-apikey-modal').should('be.visible');
      cy.get('[data-cy=apikey-create-alias]').type('  Build Key  ');
      cy.contains('#create-apikey-modal button', 'Create').click();

      cy.wait('@createKey').its('request.body').should('deep.equal', { alias: 'Build Key' });
      cy.wait('@getKeys');
      cy.get('#create-apikey-modal').should('not.exist');
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should send nothing for a blank or whitespace-only alias and keep the modal open (MGMT-01)', function() {
      cy.get('[data-cy=apikey-add]').click();
      cy.get('#create-apikey-modal').should('be.visible');
      cy.contains('#create-apikey-modal button', 'Create').click();
      cy.get('[data-cy=apikey-create-alias]').type('   ');
      cy.contains('#create-apikey-modal button', 'Create').click();

      cy.get('#create-apikey-modal').should('be.visible');
      cy.get('@createKey.all').should('have.length', 0);
      cy.get('[data-cy=apikeys-error]').should('not.exist');
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should delete the selected key by its hash and show the refreshed list (MGMT-01)', function() {
      // The store re-reads GET /apikey after the delete; serve the shortened list from then on.
      cy.intercept({ method: 'GET', pathname: APIKEY }, ok([TWO[1]])).as('getKeysAfterDelete');

      cy.get('#checkbox0').check({ force: true });
      cy.get('[data-cy=apikey-delete]').should('be.enabled').and('contain', 'Delete (1)');
      cy.get('[data-cy=apikey-delete]').click();

      cy.wait('@deleteKeys').its('request.body').should('deep.equal', { fingerprints: ['fixture-hash-1'] });
      cy.wait('@getKeysAfterDelete');
      cy.get('[data-cy=apikeys-table] tbody tr').should('have.length', 1);
      cy.get('[data-cy=apikeys-table] tbody tr').should('contain', 'Device Key');
      // The selection resets after the delete attempt.
      cy.get('[data-cy=apikey-delete]').should('be.disabled').and('contain', 'Delete (0)');
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should delete two selected keys by their hashes with select-all (MGMT-01)', function() {
      cy.get('#checkboxX').check({ force: true });
      cy.get('[data-cy=apikey-delete]').should('contain', 'Delete (2)');
      cy.get('[data-cy=apikey-delete]').click();

      cy.wait('@deleteKeys').its('request.body').should('deep.equal', { fingerprints: ['fixture-hash-1', 'fixture-hash-2'] });
      cy.get('[data-cy=apikey-delete]').should('be.disabled').and('contain', 'Delete (0)');
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should show the delete failure and reset the selection (MGMT-01)', function() {
      cy.intercept({ method: 'DELETE', pathname: APIKEY }, { statusCode: 500, body: { success: false, response: 'delete_failed' } }).as('deleteKeysRefused');
      cy.get('#checkbox1').check({ force: true });
      cy.get('[data-cy=apikey-delete]').click();

      cy.wait('@deleteKeysRefused').its('request.body').should('deep.equal', { fingerprints: ['fixture-hash-2'] });
      cy.get('[data-cy=apikeys-error]').should('contain', 'Failed to delete API keys.');
      cy.get('[data-cy=apikey-delete]').should('be.disabled').and('contain', 'Delete (0)');
      cy.get('[data-cy=apikeys-table] tbody tr').should('have.length', 2);
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should render hostile alias strings as inert text (T-05-07)', function() {
      const hostile = '<img src=x onerror="window.__pwned=1">';
      cy.intercept({ method: 'GET', pathname: APIKEY }, ok([{ name: 'fixture-name-cccccccccc3', hash: 'fixture-hash-3', alias: hostile }])).as('getKeysHostile');
      cy.reload();
      cy.wait('@getKeysHostile');
      cy.get('[data-cy=apikeys-table] tbody tr').should('have.length', 1);
      cy.get('[data-cy=apikeys-table] tbody tr').should('contain.text', hostile);
      cy.get('[data-cy=apikeys-table] tbody img').should('not.exist');
      cy.window().its('__pwned').should('be.undefined');
    });

  });

  describe('when the list cannot be loaded', function() {

    it('Should show the load error and render no table (MGMT-01)', function() {
      cy.intercept({ method: 'GET', pathname: APIKEY }, { forceNetworkError: true }).as('getKeysDown');
      cy.visitAppRoute('/app/apikeys', { session: true });
      cy.wait('@getKeysDown');

      cy.get('[data-cy=apikeys-load-error]').should('contain', 'Could not load API keys. Refresh to retry.');
      cy.get('[data-cy=apikeys-table]').should('not.exist');
      cy.get('[data-cy=apikey-delete]').should('be.disabled').and('contain', 'Delete (0)');
      // The header reads the profile once; the failed key read is the only other page request.
      cy.get('@getProfile.all').should('have.length', 1);
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should show an empty table, not the load error, when the server refuses the read (MGMT-01)', function() {
      cy.intercept({ method: 'GET', pathname: APIKEY }, { statusCode: 500, body: { success: false, response: 'apikey_failed' } }).as('getKeysRefused');
      cy.visitAppRoute('/app/apikeys', { session: true });
      cy.wait('@getKeysRefused');

      cy.get('[data-cy=apikeys-table] tbody tr').should('have.length', 0);
      cy.get('[data-cy=apikeys-load-error]').should('not.exist');
    });

  });

});
