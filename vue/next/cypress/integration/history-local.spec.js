// History tab-by-id + deep-link (HIST-01/HIST-02, Phase 6 tracer, D-02). The frozen shared
// history.spec.js covers URL reflection after a hard load at /app/history; this own Vue 3 spec is the
// discriminator for the wrapper binding: the route is the source of truth for the active tab (bound
// by AppTabs v-model:id, not by index), so a deep link lands on the right tab and a tab click
// pushes the route name. It uses the frozen support layer only (cy.stubThinxApi, cy.visitAppRoute
// with a forged session). The fail-on-[Vue warn] hook and the securitypolicyviolation listener
// (support/e2e.js) run after every test, so a warning or a CSP break fails the test that raised it.
describe('History tab-by-id and deep links (Vue 3)', function() {

  beforeEach(function() {
    cy.viewport(1536, 754);
    cy.stubThinxApi();
  });

  function loaded() {
    cy.get('.page-title').should('contain', 'History');
    cy.get('[data-cy=audit-row]').should('have.length', 4);
  }

  it('Should activate the Build Log tab on a deep link to /app/history/builds', function() {
    cy.visitAppRoute('/app/history/builds', { session: true });
    cy.get('.page-title').should('contain', 'History');
    cy.get('[data-cy=tab-build-log]').should('have.attr', 'aria-selected', 'true');
    cy.get('[data-cy=tab-audit-log]').should('have.attr', 'aria-selected', 'false');
    cy.get('[data-cy=pane-build]').should('be.visible');
    cy.get('[data-cy=pane-audit]').should('not.be.visible');
    cy.get('[data-cy=build-row]').should('have.length', 3);
    cy.hash().should('eq', '#/app/history/builds');
  });

  it('Should activate the Audit Log tab on a deep link to /app/history/audit', function() {
    cy.visitAppRoute('/app/history/audit', { session: true });
    loaded();
    cy.get('[data-cy=tab-audit-log]').should('have.attr', 'aria-selected', 'true');
    cy.get('[data-cy=tab-build-log]').should('have.attr', 'aria-selected', 'false');
    cy.get('[data-cy=pane-audit]').should('be.visible');
    cy.get('[data-cy=pane-build]').should('not.be.visible');
    cy.hash().should('eq', '#/app/history/audit');
  });

  it('Should redirect /app/history to the Audit tab', function() {
    cy.visitAppRoute('/app/history', { session: true });
    loaded();
    cy.hash().should('eq', '#/app/history/audit');
    cy.get('[data-cy=tab-audit-log]').should('have.attr', 'aria-selected', 'true');
  });

  it('Should push the route name when a tab is clicked, in both directions', function() {
    cy.visitAppRoute('/app/history/audit', { session: true });
    loaded();
    cy.get('[data-cy=tab-build-log]').click();
    cy.hash().should('eq', '#/app/history/builds');
    cy.get('[data-cy=tab-build-log]').should('have.attr', 'aria-selected', 'true');
    cy.get('[data-cy=pane-build]').should('be.visible');
    cy.get('[data-cy=tab-audit-log]').click();
    cy.hash().should('eq', '#/app/history/audit');
    cy.get('[data-cy=tab-audit-log]').should('have.attr', 'aria-selected', 'true');
    cy.get('[data-cy=pane-audit]').should('be.visible');
  });

  it('Should follow the route (browser back) because the route, not the tab order, is the source of truth', function() {
    cy.visitAppRoute('/app/history/audit', { session: true });
    loaded();
    cy.get('[data-cy=tab-build-log]').click();
    cy.hash().should('eq', '#/app/history/builds');
    cy.go('back');
    cy.hash().should('eq', '#/app/history/audit');
    cy.get('[data-cy=tab-audit-log]').should('have.attr', 'aria-selected', 'true');
    cy.get('[data-cy=pane-audit]').should('be.visible');
  });

});
