// Profile tab frame and AdminUsers table (PROF-01/PROF-04, ADMIN-01, Phase 6 plan 06-03 tracer).
// The frozen shared profile.spec.js covers load/save and the admin tab toggle, and the shared
// admin.spec.js needs a live admin account (it skips without CYPRESS_ADMIN_USER). This own Vue 3
// spec pins what neither reaches: the five tabs bound by id, the Admin tab ABSENT from the DOM for a
// non-admin, the AdminUsers table rendering rows from a stubbed envelope, the Phase-4 WR-02 `|| []`
// guard for an empty `{success: true}` envelope, and the router-level block for a non-admin.
// It uses the frozen support layer only (cy.stubThinxApi, cy.visitAppRoute with a forged session).
// The fail-on-[Vue warn] hook and the securitypolicyviolation listener (support/e2e.js) run after
// every test, so a warning or a CSP break fails the test that raised it.
describe('Profile tab frame and AdminUsers table (Vue 3)', function() {

  beforeEach(function() {
    cy.viewport(1536, 754);
  });

  describe('Profile tabs by id', function() {

    it('Should render all five tabs by their data-cy for an admin profile', function() {
      cy.stubThinxApi({ profile: 'api/profile-admin.json' });
      cy.visitAppRoute('/app/profile', { session: true });
      cy.get('.page-title').should('contain', 'My Profile');
      ['profile', 'notifications', 'avatar', 'account', 'admin'].forEach((name) => {
        cy.get('[data-cy=tab-' + name + ']').should('exist');
      });
      cy.get('[data-cy=tab-profile]').should('have.attr', 'aria-selected', 'true');
      cy.get('[data-cy=pane-profile]').should('be.visible');
      cy.get('[data-cy=pane-admin]').should('not.be.visible');
    });

    it('Should switch the active tab by id when a tab is clicked', function() {
      cy.stubThinxApi({ profile: 'api/profile-admin.json' });
      cy.visitAppRoute('/app/profile', { session: true });
      cy.get('[data-cy=tab-profile]').should('have.attr', 'aria-selected', 'true');
      cy.get('[data-cy=tab-admin]').click();
      cy.get('[data-cy=tab-admin]').should('have.attr', 'aria-selected', 'true');
      cy.get('[data-cy=tab-profile]').should('have.attr', 'aria-selected', 'false');
      cy.get('[data-cy=pane-admin]').should('be.visible');
      cy.get('[data-cy=pane-profile]').should('not.be.visible');
      cy.get('[data-cy=tab-profile]').click();
      cy.get('[data-cy=pane-profile]').should('be.visible');
    });

    it('Should remove the Admin tab from the DOM (not merely hide it) for a non-admin profile', function() {
      cy.stubThinxApi();
      cy.visitAppRoute('/app/profile', { session: true });
      cy.get('[data-cy=tab-profile]').should('exist');
      cy.get('[data-cy=tab-notifications]').should('exist');
      cy.get('[data-cy=tab-avatar]').should('exist');
      cy.get('[data-cy=tab-account]').should('exist');
      cy.get('[data-cy=tab-admin]').should('not.exist');
      cy.get('[data-cy=pane-admin]').should('not.exist');
      cy.get('[role=tab]').should('have.length', 4);
    });

    it('Should replace the tabs with the load error when the profile cannot be reached', function() {
      cy.stubThinxApi();
      cy.intercept({ method: 'GET', pathname: '/api/v2/profile' }, { forceNetworkError: true }).as('profileDown');
      cy.visitAppRoute('/app/profile', { session: true });
      cy.get('[data-cy=profile-load-error]').should('contain', 'Could not load your profile. Refresh to retry.');
      cy.get('[data-cy=tab-profile]').should('not.exist');
      cy.get('[data-cy=profile-first-name]').should('not.exist');
    });

  });

  describe('AdminUsers table', function() {

    it('Should render one user-row per user from the stubbed envelope', function() {
      cy.stubThinxApi({ profile: 'api/profile-admin.json' });
      cy.visitAppRoute('/app/admin/users', { session: true });
      cy.get('[data-cy=admin-users-title]').should('contain', 'Admin');
      cy.get('[data-cy=users-table]').should('be.visible');
      cy.get('[data-cy=user-row]').should('have.length', 3);
      cy.contains('[data-cy=user-row]', 'alpha-user').should('contain', 'alpha@example.test');
      cy.contains('[data-cy=user-row]', 'cypress-test').should('contain', 'Yes');
    });

    it('Should render zero rows and no error for an empty-success envelope (WR-02 || [] guard)', function() {
      cy.stubThinxApi({ profile: 'api/profile-admin.json' });
      // {success: true} with no `response`: the store keeps `undefined`, the page must read [].
      cy.intercept({ method: 'GET', pathname: '/api/v2/admin/users' }, { statusCode: 200, body: { success: true } }).as('emptyUsers');
      cy.visitAppRoute('/app/admin/users', { session: true });
      cy.wait('@emptyUsers');
      cy.get('[data-cy=users-table]').should('be.visible');
      cy.get('[data-cy=user-row]').should('have.length', 0);
      cy.get('[data-cy=users-table]').should('contain', 'No users.');
      cy.get('.alert-danger').should('not.exist');
    });

    it('Should show "Failed to load users." when the request never gets a response', function() {
      cy.stubThinxApi({ profile: 'api/profile-admin.json' });
      cy.intercept({ method: 'GET', pathname: '/api/v2/admin/users' }, { forceNetworkError: true }).as('usersDown');
      cy.visitAppRoute('/app/admin/users', { session: true });
      cy.get('.alert-danger').should('contain', 'Failed to load users.');
    });

  });

  describe('Admin route guard (UNREG-01 fix, consumed not re-implemented)', function() {

    // PROF-04's full non-admin NEGATIVE verification is deferred at v1.999 (no non-admin account to
    // run against live). This case proves the client guard redirect (meta.admin + to.matched), NOT
    // the API 403: the API stays the authority on every /admin route.
    it('Should redirect a non-admin direct visit to /app/admin/users to the dashboard', function() {
      cy.stubThinxApi();
      cy.visitAppRoute('/app/admin/users', { session: true });
      cy.hash().should('eq', '#/app/dashboard');
      cy.get('[data-cy=users-table]').should('not.exist');
      cy.get('[data-cy=admin-users-title]').should('not.exist');
    });

    it('Should let an admin reach /app/admin/users', function() {
      cy.stubThinxApi({ profile: 'api/profile-admin.json' });
      cy.visitAppRoute('/app/admin/users', { session: true });
      cy.hash().should('eq', '#/app/admin/users');
      cy.get('[data-cy=users-table]').should('be.visible');
    });

  });

});
