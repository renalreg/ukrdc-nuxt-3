import useAuth from "./useAuth";

// Access token claim holding the roles ticked on the user's Okta profile
const ROLES_CLAIM = "org.ukrdc.roles";
const ROLE_PREFIX = "ukrdc:role:";

// Roles that can be ticked in Okta, without the prefix. Keep in sync with the Okta profile.
export const ROLES = {
  SYSTEMS: "systems",
  DATA_MANAGER: "datamanager",
  STANDARD: "standard",
  DEBUG: "debug",
} as const;

// Only used for people with no roles in Okta
const DEFAULT_ROLE = ROLES.STANDARD;

export default function () {
  const { accessToken } = useAuth();

  const userId = computed(() => accessToken.value?.payload.uid as string | undefined);

  const oktaRoles = computed(() => {
    const claim = accessToken.value?.payload[ROLES_CLAIM] as string[] | null | undefined;
    return (claim ?? []).map((role) => role.replace(ROLE_PREFIX, "")).sort();
  });

  // The user's Okta roles, or just the default role if they have none
  const availableRoles = computed(() => (oktaRoles.value.length > 0 ? oktaRoles.value : [DEFAULT_ROLE]));

  // Saved role for each user ID, so people sharing a browser don't share a role
  const savedRoles = useCookie<Record<string, string | undefined> | null>("ukrdc-preferred-role", {
    path: useRuntimeConfig().app.baseURL,
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "strict",
  });

  // The role saved in the cookie, if it is still one of the user's Okta roles
  const validSavedRole = computed(() => {
    const saved = userId.value ? savedRoles.value?.[userId.value] : undefined;
    return saved && oktaRoles.value.includes(saved) ? saved : undefined;
  });

  function saveRole(role: string | undefined) {
    if (userId.value && savedRoles.value?.[userId.value] !== role) {
      savedRoles.value = { ...savedRoles.value, [userId.value]: role };
    }
  }

  // Check the cookie every time roles arrive from Okta. Keep the saved role if it is still valid,
  // otherwise save the first Okta role. If there are no Okta roles, any saved role is removed.
  watch([userId, oktaRoles], () => saveRole(validSavedRole.value ?? oktaRoles.value[0]), { immediate: true });

  // Only affects how the UI looks. Users can edit the cookie, so never use this to control access.
  const currentRole = computed<string>({
    get: () => validSavedRole.value ?? availableRoles.value[0] ?? DEFAULT_ROLE,
    set: (role) => {
      if (oktaRoles.value.includes(role)) saveRole(role);
    },
  });

  return { availableRoles, currentRole };
}
