export default async (url = "", field = "", value = "", options = {}) => {
  try {
    const v = typeof value === "string" ? value.trim() : value;

    if (!v) return true; // blank: nothing to check, the required rule reports it
    // edit mode: the value equals the saved one → it can't clash with itself
    if (options.ignore != null && String(v) === String(options.ignore).trim()) return true;

    if (!url || !field) {
      console.error("[checkUnique] missing url/field", { url, field });
      return false;
    }

    const { data, error } = await useHttp(url, {
      method: options.method ?? "POST",
      isGlobal: true,
      data: { [field]: v, ...options.data },
    });

    if (error?.value) return false;

    return data?.value === true;

  } catch {
    return false;
  }
};


/*Usage

1. Check user email


ts
await checkUnique(
  api.users.existemail,
  "Email",
  value
);
2. Check user code


ts
await checkUnique(
  api.users.existcode,
  "Code",
  value
);
3. Check uniqueness with additional parameters


ts
await checkUnique(
  "/api/v1/products/existcode",
  "Code",
  value,
  {
    data: {
      CategoryId: 10,
    },
  }
);
4. Custom response property


ts
await checkUnique(
  "/api/v1/products/existcode",
  "Code",
  value,
  {
    responseKey: "IsDuplicate",
  }
);
*/