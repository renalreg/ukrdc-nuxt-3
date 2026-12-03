<template>
  <div>
    <div class="mb-4 flex flex-col gap-2 lg:flex-row">
      <BaseDateRange v-model="dateRange" class="flex-1" />
      <USelect
        v-if="showFeedFilter"
        v-model="feedView"
        :items="feedViewOptions"
        size="sm"
        class="w-40 shrink-0"
        aria-label="Which data files to show"
        :ui="{ value: 'font-medium text-default' }"
      />
      <UButton
        class="shrink"
        size="sm"
        :label="orderAscending ? 'Oldest - Newest' : 'Newest - Oldest'"
        :icon="orderAscending ? 'i-heroicons-bars-arrow-up-20-solid' : 'i-heroicons-bars-arrow-down-20-solid'"
        @click="toggleOrder"
      />
    </div>

    <p
      v-if="showFeedFilter"
      class="-mt-2 mb-2 flex items-center gap-1 text-sm text-muted"
      :class="{ invisible: !feedOnly }"
    >
      <UIcon name="i-heroicons-information-circle" class="size-4 shrink-0" />
      Older files may not be linked to a feed. Select "All files" to see every file at this unit.
    </p>

    <UCard class="relative" :ui="{ body: { padding: '' } }">
      <UProgress
        v-if="fetchInProgress"
        size="xs"
        class="absolute inset-x-0 top-0"
        :ui="{ base: 'bg-transparent' }"
        aria-label="Loading data files"
      />
      <!-- Skeleton results -->
      <ul v-if="!messages" class="divide-y divide-gray-300">
        <BaseSkeleListItem v-for="n in 10" :key="n" />
      </ul>
      <!-- No results -->
      <p v-else-if="messages.length === 0" class="p-8 text-center">
        No files match the selected filters.
      </p>
      <!-- Real results -->
      <ul v-else class="divide-y divide-gray-300">
        <li v-for="item in messages" :key="item.id" :item="item" class="hover:bg-gray-50">
          <NuxtLink :to="`/messages/${item.id}`">
            <MessagesListItem :show-patient-filter="false" :item="item" />
          </NuxtLink>
        </li>
      </ul>

      <template #footer>
        <BasePaginator :page="page" :size="size" :total="total" @next="page++" @prev="page--" @jump="page = $event" />
      </template>
    </UCard>
  </div>
</template>

<script lang="ts">
import type { MessageSchema, OrderBy, PatientRecordSchema } from "@ukkidney/ukrdc-axios-ts";

import BaseDateRange from "~/components/base/BaseDateRange.vue";
import BasePaginator from "~/components/base/BasePaginator.vue";
import BaseSkeleListItem from "~/components/base/BaseSkeleListItem.vue";
import MessagesListItem from "~/components/messages/MessagesListItem.vue";
import useDateRange from "~/composables/query/useDateRange";
import usePagination from "~/composables/query/usePagination";
import useQuery from "~/composables/query/useQuery";
import useSortBy from "~/composables/query/useSortBy";
import useApi from "~/composables/useApi";
import { nowString } from "~/helpers/dateUtils";
import { canFilterMessagesByFeed } from "~/helpers/recordUtils";

export default defineComponent({
  components: {
    BaseSkeleListItem,
    BasePaginator,
    BaseDateRange,
    MessagesListItem,
  },
  props: {
    record: {
      type: Object as () => PatientRecordSchema,
      required: true,
    },
  },
  setup(props) {
    const { page, total, size } = usePagination();
    const { makeDateRange } = useDateRange();
    const { orderAscending, orderBy, toggleOrder } = useSortBy();
    const { stringQuery } = useQuery();
    const { patientRecordsApi } = useApi();

    // Set initial date dateRange
    const dateRange = makeDateRange(nowString(-365), nowString(0), true);

    // Data refs
    const messages = ref<MessageSchema[]>();
    const fetchInProgress = ref(false);

    // Feed filtering
    const showFeedFilter = computed(() => canFilterMessagesByFeed(props.record));
    const feedView = stringQuery("files", "all", true, true);
    // Only filter if this record type supports it, even if the URL says files=feed
    const feedOnly = computed(() => showFeedFilter.value && feedView.value === "feed");

    const feedViewOptions = [
      { label: "All files", value: "all" },
      { label: "Files from this feed", value: "feed" },
    ];

    // Data fetching

    function fetchMessages() {
      fetchInProgress.value = true;
      patientRecordsApi
        .getPatientMessages({
          pid: props.record.pid,
          page: page.value ?? 1,
          size: size.value,
          orderBy: orderBy.value as OrderBy,
          since: dateRange.value.start,
          until: dateRange.value.end,
          feedOnly: feedOnly.value,
        })
        .then((response) => {
          messages.value = response.data.items;
          total.value = response.data.total ?? 0;
          page.value = response.data.page ?? 0;
          size.value = response.data.size ?? 0;
        })
        .catch(() => {
          // Error handling is centralized in the Axios interceptor
          // Handle UI state reset or fallback values here if needed
        })
        .finally(() => {
          fetchInProgress.value = false;
        });
    }

    onMounted(() => {
      fetchMessages();
    });

    watch([page, orderBy, dateRange, feedView], () => {
      fetchMessages();
    });

    return {
      page,
      total,
      size,
      dateRange,
      messages,
      orderAscending,
      orderBy,
      toggleOrder,
      showFeedFilter,
      feedView,
      feedViewOptions,
      feedOnly,
      fetchInProgress,
    };
  },
});
</script>
