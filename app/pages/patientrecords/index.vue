<template>
  <div>
    <UCard class="mb-4 !overflow-visible">
      <SearchBar v-model="searchboxString" :focus="true" @submit="searchSubmit" />
      <BaseCollapseHeader v-model="advancedOpen" label="More Options" />
      <!-- More Options -->
      <div v-show="advancedOpen" class="mt-4">
        <!-- Facility select -->
        <div v-if="facilities.length > 1" class="mb-4 flex">
          <USelectMenu
            v-model="selectedFacility"
            class="flex-1"
            size="lg"
            :items="facilities"
            value-key="id"
            label-key="description"
            :filter-fields="['description', 'id']"
            placeholder="Select a sending facility"
          />
          <UButton class="ml-2" size="lg" label="Clear" @click="selectedFacility = undefined" />
        </div>
        <div class="flex items-center">
          <div class="flex grow">
            <USelectMenu
              v-model="sendingExtracts"
              :items="['UKRDC', 'PV', 'UKRR', 'RADAR']"
              placeholder="Filter sending extracts"
              multiple
            />
          </div>

          <div class="flex items-center gap-2">
            <UTooltip text="Include migrated sending extracts">
              <BaseCheckpill v-model="extraRecordTypes" label="MIGRATED" value="MIGRATED" color="info" />
            </UTooltip>
            <UTooltip text="Include informational sending facilities">
              <BaseCheckpill v-model="extraRecordTypes" label="INFORMATIONAL" value="INFORMATIONAL" color="secondary" />
            </UTooltip>
            <UTooltip text="Include programme membership sending facilities">
              <BaseCheckpill v-model="extraRecordTypes" label="MEMBERSHIPS" value="MEMBERSHIPS" color="success" />
            </UTooltip>
            <UTooltip text="Include survey sending extracts">
              <BaseCheckpill v-model="extraRecordTypes" label="SURVEY" value="SURVEY" color="error" />
            </UTooltip>
          </div>
        </div>
      </div>
    </UCard>

    <!-- If loading -->
    <div v-if="searchInProgress">
      <UCard :ui="{ body: { padding: '' } }">
        <!-- Skeleton results -->
        <ul class="divide-y divide-gray-300">
          <BaseSkeleListItem v-for="n in 10" :key="n" />
        </ul>
      </UCard>
    </div>
    <!-- If not loading, and results are not empty -->
    <div v-else-if="records.length > 0">
      <UCard :ui="{ body: { padding: '' } }">
        <!-- Real results -->
        <ul class="divide-y divide-gray-300">
          <PatientRecordsListItem
            v-for="item in records"
            :key="item.pid"
            :item="item"
            :show-manage-menu="false"
            :prefer-ni-over-mrn="true"
            :show-peek="false"
            :show-sender-first="false"
          />
        </ul>
        <template #footer>
          <BasePaginator :page="page" :size="size" :total="total" @next="page++" @prev="page--" @jump="page = $event" />
        </template>
      </UCard>
    </div>
    <!-- If not loading, and results are empty -->
    <div v-else class="mt-2 text-center text-gray-500">
      <!-- If not loading, and results are empty, and a search term has been entered -->
      <div v-if="anySearchTermsEntered">No results found</div>
      <!-- If not loading, and results are empty, and no search terms have been entered -->
      <div v-else>
        <p class="mb-4">Search by name, date of birth, national ID, or local ID</p>
        <p><b>Tip: </b>Refine your search by joining terms,</p>
        <p class="mb-4">
          For example,
          <span class="inline-flex items-center rounded-sm bg-gray-100 px-2 py-0.5 text-gray-800">
            john & 1/12/1980
          </span>
        </p>
        <p>Search for an exact name using quote marks,</p>
        <p>
          For example,
          <span class="inline-flex items-center rounded-sm bg-gray-100 px-2 py-0.5 text-gray-800"> "jon" </span>
        </p>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import type { PatientRecordSummarySchema } from "@ukkidney/ukrdc-axios-ts";

