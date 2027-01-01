
import { useCookie } from "nuxt/app";

import json from "../assets/json/menu_data.json";
import devPermission from "../assets/json/dev_permission.json";
import techPermission from "../assets/json/tech_permission.json";

// Legacy menu permission -> Backend permission mapping
const MENU_PERMISSION_MAP = {
  USERMANAGEMENT: "admin.users.list",
  GROUPMANAGEMENT: "admin.roles.list",

  // Add other mappings only after verifying
  // that the backend permission represents the same access.
};

export default async () => {
  let result = [];

  const { api, str, config } = useRHelper();

  try {
    // --------------------------------------------------
    // 1. Load menu data
    // --------------------------------------------------
    const customerMenu = await getCustomMenu();

    let allMenu = [
      ...(json ?? []),
      ...(customerMenu ?? []),
    ];

    // --------------------------------------------------
    // 2. Get backend permissions
    // --------------------------------------------------
    const { data, error } = await useHttp(
      api?.permissions,
      { method: "post" }
    );

    if (error.value) {
      throw error.value;
    }

    const userPermissionData = data.value ?? {};

    // --------------------------------------------------
    // 3. Build permission Set and Map
    // --------------------------------------------------
    const permissionSet = new Set(
      userPermissionData.Permissions ?? []
    );

    const permissionMap = new Map();

    function flattenPermissionItems(items = []) {
      for (const item of items) {
        if (item.Name) {
          permissionMap.set(item.Name, item);
        }

        if (Array.isArray(item.Children)) {
          flattenPermissionItems(item.Children);
        }
      }
    }

    flattenPermissionItems(userPermissionData.Items ?? []);

    // --------------------------------------------------
    // 4. Detect application type
    // --------------------------------------------------
    const tokenData = extractDataFromAccessToken() ?? {};

    const isPOS = tokenData["o:t"] === "POS";
    const isDev = isDevelopment(config);

    // --------------------------------------------------
    // 5. Add special permissions
    // --------------------------------------------------
    if (isPOS) {
      permissionSet.add(techPermission.Name);
      permissionMap.set(techPermission.Name, techPermission);
    }

    if (isDev) {
      permissionSet.add(devPermission.Name);
      permissionMap.set(devPermission.Name, devPermission);
    }

    // --------------------------------------------------
    // 6. Remove global hidden menus
    // --------------------------------------------------
    const dbCode = useCookie(str.dbCode).value;

    allMenu = allMenu.map((item) => ({
      ...item,
      menu: (item.menu ?? []).filter(
        (menuItem) =>
          !(menuItem.hideGlobal && dbCode === "_")
      ),
    }));

    // --------------------------------------------------
    // 7. Filter menus using backend permissions
    // --------------------------------------------------
    result = checkMenuWithPermission(
      allMenu,
      permissionSet,
      permissionMap,
      isDev
    );

    console.log("Backend permissions:", [...permissionSet]);
    console.log("Filtered menu:", result);

  } catch (e) {
    console.error("Get permission error:", e);
  }

  return result;
};

// ======================================================
// Custom Menu
// ======================================================

async function getCustomMenu() {
  try {
    const response = await fetch("/customer/customMenu.json");

    if (!response.ok) {
      throw new Error("Failed to fetch customerMenu.json");
    }

    return await response.json();

  } catch (error) {
    console.warn("Custom menu unavailable:", error);
    return [];
  }
}

// ======================================================
// Permission Resolver
// ======================================================

function resolveMenuPermission(permission) {
  return MENU_PERMISSION_MAP[permission] ?? permission;
}

// ======================================================
// Check Permission
// ======================================================

function hasMenuPermission(
  permission,
  permissionSet,
  permissionMap,
  isDev
) {
  if (!permission) return true;

  const required = resolveMenuPermission(permission);

  const requiredPermissions = Array.isArray(required)
    ? required
    : [required];

  return requiredPermissions.some((name) => {
    const item = permissionMap.get(name);

    if (!permissionSet.has(name)) return false;

    if (item?.InDevelopment && !isDev) return false;

    return true;
  });
}

// ======================================================
// Get Allowed Actions
// ======================================================

function getMenuActions(
  permission,
  permissionMap
) {
  if (!permission) return [];

  const required = resolveMenuPermission(permission);

  const requiredPermissions = Array.isArray(required)
    ? required
    : [required];

  return requiredPermissions.flatMap((name) => {
    const item = permissionMap.get(name);

    return (
      item?.Actions?.filter(
        (action) => action.Value === 1
      ) ?? []
    );
  });
}

// ======================================================
// Recursive Menu Filtering
// ======================================================

function checkMenuWithPermission(
  items = [],
  permissionSet,
  permissionMap,
  isDev
) {
  if (!Array.isArray(items)) return [];

  return items
    .map((item) => {
      // ----------------------------------------------
      // 1. Check current menu permission
      // ----------------------------------------------
      if (
        item.permission &&
        !hasMenuPermission(
          item.permission,
          permissionSet,
          permissionMap,
          isDev
        )
      ) {
        return null;
      }

      const result = { ...item };

      // ----------------------------------------------
      // 2. Attach allowed actions
      // ----------------------------------------------
      if (item.permission) {
        result.actions = getMenuActions(
          item.permission,
          permissionMap
        );
      }

      // ----------------------------------------------
      // 3. Recursively filter nested menu
      // ----------------------------------------------
      for (const key of ["menu", "details", "children"]) {
        if (Array.isArray(item[key])) {
          result[key] = checkMenuWithPermission(
            item[key],
            permissionSet,
            permissionMap,
            isDev
          );
        }
      }

      // ----------------------------------------------
      // 4. Remove empty groups
      // ----------------------------------------------
      const nestedKeys = ["menu", "details", "children"];

      const hasNestedItems = nestedKeys.some(
        (key) => Array.isArray(item[key])
      );

      const hasChildren = nestedKeys.some(
        (key) => result[key]?.length > 0
      );

      if (
        !item.permission &&
        hasNestedItems &&
        !hasChildren
      ) {
        return null;
      }

      return result;
    })
    .filter(Boolean);
}

// ======================================================
// Environment
// ======================================================

function isDevelopment(config) {
  try {
    return Boolean(
      config?.isDevelopment || ISTESTING
    );
  } catch {
    return Boolean(config?.isDevelopment);
  }
}
