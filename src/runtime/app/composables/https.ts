import axios from "axios";
import type { HttpOptions, Resp } from "../models/http.ts";
import useOptions from "./useOptions";
// import  { useRefreshToken } from './refreshToken'
import { ref } from "vue";
import { useToast, useOnline ,useUserData,useRefreshToken,isEmpty} from "#imports";

/**
 * const controller = new AbortController();

 * controller.abort();
 */

export const useHttp = async (
  url: string,
  options: HttpOptions = {}
): Promise<Resp> => {
  const toast = useToast();
  const isOnline = useOnline();
  try {
    // if (!isOnline.value) {
    //   throw {
    //     response: {
    //       data: {
    //         Message: "No internet connection",
    //         StatusCode: 1001,
    //       },
    //     },
    //   };
    // }

    if (!options?.isGlobal) { //At this that cause reject request to backend with no any requests
      await useRefreshToken();
    }
    if (isEmpty(url)) {
      toast.add({
        title: 'Missing url! please check',
        color: 'warning'
      });

      return {
        data: ref(null),
        error: ref({
          Message: 'Missing URL',
          StatusCode: 400,
          Details:{Message:'You`s missing url! please check'}
        })
      };
    }
    const httpConfig = useOptions(url, options);

    if (!httpConfig) return { data: ref(null), error: ref(true) };

    const method = (httpConfig.options?.method ?? "get")
      .trim()
      .toLocaleLowerCase();
    const body =
      method != "get"
        ? { data: httpConfig.options?.data }
        : { params: httpConfig.options?.data };

    const response = await axios({  
      ...{
        url: httpConfig.url,
        signal: options.signal,
        headers: httpConfig.options?.headers,
        method: method,
      },
      ...body,
    });

    if (response?.data && options?.alertSuccess) {
      toast.add({
        title: "Success",
        description: "Request was successful",
        color: "green",
      });
    }
    if (
      options?.alertSuccess != null &&
      typeof options?.alertSuccess == "object"
    ) {
      alertToast(
        options?.alertSuccess.title ?? "Success",
        options?.alertSuccess.description ?? "Request was successful",
        options?.alertSuccess.color ?? "green"
      );
    } else if (options?.alertSuccess)
      alertToast("Success", "Request was successful", "green");

    return { data: ref(response?.data), error: ref(null) };
  } catch (e: any) {
    // // On 401: try one token refresh then retry the original request
    // if (e?.response?.status === 401) {
    //   await useRefreshToken();
    // }

    if (options?.alertError != null && typeof options?.alertError == "object") {
      alertToast(
        options?.alertError.title ?? "Error",
        options?.alertError.description ??
          e.response?.data.Message ??
          "An error occurred",
        options?.alertError.color ?? "red"
      );
    } else if (options?.alertError)
      alertToast(
        "Error",
        e.response?.data.Message ?? "An error occurred",
        "red"
      );
    return { data: ref(null), error: ref(e.response?.data) };
  }

  function alertToast(
    title: string,
    description: string,
    color: string
  ) {
    toast.add({
      title: title,
      description: description,
      color: color,
    });
  }
};
