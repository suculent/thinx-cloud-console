<template>
  <div>
    <div class="page-top-line">
      <h1 data-cy="admin-users-title">Admin · Users</h1>
    </div>
    <AppAlert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</AppAlert>
    <AppAlert v-if="message" variant="success" show dismissible @dismissed="message = ''">{{ message }}</AppAlert>

    <div v-if="loading">Loading users…</div>
    <div v-else>
      <table class="table table-striped" data-cy="users-table">
        <thead>
          <tr>
            <th>Username</th>
            <th>Email</th>
            <th>Admin</th>
            <th>Last login</th>
            <th>Devices</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.owner" data-cy="user-row">
            <td>{{ user.username }}</td>
            <td>{{ user.email }}</td>
            <td>
              <b-badge v-if="user.admin" variant="success">Yes</b-badge>
              <span v-else class="text-muted">—</span>
            </td>
            <td>{{ formatDate(user.last_login) }}</td>
            <td>{{ user.device_count }}</td>
            <!-- Revoke / Impersonate land in 06-05; the tracer renders the rows only. -->
            <td></td>
          </tr>
          <tr v-if="users.length === 0">
            <td colspan="6" class="text-center text-muted">No users.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia';
import AppAlert from '@/ui/AppAlert.vue';
import { useAdminStore } from '@/stores/admin.js';

// Options API; the store getter and action are mapped inside methods:, as in History. Client-side
// pagination, session revoke and impersonation are added by 06-05.
export default {
  name: 'AdminUsers',
  components: { AppAlert },
  data() {
    return {
      loading: true,
      error: '',
      message: '',
    };
  },
  computed: {
    // Phase-4 WR-02 guard: fetchUsers stores result.response as is, so an empty `{success: true}`
    // envelope leaves the store list undefined. `|| []` renders zero rows instead of crashing.
    users() { return this.getUsers() || []; },
  },
  async created() {
    try {
      await this.fetchUsers();
    } catch (e) {
      this.error = 'Failed to load users.';
    } finally {
      this.loading = false;
    }
  },
  methods: {
    ...mapState(useAdminStore, { getUsers: 'getUsers' }),
    ...mapActions(useAdminStore, ['fetchUsers']),
    formatDate(ts) {
      if (!ts) return '—';
      try { return new Date(ts).toLocaleString(); } catch (_e) { return String(ts); }
    },
  },
};
</script>
