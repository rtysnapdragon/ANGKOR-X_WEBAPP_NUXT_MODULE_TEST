import json from '~/assets/json/menu_data.json'
import customtMenu from '~/assets/json/customMenu.json'
const { api, str, config } = useHelper();

export default async () => {
  let result = [];

  try {
    let allMenu = [...(json ?? []),customtMenu ?? {}];
    console.log("All menu ==============> ", allMenu)
    
    allMenu = allMenu.map((item) => ({
      ...item,
      menu: item.menu || [],
      // menu: (item.menu || []).filter( //If you want only menu items with children
      //   (menuItem) => menuItem.children?.length 
      // ),
      // menu: (item.menu || []).filter(
      //   (menuItem) => !(menuItem.hideGlobal && dbCode === "_")
      // ),
    }));

    result = allMenu
  } catch (e) {
    console.log("Get permission error:", e);
  }
  console.log("Last Result ==================> ", result);

  return result;
};