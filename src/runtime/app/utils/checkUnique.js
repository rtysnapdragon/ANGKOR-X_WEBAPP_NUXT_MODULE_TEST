export default async (
  url = "",
  field = "",
  value = "",
  options = {}
) => {
  try {
    if (!url || !field || !value) return false;

    const { data, error } = await useHttp(url, {
      method: options.method ?? "POST",
      isGlobal: true,
      data: {
        [field]: value,
        ...options.data,
      },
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