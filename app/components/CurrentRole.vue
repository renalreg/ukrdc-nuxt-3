<!--
Shows the current role, with a swap button to change it if the user has more than one.
-->
<template>
  <div class="flex items-start">
    <h2>
      Current Role: <span class="text-xl font-bold">{{ currentRole }}</span>
    </h2>
    <UDropdownMenu v-if="availableRoles.length > 1" :items="menuItems">
      <UButton
        icon="i-heroicons-arrows-right-left-16-solid"
        variant="ghost"
        size="xs"
        class="-mt-2"
        title="Swap role"
        aria-label="Swap role"
      />
    </UDropdownMenu>
  </div>
</template>

<script lang="ts">
import useRoles from "~/composables/useRoles";

export default defineComponent({
  setup() {
    const { availableRoles, currentRole } = useRoles();

    // A heading, then the roles to choose from
    const menuItems = computed(() => [
      [{ label: "Swap role", type: "label" as const }],
      availableRoles.value.map((role) => ({
        label: role,
        onSelect: () => {
          currentRole.value = role;
        },
      })),
    ]);

    return { availableRoles, currentRole, menuItems };
  },
});
</script>