import BaseCheckpill from "~/components/base/BaseCheckpill.vue";
import BaseCollapseHeader from "~/components/base/BaseCollapseHeader.vue";
import BasePaginator from "~/components/base/BasePaginator.vue";
import BaseSkeleListItem from "~/components/base/BaseSkeleListItem.vue";
import PatientRecordsListItem from "~/components/patientrecord/PatientRecordsListItem.vue";
import SearchBar from "~/components/SearchBar.vue";
import usePagination from "~/composables/query/usePagination";
import useQuery from "~/composables/query/useQuery";
import useRecordSearch from "~/composables/query/useRecordSearch";
import useApi from "~/composables/useApi";
import useFacilities from "~/composables/useFacilities";
import useRoles, { ROLES } from "~/composables/useRoles";

// Record types included by default when the current role is systems
const ALL_EXTRA_RECORD_TYPES = ["MIGRATED", "INFORMATIONAL", "MEMBERSHIPS", "SURVEY"];

export default defineComponent({
  components: {
    PatientRecordsListItem,
    BaseSkeleListItem,
    BasePaginator,
    BaseCheckpill,
    BaseCollapseHeader,
    SearchBar,
  },
  setup() {
    const { page, total, size } = usePagination();
    const { arrayQuery } = useQuery();
    const { facilities, facilityIds, facilityLabels, selectedFacility } = useFacilities();
    const { searchQueryIsPopulated, searchboxString, searchSubmit, searchTermArray } = useRecordSearch();
    const { searchApi } = useApi();
    const { currentRole } = useRoles();

    // Data refs

    const records = ref([] as PatientRecordSummarySchema[]);
    const extraRecordTypesQuery = arrayQuery("extraRecordTypes", [], true, true);
    const defaultExtraRecordTypes = computed(() => (currentRole.value === ROLES.SYSTEMS ? ALL_EXTRA_RECORD_TYPES : []));

    const extraRecordTypes = computed<string[]>({
      get: () =>
        extraRecordTypesQuery.value?.length
          ? extraRecordTypesQuery.value.filter((n): n is string => !!n)
          : defaultExtraRecordTypes.value,
      set: (types) => {
        extraRecordTypesQuery.value = types.length > 0 ? types : [null];
      },
    });
    const sendingExtracts = arrayQuery("extract", [], true, true);

    const advancedOpen = ref(false);

    const anySearchTermsEntered = computed<boolean>(() => {
      return !!(searchQueryIsPopulated.value || selectedFacility.value);
    });

    // Data fetching
    const searchInProgress = ref(false);

    function getResults() {
      // If search terms or advanced filters have been set, do the search
      if (anySearchTermsEntered.value) {
        searchInProgress.value = true;

        searchApi
          .getSearchRecords({
            search: searchTermArray.value?.filter((n) => n) as string[],
            page: page.value ?? 1,
            size: size.value,
            facility: selectedFacility.value ? [selectedFacility.value] : undefined,
            extract: sendingExtracts.value?.filter((n) => n) as string[],
            includeMigrated: extraRecordTypes.value.includes("MIGRATED"),
            includeMemberships: extraRecordTypes.value.includes("MEMBERSHIPS"),
            includeInformational: extraRecordTypes.value.includes("INFORMATIONAL"),
            includeSurvey: extraRecordTypes.value.includes("SURVEY"),
          })
          .then((response) => {
            records.value = response.data.items;
            page.value = response.data.page ?? 0;
            total.value = response.data.total ?? 0;
            size.value = response.data.size ?? 0;
          })
          .catch(() => {
            // Error handling is centralized in the Axios interceptor
            // Handle UI state reset or fallback values here if needed
          })
          .finally(() => {
            searchInProgress.value = false;
          });
      }
    }

    onMounted(() => {
      // Open advanced options if any are already set by the URL
      advancedOpen.value = !!(
        selectedFacility.value ||
        (extraRecordTypesQuery.value?.length && extraRecordTypesQuery.value?.length > 0) ||
        (sendingExtracts.value?.length && sendingExtracts.value?.length > 0)
      );
      // Fetch results
      getResults();
    });

    watch([searchTermArray, selectedFacility, page, extraRecordTypes, sendingExtracts], () => {
      getResults();
    });

    return {
      records,
      searchboxString,
      searchInProgress,
      searchSubmit,
      anySearchTermsEntered,
      page,
      size,
      total,
      extraRecordTypes,
      advancedOpen,
      facilities,
      facilityIds,
      facilityLabels,
      selectedFacility,
      sendingExtracts,
    };
  },
  head: {
    title: "Search Records",
  },
});
</script>
