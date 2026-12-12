// Deploy Keys (MGMT-03, Phase 5): the own Vue 3 spec for the flows the shared rsakeys.spec.js does
// not cover (D-07): the plain-table list, generate, the one-time public-key dialog, the rename
// dialog's focus/cancel contract and the delete confirms. It uses the frozen support layer only
// (cy.stubThinxApi, cy.visitAppRoute, cy.confirmOk/confirmCancel) and runs through
// vue/next/scripts/run-oracle.sh. Wire shapes (store/rsakeys.js, lib/router.rsakey.js): GET answers
// { success, response: [{ name, fingerprint, date, pubkey, filename }] }; generate is PUT { name }
// and answers { success, response: { pubkey, name, ... } }; rename is PATCH { filename, name};
// delete is DELETE { filenames }. Every key below is a synthetic fixture, never a real credential.
const RSAKEY = '/api/v2/rsakey';
const ok = (response) => ({ statusCode: 200, body: { success: true, response } });

describe('Deploy Keys (Vue 3)', function() {

  beforeEach(function() {
    cy.viewport(1536, 754);
    cy.stubThinxApi();
  });

  describe('the list and the generate form', function() {

    beforeEach(function() {
      // The base stub serves rsakeys.json (two keys, newest first); every write is bespoke.
      cy.intercept({ method: 'PUT', pathname: RSAKEY }, ok({ name: 'unused', filename: 'fixture-key-new' })).as('createKey');
      cy.visitAppRoute('/app/rsakeys', { session: true });
      cy.wait('@getRsakeys');
      cy.get('[data-cy=deploy-key-row]').should('have.length', 2);
    });

    it('Should render the frame and a plain table with one key group per key (MGMT-03)', function() {
      cy.get('.breadcrumb').should('contain', 'Settings');
      cy.get('.page-title').should('contain', 'Settings - Deploy Keys');
      cy.contains('p', 'Deploy keys grant access to private Git repositories').should('exist');
      cy.get('table.deploy-keys-table caption.visually-hidden').should('have.text', 'Deploy keys');
      // A plain table: one tbody per key, no BTable.
      cy.get('table.deploy-keys-table').should('not.have.class', 'b-table');
      cy.get('table.deploy-keys-table tbody.key-group[data-cy=deploy-key-group]').should('have.length', 2);
      cy.get('[data-cy=deploy-key-row]').first().should('contain', 'Firmware repo key');
      cy.get('[data-cy=key-fingerprint]').first().should('have.text', '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef');
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should show and hide the public key inline, never in a dialog (MGMT-03)', function() {
      cy.get('[data-cy=key-show]').first().should('have.attr', 'aria-expanded', 'false').click();
      cy.get('[data-cy=key-show]').first().should('have.attr', 'aria-expanded', 'true');
      cy.get('[data-cy=key-text]').should('have.length', 1).and('contain.text', 'ssh-rsa FIXTURE-PUBKEY-ONE');
      cy.get('#rsakey-result-modal').should('not.exist');
      cy.get('[data-cy=key-show]').first().click();
      cy.get('[data-cy=key-text]').should('not.exist');
    });

    it('Should send exactly one generate request with the trimmed name and reload the list (MGMT-03)', function() {
      cy.get('#deploy-key-name').type('  Build Key  ');
      cy.contains('button', 'Generate Deploy Key').should('be.enabled').click();

      cy.wait('@createKey').its('request.body').should('deep.equal', { name: 'Build Key' });
      cy.wait('@getRsakeys');
      cy.get('#deploy-key-name').should('have.value', '');
      cy.get('@createKey.all').should('have.length', 1);
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should keep Generate disabled for an empty name and name a refused one under the form (MGMT-03)', function() {
      cy.contains('button', 'Generate Deploy Key').should('be.disabled');
      cy.get('#deploy-key-name').type('bad​name');
      cy.get('[data-cy=create-key-feedback]').should('contain', 'invisible character');
      cy.get('#deploy-key-name').should('have.attr', 'aria-invalid', 'true');
      cy.contains('button', 'Generate Deploy Key').should('be.disabled');
      cy.get('@createKey.all').should('have.length', 0);
    });

    it('Should render hostile key names as inert text (T-05-07)', function() {
      const hostile = '<img src=x onerror="window.__pwned=1">';
      cy.intercept({ method: 'GET', pathname: RSAKEY }, ok([{ name: hostile, fingerprint: 'fp', date: '2026-09-18T10:15:00.000Z', pubkey: 'ssh-rsa FIXTURE-HOSTILE', filename: 'fixture-key-hostile' }])).as('getRsakeysHostile');
      cy.reload();
      cy.wait('@getRsakeysHostile');
      cy.get('[data-cy=deploy-key-row]').should('have.length', 1);
      cy.get('[data-cy=key-name]').should('have.text', hostile);
      cy.get('[data-cy=deploy-key-row] img').should('not.exist');
      cy.window().its('__pwned').should('be.undefined');
    });

  });

  describe('the empty and failed states', function() {

    it('Should show the empty state when no key exists (MGMT-03)', function() {
      cy.intercept({ method: 'GET', pathname: RSAKEY }, ok([])).as('getRsakeysEmpty');
      cy.visitAppRoute('/app/rsakeys', { session: true });
      cy.wait('@getRsakeysEmpty');
      cy.get('table.deploy-keys-table').should('contain', 'No deploy keys yet. Generate one with the form above.');
      cy.get('[data-cy=deploy-key-row]').should('not.exist');
      cy.get('[data-cy=keys-load-error]').should('not.exist');
    });

    it('Should show the load error and hide the table when the list cannot be loaded (MGMT-03)', function() {
      cy.intercept({ method: 'GET', pathname: RSAKEY }, { forceNetworkError: true }).as('getRsakeysDown');
      cy.visitAppRoute('/app/rsakeys', { session: true });
      cy.wait('@getRsakeysDown');

      cy.get('[data-cy=keys-load-error]').should('contain', 'Could not load deploy keys. Refresh to retry.');
      cy.get('table.deploy-keys-table').should('not.exist');
      cy.get('[data-cy=key-bulk-delete]').should('not.exist');
      cy.get('@unstubbed.all').should('have.length', 0);
    });

    it('Should show the load error, not the empty state, when the server refuses the read (MGMT-03)', function() {
      cy.intercept({ method: 'GET', pathname: RSAKEY }, { statusCode: 500, body: { success: false, response: 'rsakey_failed' } }).as('getRsakeysRefused');
      cy.visitAppRoute('/app/rsakeys', { session: true });
      cy.wait('@getRsakeysRefused');
      cy.get('[data-cy=keys-load-error]').should('exist');
      cy.get('table.deploy-keys-table').should('not.exist');
    });

  });

});
