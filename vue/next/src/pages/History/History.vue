<template>
  <div>
    <b-breadcrumb>
      <b-breadcrumb-item active>History</b-breadcrumb-item>
    </b-breadcrumb>
    <h1 class="page-title">History</h1>

    <div v-if="loading" class="py-4 text-center">Loading...</div>
    <!-- D-02: the tabs are bound BY ID. v-model:id carries a string; plain v-model or v-model:index
         would bind the wrong thing (AppTabs header, research Pitfall 4). -->
    <AppTabs v-else v-model:id="activeTabId" content-class="mt-3">

      <!-- Audit Log Tab -->
      <AppTab id="audit" title="Audit Log" :title-link-attributes="auditTabLink">
        <div data-cy="pane-audit">
          <div v-if="!auditlog.length" class="text-muted">No audit events.</div>
          <table v-else class="table table-striped table-sm">
            <thead>
              <tr>
                <th>Date</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, i) in auditlog" :key="i" :class="rowClass(item)" data-cy="audit-row">
                <td style="white-space:nowrap">{{ formatDate(item.date) }}</td>
                <td>{{ item.message }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </AppTab>

      <!-- Build Log Tab -->
      <AppTab id="builds" title="Build Log" :title-link-attributes="buildTabLink">
        <div data-cy="pane-build">
          <div v-if="!buildlog.length" class="text-muted">No build logs.</div>
          <table v-else class="table table-striped table-sm">
            <thead>
              <tr>
                <th>Date</th>
                <th>Name / Device</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, i) in buildlog" :key="i" data-cy="build-row">
                <td class="text-nowrap">{{ formatDate(item.date) }}</td>
                <td>{{ item.name }}</td>
                <td>
                  <b-badge :variant="buildStatusVariant(item.status)">{{ item.status || '—' }}</b-badge>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </AppTab>

    </AppTabs>
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia';
import AppTabs from '@/ui/AppTabs.vue';
import AppTab from '@/ui/AppTab.vue';
import { useAuditlogStore } from '@/stores/auditlog.js';
import { useBuildlogStore } from '@/stores/buildlog.js';
import { buildStatusVariant } from '@/utils/buildLog.js';

// HIST-01/HIST-02, the Phase 6 tracer, ported from vue/src/pages/History/History.vue (D-01, D-02):
// Options API, store getters and actions mapped inside methods:, plain <table>. This slice builds
// only the tab shell (bound to the route by id) and the first-page rows of both logs; filters,
// inline expand, build-log dialog and Load more land in 06-02.
//
// The shared BuildLogDialog is NOT mounted here: Notifications.vue hosts the one dialog in the app
// and pages ask for it through openBuildLog() in @/ui/buildLogDialog.js (06-02 wires the row action).
export default {
  name: 'History',
  components: { AppTabs, AppTab },
  data() {
    return {
      loading: true,
      // Tab-button attributes live in data, NOT as inline template literals: BTabs re-reads the
      // AppTabs slot on every update and an inline object is a new prop value each time, which
      // makes BTabs recurse ("Maximum recursive updates exceeded in component <BTabs>"). Any
      // object-valued AppTab prop must keep a stable identity (06-01 finding; same for 6b Profile).
      auditTabLink: { 'data-cy': 'tab-audit-log' },
      buildTabLink: { 'data-cy': 'tab-build-log' },
      auditlog: [],
      buildlog: [],
    };
  },
  computed: {
    activeTabId: {
      // The route is the source of truth: $route.name -> getter -> AppTabs `id` -> BTabs.
      // No watcher is needed; the computed dependency on this.$route.name is the whole link.
      get() {
        return this.$route.name === 'HistoryBuilds' ? 'builds' : 'audit';
      },
      set(id) {
        const target = id === 'builds' ? 'HistoryBuilds' : 'HistoryAudit';
        if (this.$route.name !== target) {
          // vue-router 4 rejects a duplicate navigation; it is benign here.
          this.$router.push({ name: target }).catch(() => { /* duplicate navigation */ });
        }
      },
    },
  },
  created() {
    this.loadData();
  },
  methods: {
    ...mapState(useAuditlogStore, { getAuditItems: 'getItems' }),
    ...mapState(useBuildlogStore, { getBuildItems: 'getItems' }),
    ...mapActions(useAuditlogStore, ['fetchAuditlog']),
    ...mapActions(useBuildlogStore, ['fetchBuildLog']),
    buildStatusVariant,
    formatDate(val) {
      if (!val) return '—';
      return new Date(val).toLocaleString();
    },
    rowClass(item) {
      if (!item.flags) return '';
      if (item.flags.includes('danger')) return 'table-danger';
      if (item.flags.includes('warning')) return 'table-warning';
      return '';
    },
    loadData() {
      this.loading = true;
      // Each table takes its first page independently; a rejected request leaves that table
      // empty and never keeps "Loading..." on screen.
      return Promise.allSettled([this.fetchAuditlog(), this.fetchBuildLog()]).then(([audit, build]) => {
        if (audit.status === 'fulfilled') this.auditlog = (this.getAuditItems() || []).slice();
        if (build.status === 'fulfilled') this.buildlog = (this.getBuildItems() || []).slice();
      }).finally(() => {
        this.loading = false;
      });
    },
  },
};
</script>
