<template>
  <div>
    <b-breadcrumb>
      <b-breadcrumb-item active>My Profile</b-breadcrumb-item>
    </b-breadcrumb>
    <h1 class="page-title">My Profile</h1>

    <AppAlert v-if="error" variant="danger" show dismissible @dismissed="error = null">{{ error }}</AppAlert>
    <AppAlert v-if="message" variant="success" show dismissible @dismissed="message = null">{{ message }}</AppAlert>

    <div v-if="loading" class="py-4 text-center">Loading...</div>
    <AppAlert v-else-if="loadFailed" variant="danger" show data-cy="profile-load-error">Could not load your profile. Refresh to retry.</AppAlert>
    <!-- The tabs are bound BY ID (v-model:id, the 06-01 mechanism). Every AppTab has a stable explicit id
         and every object-valued prop (title-link-attributes) is a stable reference from data(): an
         inline literal is a new object on each render and makes BTabs recurse. -->
    <AppTabs v-else v-model:id="activeTabId" content-class="mt-3">

      <!-- Profile Tab -->
      <AppTab id="profile" title="Profile" active :title-link-attributes="profileTabLink">
        <div data-cy="pane-profile">
          <b-form style="max-width:500px" @submit.prevent="saveProfile">
            <b-form-group label="First Name">
              <b-form-input v-model="form.first_name" data-cy="profile-first-name" />
            </b-form-group>
            <b-form-group label="Last Name">
              <b-form-input v-model="form.last_name" data-cy="profile-last-name" />
            </b-form-group>
            <b-form-group label="Mobile Phone">
              <b-form-input v-model="form.mobile_phone" type="tel" data-cy="profile-mobile-phone" />
            </b-form-group>
            <b-form-group
              label="Timezone"
              description="IANA tz database name (e.g. Europe/Prague, America/Los_Angeles). The server computes the offset (with DST) when needed."
            >
              <b-form-input v-model="form.timezone_abbr" placeholder="e.g. Europe/Prague" data-cy="profile-timezone-abbr" />
            </b-form-group>
            <b-button type="submit" variant="primary" data-cy="save-profile" :disabled="saving">
              {{ saving ? 'Saving...' : 'Save Profile' }}
            </b-button>
          </b-form>
        </div>
      </AppTab>

      <!-- Notifications Tab. AppCheckbox delivers the new VALUE to @change (a bare BFormCheckbox would
           deliver the DOM Event), which is what the frozen mutual-exclusion logic expects. -->
      <AppTab id="notifications" title="Notifications" :title-link-attributes="notificationsTabLink">
        <div data-cy="pane-notifications">
          <b-form style="max-width:400px" @submit.prevent="saveNotifications">
            <b-form-group label="Notification preferences">
              <AppCheckbox v-model="notifForm.all" class="mb-2" data-cy="notif-all" @change="notificationChanged('all', $event)">All notifications</AppCheckbox>
              <AppCheckbox v-model="notifForm.important" class="mb-2" data-cy="notif-important" @change="notificationChanged('important', $event)">Important notifications only</AppCheckbox>
              <AppCheckbox v-model="notifForm.info" data-cy="notif-info" @change="notificationChanged('info', $event)">Informational notifications</AppCheckbox>
            </b-form-group>
            <b-button type="submit" variant="primary" data-cy="save-notifications" :disabled="saving">
              {{ saving ? 'Saving...' : 'Save Notifications' }}
            </b-button>
          </b-form>
        </div>
      </AppTab>

      <!-- Avatar Tab. The b-form-file is handled inline (no wrapper): the chosen File is read from the
           @update:model-value argument, never from event.target.files, because bootstrap-vue-next does
           not hand the page a native change Event it can rely on. -->
      <AppTab id="avatar" title="Avatar" :title-link-attributes="avatarTabLink">
        <div data-cy="pane-avatar" style="max-width:400px">
          <div class="mb-3">
            <img
              :src="avatarSrc"
              class="rounded-circle mb-2"
              style="width:96px;height:96px;object-fit:cover"
              alt="Profile avatar"
              data-cy="avatar-preview"
            />
          </div>
          <b-form-group label="Upload new avatar (JPEG or PNG, max 2 MB)">
            <b-form-file
              :model-value="avatarFile"
              accept="image/jpeg,image/png"
              data-cy="avatar-file"
              :disabled="avatarUploading"
              @update:model-value="onAvatarFileChange"
            />
          </b-form-group>
          <b-button
            variant="primary"
            data-cy="save-avatar"
            :disabled="!avatarB64 || avatarUploading"
            @click="saveAvatar"
          >
            {{ avatarUploading ? 'Uploading...' : 'Save Avatar' }}
          </b-button>
        </div>
      </AppTab>

      <!-- Account Tab: shell only, the body lands in 06-04. -->
      <AppTab id="account" title="Account" :title-link-attributes="accountTabLink">
        <div data-cy="pane-account"></div>
      </AppTab>

      <!-- Admin Tab: visible only to admin users (v-if removes it from the DOM for non-admins, PROF-04). -->
      <AppTab v-if="profile && profile.admin === true" id="admin" title="Admin" :title-link-attributes="adminTabLink">
        <div data-cy="pane-admin" style="max-width:500px">
          <b-card border-variant="secondary">
            <p class="mb-2">Open the admin console to manage users, revoke sessions, and impersonate non-admin users for support.</p>
            <router-link to="/app/admin/users" class="btn btn-primary btn-sm">Open Admin Console</router-link>
          </b-card>
        </div>
      </AppTab>

    </AppTabs>
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia';
import AppAlert from '@/ui/AppAlert.vue';
import AppTabs from '@/ui/AppTabs.vue';
import AppTab from '@/ui/AppTab.vue';
import AppCheckbox from '@/ui/AppCheckbox.vue';
import { useProfileStore } from '@/stores/profile.js';
import { avatarDataUri } from '@/utils/avatar.js';
// Static import (Vite resolves it to a URL); require() does not exist under Vite.
import defaultAvatar from '@/assets/thinx/default_avatar_sm.png';

