// /composables/useHelper.ts
import { ref } from 'vue'
import getHelper from '../../../../../../../RITHTHY_TRANSPORT_TRACKING_APP_NUXT/app/utils/getHelper.js'
export const useHelper = async (layers = []) => {
  const helper = ref({ api: {}, str: {},config:{} })
  try {
    helper.value = await getHelper(layers)
  } catch (e) {
    helper.value = { api: {}, str: {},config:{} }
  }
  return helper.value
}