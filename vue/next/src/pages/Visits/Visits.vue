<template>
  <div>
    <h1 class="page-title">Dashboard</h1>

    <div v-if="loading" class="text-center py-5">Loading...</div>
    <div v-else>
      <!-- Timeline chart section (DASH-03) -->
      <b-row class="mb-4">
        <b-col cols="12">
          <b-card title="Device Check-ins" data-cy="checkins-card">
            <div class="mb-3">
              <b-button
                size="sm"
                class="me-1"
                data-cy="chart-range-7"
                :variant="chartRange === 7 ? 'primary' : 'outline-secondary'"
                @click="chartRange = 7"
              >7 days</b-button>
              <b-button
                size="sm"
                class="me-1"
                data-cy="chart-range-31"
                :variant="chartRange === 31 ? 'primary' : 'outline-secondary'"
                @click="chartRange = 31"
              >31 days</b-button>
              <b-button
                size="sm"
                class="me-1"
                data-cy="chart-range-365"
                :variant="chartRange === 365 ? 'primary' : 'outline-secondary'"
                @click="chartRange = 365"
              >365 days</b-button>
            </div>
            <checkins-timeline :checkins="timelineCheckins" :range="chartRange" />
          </b-card>
        </b-col>
      </b-row>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia';
import { useStatsStore } from '@/stores/stats.js';
import { useDevicesStore } from '@/stores/devices.js';
import CheckinsTimeline from './components/CheckinsTimeline/CheckinsTimeline.vue';

// Dashboard (DASH-01..05), ported from vue/src/pages/Visits/Visits.vue (D-01, D-06): Options API,
// store getters and actions mapped inside methods:. The timeline is the chart.js 4 rewrite.
export default {
  name: 'Dashboard',
  components: { CheckinsTimeline },
  data() {
    return {
      loading: true,
      chartRange: 7,
    };
  },
  computed: {
    // getTimeline() is null when the stats carry no timeline: guard before reading CHECKINS.
    timelineCheckins() {
      const timeline = this.getTimeline();
      return (timeline && timeline.CHECKINS) || [];
    },
  },
  created() {
    this.loadData();
  },
  methods: {
    ...mapState(useStatsStore, { getTimeline: 'getTimeline' }),
    ...mapActions(useStatsStore, ['fetchDashboard', 'fetchToday']),
    ...mapActions(useDevicesStore, { fetchDevices: 'fetchItems' }),
    async loadData() {
      this.loading = true;
      await Promise.allSettled([
        this.fetchDashboard(),
        this.fetchToday(),
        this.fetchDevices(),
      ]);
      this.loading = false;
    },
  },
};
</script>