// Options API; the store getter and actions are mapped inside methods:, as in History.
export default {
  name: 'Profile',
  components: { AppAlert, AppTabs, AppTab, AppCheckbox },
  data() {
    return {
      // Tab-button attributes live in data, never as inline template literals (see the template note).
      profileTabLink: { 'data-cy': 'tab-profile' },
      notificationsTabLink: { 'data-cy': 'tab-notifications' },
      avatarTabLink: { 'data-cy': 'tab-avatar' },
      accountTabLink: { 'data-cy': 'tab-account' },
      adminTabLink: { 'data-cy': 'tab-admin' },
      activeTabId: 'profile',
      loading: true,
      loadFailed: false,
      saving: false,
      error: null,
      message: null,
      profile: null,
      form: {
        first_name: '',
        last_name: '',
        mobile_phone: '',
        // Matches the legacy storage shape (lib/thinx/owner.js + device.js consume info.timezone_abbr).
        // The bare `info.timezone` key that earlier Vue versions wrote is silently ignored by the
        // device side, so a save nulls it (see saveProfile).
        timezone_abbr: '',
      },
      notifForm: {
        all: false,
        important: false,
        info: false,
      },
      // The chosen File (what b-form-file's model carries) and its base64 payload.
      avatarFile: null,
      avatarB64: null,
      avatarUploading: false,
    };
  },
  computed: {
    avatarSrc() {
      return avatarDataUri(this.profile && this.profile.avatar) || defaultAvatar;
    },
  },
  created() {
    this.loadProfile();
  },
  methods: {
    ...mapState(useProfileStore, { getProfile: 'getProfile' }),
    ...mapActions(useProfileStore, ['fetchProfile', 'updateProfile', 'uploadAvatar']),
    // A network failure throws out of fetchProfile (audit W2): show one load error in place of the
    // tabs and a blank form, so nothing stale is saved. A refused reply resolves with the current
    // profile, as before.
    async loadProfile() {
      this.loading = true;
      try {
        await this.fetchProfile();
        this.profile = this.getProfile();
        if (this.profile && this.profile.info) {
          const info = this.profile.info;
          this.form.first_name = info.first_name || '';
          this.form.last_name = info.last_name || '';
          this.form.mobile_phone = info.mobile_phone || '';
          // Read `timezone_abbr` (canonical); fall back to the bare `timezone` key for accounts whose
          // only timezone value came from the earlier broken Vue saveProfile path.
          this.form.timezone_abbr = info.timezone_abbr || info.timezone || '';
          const notif = info.notifications || {};
          this.notifForm.all = !!notif.all;
          this.notifForm.important = !!notif.important;
          this.notifForm.info = !!notif.info;
          if (this.notifForm.all) {
            this.notifForm.important = false;
            this.notifForm.info = false;
          }
        }
        this.loadFailed = false;
      } catch (e) {
        this.profile = null;
        this.form.first_name = '';
        this.form.last_name = '';
        this.form.mobile_phone = '';
        this.form.timezone_abbr = '';
        this.notifForm.all = false;
        this.notifForm.important = false;
        this.notifForm.info = false;
        this.loadFailed = true;
        this.error = null;
      } finally {
        this.loading = false;
      }
    },
    async saveProfile() {
      this.saving = true;
      // Send only the keys this form owns. users/edit merges `info` key by key, so absent keys are
      // kept. Copying the whole info snapshot taken at page load would revert keys written elsewhere
      // since then, e.g. info.transformers from the Transformers page (35 WR-04).
      const info = {
        first_name: this.form.first_name,
        last_name: this.form.last_name,
        mobile_phone: this.form.mobile_phone,
        timezone_abbr: this.form.timezone_abbr,
      };
      // Clear the legacy bare `timezone` key. A merge cannot delete a key, so null it explicitly.
      const loadedInfo = (this.profile && this.profile.info) || {};
      if (Object.prototype.hasOwnProperty.call(loadedInfo, 'timezone') && loadedInfo.timezone !== null) info.timezone = null;
      let result;
      try {
        result = await this.updateProfile(info);
      } finally {
        this.saving = false;
      }
      if (result && result.success) {
        // When only the store's follow-up read failed (refreshed: false), reload instead, so the page
        // shows the load error rather than a stale copy (audit W2).
        if (result.refreshed === false) await this.loadProfile();
        else this.profile = this.getProfile();
        this.message = 'Profile updated.';
      } else {
        this.error = (result && result.message) || 'Failed to update profile.';
      }
    },
    notificationChanged(kind, selected) {
      if (!selected) return;
      if (kind === 'all') {
        this.notifForm.important = false;
        this.notifForm.info = false;
      } else {
        this.notifForm.all = false;
      }
    },
    async saveNotifications() {
      this.saving = true;
      // Only the notifications key: users/edit merges `info` per key, and a full info snapshot would
      // revert keys changed elsewhere since load (35 WR-04).
      let result;
      try {
        result = await this.updateProfile({
          notifications: {
            all: this.notifForm.all,
            important: this.notifForm.important,
            info: this.notifForm.info,
          },
        });
      } finally {
        this.saving = false;
      }
      if (result && result.success) this.message = 'Notification preferences saved.';
      else this.error = (result && result.message) || 'Failed to save notifications.';
    },
    // `value` is b-form-file's model: a File, a File[] (multiple) or null when cleared. It is read
    // from the handler argument, never from event.target.files.
    onAvatarFileChange(value) {
      this.avatarFile = value || null;
      const file = Array.isArray(value) ? value[0] : value;
      if (!file) {
        this.avatarB64 = null;
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUri = e.target.result; // e.g. "data:image/png;base64,AAAA..."
        const commaIdx = dataUri.indexOf(',');
        this.avatarB64 = commaIdx !== -1 ? dataUri.substring(commaIdx + 1) : dataUri;
      };
      reader.readAsDataURL(file);
    },
    async saveAvatar() {
      if (!this.avatarB64) return;
      this.avatarUploading = true;
      let result;
      try {
        result = await this.uploadAvatar(this.avatarB64);
      } finally {
        this.avatarUploading = false;
      }
      if (result && result.success) {
        // refreshed: false: the avatar was stored but the follow-up read failed (audit W2).
        if (result.refreshed === false) await this.loadProfile();
        else this.profile = this.getProfile();
        this.message = 'Avatar updated.';
        this.avatarB64 = null;
        this.avatarFile = null;
      } else {
        this.error = (result && result.message) || 'Failed to upload avatar.';
      }
    },
  },
};
</script>
